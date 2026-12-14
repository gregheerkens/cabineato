/**
 * DXF Export Module
 *
 * Generates layered DXF files using Maker.js for CNC workflows (Vectric VCarve compatible).
 * Supports all CNC layers including countersinks, diameter-grouped drill layers,
 * properly centered vertical/horizontal slots, and rotated nested placements.
 */

import makerjs from 'makerjs';
import type {
  Assembly,
  Component,
  HoleFeature,
  CountersinkFeature,
  SlotFeature,
  NotchFeature,
  CNCLayer,
} from '../types';
import { CNC_LAYER_ORDER, getLayerForHole } from '../geometry/layers';
import { generateRectangleDogbones, generateNotchDogbones, DogboneFillet } from '../geometry/dogbone';
import { getFlatDimensions } from '../nesting/flatDimensions';
import { layoutComponents, downloadFile } from './utils';

export interface DXFExportOptions {
  /** Include dogbone fillets at internal corners */
  includeDogbones: boolean;
  /** Bit diameter for dogbone calculations */
  bitDiameter: number;
  /** Units for DXF (default: millimeters) */
  units: 'mm' | 'inch';
  /** Margin between nested parts */
  margin: number;
}

const DEFAULT_OPTIONS: DXFExportOptions = {
  includeDogbones: true,
  bitDiameter: 6.35,
  units: 'mm',
  margin: 10,
};

function createRectangle(width: number, height: number): makerjs.IModel {
  return new makerjs.models.Rectangle(width, height);
}

function createRectangleWithNotch(
  width: number,
  height: number,
  notch: NotchFeature
): makerjs.IModel {
  const nw = notch.width;
  const nh = notch.height;
  let points: makerjs.IPoint[];

  switch (notch.corner) {
    case 'bottom-left':
      points = [
        [nw, 0],
        [width, 0],
        [width, height],
        [0, height],
        [0, nh],
        [nw, nh],
      ];
      break;
    case 'bottom-right':
      points = [
        [0, 0],
        [width - nw, 0],
        [width - nw, nh],
        [width, nh],
        [width, height],
        [0, height],
      ];
      break;
    case 'top-left':
      points = [
        [0, 0],
        [width, 0],
        [width, height],
        [nw, height],
        [nw, height - nh],
        [0, height - nh],
      ];
      break;
    case 'top-right':
      points = [
        [0, 0],
        [width, 0],
        [width, height - nh],
        [width - nw, height - nh],
        [width - nw, height],
        [0, height],
      ];
      break;
    default:
      return createRectangle(width, height);
  }

  return new makerjs.models.ConnectTheDots(true, points);
}

function createCircleAt(radius: number, pos: [number, number]): makerjs.IModel {
  const circle = new makerjs.models.Ellipse(radius, radius);
  return makerjs.model.move(circle, pos);
}

function createHole(hole: HoleFeature): makerjs.IModel {
  return createCircleAt(hole.diameter / 2, hole.pos);
}

function createCountersink(cs: CountersinkFeature): makerjs.IModel {
  return createCircleAt(cs.countersinkDiameter / 2, cs.pos);
}

/**
 * Create a Maker.js model for a slot (works accurately for horizontal, vertical, and angled slots).
 */
function createSlot(slot: SlotFeature): makerjs.IModel | null {
  if (slot.path.length < 2) return null;

  const [p1, p2] = slot.path;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const length = Math.hypot(dx, dy);
  if (length === 0) return null;

  // Create rectangular pocket centered at origin, bake coordinates, rotate to path angle, then move to midpoint
  const slotModel = new makerjs.models.Rectangle(length, slot.width);
  makerjs.model.center(slotModel);
  makerjs.model.originate(slotModel);

  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  if (angle !== 0) {
    makerjs.model.rotate(slotModel, angle, [0, 0]);
  }

  const centerX = (p1[0] + p2[0]) / 2;
  const centerY = (p1[1] + p2[1]) / 2;
  makerjs.model.moveRelative(slotModel, [centerX, centerY]);

  return slotModel;
}

function createDogbones(dogbones: DogboneFillet[]): makerjs.IModel {
  const model: makerjs.IModel = { models: {} };
  dogbones.forEach((db, i) => {
    const circle = new makerjs.models.Ellipse(db.radius, db.radius);
    makerjs.model.move(circle, db.center);
    model.models![`dogbone_${i}`] = circle;
  });
  return model;
}

/**
 * Generate Maker.js models grouped by CNC layer for a single component.
 */
export function generateComponentModel(
  component: Component,
  options: DXFExportOptions
): Record<CNCLayer, makerjs.IModel> {
  const { width, height } = getFlatDimensions(component);

  const layerModels = {} as Record<CNCLayer, makerjs.IModel>;
  for (const layer of CNC_LAYER_ORDER) {
    layerModels[layer] = { models: {} };
  }

  const notchFeature = component.features.find(
    (f): f is NotchFeature => f.type === 'notch'
  );

  let outline: makerjs.IModel;
  if (notchFeature) {
    outline = createRectangleWithNotch(width, height, notchFeature);
    if (options.includeDogbones) {
      let notchX = 0;
      let notchY = 0;
      switch (notchFeature.corner) {
        case 'bottom-left':
          notchX = 0;
          notchY = 0;
          break;
        case 'bottom-right':
          notchX = width - notchFeature.width;
          notchY = 0;
          break;
        case 'top-left':
          notchX = 0;
          notchY = height - notchFeature.height;
          break;
        case 'top-right':
          notchX = width - notchFeature.width;
          notchY = height - notchFeature.height;
          break;
      }

      const dogbones = generateNotchDogbones(
        notchX,
        notchY,
        notchFeature.width,
        notchFeature.height,
        notchFeature.corner,
        options.bitDiameter
      );
      const dogboneModel = createDogbones(dogbones);
      outline = makerjs.model.combineUnion(outline, dogboneModel);
    }
  } else {
    outline = createRectangle(width, height);
  }

  layerModels.OUTSIDE_CUT.models!['outline'] = outline;

  let featureIndex = 0;
  for (const feature of component.features) {
    if (feature.type === 'hole') {
      const targetLayer = getLayerForHole(feature);
      layerModels[targetLayer].models![`hole_${featureIndex++}`] = createHole(feature);
    } else if (feature.type === 'countersink') {
      layerModels.COUNTERSINK.models![`cs_${featureIndex++}`] = createCountersink(feature);
    } else if (feature.type === 'slot') {
      const slotModel = createSlot(feature);
      if (slotModel) {
        layerModels.POCKET_DADO.models![`slot_${featureIndex++}`] = slotModel;
        if (options.includeDogbones && feature.path.length === 2) {
          const [p1, p2] = feature.path;
          const isHorizontal = Math.abs(p2[1] - p1[1]) < Math.abs(p2[0] - p1[0]);
          const halfWidth = feature.width / 2;
          const bx = isHorizontal ? Math.min(p1[0], p2[0]) : p1[0] - halfWidth;
          const by = isHorizontal ? p1[1] - halfWidth : Math.min(p1[1], p2[1]);
          const bw = isHorizontal ? Math.abs(p2[0] - p1[0]) : feature.width;
          const bh = isHorizontal ? feature.width : Math.abs(p2[1] - p1[1]);
          if (bw > 0 && bh > 0) {
            const dogbones = generateRectangleDogbones(bx, by, bw, bh, options.bitDiameter);
            layerModels.POCKET_DADO.models![`slot_dogbones_${featureIndex++}`] =
              createDogbones(dogbones);
          }
        }
      }
    }
  }

  return layerModels;
}

/**
 * Place a component's layer models into root layer containers, applying optional 90° rotation.
 */
export function placeComponentInDXFLayers(
  component: Component,
  x: number,
  y: number,
  options: DXFExportOptions,
  targetLayers: Record<CNCLayer, makerjs.IModel>,
  rotated: boolean = false
): void {
  const { height: origHeight } = getFlatDimensions(component);
  const compLayers = generateComponentModel(component, options);

  for (const layer of CNC_LAYER_ORDER) {
    const model = compLayers[layer];
    if (!model.models || Object.keys(model.models).length === 0) continue;

    if (rotated) {
      makerjs.model.rotate(model, 90, [0, 0]);
      makerjs.model.move(model, [x + origHeight, y]);
    } else {
      makerjs.model.move(model, [x, y]);
    }

    targetLayers[layer].models![component.id] = model;
  }
}

/**
 * Assemble root Maker.js model with only non-empty CNC layers.
 */
export function assembleDXFRootModel(
  targetLayers: Record<CNCLayer, makerjs.IModel>,
  units: 'mm' | 'inch'
): makerjs.IModel {
  const root: makerjs.IModel = {
    models: {},
    units: units === 'mm' ? makerjs.unitType.Millimeter : makerjs.unitType.Inch,
  };

  for (const layer of CNC_LAYER_ORDER) {
    const layerModel = targetLayers[layer];
    if (layerModel.models && Object.keys(layerModel.models).length > 0) {
      layerModel.layer = layer;
      root.models![layer] = layerModel;
    }
  }

  return root;
}

/**
 * Generate complete DXF model for an assembly.
 */
export function generateDXFModel(
  assembly: Assembly,
  options: Partial<DXFExportOptions> = {}
): makerjs.IModel {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const panels = assembly.components.filter((c) => c.layer === 'OUTSIDE_CUT');
  const { items } = layoutComponents(panels, opts.margin);

  const targetLayers = {} as Record<CNCLayer, makerjs.IModel>;
  for (const layer of CNC_LAYER_ORDER) {
    targetLayers[layer] = { models: {} };
  }

  for (const { component, x, y } of items) {
    placeComponentInDXFLayers(component, x, y, opts, targetLayers, false);
  }

  return assembleDXFRootModel(targetLayers, opts.units);
}

/**
 * Generate DXF string.
 */
export function generateDXF(
  assembly: Assembly,
  options: Partial<DXFExportOptions> = {}
): string {
  const model = generateDXFModel(assembly, options);
  return makerjs.exporter.toDXF(model);
}

/**
 * Generate DXF and trigger download.
 */
export function downloadDXF(
  assembly: Assembly,
  filename: string = 'cabinet.dxf',
  options: Partial<DXFExportOptions> = {}
): void {
  downloadFile(generateDXF(assembly, options), filename, 'application/dxf');
}
