/**
 * Stretcher Rail Generators
 *
 * Extracted from carcass.ts to eliminate duplication between front & back stretchers.
 */

import type { AssemblyConfig, Component, HoleFeature } from '../types';
import { ASSEMBLY_PREDRILL_DEFAULTS } from '../types/constants';
import { sidePanelX } from './predrills';

interface StretcherSpec {
  enabled: boolean;
  top: boolean;
  bottom: boolean;
  height: number;
}

function generateStretcherPair(
  config: AssemblyConfig,
  spec: StretcherSpec,
  placement: 'front' | 'back'
): Component[] {
  if (!spec.enabled) return [];

  const { globalBounds, material, features } = config;
  const thickness = material.thickness;
  const stretcherWidth = globalBounds.w - 2 * thickness;
  const stretcherHeight = spec.height;
  const posZ = placement === 'front' ? 0 : globalBounds.d - thickness;
  const toeKickHeight = features.toeKick.enabled ? features.toeKick.height : 0;

  const role = placement === 'front' ? 'front_stretcher' : 'back_stretcher';
  const idPrefix = placement === 'front' ? 'front_stretcher' : 'back_stretcher';
  const labelPrefix = placement === 'front' ? 'Front Stretcher' : 'Back Stretcher';

  const components: Component[] = [];

  if (spec.top) {
    components.push({
      id: `${idPrefix}_top`,
      label: `${labelPrefix} (Top)`,
      role,
      dimensions: [stretcherWidth, stretcherHeight, thickness],
      position: [thickness, globalBounds.h - thickness - stretcherHeight, posZ],
      rotation: [0, 0, 0],
      features: [],
      layer: 'OUTSIDE_CUT',
      materialThickness: thickness,
    });
  }

  if (spec.bottom) {
    components.push({
      id: `${idPrefix}_bottom`,
      label: `${labelPrefix} (Bottom)`,
      role,
      dimensions: [stretcherWidth, stretcherHeight, thickness],
      position: [thickness, toeKickHeight + thickness, posZ],
      rotation: [0, 0, 0],
      features: [],
      layer: 'OUTSIDE_CUT',
      materialThickness: thickness,
    });
  }

  return components;
}

/** Generate back stretcher rail components */
export function generateBackStretchers(config: AssemblyConfig): Component[] {
  return generateStretcherPair(config, config.features.backStretchers, 'back');
}

/** Generate front stretcher rail components */
export function generateFrontStretchers(config: AssemblyConfig): Component[] {
  return generateStretcherPair(config, config.features.frontStretchers, 'front');
}

/**
 * Generate pilot holes through a side panel for screwing into stretcher ends.
 * Properly mirrors X coordinate for left vs. right side panels.
 */
export function generateStretcherAttachmentHoles(
  config: AssemblyConfig,
  side: 'left' | 'right' = 'left'
): HoleFeature[] {
  const { globalBounds, material, features } = config;
  const { h, d } = globalBounds;
  const thickness = material.thickness;
  const toeKickHeight = features.toeKick.enabled ? features.toeKick.height : 0;
  const pilotDiameter = ASSEMBLY_PREDRILL_DEFAULTS.PILOT_DIAMETER;

  const holes: HoleFeature[] = [];

  if (features.frontStretchers.enabled) {
    const sh = features.frontStretchers.height;
    const frontX = sidePanelX(thickness / 2, d, side);

    if (features.frontStretchers.top) {
      holes.push({
        type: 'hole',
        diameter: pilotDiameter,
        depth: 0,
        pos: [frontX, h - thickness - sh / 2],
        purpose: 'assembly',
      });
    }
    if (features.frontStretchers.bottom) {
      holes.push({
        type: 'hole',
        diameter: pilotDiameter,
        depth: 0,
        pos: [frontX, toeKickHeight + thickness + sh / 2],
        purpose: 'assembly',
      });
    }
  }

  if (features.backStretchers.enabled) {
    const sh = features.backStretchers.height;
    const backX = sidePanelX(d - thickness / 2, d, side);

    if (features.backStretchers.top) {
      holes.push({
        type: 'hole',
        diameter: pilotDiameter,
        depth: 0,
        pos: [backX, h - thickness - sh / 2],
        purpose: 'assembly',
      });
    }
    if (features.backStretchers.bottom) {
      holes.push({
        type: 'hole',
        diameter: pilotDiameter,
        depth: 0,
        pos: [backX, toeKickHeight + thickness + sh / 2],
        purpose: 'assembly',
      });
    }
  }

  return holes;
}
