/**
 * Assembly Builder
 *
 * Main orchestrator that generates a complete assembly from configuration.
 * Pure function: (AssemblyConfig) => Assembly
 */

import type {
  AssemblyConfig,
  Assembly,
  Component,
  GlobalBounds,
  CNCLayer,
} from '../types';
import { APP_VERSION, mergeAssemblyConfig } from '../types/constants';

import {
  calculateInteriorBounds,
  validateCarcassConfig,
  generateLeftSidePanel,
  generateRightSidePanel,
  generateTopPanel,
  generateBottomPanel,
  generateToeKickPanel,
} from './carcass';
import { generateBackStretchers, generateFrontStretchers } from './stretchers';
import {
  generateBackPanel,
  generateBackPanelDado,
  generateHorizontalBackPanelDado,
  requiresDados,
  validateBackPanelConfig,
} from './backPanel';
import {
  generateShelves,
  generateSidePanelShelfHoles,
  generateSidePanelRunnerHoles,
  generateSidePanelFixedShelfDados,
  validateShelfConfig,
} from './shelves';
import { generateDrawers, validateDrawerConfig } from './drawers';
import {
  generateDoors,
  generateSidePanelHingePlateHoles,
  validateDoorConfig,
} from './doors';
import { CNC_LAYER_ORDER, getLayerForHole } from './layers';

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate an assembly configuration.
 * Returns all validation errors and warnings.
 */
export function validateConfig(config: AssemblyConfig): ValidationResult {
  const errors: string[] = [
    ...validateCarcassConfig(config),
    ...validateBackPanelConfig(config),
    ...validateShelfConfig(config),
    ...validateDrawerConfig(config),
    ...validateDoorConfig(config),
  ];
  const warnings: string[] = [];

  if (config.features.shelves.adjustable.enabled && config.features.drawers.enabled) {
    warnings.push(
      'Both shelves and drawers are enabled. ' +
        'Shelf pin holes will be generated but may interfere with drawer slides.'
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Build a complete assembly from configuration.
 *
 * Follows the DOCTIO hierarchy: Carcass -> Back Panel -> Internal Features
 */
export function buildAssembly(config: AssemblyConfig): Assembly {
  const validation = validateConfig(config);
  if (!validation.valid) {
    throw new Error(
      `Invalid assembly configuration:\n${validation.errors.join('\n')}`
    );
  }

  const components: Component[] = [
    ...generateCarcassWithFeatures(config),
  ];

  const backPanelComponent = generateBackPanel(config);
  if (backPanelComponent) {
    components.push(backPanelComponent);
  }

  const toeKickComponent = generateToeKickPanel(config);
  if (toeKickComponent) {
    components.push(toeKickComponent);
  }

  components.push(
    ...generateBackStretchers(config),
    ...generateFrontStretchers(config),
    ...generateShelves(config),
    ...generateDrawers(config),
    ...generateDoors(config)
  );

  return {
    config,
    components,
    interiorBounds: calculateInteriorBounds(config),
    metadata: {
      generatedAt: new Date().toISOString(),
      version: APP_VERSION,
    },
  };
}

/**
 * Generate carcass components with all side/top/bottom features applied.
 */
function generateCarcassWithFeatures(config: AssemblyConfig): Component[] {
  let leftPanel = generateLeftSidePanel(config);
  let rightPanel = generateRightSidePanel(config);

  const { shelves, doors } = config.features;

  if (shelves.adjustable.enabled) {
    leftPanel = {
      ...leftPanel,
      features: [...leftPanel.features, ...generateSidePanelShelfHoles(config, 'left')],
    };
    rightPanel = {
      ...rightPanel,
      features: [...rightPanel.features, ...generateSidePanelShelfHoles(config, 'right')],
    };
  }

  if (shelves.runners.enabled) {
    leftPanel = {
      ...leftPanel,
      features: [...leftPanel.features, ...generateSidePanelRunnerHoles(config, 'left')],
    };
    rightPanel = {
      ...rightPanel,
      features: [...rightPanel.features, ...generateSidePanelRunnerHoles(config, 'right')],
    };
  }

  if (shelves.fixed.enabled && shelves.fixed.positions.length > 0) {
    leftPanel = {
      ...leftPanel,
      features: [...leftPanel.features, ...generateSidePanelFixedShelfDados(config, 'left')],
    };
    rightPanel = {
      ...rightPanel,
      features: [...rightPanel.features, ...generateSidePanelFixedShelfDados(config, 'right')],
    };
  }

  if (doors.enabled) {
    const leftHingeHoles = generateSidePanelHingePlateHoles(config, 'left');
    const rightHingeHoles = generateSidePanelHingePlateHoles(config, 'right');

    if (leftHingeHoles.length > 0) {
      leftPanel = { ...leftPanel, features: [...leftPanel.features, ...leftHingeHoles] };
    }
    if (rightHingeHoles.length > 0) {
      rightPanel = { ...rightPanel, features: [...rightPanel.features, ...rightHingeHoles] };
    }
  }

  const insetBack = requiresDados(config);
  if (insetBack) {
    leftPanel = {
      ...leftPanel,
      features: [...leftPanel.features, generateBackPanelDado(config, 'left')],
    };
    rightPanel = {
      ...rightPanel,
      features: [...rightPanel.features, generateBackPanelDado(config, 'right')],
    };
  }

  let topPanel = generateTopPanel(config);
  let bottomPanel = generateBottomPanel(config);

  if (insetBack) {
    topPanel = {
      ...topPanel,
      features: [...topPanel.features, generateHorizontalBackPanelDado(config, 'top')],
    };
    bottomPanel = {
      ...bottomPanel,
      features: [...bottomPanel.features, generateHorizontalBackPanelDado(config, 'bottom')],
    };
  }

  return [leftPanel, rightPanel, topPanel, bottomPanel];
}

/**
 * Recalculate assembly based on partial config update.
 */
export function recalculateAssembly(
  assembly: Assembly,
  newConfig: Partial<AssemblyConfig>
): Assembly {
  return buildAssembly(mergeAssemblyConfig(assembly.config, newConfig));
}

/**
 * Get a summary of the assembly for display.
 */
export function getAssemblySummary(assembly: Assembly): {
  totalComponents: number;
  totalCuts: number;
  componentsByRole: Record<string, number>;
  interiorDimensions: GlobalBounds;
} {
  const componentsByRole: Record<string, number> = {};

  for (const component of assembly.components) {
    componentsByRole[component.role] = (componentsByRole[component.role] || 0) + 1;
  }

  return {
    totalComponents: assembly.components.length,
    totalCuts: assembly.components.filter((c) => c.layer === 'OUTSIDE_CUT').length,
    componentsByRole,
    interiorDimensions: assembly.interiorBounds,
  };
}

/**
 * Count CNC operations per layer across the entire assembly.
 */
export function getLayerFeatureCounts(assembly: Assembly): Record<CNCLayer, number> {
  const counts = Object.fromEntries(
    CNC_LAYER_ORDER.map((layer) => [layer, 0])
  ) as Record<CNCLayer, number>;

  for (const component of assembly.components) {
    counts[component.layer]++;
    for (const feature of component.features) {
      if (feature.type === 'hole') {
        counts[getLayerForHole(feature)]++;
      } else if (feature.type === 'countersink') {
        counts.COUNTERSINK++;
      } else if (feature.type === 'slot') {
        counts.POCKET_DADO++;
      }
    }
  }

  return counts;
}
