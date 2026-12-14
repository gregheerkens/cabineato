'use client';

/**
 * Cut List Component
 *
 * Displays all components grouped by role with true 2D flat cutting dimensions,
 * feature badges, and click-to-highlight integration with Preview3D.
 */

import React from 'react';
import type { Assembly, Component } from '@/lib/types';
import { COMPONENT_GROUPS, formatAsInches } from '@/lib/types';
import { getFlatDimensions } from '@/lib/nesting/flatDimensions';

interface CutListProps {
  assembly: Assembly;
  showImperial?: boolean;
  selectedComponentId?: string;
  onSelectComponent?: (id: string) => void;
  className?: string;
}

function formatDim(mm: number, showImperial: boolean): string {
  const rounded = Number.isInteger(mm) ? `${mm}` : mm.toFixed(1);
  if (showImperial) {
    return `${rounded} (${formatAsInches(mm)})`;
  }
  return rounded;
}

function getFeatureBadges(component: Component): string[] {
  const badges: string[] = [];
  const holes = component.features.filter((f) => f.type === 'hole').length;
  const countersinks = component.features.filter((f) => f.type === 'countersink').length;
  const slots = component.features.filter((f) => f.type === 'slot').length;
  const notches = component.features.filter((f) => f.type === 'notch').length;

  if (holes > 0) badges.push(`${holes}h`);
  if (countersinks > 0) badges.push(`${countersinks}cs`);
  if (slots > 0) badges.push(`${slots}d`);
  if (notches > 0) badges.push(`${notches}n`);
  return badges;
}

function countByLabel(
  components: Component[]
): Map<string, { component: Component; count: number; ids: string[] }> {
  const map = new Map<string, { component: Component; count: number; ids: string[] }>();

  for (const comp of components) {
    const flat = getFlatDimensions(comp);
    const key = `${comp.label}-${flat.width}-${flat.height}-${comp.materialThickness}`;
    const existing = map.get(key);
    if (existing) {
      existing.count++;
      existing.ids.push(comp.id);
    } else {
      map.set(key, { component: comp, count: 1, ids: [comp.id] });
    }
  }

  return map;
}

export function CutList({
  assembly,
  showImperial = false,
  selectedComponentId,
  onSelectComponent,
  className = '',
}: CutListProps) {
  return (
    <div className={`bg-white rounded-lg shadow-sm p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Cut List</h2>
        <span className="text-xs text-gray-400">Flat 2D dims (mm)</span>
      </div>

      {COMPONENT_GROUPS.map((group) => {
        const groupComponents = assembly.components.filter((c) =>
          group.roles.includes(c.role)
        );
        if (groupComponents.length === 0) return null;

        const counted = countByLabel(groupComponents);

        return (
          <div key={group.name} className="mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-2">{group.name}</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-1 font-medium text-gray-500">Qty</th>
                  <th className="text-left py-1 font-medium text-gray-500">Part</th>
                  <th className="text-right py-1 font-medium text-gray-500">W</th>
                  <th className="text-right py-1 font-medium text-gray-500">H</th>
                  <th className="text-right py-1 font-medium text-gray-500">T</th>
                </tr>
              </thead>
              <tbody>
                {Array.from(counted.values()).map(({ component, count, ids }) => {
                  const flat = getFlatDimensions(component);
                  const isSelected = selectedComponentId
                    ? ids.includes(selectedComponentId)
                    : false;
                  const badges = getFeatureBadges(component);

                  return (
                    <tr
                      key={component.id}
                      onClick={() => onSelectComponent?.(isSelected ? '' : component.id)}
                      className={`border-b border-gray-100 cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <td className="py-1.5 text-gray-900">{count}</td>
                      <td className="py-1.5 text-gray-900">
                        <span>{component.label}</span>
                        {badges.length > 0 && (
                          <span className="ml-1.5 text-[10px] text-gray-400 font-mono">
                            {badges.join(' ')}
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 text-right text-gray-600 tabular-nums">
                        {formatDim(flat.width, showImperial)}
                      </td>
                      <td className="py-1.5 text-right text-gray-600 tabular-nums">
                        {formatDim(flat.height, showImperial)}
                      </td>
                      <td className="py-1.5 text-right text-gray-600 tabular-nums">
                        {component.materialThickness}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}

      <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-between text-xs text-gray-500">
        <span>Total components: {assembly.components.length}</span>
        <span className="font-mono">h=holes cs=c&apos;sink d=dado n=notch</span>
      </div>
    </div>
  );
}

export default CutList;
