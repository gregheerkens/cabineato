/**
 * Cabineato Constants
 *
 * All magic numbers are defined here per CODE_ETHOS.
 * These values come from industry standards and the AdditionalContext document.
 */

import type {
  AssemblyConfig,
  CNCLayer,
  ComponentRole,
  MaterialConfig,
  SecondaryMaterialConfig,
  MachiningConfig,
  BackPanelConfig,
  ShelfConfig,
  AdjustableShelfConfig,
  FixedShelfConfig,
  ShelfRunnerConfig,
  DrawerConfig,
  DrawerPullConfig,
  DoorConfig,
  DoorHingeConfig,
  DoorUndercutConfig,
  FrontStretcherConfig,
  ToeKickConfig,
  CarcassJointConfig,
  BackStretcherConfig,
  AssemblyPredrillConfig,
  SlidePredrillConfig,
} from './assembly';

export const APP_VERSION = '0.2.0';

// ============================================================================
// System 32 Constants (European Cabinet Standard)
// ============================================================================

/**
 * System 32 defines the standard spacing for shelf pin holes.
 * This system allows for adjustable shelving with consistent hardware.
 */
export const SYSTEM_32 = {
  /** Hole diameter for shelf pins in mm */
  HOLE_DIAMETER: 5,
  /** Vertical spacing between holes in mm */
  HOLE_SPACING: 32,
  /** Horizontal setback from front edge in mm */
  FRONT_SETBACK: 37,
  /** Horizontal setback from rear edge in mm */
  REAR_SETBACK: 37,
  /** Minimum distance from top/bottom to first hole in mm */
  VERTICAL_MARGIN: 50,
  /**
   * Peg socket bore diameter on shelves in mm.
   * 8mm gives 1.5mm clearance around a 5mm pin — generous enough that
   * the shelf drops in without fussy alignment.
   */
  PEG_SOCKET_DIAMETER: 8,
  /** Peg socket bore depth on shelves in mm. */
  PEG_SOCKET_DEPTH: 6,
} as const;

// ============================================================================
// CNC Layer Names
// ============================================================================

/**
 * Layer names for CNC export.
 * These follow the naming convention expected by Vectric and similar CAM software.
 */
export const CNC_LAYERS: Record<CNCLayer, string> = {
  OUTSIDE_CUT: 'OUTSIDE_CUT',
  DRILL_3MM: 'DRILL_3MM',
  DRILL_4MM: 'DRILL_4MM',
  DRILL_5MM: 'DRILL_5MM',
  DRILL_8MM: 'DRILL_8MM',
  DRILL_35MM: 'DRILL_35MM',
  COUNTERSINK: 'COUNTERSINK',
  POCKET_DADO: 'POCKET_DADO',
} as const;

// ============================================================================
// Common Material Thicknesses
// ============================================================================

/** Common material thicknesses in mm with imperial equivalents */
export const MATERIAL_THICKNESSES = {
  /** 3/4" plywood/MDF */
  STANDARD_18MM: 18,
  /** Actual 3/4" plywood */
  PLYWOOD_19MM: 19.05,
  /** 1/2" material */
  HALF_INCH: 12.7,
  /** 1/4" material (common for backs/drawer bottoms) */
  QUARTER_INCH: 6.35,
  /** 3mm hardboard */
  HARDBOARD_3MM: 3,
  /** 6mm MDF (backs) */
  MDF_6MM: 6,
} as const;

// ============================================================================
// Router Bit Diameters
// ============================================================================

/** Common router bit diameters in mm */
export const BIT_DIAMETERS = {
  /** 1/4" bit */
  QUARTER_INCH: 6.35,
  /** 3/8" bit */
  THREE_EIGHTH: 9.525,
  /** 1/2" bit */
  HALF_INCH: 12.7,
  /** 6mm bit */
  MM_6: 6,
  /** 8mm bit */
  MM_8: 8,
} as const;

// ============================================================================
// Drawer Constants
// ============================================================================

export const DRAWER_DEFAULTS = {
  /** Standard ball-bearing slide clearance per side in mm */
  SLIDE_CLEARANCE: 12.7,
  /** Full overlay amount in mm */
  FULL_OVERLAY: 19,
  /** Half overlay amount in mm */
  HALF_OVERLAY: 9.5,
  /** Minimum drawer height in mm */
  MIN_HEIGHT: 50,
  /** Vertical gap between adjacent drawer fronts in mm */
  GAP: 3,
  /** Vertical clearance between drawer box and front height in mm */
  BOX_HEIGHT_CLEARANCE: 25,
  /** Dado depth for drawer bottom in mm */
  BOTTOM_DADO_DEPTH: 6,
  /** Distance from bottom edge to drawer bottom dado in mm */
  BOTTOM_DADO_OFFSET: 12,
  /** Minimum drawer box exterior width in mm */
  MIN_BOX_WIDTH: 100,
} as const;

// ============================================================================
// Drawer Pull Constants
// ============================================================================

export const DRAWER_PULL_DEFAULTS = {
  /** Common drawer pull hole spacings (center to center) in mm */
  SPACING_64MM: 64,    // 2.5"
  SPACING_96MM: 96,    // 3.75"
  SPACING_128MM: 128,  // 5"
  SPACING_160MM: 160,  // 6.3"
  /** Standard pull hole diameter in mm */
  HOLE_DIAMETER: 5,
  /** Distance from top of drawer front to pull center in mm */
  VERTICAL_OFFSET: 32,
} as const;

// ============================================================================
// Assembly Pre-drill Constants
// ============================================================================

export const ASSEMBLY_PREDRILL_DEFAULTS = {
  /** Standard pilot hole diameter in mm */
  PILOT_DIAMETER: 3,
  /** Standard countersink diameter in mm */
  COUNTERSINK_DIAMETER: 8,
  /** Default countersink included angle in degrees (82° US/imperial standard) */
  COUNTERSINK_ANGLE: 82 as 82 | 90,
  /** Distance from panel edge for screws in mm */
  EDGE_DISTANCE: 25,
  /** Spacing between screws along panel in mm */
  SCREW_SPACING: 200,
} as const;

/**
 * Calculate countersink cone apex depth from material surface for a given
 * top diameter and included bit angle (82° imperial or 90° metric).
 *
 * Formula: depth = (diameter / 2) / tan(angle / 2)
 */
export function calculateCountersinkDepth(
  countersinkDiameter: number,
  angleDegrees: 82 | 90 = ASSEMBLY_PREDRILL_DEFAULTS.COUNTERSINK_ANGLE
): number {
  const halfAngleRad = ((angleDegrees / 2) * Math.PI) / 180;
  const depth = (countersinkDiameter / 2) / Math.tan(halfAngleRad);
  return Math.round(depth * 1000) / 1000;
}

// ============================================================================
// Pocket Hole Constants
// ============================================================================

export const POCKET_HOLE_DEFAULTS = {
  /** Registration mark diameter in mm (3mm through-drill point) */
  MARK_DIAMETER: 3,
} as const;

// ============================================================================
// Slide Hardware Constants
// ============================================================================

export const SLIDE_HARDWARE_DEFAULTS = {
  /** Standard slide mounting hole diameter in mm */
  HOLE_DIAMETER: 4,
  /** Distance from front edge to first hole in mm */
  FRONT_OFFSET: 37,
  /** Spacing between holes along slide in mm */
  HOLE_SPACING: 32,
  /** Number of holes per slide */
  HOLES_PER_SLIDE: 3,
} as const;

// ============================================================================
// Shelf Runner Constants
// ============================================================================

export const SHELF_RUNNER_DEFAULTS = {
  /** Hole diameter for runner mounting screws in mm */
  HOLE_DIAMETER: 4,
  /** Distance from front edge to front hole in mm */
  FRONT_SETBACK: 50,
  /** Distance from rear edge to rear hole in mm */
  REAR_SETBACK: 50,
  /** Number of holes per runner */
  HOLES_PER_RUNNER: 2,
  /** Cross-section width of the runner strip in mm */
  STRIP_WIDTH: 20,
  /** Per-side clearance for full-width runner mode in mm */
  FULL_WIDTH_CLEARANCE: 2,
} as const;

// ============================================================================
// Fixed Shelf / Dado Constants
// ============================================================================

export const DADO_DEFAULTS = {
  /** Standard dado depth as fraction of material thickness */
  DEPTH_FRACTION: 0.5,
  /** Minimum dado depth in mm */
  MIN_DEPTH: 6,
  /** Maximum dado depth in mm */
  MAX_DEPTH: 12,
} as const;

// ============================================================================
// Toe Kick Defaults
// ============================================================================

export const TOE_KICK_DEFAULTS = {
  /** Standard toe kick height in mm */
  HEIGHT: 100,
  /** Standard toe kick depth in mm */
  DEPTH: 75,
} as const;

// ============================================================================
// Back Stretcher Constants
// ============================================================================

export const BACK_STRETCHER_DEFAULTS = {
  /** Default stretcher rail height in mm */
  HEIGHT: 75,
} as const;

// ============================================================================
// Euro Hinge Constants
// ============================================================================

export const EURO_HINGE_DEFAULTS = {
  /** Standard euro hinge cup diameter in mm */
  CUP_DIAMETER: 35,
  /** Standard cup bore depth in mm */
  CUP_DEPTH: 11.5,
  /** Distance from door top/bottom edge to hinge center in mm */
  EDGE_OFFSET: 80,
  /** Distance from door edge to cup center in mm (euro standard) */
  SIDE_OFFSET: 22.5,
  /** Mounting plate pilot hole diameter in mm */
  PLATE_HOLE_DIAMETER: 3,
  /** Distance between mounting plate screw holes in mm */
  PLATE_SCREW_SPACING: 32,
} as const;

// ============================================================================
// Door Constants
// ============================================================================

export const DOOR_DEFAULTS = {
  /** Full overlay amount in mm */
  FULL_OVERLAY: 19,
  /** Gap between paired doors in mm */
  DOOR_GAP: 3,
  /** Default undercut length along edge (~6") in mm */
  UNDERCUT_LENGTH: 152,
  /** Default undercut width from edge (~2") in mm */
  UNDERCUT_WIDTH: 51,
  /** Default undercut depth (half of 18mm material) in mm */
  UNDERCUT_DEPTH: 9,
} as const;

// ============================================================================
// Front Stretcher Constants
// ============================================================================

export const FRONT_STRETCHER_DEFAULTS = {
  /** Default stretcher rail height in mm */
  HEIGHT: 75,
} as const;

// ============================================================================
// Assembly Tolerances
// ============================================================================

export const TOLERANCES = {
  /** Shelf width clearance (narrower than interior) in mm */
  SHELF_CLEARANCE: 1,
  /** Drawer side clearance per side in mm */
  DRAWER_SIDE_CLEARANCE: 0.5,
  /** Minimum valid dimension in mm */
  MIN_DIMENSION: 50,
  /** Maximum valid dimension in mm */
  MAX_DIMENSION: 3000,
} as const;

// ============================================================================
// Back Panel Defaults
// ============================================================================

export const BACK_PANEL_DEFAULTS = {
  /** Default inset dado depth in mm */
  DADO_DEPTH: 6,
  /** Default inset distance from rear edge in mm */
  INSET_DISTANCE: 10,
} as const;

// ============================================================================
// Default Configurations
// ============================================================================

/** Default material configuration */
export const DEFAULT_MATERIAL: MaterialConfig = {
  thickness: MATERIAL_THICKNESSES.STANDARD_18MM,
  kerf: 3.2, // Standard table saw kerf
  name: '18mm MDF/Plywood',
};

/** Default secondary material configuration */
export const DEFAULT_SECONDARY_MATERIAL: SecondaryMaterialConfig = {
  backPanelThickness: MATERIAL_THICKNESSES.MDF_6MM,
  drawerBottomThickness: MATERIAL_THICKNESSES.MDF_6MM,
  fixedShelfThickness: undefined, // Uses primary by default
};

/** Default machining configuration */
export const DEFAULT_MACHINING: MachiningConfig = {
  bitDiameter: BIT_DIAMETERS.QUARTER_INCH,
  compensation: 'outside',
};

/** Default back panel configuration */
export const DEFAULT_BACK_PANEL: BackPanelConfig = {
  type: 'applied',
  thickness: MATERIAL_THICKNESSES.MDF_6MM,
  dadoDepth: BACK_PANEL_DEFAULTS.DADO_DEPTH,
  insetDistance: BACK_PANEL_DEFAULTS.INSET_DISTANCE,
};

/** Default adjustable shelf configuration */
export const DEFAULT_ADJUSTABLE_SHELVES: AdjustableShelfConfig = {
  enabled: true,
  count: 2,
  frontSetback: SYSTEM_32.FRONT_SETBACK,
  rearSetback: SYSTEM_32.REAR_SETBACK,
};

/** Default fixed shelf configuration */
export const DEFAULT_FIXED_SHELVES: FixedShelfConfig = {
  enabled: false,
  positions: [],
  dadoDepth: DADO_DEFAULTS.MIN_DEPTH,
  useSecondaryMaterial: false,
};

/** Default shelf runner configuration */
export const DEFAULT_SHELF_RUNNERS: ShelfRunnerConfig = {
  enabled: false,
  mode: 'full_width',
  frontSetback: SHELF_RUNNER_DEFAULTS.FRONT_SETBACK,
  rearSetback: SHELF_RUNNER_DEFAULTS.REAR_SETBACK,
  holeDiameter: SHELF_RUNNER_DEFAULTS.HOLE_DIAMETER,
  holesPerRunner: SHELF_RUNNER_DEFAULTS.HOLES_PER_RUNNER,
};

/** Default combined shelf configuration */
export const DEFAULT_SHELVES: ShelfConfig = {
  adjustable: DEFAULT_ADJUSTABLE_SHELVES,
  fixed: DEFAULT_FIXED_SHELVES,
  runners: DEFAULT_SHELF_RUNNERS,
};

/** Default drawer pull configuration */
export const DEFAULT_DRAWER_PULLS: DrawerPullConfig = {
  type: 'none',
  holeDiameter: DRAWER_PULL_DEFAULTS.HOLE_DIAMETER,
  holeSpacing: DRAWER_PULL_DEFAULTS.SPACING_96MM,
  verticalOffset: DRAWER_PULL_DEFAULTS.VERTICAL_OFFSET,
  horizontalPosition: 'center',
};

/** Default drawer configuration */
export const DEFAULT_DRAWERS: DrawerConfig = {
  enabled: false,
  count: 0,
  slideWidth: DRAWER_DEFAULTS.SLIDE_CLEARANCE,
  overlayAmount: DRAWER_DEFAULTS.FULL_OVERLAY,
  pullHoles: DEFAULT_DRAWER_PULLS,
};

/** Default toe kick configuration */
export const DEFAULT_TOE_KICK: ToeKickConfig = {
  enabled: true,
  height: TOE_KICK_DEFAULTS.HEIGHT,
  depth: TOE_KICK_DEFAULTS.DEPTH,
  generatePanel: true,
};

/** Default back stretcher configuration */
export const DEFAULT_BACK_STRETCHERS: BackStretcherConfig = {
  enabled: false,
  top: true,
  bottom: true,
  height: BACK_STRETCHER_DEFAULTS.HEIGHT,
};

/** Default door hinge configuration */
export const DEFAULT_DOOR_HINGES: DoorHingeConfig = {
  count: 2,
  cupDiameter: EURO_HINGE_DEFAULTS.CUP_DIAMETER,
  cupDepth: EURO_HINGE_DEFAULTS.CUP_DEPTH,
  edgeOffset: EURO_HINGE_DEFAULTS.EDGE_OFFSET,
  plateHoleDiameter: EURO_HINGE_DEFAULTS.PLATE_HOLE_DIAMETER,
};

/** Default door undercut configuration */
export const DEFAULT_DOOR_UNDERCUT: DoorUndercutConfig = {
  enabled: false,
  edge: 'top',
  length: DOOR_DEFAULTS.UNDERCUT_LENGTH,
  width: DOOR_DEFAULTS.UNDERCUT_WIDTH,
  depth: DOOR_DEFAULTS.UNDERCUT_DEPTH,
};

/** Default door configuration */
export const DEFAULT_DOORS: DoorConfig = {
  enabled: false,
  count: 1,
  handing: 'left',
  overlayAmount: DOOR_DEFAULTS.FULL_OVERLAY,
  hinges: DEFAULT_DOOR_HINGES,
  undercut: DEFAULT_DOOR_UNDERCUT,
};

/** Default front stretcher configuration */
export const DEFAULT_FRONT_STRETCHERS: FrontStretcherConfig = {
  enabled: false,
  top: true,
  bottom: true,
  height: FRONT_STRETCHER_DEFAULTS.HEIGHT,
};

/** Default carcass joint configuration */
export const DEFAULT_CARCASS_JOINT: CarcassJointConfig = {
  type: 'butt',
  pocketHoleMarks: false,
};

/** Default assembly pre-drill configuration */
export const DEFAULT_ASSEMBLY_PREDRILLS: AssemblyPredrillConfig = {
  enabled: false,
  countersink: true,
  pilotDiameter: ASSEMBLY_PREDRILL_DEFAULTS.PILOT_DIAMETER,
  countersinkDiameter: ASSEMBLY_PREDRILL_DEFAULTS.COUNTERSINK_DIAMETER,
  countersinkAngle: ASSEMBLY_PREDRILL_DEFAULTS.COUNTERSINK_ANGLE,
  edgeDistance: ASSEMBLY_PREDRILL_DEFAULTS.EDGE_DISTANCE,
  screwSpacing: ASSEMBLY_PREDRILL_DEFAULTS.SCREW_SPACING,
};

/** Default slide pre-drill configuration */
export const DEFAULT_SLIDE_PREDRILLS: SlidePredrillConfig = {
  enabled: false,
  holeDiameter: SLIDE_HARDWARE_DEFAULTS.HOLE_DIAMETER,
  mountingHeight: 37, // Bottom of slide, will be calculated per drawer
  frontOffset: SLIDE_HARDWARE_DEFAULTS.FRONT_OFFSET,
  holeSpacing: SLIDE_HARDWARE_DEFAULTS.HOLE_SPACING,
  holesPerSlide: SLIDE_HARDWARE_DEFAULTS.HOLES_PER_SLIDE,
};

/** Default assembly configuration */
export const DEFAULT_ASSEMBLY_CONFIG: AssemblyConfig = {
  globalBounds: {
    w: 600, // 600mm wide
    h: 720, // 720mm tall (standard base cabinet)
    d: 560, // 560mm deep
  },
  material: DEFAULT_MATERIAL,
  secondaryMaterial: DEFAULT_SECONDARY_MATERIAL,
  machining: DEFAULT_MACHINING,
  backPanel: DEFAULT_BACK_PANEL,
  features: {
    shelves: DEFAULT_SHELVES,
    drawers: DEFAULT_DRAWERS,
    doors: DEFAULT_DOORS,
    toeKick: DEFAULT_TOE_KICK,
    carcassJoint: DEFAULT_CARCASS_JOINT,
    backStretchers: DEFAULT_BACK_STRETCHERS,
    frontStretchers: DEFAULT_FRONT_STRETCHERS,
  },
  predrills: {
    assembly: DEFAULT_ASSEMBLY_PREDRILLS,
    slides: DEFAULT_SLIDE_PREDRILLS,
  },
};

// ============================================================================
// Sheet Nesting Constants
// ============================================================================

/** Common CNC bed/sheet sizes in mm [width, height] */
export const BED_SIZES = {
  /** 4' x 4' CNC bed (1219mm x 1219mm) */
  FOUR_BY_FOUR: [1219, 1219] as [number, number],
  /** 4' x 8' full sheet (1219mm x 2438mm) */
  FOUR_BY_EIGHT: [1219, 2438] as [number, number],
} as const;

/** Default values for sheet nesting */
export const NESTING_DEFAULTS = {
  /** Edge margin / safe zone from sheet edges in mm */
  EDGE_MARGIN: 15,
  /** Extra spacing added to kerf for part spacing comfort in mm */
  COMFORT_MARGIN: 1,
  /** Absolute minimum part spacing in mm */
  MIN_PART_SPACING: 3,
} as const;

/** Default nesting configuration */
export const DEFAULT_NESTING_CONFIG = {
  bedSize: BED_SIZES.FOUR_BY_FOUR as [number, number],
  edgeMargin: NESTING_DEFAULTS.EDGE_MARGIN,
  partSpacing: BIT_DIAMETERS.QUARTER_INCH + NESTING_DEFAULTS.COMFORT_MARGIN,
  allowRotation: true,
  bitDiameter: BIT_DIAMETERS.QUARTER_INCH,
} as const;

// ============================================================================
// Component Grouping (Shared by Cut List Export & UI)
// ============================================================================

export interface ComponentGroup {
  name: string;
  roles: ComponentRole[];
}

export const COMPONENT_GROUPS: ComponentGroup[] = [
  {
    name: 'Carcass',
    roles: [
      'side_panel_left',
      'side_panel_right',
      'top_panel',
      'bottom_panel',
      'back_stretcher',
      'front_stretcher',
    ],
  },
  {
    name: 'Back Panel',
    roles: ['back_panel'],
  },
  {
    name: 'Shelves & Runners',
    roles: ['adjustable_shelf', 'fixed_shelf', 'shelf', 'runner_strip'],
  },
  {
    name: 'Drawers',
    roles: ['drawer_front', 'drawer_side', 'drawer_back', 'drawer_bottom'],
  },
  {
    name: 'Doors',
    roles: ['door_slab'],
  },
  {
    name: 'Toe Kick',
    roles: ['toe_kick_panel'],
  },
];

// ============================================================================
// Config Deep-Merge Helper
// ============================================================================

/**
 * Deeply merge a partial AssemblyConfig update into a base config.
 * Single source of truth used by useAssembly, recalculateAssembly, and tests.
 */
export function mergeAssemblyConfig(
  base: AssemblyConfig,
  updates: Partial<AssemblyConfig>
): AssemblyConfig {
  return {
    ...base,
    ...updates,
    globalBounds: {
      ...base.globalBounds,
      ...(updates.globalBounds || {}),
    },
    material: {
      ...base.material,
      ...(updates.material || {}),
    },
    secondaryMaterial: {
      ...base.secondaryMaterial,
      ...(updates.secondaryMaterial || {}),
    },
    machining: {
      ...base.machining,
      ...(updates.machining || {}),
    },
    backPanel: {
      ...base.backPanel,
      ...(updates.backPanel || {}),
    },
    features: {
      shelves: {
        ...base.features.shelves,
        ...(updates.features?.shelves || {}),
      },
      drawers: {
        ...base.features.drawers,
        ...(updates.features?.drawers || {}),
      },
      doors: {
        ...base.features.doors,
        ...(updates.features?.doors || {}),
      },
      toeKick: {
        ...base.features.toeKick,
        ...(updates.features?.toeKick || {}),
      },
      carcassJoint: {
        ...base.features.carcassJoint,
        ...(updates.features?.carcassJoint || {}),
      },
      backStretchers: {
        ...base.features.backStretchers,
        ...(updates.features?.backStretchers || {}),
      },
      frontStretchers: {
        ...base.features.frontStretchers,
        ...(updates.features?.frontStretchers || {}),
      },
    },
    predrills: {
      assembly: {
        ...base.predrills.assembly,
        ...(updates.predrills?.assembly || {}),
      },
      slides: {
        ...base.predrills.slides,
        ...(updates.predrills?.slides || {}),
      },
    },
  };
}

// ============================================================================
// Cabinet Presets
// ============================================================================

export interface CabinetPreset {
  id: string;
  name: string;
  description: string;
  config: AssemblyConfig;
}

export const CABINET_PRESETS: CabinetPreset[] = [
  {
    id: 'base_cabinet',
    name: 'Base Cabinet',
    description: '600×720×560mm with toe kick & 2 adjustable shelves',
    config: DEFAULT_ASSEMBLY_CONFIG,
  },
  {
    id: 'wall_cabinet',
    name: 'Wall Cabinet',
    description: '600×720×320mm, no toe kick, double doors & back stretchers',
    config: mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      globalBounds: { w: 600, h: 720, d: 320 },
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        toeKick: { ...DEFAULT_TOE_KICK, enabled: false },
        backStretchers: { ...DEFAULT_BACK_STRETCHERS, enabled: true },
        doors: { ...DEFAULT_DOORS, enabled: true, count: 2 },
      },
    }),
  },
  {
    id: 'drawer_bank',
    name: '4-Drawer Bank',
    description: '600×720×560mm with 4 drawers & slide pre-drills',
    config: mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        shelves: {
          ...DEFAULT_SHELVES,
          adjustable: { ...DEFAULT_ADJUSTABLE_SHELVES, enabled: false },
        },
        drawers: {
          ...DEFAULT_DRAWERS,
          enabled: true,
          count: 4,
          pullHoles: { ...DEFAULT_DRAWER_PULLS, type: 'double' },
        },
      },
      predrills: {
        ...DEFAULT_ASSEMBLY_CONFIG.predrills,
        slides: { ...DEFAULT_SLIDE_PREDRILLS, enabled: true },
      },
    }),
  },
  {
    id: 'shop_storage',
    name: 'Shop Storage',
    description: '900×900×500mm, inset back, fixed dado shelves & countersinks',
    config: mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      globalBounds: { w: 900, h: 900, d: 500 },
      backPanel: { ...DEFAULT_BACK_PANEL, type: 'inset' },
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        shelves: {
          ...DEFAULT_SHELVES,
          adjustable: { ...DEFAULT_ADJUSTABLE_SHELVES, enabled: false },
          fixed: { ...DEFAULT_FIXED_SHELVES, enabled: true, positions: [250, 500] },
        },
      },
      predrills: {
        ...DEFAULT_ASSEMBLY_CONFIG.predrills,
        assembly: { ...DEFAULT_ASSEMBLY_PREDRILLS, enabled: true, countersink: true },
      },
    }),
  },
];

// ============================================================================
// Unit Conversion Helpers
// ============================================================================

/** Millimeters per inch */
export const MM_PER_INCH = 25.4;

/** Convert mm to inches */
export function mmToInches(mm: number): number {
  return mm / MM_PER_INCH;
}

/** Convert inches to mm */
export function inchesToMm(inches: number): number {
  return inches * MM_PER_INCH;
}

/** Format mm as fractional inches (approximate to 1/32") */
export function formatAsInches(mm: number): string {
  const inches = mmToInches(mm);
  const whole = Math.floor(inches);
  const fraction = inches - whole;

  // Round to nearest 1/32"
  const thirtySeconds = Math.round(fraction * 32);

  if (thirtySeconds === 0) {
    return `${whole}"`;
  } else if (thirtySeconds === 32) {
    return `${whole + 1}"`;
  } else if (thirtySeconds === 16) {
    return whole > 0 ? `${whole}-1/2"` : `1/2"`;
  } else if (thirtySeconds === 8) {
    return whole > 0 ? `${whole}-1/4"` : `1/4"`;
  } else if (thirtySeconds === 24) {
    return whole > 0 ? `${whole}-3/4"` : `3/4"`;
  } else if (thirtySeconds === 4) {
    return whole > 0 ? `${whole}-1/8"` : `1/8"`;
  } else if (thirtySeconds === 12) {
    return whole > 0 ? `${whole}-3/8"` : `3/8"`;
  } else if (thirtySeconds === 20) {
    return whole > 0 ? `${whole}-5/8"` : `5/8"`;
  } else if (thirtySeconds === 28) {
    return whole > 0 ? `${whole}-7/8"` : `7/8"`;
  } else {
    // Reduce fraction
    let num = thirtySeconds;
    let den = 32;
    while (num % 2 === 0) {
      num /= 2;
      den /= 2;
    }
    return whole > 0 ? `${whole}-${num}/${den}"` : `${num}/${den}"`;
  }
}
