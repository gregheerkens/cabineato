/**
 * Door Geometry Generator
 *
 * Generates slab door components with euro hinge boring,
 * undercut finger pull grooves, and hinge mounting plate
 * pre-drills on side panels.
 *
 * Per CODE_ETHOS: pure function (AssemblyConfig) => Component[]
 */

import type {
  AssemblyConfig,
  Component,
  HoleFeature,
  SlotFeature,
  Feature,
  DoorHanding,
  DoorHingeConfig,
  DoorUndercutConfig,
} from '../types';
import { calculateInteriorBounds } from './carcass';
import { sidePanelX } from './predrills';
import { EURO_HINGE_DEFAULTS, DOOR_DEFAULTS } from '../types/constants';

/**
 * Calculate door panel dimensions
 *
 * @param config - Assembly configuration
 * @param doorIndex - 0-based door index (0 = left/single, 1 = right)
 * @param totalDoors - Total number of doors (1 or 2)
 * @returns { width, height } of the door panel
 */
export function calculateDoorDimensions(
  config: AssemblyConfig,
  doorIndex: number,
  totalDoors: number
): { width: number; height: number } {
  const interior = calculateInteriorBounds(config);
  const overlay = config.features.doors.overlayAmount;

  const doorHeight = interior.h + 2 * overlay;

  if (totalDoors === 1) {
    const doorWidth = interior.w + 2 * overlay;
    return { width: doorWidth, height: doorHeight };
  }

  // Pair: each door covers half the opening minus the center gap
  const doorWidth = (interior.w - DOOR_DEFAULTS.DOOR_GAP) / 2 + overlay;
  return { width: doorWidth, height: doorHeight };
}

/**
 * Determine hinge side for a given door
 */
function getHingeSide(
  config: AssemblyConfig,
  doorIndex: number,
  totalDoors: number
): DoorHanding {
  if (totalDoors === 1) {
    return config.features.doors.handing;
  }
  // Pair: left door (0) hinges left, right door (1) hinges right
  return doorIndex === 0 ? 'left' : 'right';
}

/**
 * Generate euro hinge cup boring holes for a door panel
 *
 * Holes are positioned on the hinge edge of the door.
 * X: SIDE_OFFSET from hinge edge
 * Y: edgeOffset from top/bottom edges, with optional midpoint for 3 hinges
 */
export function generateDoorHingeHoles(
  doorWidth: number,
  doorHeight: number,
  hingeConfig: DoorHingeConfig,
  handing: DoorHanding
): HoleFeature[] {
  const holes: HoleFeature[] = [];

  // X position: SIDE_OFFSET from the hinge edge.
  // The flat file shows the INSIDE face, so left/right are mirrored vs. installed view.
  // Left-hinge (hinge on left when viewed from outside) → hinge cups on RIGHT of flat file.
  const xPos = handing === 'left'
    ? doorWidth - EURO_HINGE_DEFAULTS.SIDE_OFFSET
    : EURO_HINGE_DEFAULTS.SIDE_OFFSET;

  // Y positions: from top and bottom edges
  const yPositions: number[] = [
    hingeConfig.edgeOffset,                    // bottom hinge
    doorHeight - hingeConfig.edgeOffset,       // top hinge
  ];

  // Add center hinge if count is 3
  if (hingeConfig.count >= 3) {
    yPositions.push(doorHeight / 2);
  }

  for (const yPos of yPositions) {
    holes.push({
      type: 'hole',
      diameter: hingeConfig.cupDiameter,
      depth: hingeConfig.cupDepth,
      pos: [xPos, yPos],
      purpose: 'hinge',
    });
  }

  return holes;
}

/**
 * Generate undercut finger pull cutaway for a door panel
 *
 * Creates a rectangular pocket on an outer edge or corner of the door.
 *
 * - length: extent along the edge (default ~152mm / 6")
 * - width: how far inward from the edge (default ~51mm / 2")
 * - depth: pocket depth into back face (default ~half mat thickness)
 *
 * Edge-centered variants: centered on the given edge.
 * Corner variants: flush with the hinge-opposite corner.
 */
export function generateDoorUndercut(
  doorWidth: number,
  doorHeight: number,
  undercutConfig: DoorUndercutConfig,
  handing: DoorHanding
): SlotFeature[] {
  if (!undercutConfig.enabled) return [];

  const pullLength = undercutConfig.length;
  const pullWidth = undercutConfig.width;
  const edge = undercutConfig.edge;

  // Hinge-opposite X helpers.
  // Flat file shows inside face — left-hinge (outside) → hinge side is RIGHT in flat file,
  // so hinge-opposite is the LEFT (x=0) side.
  const oppositeEdgeX = handing === 'left' ? 0 : doorWidth;
  const inwardSign = handing === 'left' ? 1 : -1;

  let path: [number, number][];

  switch (edge) {
    case 'top': {
      const cx = doorWidth / 2;
      const halfLen = pullLength / 2;
      const yPos = doorHeight - pullWidth / 2;
      path = [[cx - halfLen, yPos], [cx + halfLen, yPos]];
      break;
    }
    case 'bottom': {
      const cx = doorWidth / 2;
      const halfLen = pullLength / 2;
      const yPos = pullWidth / 2;
      path = [[cx - halfLen, yPos], [cx + halfLen, yPos]];
      break;
    }
    case 'hinge_opposite': {
      const cy = doorHeight / 2;
      const halfLen = pullLength / 2;
      const xPos = oppositeEdgeX + inwardSign * (pullWidth / 2);
      path = [[xPos, cy - halfLen], [xPos, cy + halfLen]];
      break;
    }
    case 'top_corner_vertical': {
      // Vertical cutaway at top of the hinge-opposite edge
      const xPos = oppositeEdgeX + inwardSign * (pullWidth / 2);
      path = [[xPos, doorHeight - pullLength], [xPos, doorHeight]];
      break;
    }
    case 'top_corner_horizontal': {
      // Horizontal cutaway at the hinge-opposite end of the top edge
      const yPos = doorHeight - pullWidth / 2;
      const startX = oppositeEdgeX;
      const endX = oppositeEdgeX + inwardSign * pullLength;
      path = [[startX, yPos], [endX, yPos]];
      break;
    }
    case 'bottom_corner_vertical': {
      // Vertical cutaway at bottom of the hinge-opposite edge
      const xPos = oppositeEdgeX + inwardSign * (pullWidth / 2);
      path = [[xPos, 0], [xPos, pullLength]];
      break;
    }
    case 'bottom_corner_horizontal': {
      // Horizontal cutaway at the hinge-opposite end of the bottom edge
      const yPos = pullWidth / 2;
      const startX = oppositeEdgeX;
      const endX = oppositeEdgeX + inwardSign * pullLength;
      path = [[startX, yPos], [endX, yPos]];
      break;
    }
  }

  return [{
    type: 'slot',
    width: pullWidth,
    depth: undercutConfig.depth,
    path,
    purpose: 'door_pull',
  }];
}

/**
 * Generate a single door slab component
 */
export function generateDoorSlab(
  config: AssemblyConfig,
  doorIndex: number,
  totalDoors: number
): Component {
  const { width: doorWidth, height: doorHeight } = calculateDoorDimensions(
    config,
    doorIndex,
    totalDoors
  );
  const thickness = config.material.thickness;
  const overlay = config.features.doors.overlayAmount;
  const interior = calculateInteriorBounds(config);
  const handing = getHingeSide(config, doorIndex, totalDoors);

  // Generate features
  const features: Feature[] = [];

  // Hinge cup holes
  const hingeHoles = generateDoorHingeHoles(
    doorWidth,
    doorHeight,
    config.features.doors.hinges,
    handing
  );
  features.push(...hingeHoles);

  // Undercut groove
  const undercutSlots = generateDoorUndercut(
    doorWidth,
    doorHeight,
    config.features.doors.undercut,
    handing
  );
  features.push(...undercutSlots);

  // Position: door sits at Z=0 (front face of cabinet)
  // X: starts at -overlay from left side panel inner face
  const toeKickHeight = config.features.toeKick.enabled ? config.features.toeKick.height : 0;
  const baseX = config.material.thickness - overlay;
  const baseY = toeKickHeight + config.material.thickness - overlay;

  let posX: number;
  if (totalDoors === 1) {
    posX = baseX;
  } else if (doorIndex === 0) {
    // Left door of a pair
    posX = baseX;
  } else {
    // Right door of a pair: after left door + gap
    const leftDoorWidth = (interior.w - DOOR_DEFAULTS.DOOR_GAP) / 2 + overlay;
    posX = baseX + leftDoorWidth + DOOR_DEFAULTS.DOOR_GAP;
  }

  const label = totalDoors === 1
    ? 'Door'
    : doorIndex === 0
      ? 'Door (Left)'
      : 'Door (Right)';

  return {
    id: `door_slab_${doorIndex}`,
    label,
    role: 'door_slab',
    dimensions: [doorWidth, doorHeight, thickness],
    position: [posX, baseY, -thickness],
    rotation: [0, 0, 0],
    features,
    layer: 'OUTSIDE_CUT',
    materialThickness: thickness,
  };
}

/**
 * Generate all door components
 *
 * Main entry point for door generation.
 * Pure function: (AssemblyConfig) => Component[]
 */
export function generateDoors(config: AssemblyConfig): Component[] {
  if (!config.features.doors.enabled) return [];

  const totalDoors = config.features.doors.count;
  const components: Component[] = [];

  for (let i = 0; i < totalDoors; i++) {
    components.push(generateDoorSlab(config, i, totalDoors));
  }

  return components;
}

/**
 * Generate hinge mounting plate pilot holes on a side panel
 *
 * Creates small pilot holes (3mm) on the inner face of side panels
 * where hinge mounting plates will be screwed.
 *
 * @param config - Assembly configuration
 * @param side - 'left' or 'right' side panel
 * @returns Array of hole features for the mounting plate
 */
export function generateSidePanelHingePlateHoles(
  config: AssemblyConfig,
  side: 'left' | 'right'
): HoleFeature[] {
  const doors = config.features.doors;
  if (!doors.enabled) return [];

  const totalDoors = doors.count;
  const handing = doors.handing;

  // Determine if this side panel needs hinge holes
  if (totalDoors === 1) {
    // Single door: only the hinge side gets plate holes
    if (handing === 'left' && side !== 'left') return [];
    if (handing === 'right' && side !== 'right') return [];
  }
  // Pair: both sides get plate holes

  const panelDepth = config.globalBounds.d;
  const hingeConfig = doors.hinges;

  // For door dimensions, determine which door index corresponds to this side
  const doorIndex = side === 'left' ? 0 : (totalDoors === 1 ? 0 : 1);
  const { height: doorHeight } = calculateDoorDimensions(config, doorIndex, totalDoors);

  const holes: HoleFeature[] = [];

  // X position: SIDE_OFFSET from front edge of side panel (mirrored for right side)
  const xPos = sidePanelX(EURO_HINGE_DEFAULTS.SIDE_OFFSET, panelDepth, side);

  // Y positions mirror the door hinge positions
  // Door Y is relative to door, which has overlay offset from cabinet interior
  const toeKickHeight = config.features.toeKick.enabled ? config.features.toeKick.height : 0;
  const overlay = doors.overlayAmount;
  const doorBaseY = toeKickHeight + config.material.thickness - overlay;

  const yPositions: number[] = [
    doorBaseY + hingeConfig.edgeOffset,
    doorBaseY + doorHeight - hingeConfig.edgeOffset,
  ];

  if (hingeConfig.count >= 3) {
    yPositions.push(doorBaseY + doorHeight / 2);
  }

  // Generate two holes per hinge position (plate has two screw holes)
  for (const yPos of yPositions) {
    // Top plate screw
    holes.push({
      type: 'hole',
      diameter: hingeConfig.plateHoleDiameter,
      depth: 0, // through drill
      pos: [xPos, yPos + EURO_HINGE_DEFAULTS.PLATE_SCREW_SPACING / 2],
      purpose: 'hinge',
    });

    // Bottom plate screw
    holes.push({
      type: 'hole',
      diameter: hingeConfig.plateHoleDiameter,
      depth: 0,
      pos: [xPos, yPos - EURO_HINGE_DEFAULTS.PLATE_SCREW_SPACING / 2],
      purpose: 'hinge',
    });
  }

  return holes;
}

/**
 * Validate door configuration
 *
 * @returns Array of error messages, empty if valid
 */
export function validateDoorConfig(config: AssemblyConfig): string[] {
  const errors: string[] = [];
  const doors = config.features.doors;

  if (!doors.enabled) return [];

  // Check mutual exclusion
  if (doors.enabled && config.features.drawers.enabled) {
    errors.push('Doors and drawers are mutually exclusive. Disable one to use the other.');
  }

  // Check door dimensions are reasonable
  const interior = calculateInteriorBounds(config);
  if (doors.count === 1) {
    const doorWidth = interior.w + 2 * doors.overlayAmount;
    if (doorWidth < 100) {
      errors.push(`Door width (${doorWidth.toFixed(1)}mm) is too small. Minimum is 100mm.`);
    }
  } else {
    const doorWidth = (interior.w - DOOR_DEFAULTS.DOOR_GAP) / 2 + doors.overlayAmount;
    if (doorWidth < 100) {
      errors.push(`Door width (${doorWidth.toFixed(1)}mm) is too small for a pair. Minimum is 100mm.`);
    }
  }

  // Check overlay doesn't exceed reasonable bounds
  if (doors.overlayAmount > config.material.thickness * 2) {
    errors.push(
      `Door overlay (${doors.overlayAmount}mm) exceeds twice the material thickness (${config.material.thickness * 2}mm).`
    );
  }

  return errors;
}
