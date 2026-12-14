/**
 * Nested DXF Export
 *
 * Generates one DXF per sheet, with parts positioned (and rotated when nested
 * with rotation) at their exact sheet coordinates. Preserves all CNC layers.
 */

import makerjs from 'makerjs';
import type { NestingResult } from '../nesting';
import type { CNCLayer, Component } from '../types';
import { CNC_LAYER_ORDER } from '../geometry/layers';
import {
  placeComponentInDXFLayers,
  assembleDXFRootModel,
  type DXFExportOptions,
} from './dxf';

const DEFAULT_NESTED_DXF_OPTIONS: DXFExportOptions = {
  includeDogbones: true,
  bitDiameter: 6.35,
  units: 'mm',
  margin: 10,
};

export interface NestedDXFFile {
  filename: string;
  content: string;
}

/**
 * Generate one layered DXF file per nested sheet.
 */
export function generateNestedDXFs(
  result: NestingResult,
  components: Component[],
  options: Partial<DXFExportOptions> = {}
): NestedDXFFile[] {
  const opts = { ...DEFAULT_NESTED_DXF_OPTIONS, ...options };

  const componentMap = new Map<string, Component>();
  for (const c of components) {
    componentMap.set(c.id, c);
  }

  const files: NestedDXFFile[] = [];

  for (const sheet of result.sheets) {
    const targetLayers = {} as Record<CNCLayer, makerjs.IModel>;
    for (const layer of CNC_LAYER_ORDER) {
      targetLayers[layer] = { models: {} };
    }

    for (const placement of sheet.placements) {
      const component = componentMap.get(placement.part.instanceId);
      if (!component) continue;

      placeComponentInDXFLayers(
        component,
        placement.x,
        placement.y,
        opts,
        targetLayers,
        placement.part.rotated
      );
    }

    const model = assembleDXFRootModel(targetLayers, opts.units);
    const dxfContent = makerjs.exporter.toDXF(model);

    const thicknessStr = sheet.materialThickness.toString().replace('.', '_');
    files.push({
      filename: `sheet_${sheet.index + 1}_${thicknessStr}mm.dxf`,
      content: dxfContent,
    });
  }

  return files;
}
