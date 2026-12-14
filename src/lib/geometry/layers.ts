/**
 * CNC Layer Definitions
 *
 * Layer names for CNC export following Vectric VCarve conventions.
 * Each layer corresponds to a specific CNC bit or toolpath operation.
 */

import type { CNCLayer, HoleFeature } from '../types';

/**
 * Layer configuration for CNC export
 */
export interface LayerConfig {
  /** Layer name as it appears in the export */
  name: CNCLayer;
  /** Description of the layer's purpose */
  description: string;
  /** Suggested color for display (hex) */
  color: string;
  /** Typical tool operation */
  operation: string;
}

/**
 * Layer configurations for all CNC layers
 */
export const LAYER_CONFIGS: Record<CNCLayer, LayerConfig> = {
  OUTSIDE_CUT: {
    name: 'OUTSIDE_CUT',
    description: 'External boundaries for through-cutting',
    color: '#DC2626', // Red
    operation: 'Profile toolpath - outside/right',
  },
  DRILL_3MM: {
    name: 'DRILL_3MM',
    description: 'Center points for 3mm pilot & hinge plate holes',
    color: '#059669', // Emerald
    operation: 'Drilling toolpath - 3mm bit',
  },
  DRILL_4MM: {
    name: 'DRILL_4MM',
    description: 'Center points for 4mm slide & runner mounting holes',
    color: '#0D9488', // Teal
    operation: 'Drilling toolpath - 4mm bit',
  },
  DRILL_5MM: {
    name: 'DRILL_5MM',
    description: 'Center points for 5mm System 32 shelf pin & pull holes',
    color: '#16A34A', // Green
    operation: 'Drilling toolpath - 5mm bit',
  },
  DRILL_8MM: {
    name: 'DRILL_8MM',
    description: 'Center points for 8mm hardware & peg socket bores',
    color: '#CA8A04', // Amber
    operation: 'Drilling/pocket toolpath - 8mm',
  },
  DRILL_35MM: {
    name: 'DRILL_35MM',
    description: '35mm Euro hinge cup bores (blind pocket)',
    color: '#9333EA', // Purple
    operation: 'Pocket/Forstner toolpath - 35mm',
  },
  COUNTERSINK: {
    name: 'COUNTERSINK',
    description: 'Countersink recesses for flush assembly screws',
    color: '#EA580C', // Orange
    operation: 'Countersink/V-bit toolpath (82° or 90°)',
  },
  POCKET_DADO: {
    name: 'POCKET_DADO',
    description: 'Closed vectors for dados, rabbets, and undercut pockets',
    color: '#2563EB', // Blue
    operation: 'Pocket toolpath',
  },
};

/** Ordered list of all CNC layers for deterministic export output */
export const CNC_LAYER_ORDER: CNCLayer[] = [
  'OUTSIDE_CUT',
  'DRILL_3MM',
  'DRILL_4MM',
  'DRILL_5MM',
  'DRILL_8MM',
  'DRILL_35MM',
  'COUNTERSINK',
  'POCKET_DADO',
];

/**
 * Determine the appropriate CNC drill layer for a circular hole based on diameter.
 */
export function getLayerForHole(hole: Pick<HoleFeature, 'diameter'>): CNCLayer {
  if (hole.diameter <= 3.5) return 'DRILL_3MM';
  if (hole.diameter <= 4.5) return 'DRILL_4MM';
  if (hole.diameter <= 6.5) return 'DRILL_5MM';
  if (hole.diameter <= 12) return 'DRILL_8MM';
  return 'DRILL_35MM';
}

/**
 * Get layer configuration by layer type
 */
export function getLayerConfig(layer: CNCLayer): LayerConfig {
  return LAYER_CONFIGS[layer];
}

/**
 * Get all layer names as an array
 */
export function getAllLayerNames(): CNCLayer[] {
  return [...CNC_LAYER_ORDER];
}

/**
 * Check if a string is a valid layer name
 */
export function isValidLayerName(name: string): name is CNCLayer {
  return name in LAYER_CONFIGS;
}
