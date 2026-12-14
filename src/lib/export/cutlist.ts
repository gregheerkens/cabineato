/**
 * Cut List Generator
 *
 * Generates a markdown-formatted cut list with all components and their true
 * 2D flat cutting dimensions (via getFlatDimensions).
 */

import type { Assembly, Component } from '../types';
import { COMPONENT_GROUPS, formatAsInches } from '../types/constants';
import { getFlatDimensions } from '../nesting/flatDimensions';
import { downloadFile } from './utils';

export interface CutListOptions {
  /** Include imperial measurements alongside metric */
  showImperial: boolean;
  /** Group components by role/type */
  groupByRole: boolean;
  /** Include feature notes (holes, countersinks, slots, etc.) */
  includeFeatures: boolean;
  /** Sort order for components */
  sortBy: 'label' | 'size' | 'role';
}

const DEFAULT_OPTIONS: CutListOptions = {
  showImperial: true,
  groupByRole: true,
  includeFeatures: true,
  sortBy: 'role',
};

function formatDimensions(
  dimensions: [number, number, number],
  showImperial: boolean
): string {
  const [w, h, d] = dimensions;
  let result = `${w} × ${h} × ${d} mm`;

  if (showImperial) {
    result += ` (${formatAsInches(w)} × ${formatAsInches(h)} × ${formatAsInches(d)})`;
  }

  return result;
}

function formatFlat2D(
  component: Component,
  showImperial: boolean
): { width: string; height: string } {
  const { width: w, height: h } = getFlatDimensions(component);
  let width = `${w}`;
  let height = `${h}`;

  if (showImperial) {
    width += ` (${formatAsInches(w)})`;
    height += ` (${formatAsInches(h)})`;
  }

  return { width, height };
}

function getFeatureSummary(component: Component): string {
  const features: string[] = [];

  const holeCount = component.features.filter((f) => f.type === 'hole').length;
  const csCount = component.features.filter((f) => f.type === 'countersink').length;
  const slotCount = component.features.filter((f) => f.type === 'slot').length;
  const notchCount = component.features.filter((f) => f.type === 'notch').length;

  if (holeCount > 0) features.push(`${holeCount} holes`);
  if (csCount > 0) features.push(`${csCount} countersinks`);
  if (slotCount > 0) features.push(`${slotCount} slots`);
  if (notchCount > 0) features.push(`${notchCount} notches`);

  return features.length > 0 ? features.join(', ') : '-';
}

/**
 * Calculate total flat sheet area required per material thickness.
 */
function calculateMaterialSummary(
  components: Component[]
): { byThickness: Map<number, number>; totalArea: number } {
  const byThickness = new Map<number, number>();
  let totalArea = 0;

  for (const comp of components) {
    const { width, height } = getFlatDimensions(comp);
    const area = (width * height) / 1_000_000; // mm² -> m²
    totalArea += area;

    const thickness = comp.materialThickness;
    byThickness.set(thickness, (byThickness.get(thickness) || 0) + area);
  }

  return { byThickness, totalArea };
}

function sortComponents(
  components: Component[],
  sortBy: CutListOptions['sortBy']
): Component[] {
  const sorted = [...components];

  switch (sortBy) {
    case 'label':
      sorted.sort((a, b) => a.label.localeCompare(b.label));
      break;
    case 'size':
      sorted.sort((a, b) => {
        const flatA = getFlatDimensions(a);
        const flatB = getFlatDimensions(b);
        return flatB.width * flatB.height - flatA.width * flatA.height;
      });
      break;
    case 'role': {
      const roleOrder = COMPONENT_GROUPS.flatMap((g) => g.roles);
      sorted.sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role));
      break;
    }
  }

  return sorted;
}

/**
 * Generate markdown cut list.
 */
export function generateCutList(
  assembly: Assembly,
  options: Partial<CutListOptions> = {}
): string {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const { config, components, interiorBounds } = assembly;

  const lines: string[] = [];

  lines.push('# Cabinet Cut List');
  lines.push('');
  lines.push(`Generated: ${new Date().toLocaleString()}`);
  lines.push('');

  lines.push('## Cabinet Dimensions');
  lines.push('');
  lines.push('| Property | Value |');
  lines.push('|----------|-------|');
  lines.push(
    `| Overall Size | ${formatDimensions(
      [config.globalBounds.w, config.globalBounds.h, config.globalBounds.d],
      opts.showImperial
    )} |`
  );
  lines.push(
    `| Interior Size | ${formatDimensions(
      [interiorBounds.w, interiorBounds.h, interiorBounds.d],
      opts.showImperial
    )} |`
  );
  lines.push(`| Material Thickness | ${config.material.thickness}mm |`);
  lines.push(`| Back Panel | ${config.backPanel.type} (${config.backPanel.thickness}mm) |`);
  lines.push('');

  const { byThickness, totalArea } = calculateMaterialSummary(components);
  lines.push('## Material Required');
  lines.push('');
  lines.push('| Thickness | Area (m²) | Area (sq ft) |');
  lines.push('|-----------|-----------|--------------|');

  for (const [thickness, area] of byThickness.entries()) {
    const sqFt = area * 10.764;
    lines.push(`| ${thickness}mm | ${area.toFixed(3)} | ${sqFt.toFixed(2)} |`);
  }

  lines.push(`| **Total** | **${totalArea.toFixed(3)}** | **${(totalArea * 10.764).toFixed(2)}** |`);
  lines.push('');

  lines.push('## Components');
  lines.push('');

  if (opts.groupByRole) {
    for (const group of COMPONENT_GROUPS) {
      const groupComponents = components.filter((c) => group.roles.includes(c.role));
      if (groupComponents.length === 0) continue;

      lines.push(`### ${group.name}`);
      lines.push('');

      if (opts.includeFeatures) {
        lines.push('| Qty | Label | Width (mm) | Height (mm) | Thickness | Features |');
        lines.push('|-----|-------|------------|-------------|-----------|----------|');
      } else {
        lines.push('| Qty | Label | Width (mm) | Height (mm) | Thickness |');
        lines.push('|-----|-------|------------|-------------|-----------|');
      }

      const componentCounts = new Map<string, { component: Component; count: number }>();
      for (const comp of groupComponents) {
        const flat = getFlatDimensions(comp);
        const key = `${comp.label}-${flat.width}-${flat.height}-${comp.materialThickness}`;
        const existing = componentCounts.get(key);
        if (existing) {
          existing.count++;
        } else {
          componentCounts.set(key, { component: comp, count: 1 });
        }
      }

      for (const { component, count } of componentCounts.values()) {
        const { width, height } = formatFlat2D(component, opts.showImperial);
        if (opts.includeFeatures) {
          lines.push(
            `| ${count} | ${component.label} | ${width} | ${height} | ${component.materialThickness}mm | ${getFeatureSummary(component)} |`
          );
        } else {
          lines.push(
            `| ${count} | ${component.label} | ${width} | ${height} | ${component.materialThickness}mm |`
          );
        }
      }

      lines.push('');
    }
  } else {
    const sorted = sortComponents(components, opts.sortBy);

    if (opts.includeFeatures) {
      lines.push('| # | Label | Width (mm) | Height (mm) | Thickness | Features |');
      lines.push('|---|-------|------------|-------------|-----------|----------|');
    } else {
      lines.push('| # | Label | Width (mm) | Height (mm) | Thickness |');
      lines.push('|---|-------|------------|-------------|-----------|');
    }

    sorted.forEach((component, index) => {
      const { width, height } = formatFlat2D(component, opts.showImperial);
      if (opts.includeFeatures) {
        lines.push(
          `| ${index + 1} | ${component.label} | ${width} | ${height} | ${component.materialThickness}mm | ${getFeatureSummary(component)} |`
        );
      } else {
        lines.push(
          `| ${index + 1} | ${component.label} | ${width} | ${height} | ${component.materialThickness}mm |`
        );
      }
    });

    lines.push('');
  }

  lines.push('---');
  lines.push('');
  lines.push(`**Total Components:** ${components.length}`);
  lines.push('');

  return lines.join('\n');
}

/**
 * Generate cut list and trigger download.
 */
export function downloadCutList(
  assembly: Assembly,
  filename: string = 'cutlist.md',
  options: Partial<CutListOptions> = {}
): void {
  downloadFile(generateCutList(assembly, options), filename, 'text/markdown');
}

/**
 * Generate a simplified cut list as plain text.
 */
export function generateSimpleCutList(assembly: Assembly): string {
  const lines: string[] = ['CUT LIST', '=========', ''];
  for (const component of assembly.components) {
    const { width, height } = getFlatDimensions(component);
    lines.push(`${component.label}: ${width} x ${height} x ${component.materialThickness} mm`);
  }
  return lines.join('\n');
}
