/**
 * Carcass Geometry Generator
 *
 * Generates the main carcass components:
 * - Left and right side panels (full height, mirrored inside-face-up for CNC)
 * - Top and bottom panels (with width deduction for butt joints)
 * - Toe kick notches on side panels and optional toe kick front panel
 * - Rebate (rabbet) joint slots when configured
 */

import type {
  AssemblyConfig,
  Component,
  Feature,
  NotchFeature,
  SlotFeature,
} from '../types';
import {
  generateSidePanelAssemblyPredrills,
  generateSidePanelSlidePredrills,
  generatePocketHoleMarks,
} from './predrills';
import { generateStretcherAttachmentHoles } from './stretchers';

// Re-export extracted modules for backwards compatibility
export {
  generateAssemblyPredrillsForEdge,
  generateSidePanelAssemblyPredrills,
  generateSlidePredrillsForDrawer,
  generateSidePanelSlidePredrills,
  generatePocketHoleMarks,
  sidePanelX,
} from './predrills';
export {
  generateBackStretchers,
  generateFrontStretchers,
  generateStretcherAttachmentHoles,
} from './stretchers';

/**
 * Generate rabbet slots on a side panel for rebate joints.
 */
export function generateSidePanelRabbets(
  config: AssemblyConfig,
  panelHeight: number,
  panelDepth: number
): SlotFeature[] {
  if (config.features.carcassJoint.type !== 'rebate') {
    return [];
  }

  const thickness = config.material.thickness;
  const rabbetDepth = thickness / 2;
  const toeKickHeight = config.features.toeKick.enabled ? config.features.toeKick.height : 0;

  const topRabbetY = panelHeight - thickness / 2;
  const bottomRabbetY = toeKickHeight + thickness / 2;

  return [
    {
      type: 'slot',
      width: thickness,
      depth: rabbetDepth,
      path: [
        [0, topRabbetY],
        [panelDepth, topRabbetY],
      ],
      purpose: 'carcass_joint',
    },
    {
      type: 'slot',
      width: thickness,
      depth: rabbetDepth,
      path: [
        [0, bottomRabbetY],
        [panelDepth, bottomRabbetY],
      ],
      purpose: 'carcass_joint',
    },
  ];
}

/**
 * Shared side panel builder (left or right).
 */
function generateSidePanel(config: AssemblyConfig, side: 'left' | 'right'): Component {
  const { globalBounds, material, features } = config;
  const { w, h, d } = globalBounds;
  const thickness = material.thickness;

  const panelHeight = h;
  const panelDepth = d;
  const panelFeatures: Feature[] = [];

  if (features.toeKick.enabled) {
    const notch: NotchFeature =
      side === 'left'
        ? {
            type: 'notch',
            width: features.toeKick.depth,
            height: features.toeKick.height,
            pos: [0, 0],
            corner: 'bottom-left',
          }
        : {
            type: 'notch',
            width: features.toeKick.depth,
            height: features.toeKick.height,
            pos: [panelDepth - features.toeKick.depth, 0],
            corner: 'bottom-right',
          };
    panelFeatures.push(notch);
  }

  panelFeatures.push(
    ...generateSidePanelRabbets(config, panelHeight, panelDepth),
    ...generatePocketHoleMarks(config, panelHeight, panelDepth),
    ...generateSidePanelAssemblyPredrills(config, panelHeight, panelDepth),
    ...generateSidePanelSlidePredrills(config, panelDepth, side),
    ...generateStretcherAttachmentHoles(config, side)
  );

  const isLeft = side === 'left';
  return {
    id: isLeft ? 'side_panel_left' : 'side_panel_right',
    label: isLeft ? 'Left Side Panel' : 'Right Side Panel',
    role: isLeft ? 'side_panel_left' : 'side_panel_right',
    dimensions: [thickness, panelHeight, panelDepth],
    position: [isLeft ? 0 : w - thickness, 0, 0],
    rotation: [0, 0, 0],
    features: panelFeatures,
    layer: 'OUTSIDE_CUT',
    materialThickness: thickness,
  };
}

/** Generate the left side panel */
export function generateLeftSidePanel(config: AssemblyConfig): Component {
  return generateSidePanel(config, 'left');
}

/** Generate the right side panel */
export function generateRightSidePanel(config: AssemblyConfig): Component {
  return generateSidePanel(config, 'right');
}

/**
 * Generate the top panel.
 * Width is deducted for butt joint: GlobalWidth - (2 * MaterialThickness)
 */
export function generateTopPanel(config: AssemblyConfig): Component {
  const { globalBounds, material } = config;
  const { w, h, d } = globalBounds;
  const thickness = material.thickness;

  return {
    id: 'top_panel',
    label: 'Top Panel',
    role: 'top_panel',
    dimensions: [w - 2 * thickness, thickness, d],
    position: [thickness, h - thickness, 0],
    rotation: [0, 0, 0],
    features: [],
    layer: 'OUTSIDE_CUT',
    materialThickness: thickness,
  };
}

/**
 * Generate the bottom panel.
 * Width is deducted for butt joint: GlobalWidth - (2 * MaterialThickness)
 * If toe kick is enabled, the bottom panel sits above the toe kick height.
 */
export function generateBottomPanel(config: AssemblyConfig): Component {
  const { globalBounds, material, features } = config;
  const { w, d } = globalBounds;
  const thickness = material.thickness;
  const posY = features.toeKick.enabled ? features.toeKick.height : 0;

  return {
    id: 'bottom_panel',
    label: 'Bottom Panel',
    role: 'bottom_panel',
    dimensions: [w - 2 * thickness, thickness, d],
    position: [thickness, posY, 0],
    rotation: [0, 0, 0],
    features: [],
    layer: 'OUTSIDE_CUT',
    materialThickness: thickness,
  };
}

/**
 * Generate the toe kick front panel.
 */
export function generateToeKickPanel(config: AssemblyConfig): Component | null {
  const { globalBounds, material, features } = config;
  if (!features.toeKick.enabled || !features.toeKick.generatePanel) return null;

  const thickness = material.thickness;
  return {
    id: 'toe_kick_panel',
    label: 'Toe Kick Panel',
    role: 'toe_kick_panel',
    dimensions: [globalBounds.w - 2 * thickness, features.toeKick.height, thickness],
    position: [thickness, 0, features.toeKick.depth - thickness],
    rotation: [0, 0, 0],
    features: [],
    layer: 'OUTSIDE_CUT',
    materialThickness: thickness,
  };
}

/**
 * Calculate usable interior bounds of the carcass.
 */
export function calculateInteriorBounds(config: AssemblyConfig): {
  w: number;
  h: number;
  d: number;
} {
  const { globalBounds, material, features } = config;
  const thickness = material.thickness;
  const toeKickHeight = features.toeKick.enabled ? features.toeKick.height : 0;

  return {
    w: globalBounds.w - 2 * thickness,
    h: globalBounds.h - 2 * thickness - toeKickHeight,
    d: globalBounds.d,
  };
}

/**
 * Generate all four main carcass panels.
 */
export function generateCarcass(config: AssemblyConfig): Component[] {
  return [
    generateLeftSidePanel(config),
    generateRightSidePanel(config),
    generateTopPanel(config),
    generateBottomPanel(config),
  ];
}

/**
 * Validate carcass configuration.
 */
export function validateCarcassConfig(config: AssemblyConfig): string[] {
  const errors: string[] = [];
  const { globalBounds, material, features } = config;
  const thickness = material.thickness;

  const interiorWidth = globalBounds.w - 2 * thickness;
  if (interiorWidth <= 0) {
    errors.push(
      `Interior width would be ${interiorWidth}mm. ` +
        `Material thickness (${thickness}mm x 2 = ${thickness * 2}mm) ` +
        `exceeds cabinet width (${globalBounds.w}mm).`
    );
  }

  const toeKickHeight = features.toeKick.enabled ? features.toeKick.height : 0;
  const interiorHeight = globalBounds.h - 2 * thickness - toeKickHeight;
  if (interiorHeight <= 0) {
    errors.push(
      `Interior height would be ${interiorHeight}mm. ` +
        `Combined thickness of top (${thickness}mm), bottom (${thickness}mm), ` +
        `and toe kick (${toeKickHeight}mm) exceeds cabinet height (${globalBounds.h}mm).`
    );
  }

  if (globalBounds.w < 100) {
    errors.push(`Cabinet width (${globalBounds.w}mm) is below minimum of 100mm.`);
  }
  if (globalBounds.h < 100) {
    errors.push(`Cabinet height (${globalBounds.h}mm) is below minimum of 100mm.`);
  }
  if (globalBounds.d < 100) {
    errors.push(`Cabinet depth (${globalBounds.d}mm) is below minimum of 100mm.`);
  }

  if (thickness <= 0) {
    errors.push(`Material thickness must be positive, got ${thickness}mm.`);
  }
  if (thickness > 50) {
    errors.push(`Material thickness (${thickness}mm) exceeds maximum of 50mm.`);
  }

  return errors;
}
