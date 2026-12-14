/**
 * SVG Export Module
 *
 * Generates layered SVG files for CNC workflows.
 * Routes every feature (outlines, drill holes by diameter, countersinks, dados/pockets)
 * onto its dedicated Vectric-compatible CNC layer.
 */

import type {
  Assembly,
  Component,
  HoleFeature,
  CountersinkFeature,
  SlotFeature,
  NotchFeature,
  CNCLayer,
} from '../types';
import { LAYER_CONFIGS, CNC_LAYER_ORDER, getLayerForHole } from '../geometry/layers';
import { generateRectangleDogbones, generateNotchDogbones } from '../geometry/dogbone';
import { getFlatDimensions } from '../nesting/flatDimensions';
import { layoutComponents, createEmptyLayerBuckets, downloadFile } from './utils';

export interface SVGExportOptions {
  /** Include dogbone fillets at internal corners */
  includeDogbones: boolean;
  /** Bit diameter for dogbone calculations */
  bitDiameter: number;
  /** Scale factor (default 1 = 1mm per SVG unit) */
  scale: number;
  /** Stroke width for outlines */
  strokeWidth: number;
  /** Include component labels */
  includeLabels: boolean;
  /** Margin around the content in mm */
  margin: number;
}

const DEFAULT_OPTIONS: SVGExportOptions = {
  includeDogbones: true,
  bitDiameter: 6.35,
  scale: 1,
  strokeWidth: 0.5,
  includeLabels: true,
  margin: 10,
};

function rectanglePath(x: number, y: number, width: number, height: number): string {
  return `M ${x} ${y} L ${x + width} ${y} L ${x + width} ${y + height} L ${x} ${y + height} Z`;
}

function rectangleWithNotchPath(
  x: number,
  y: number,
  width: number,
  height: number,
  notch: NotchFeature
): string {
  const nw = notch.width;
  const nh = notch.height;

  switch (notch.corner) {
    case 'bottom-left':
      return `M ${x + nw} ${y} L ${x + width} ${y} L ${x + width} ${y + height} L ${x} ${y + height} L ${x} ${y + nh} L ${x + nw} ${y + nh} Z`;
    case 'bottom-right':
      return `M ${x} ${y} L ${x + width - nw} ${y} L ${x + width - nw} ${y + nh} L ${x + width} ${y + nh} L ${x + width} ${y + height} L ${x} ${y + height} Z`;
    case 'top-left':
      return `M ${x} ${y} L ${x + width} ${y} L ${x + width} ${y + height} L ${x + nw} ${y + height} L ${x + nw} ${y + height - nh} L ${x} ${y + height - nh} Z`;
    case 'top-right':
      return `M ${x} ${y} L ${x + width} ${y} L ${x + width} ${y + height - nh} L ${x + width - nw} ${y + height - nh} L ${x + width - nw} ${y + height} L ${x} ${y + height} Z`;
    default:
      return rectanglePath(x, y, width, height);
  }
}

function holeCircle(hole: HoleFeature, offsetX: number, offsetY: number): string {
  const cx = offsetX + hole.pos[0];
  const cy = offsetY + hole.pos[1];
  const r = hole.diameter / 2;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" />`;
}

function countersinkCircle(cs: CountersinkFeature, offsetX: number, offsetY: number): string {
  const cx = offsetX + cs.pos[0];
  const cy = offsetY + cs.pos[1];
  const r = cs.countersinkDiameter / 2;
  const angleAttr = cs.countersinkAngle ? ` data-angle="${cs.countersinkAngle}"` : '';
  return `<circle cx="${cx}" cy="${cy}" r="${r}" data-depth="${cs.countersinkDepth}"${angleAttr} />`;
}

function getSlotBounds(
  slot: SlotFeature,
  offsetX: number,
  offsetY: number
): { x: number; y: number; width: number; height: number } | null {
  if (slot.path.length < 2) return null;

  const halfWidth = slot.width / 2;
  const [p1, p2] = slot.path;
  const x1 = offsetX + p1[0];
  const y1 = offsetY + p1[1];
  const x2 = offsetX + p2[0];
  const y2 = offsetY + p2[1];

  const isHorizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  if (isHorizontal) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    return { x: minX, y: y1 - halfWidth, width: maxX - minX, height: slot.width };
  }
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  return { x: x1 - halfWidth, y: minY, width: slot.width, height: maxY - minY };
}

function slotPath(slot: SlotFeature, offsetX: number, offsetY: number): string {
  if (slot.path.length < 2) return '';

  if (slot.path.length === 2) {
    const bounds = getSlotBounds(slot, offsetX, offsetY);
    if (!bounds) return '';
    return rectanglePath(bounds.x, bounds.y, bounds.width, bounds.height);
  }

  return slot.path
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${offsetX + x} ${offsetY + y}`)
    .join(' ');
}

function getNotchOrigin(
  offsetX: number,
  offsetY: number,
  width: number,
  height: number,
  notch: NotchFeature
): { notchX: number; notchY: number } {
  switch (notch.corner) {
    case 'bottom-left':
      return { notchX: offsetX, notchY: offsetY };
    case 'bottom-right':
      return { notchX: offsetX + width - notch.width, notchY: offsetY };
    case 'top-left':
      return { notchX: offsetX, notchY: offsetY + height - notch.height };
    case 'top-right':
      return { notchX: offsetX + width - notch.width, notchY: offsetY + height - notch.height };
  }
}

/**
 * Generate layered SVG fragments for a single component.
 * When `rotated` is true, geometry is rotated 90° so it fills
 * [offsetX .. offsetX + origHeight] x [offsetY .. offsetY + origWidth].
 */
export function generateComponentSVG(
  component: Component,
  offsetX: number,
  offsetY: number,
  options: SVGExportOptions,
  rotated: boolean = false
): Record<CNCLayer, string[]> {
  const { width, height } = getFlatDimensions(component);
  const layers = createEmptyLayerBuckets<string>();

  const localX = rotated ? 0 : offsetX;
  const localY = rotated ? 0 : offsetY;

  const notchFeature = component.features.find(
    (f): f is NotchFeature => f.type === 'notch'
  );

  let outlinePath: string;
  if (notchFeature) {
    outlinePath = rectangleWithNotchPath(localX, localY, width, height, notchFeature);
    if (options.includeDogbones) {
      const { notchX, notchY } = getNotchOrigin(localX, localY, width, height, notchFeature);
      const dogbones = generateNotchDogbones(
        notchX,
        notchY,
        notchFeature.width,
        notchFeature.height,
        notchFeature.corner,
        options.bitDiameter
      );
      for (const db of dogbones) {
        layers.OUTSIDE_CUT.push(
          `<circle cx="${db.center[0]}" cy="${db.center[1]}" r="${db.radius}" />`
        );
      }
    }
  } else {
    outlinePath = rectanglePath(localX, localY, width, height);
  }

  layers.OUTSIDE_CUT.push(`<path d="${outlinePath}" />`);

  for (const feature of component.features) {
    if (feature.type === 'hole') {
      const targetLayer = getLayerForHole(feature);
      layers[targetLayer].push(holeCircle(feature, localX, localY));
    } else if (feature.type === 'countersink') {
      layers.COUNTERSINK.push(countersinkCircle(feature, localX, localY));
    } else if (feature.type === 'slot') {
      const path = slotPath(feature, localX, localY);
      if (path) {
        layers.POCKET_DADO.push(`<path d="${path}" />`);
        if (options.includeDogbones && feature.path.length === 2) {
          const bounds = getSlotBounds(feature, localX, localY);
          if (bounds && bounds.width > 0 && bounds.height > 0) {
            const dogbones = generateRectangleDogbones(
              bounds.x,
              bounds.y,
              bounds.width,
              bounds.height,
              options.bitDiameter
            );
            for (const db of dogbones) {
              layers.POCKET_DADO.push(
                `<circle cx="${db.center[0]}" cy="${db.center[1]}" r="${db.radius}" />`
              );
            }
          }
        }
      }
    }
  }

  if (rotated) {
    const transform = `translate(${offsetX + height}, ${offsetY}) rotate(90)`;
    for (const layer of CNC_LAYER_ORDER) {
      if (layers[layer].length > 0) {
        layers[layer] = [`<g transform="${transform}">${layers[layer].join('\n')}</g>`];
      }
    }
  }

  return layers;
}

/**
 * Assemble a complete SVG document from layer buckets and label elements.
 */
export function buildSVGDocument(
  width: number,
  height: number,
  layers: Record<CNCLayer, string[]>,
  labels: string[],
  options: SVGExportOptions,
  comment: string
): string {
  const layerGroups = CNC_LAYER_ORDER.filter((layer) => layers[layer].length > 0)
    .map((layer) => {
      const cfg = LAYER_CONFIGS[layer];
      return `  <!-- Layer: ${cfg.name} - ${cfg.description} -->
  <g id="${cfg.name}" fill="none" stroke="${cfg.color}" stroke-width="${options.strokeWidth}">
    ${layers[layer].join('\n    ')}
  </g>`;
    })
    .join('\n\n');

  const labelGroup =
    labels.length > 0
      ? `\n\n  <!-- Labels (not for CNC) -->\n  <g id="LABELS" class="labels">\n    ${labels.join('\n    ')}\n  </g>`
      : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     width="${width * options.scale}mm"
     height="${height * options.scale}mm"
     viewBox="0 0 ${width} ${height}">

  <!-- ${comment} -->

${layerGroups}${labelGroup}

</svg>`;
}

/**
 * Generate complete SVG document for an assembly.
 */
export function generateSVG(
  assembly: Assembly,
  options: Partial<SVGExportOptions> = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const panels = assembly.components.filter((c) => c.layer === 'OUTSIDE_CUT');
  const { items, totalWidth, totalHeight } = layoutComponents(panels, opts.margin);

  const layers = createEmptyLayerBuckets<string>();
  const labels: string[] = [];

  for (const { component, x, y } of items) {
    const compLayers = generateComponentSVG(component, x, y, opts, false);
    for (const layer of CNC_LAYER_ORDER) {
      layers[layer].push(...compLayers[layer]);
    }

    if (opts.includeLabels) {
      const flatDims = getFlatDimensions(component);
      labels.push(
        `<text x="${x + flatDims.width / 2}" y="${y + flatDims.height / 2}" ` +
          `text-anchor="middle" dominant-baseline="middle" ` +
          `font-size="12" fill="#666">${component.label}</text>`
      );
    }
  }

  return buildSVGDocument(
    totalWidth,
    totalHeight,
    layers,
    labels,
    opts,
    `Cabineato Export - Generated ${new Date().toISOString()}`
  );
}

/**
 * Generate SVG and trigger download.
 */
export function downloadSVG(
  assembly: Assembly,
  filename: string = 'cabinet.svg',
  options: Partial<SVGExportOptions> = {}
): void {
  downloadFile(generateSVG(assembly, options), filename, 'image/svg+xml');
}
