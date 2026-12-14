/**
 * Shared Export Utilities
 *
 * Common layout, download, and layer-bucket helpers shared across
 * SVG, DXF, Nested, and Cut List exporters.
 */

import type { CNCLayer, Component } from '../types';
import { CNC_LAYER_ORDER } from '../geometry/layers';
import { getFlatDimensions } from '../nesting/flatDimensions';

export interface LayoutItem {
  component: Component;
  x: number;
  y: number;
}

/**
 * Simple shelf/grid layout for un-nested exports.
 */
export function layoutComponents(
  components: Component[],
  margin: number,
  maxRowWidth: number = 2400
): { items: LayoutItem[]; totalWidth: number; totalHeight: number } {
  const items: LayoutItem[] = [];
  let currentX = margin;
  let currentY = margin;
  let rowHeight = 0;
  let maxWidth = 0;

  for (const component of components) {
    const { width, height } = getFlatDimensions(component);

    if (currentX + width + margin > maxRowWidth && currentX > margin) {
      currentX = margin;
      currentY += rowHeight + margin;
      rowHeight = 0;
    }

    items.push({ component, x: currentX, y: currentY });

    currentX += width + margin;
    rowHeight = Math.max(rowHeight, height);
    maxWidth = Math.max(maxWidth, currentX);
  }

  return {
    items,
    totalWidth: maxWidth + margin,
    totalHeight: currentY + rowHeight + margin,
  };
}

/**
 * Create an empty map of arrays keyed by every CNCLayer.
 */
export function createEmptyLayerBuckets<T>(): Record<CNCLayer, T[]> {
  const buckets = {} as Record<CNCLayer, T[]>;
  for (const layer of CNC_LAYER_ORDER) {
    buckets[layer] = [];
  }
  return buckets;
}

/**
 * Trigger a browser file download from string content.
 */
export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
