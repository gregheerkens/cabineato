/**
 * Geometry Engine
 *
 * Re-exports all geometry generation functions.
 */

// Main assembly builder
export {
  buildAssembly,
  validateConfig,
  recalculateAssembly,
  getAssemblySummary,
  getLayerFeatureCounts,
  type ValidationResult,
} from './assembly';

// Carcass generation
export {
  generateCarcass,
  generateLeftSidePanel,
  generateRightSidePanel,
  generateTopPanel,
  generateBottomPanel,
  calculateInteriorBounds,
  validateCarcassConfig,
} from './carcass';

// Back panel generation
export {
  generateBackPanel,
  generateAppliedBackPanel,
  generateInsetBackPanel,
  generateBackPanelDado,
  generateHorizontalBackPanelDado,
  requiresDados,
  validateBackPanelConfig,
} from './backPanel';

// Shelf generation
export {
  generateShelves,
  generateSidePanelShelfHoles,
  generateHoleColumn,
  countShelfPinHoles,
  validateShelfConfig,
} from './shelves';

// Drawer generation
export {
  generateDrawers,
  generateDrawer,
  generateDrawerFront,
  generateDrawerSides,
  generateDrawerBack,
  generateDrawerBottom,
  calculateDrawerDimensions,
  validateDrawerConfig,
  type DrawerBoxDimensions,
} from './drawers';

// Door generation
export {
  generateDoors,
  generateDoorSlab,
  generateDoorHingeHoles,
  generateDoorUndercut,
  generateSidePanelHingePlateHoles,
  calculateDoorDimensions,
  validateDoorConfig,
} from './doors';

// Stretcher generation
export {
  generateBackStretchers,
  generateFrontStretchers,
  generateStretcherAttachmentHoles,
} from './stretchers';

// Pre-drill & registration mark generation
export {
  generateAssemblyPredrillsForEdge,
  generateSidePanelAssemblyPredrills,
  generateSlidePredrillsForDrawer,
  generateSidePanelSlidePredrills,
  generatePocketHoleMarks,
  calculateDrawerBottomPositions,
  sidePanelX,
} from './predrills';

// Dogbone fillets
export {
  calculateDogboneCenter,
  isInternalCorner,
  generateRectangleDogbones,
  generateNotchDogbones,
  applyDogbonesToPath,
  type DogboneDirection,
  type DogboneFillet,
} from './dogbone';

// Layer utilities
export {
  LAYER_CONFIGS,
  CNC_LAYER_ORDER,
  getLayerForHole,
  getLayerConfig,
  getAllLayerNames,
  isValidLayerName,
  type LayerConfig,
} from './layers';
