/**
 * Pre-Drill & Registration Mark Generators
 *
 * Extracted from carcass.ts for Single Responsibility.
 * Generates:
 * - Side-panel X coordinate mirroring helper (left vs right handedness)
 * - Assembly pre-drill pilot holes & countersinks
 * - Drawer slide mounting pre-drills
 * - Pocket hole registration marks
 */

import type {
  AssemblyConfig,
  Feature,
  HoleFeature,
  CountersinkFeature,
  AssemblyPredrillConfig,
  SlidePredrillConfig,
} from '../types';
import {
  ASSEMBLY_PREDRILL_DEFAULTS,
  SLIDE_HARDWARE_DEFAULTS,
  DRAWER_DEFAULTS,
  POCKET_HOLE_DEFAULTS,
  calculateCountersinkDepth,
} from '../types/constants';

/**
 * Convert a distance measured from the cabinet FRONT edge into flat side-panel X coordinates.
 *
 * Both side panels are exported inside-face-up for CNC machining:
 * - Left side panel: front edge is at X = 0 (toe kick notch is bottom-left).
 * - Right side panel: front edge is at X = panelDepth (toe kick notch is bottom-right).
 */
export function sidePanelX(
  frontDistance: number,
  panelDepth: number,
  side: 'left' | 'right'
): number {
  return side === 'left' ? frontDistance : panelDepth - frontDistance;
}

/**
 * Calculate the Y positions of each drawer's bottom edge (shared by slides & runners).
 */
export function calculateDrawerBottomPositions(config: AssemblyConfig): number[] {
  const { globalBounds, material, features } = config;
  if (!features.drawers.enabled || features.drawers.count <= 0) {
    return [];
  }

  const thickness = material.thickness;
  const toeKickHeight = features.toeKick.enabled ? features.toeKick.height : 0;
  const drawerCount = features.drawers.count;
  const interiorHeight = globalBounds.h - 2 * thickness - toeKickHeight;

  const drawerGap = DRAWER_DEFAULTS.GAP;
  const totalGaps = drawerCount - 1;
  const heightForDrawers = interiorHeight - totalGaps * drawerGap;
  const drawerFrontHeight = heightForDrawers / drawerCount;

  const positions: number[] = [];
  for (let i = 0; i < drawerCount; i++) {
    positions.push(toeKickHeight + thickness + i * (drawerFrontHeight + drawerGap));
  }
  return positions;
}

/**
 * Generate assembly pre-drill holes (and optional countersinks) along a horizontal edge.
 */
export function generateAssemblyPredrillsForEdge(
  edgeLength: number,
  edgeY: number,
  config: AssemblyPredrillConfig
): Feature[] {
  if (!config.enabled) {
    return [];
  }

  const holes: Feature[] = [];
  const pilotDiameter = config.pilotDiameter ?? ASSEMBLY_PREDRILL_DEFAULTS.PILOT_DIAMETER;
  const countersinkDiameter =
    config.countersinkDiameter ?? ASSEMBLY_PREDRILL_DEFAULTS.COUNTERSINK_DIAMETER;
  const countersinkAngle =
    config.countersinkAngle ?? ASSEMBLY_PREDRILL_DEFAULTS.COUNTERSINK_ANGLE;
  const screwSpacing = config.screwSpacing ?? ASSEMBLY_PREDRILL_DEFAULTS.SCREW_SPACING;
  const edgeOffset = config.edgeDistance ?? ASSEMBLY_PREDRILL_DEFAULTS.EDGE_DISTANCE;

  const startPos = edgeOffset;
  const endPos = edgeLength - edgeOffset;
  const availableLength = endPos - startPos;
  if (availableLength <= 0) {
    return [];
  }

  const numIntervals = Math.max(1, Math.floor(availableLength / screwSpacing));
  const actualSpacing = availableLength / numIntervals;
  const countersinkDepth = calculateCountersinkDepth(countersinkDiameter, countersinkAngle);

  for (let i = 0; i <= numIntervals; i++) {
    const xPos = startPos + i * actualSpacing;

    const pilotHole: HoleFeature = {
      type: 'hole',
      pos: [xPos, edgeY],
      diameter: pilotDiameter,
      depth: 0,
      purpose: 'assembly',
    };
    holes.push(pilotHole);

    if (config.countersink) {
      const countersink: CountersinkFeature = {
        type: 'countersink',
        pos: [xPos, edgeY],
        pilotDiameter,
        countersinkDiameter,
        pilotDepth: 0,
        countersinkDepth,
        countersinkAngle,
        purpose: 'assembly',
      };
      holes.push(countersink);
    }
  }

  return holes;
}

/**
 * Generate assembly pre-drills along top and bottom edges of a side panel.
 */
export function generateSidePanelAssemblyPredrills(
  config: AssemblyConfig,
  panelHeight: number,
  panelDepth: number
): Feature[] {
  const predrills = config.predrills?.assembly;
  if (!predrills?.enabled) {
    return [];
  }

  const thickness = config.material.thickness;
  const toeKickHeight = config.features.toeKick.enabled ? config.features.toeKick.height : 0;

  const bottomEdgeY = toeKickHeight + thickness / 2;
  const topEdgeY = panelHeight - thickness / 2;

  return [
    ...generateAssemblyPredrillsForEdge(panelDepth, bottomEdgeY, predrills),
    ...generateAssemblyPredrillsForEdge(panelDepth, topEdgeY, predrills),
  ];
}

/**
 * Generate slide mounting holes for a single drawer on the specified side panel.
 */
export function generateSlidePredrillsForDrawer(
  drawerBottomY: number,
  panelDepth: number,
  config: SlidePredrillConfig,
  side: 'left' | 'right' = 'left'
): Feature[] {
  if (!config.enabled) {
    return [];
  }

  const holes: Feature[] = [];
  const diameter = config.holeDiameter ?? SLIDE_HARDWARE_DEFAULTS.HOLE_DIAMETER;
  const frontOffset = config.frontOffset ?? SLIDE_HARDWARE_DEFAULTS.FRONT_OFFSET;
  const holeSpacing = config.holeSpacing ?? SLIDE_HARDWARE_DEFAULTS.HOLE_SPACING;
  const holesPerSlide = config.holesPerSlide ?? SLIDE_HARDWARE_DEFAULTS.HOLES_PER_SLIDE;

  const slideY = drawerBottomY + (config.mountingHeight ?? 0);

  for (let i = 0; i < holesPerSlide; i++) {
    const frontDist = frontOffset + i * holeSpacing;
    if (frontDist > panelDepth - 20) break;

    const xPos = sidePanelX(frontDist, panelDepth, side);
    holes.push({
      type: 'hole',
      pos: [xPos, slideY],
      diameter,
      depth: 0,
      purpose: 'hardware',
    });
  }

  return holes;
}

/**
 * Generate all drawer slide pre-drills for a side panel.
 */
export function generateSidePanelSlidePredrills(
  config: AssemblyConfig,
  panelDepth: number,
  side: 'left' | 'right' = 'left'
): Feature[] {
  const slideConfig = config.predrills?.slides;
  if (!slideConfig?.enabled) {
    return [];
  }

  const drawerBottoms = calculateDrawerBottomPositions(config);
  const holes: Feature[] = [];

  for (const drawerBottomY of drawerBottoms) {
    holes.push(...generateSlidePredrillsForDrawer(drawerBottomY, panelDepth, slideConfig, side));
  }

  return holes;
}

/**
 * Generate pocket hole registration marks on a side panel.
 *
 * Y offset from the joint seam for a 15° pocket screw emerging halfway
 * through the mating panel: (thickness / 2) / tan(15°).
 */
export function generatePocketHoleMarks(
  config: AssemblyConfig,
  panelHeight: number,
  panelDepth: number
): HoleFeature[] {
  if (!config.features.carcassJoint.pocketHoleMarks) {
    return [];
  }

  const thickness = config.material.thickness;
  const toeKickHeight = config.features.toeKick.enabled ? config.features.toeKick.height : 0;

  const pocketOffset = (thickness / 2) / Math.tan((15 * Math.PI) / 180);
  const topMarkY = panelHeight - thickness - pocketOffset;
  const bottomMarkY = toeKickHeight + thickness + pocketOffset;

  const edgeDistance = ASSEMBLY_PREDRILL_DEFAULTS.EDGE_DISTANCE;
  const screwSpacing = ASSEMBLY_PREDRILL_DEFAULTS.SCREW_SPACING;
  const markDiameter = POCKET_HOLE_DEFAULTS.MARK_DIAMETER;

  const startX = edgeDistance;
  const endX = panelDepth - edgeDistance;
  const availableLength = endX - startX;
  if (availableLength <= 0) return [];

  const numIntervals = Math.max(1, Math.floor(availableLength / screwSpacing));
  const actualSpacing = availableLength / numIntervals;

  const holes: HoleFeature[] = [];
  for (let i = 0; i <= numIntervals; i++) {
    const xPos = startX + i * actualSpacing;
    holes.push(
      {
        type: 'hole',
        pos: [xPos, topMarkY],
        diameter: markDiameter,
        depth: 0,
        purpose: 'assembly',
      },
      {
        type: 'hole',
        pos: [xPos, bottomMarkY],
        diameter: markDiameter,
        depth: 0,
        purpose: 'assembly',
      }
    );
  }

  return holes;
}
