/**
 * Nested SVG Export
 *
 * Generates one SVG per sheet, with parts positioned (and rotated when nested
 * with rotation) at their exact sheet coordinates. Preserves all CNC layers.
 */

import type { NestingResult } from '../nesting';
import type { Component } from '../types';
import { CNC_LAYER_ORDER } from '../geometry/layers';
import { generateComponentSVG, buildSVGDocument, type SVGExportOptions } from './svg';
import { createEmptyLayerBuckets } from './utils';

const DEFAULT_NESTED_SVG_OPTIONS: SVGExportOptions = {
  includeDogbones: true,
  bitDiameter: 6.35,
  scale: 1,
  strokeWidth: 0.5,
  includeLabels: true,
  margin: 10,
};

export interface NestedSVGFile {
  filename: string;
  content: string;
}

/**
 * Generate one layered SVG file per nested sheet.
 */
export function generateNestedSVGs(
  result: NestingResult,
  components: Component[],
  options: Partial<SVGExportOptions> = {}
): NestedSVGFile[] {
  const opts = { ...DEFAULT_NESTED_SVG_OPTIONS, ...options };

  const componentMap = new Map<string, Component>();
  for (const c of components) {
    componentMap.set(c.id, c);
  }

  const files: NestedSVGFile[] = [];

  for (const sheet of result.sheets) {
    const [bedW, bedH] = sheet.dimensions;
    const layers = createEmptyLayerBuckets<string>();
    const labels: string[] = [];

    for (const placement of sheet.placements) {
      const component = componentMap.get(placement.part.instanceId);
      if (!component) continue;

      const compLayers = generateComponentSVG(
        component,
        placement.x,
        placement.y,
        opts,
        placement.part.rotated
      );

      for (const layer of CNC_LAYER_ORDER) {
        layers[layer].push(...compLayers[layer]);
      }

      if (opts.includeLabels) {
        const suffix = placement.part.rotated ? ' (R)' : '';
        labels.push(
          `<text x="${placement.x + placement.part.width / 2}" y="${placement.y + placement.part.height / 2}" ` +
            `text-anchor="middle" dominant-baseline="middle" ` +
            `font-size="10" fill="#666">${placement.part.label}${suffix}</text>`
        );
      }
    }

    const svgContent = buildSVGDocument(
      bedW,
      bedH,
      layers,
      labels,
      opts,
      `Cabineato Nested Export - Sheet ${sheet.index + 1} (${sheet.materialThickness}mm)`
    );

    const thicknessStr = sheet.materialThickness.toString().replace('.', '_');
    files.push({
      filename: `sheet_${sheet.index + 1}_${thicknessStr}mm.svg`,
      content: svgContent,
    });
  }

  return files;
}
