'use client';

import React from 'react';
import type { AssemblyConfig } from '@/lib/types';
import { MATERIAL_THICKNESSES } from '@/lib/types';
import { NumberInput, SelectInput, Section } from './FormControls';

interface Props {
  config: AssemblyConfig;
  onUpdate: (updates: Partial<AssemblyConfig>) => void;
  showImperial: boolean;
}

export function DimensionsAndMaterialSection({ config, onUpdate, showImperial }: Props) {
  return (
    <>
      <Section title="Dimensions">
        <div className="flex flex-col gap-3">
          <NumberInput
            label="Width"
            value={config.globalBounds.w}
            onChange={(v) => onUpdate({ globalBounds: { ...config.globalBounds, w: v } })}
            min={100}
            max={3000}
            showImperial={showImperial}
          />
          <NumberInput
            label="Height"
            value={config.globalBounds.h}
            onChange={(v) => onUpdate({ globalBounds: { ...config.globalBounds, h: v } })}
            min={100}
            max={3000}
            showImperial={showImperial}
          />
          <NumberInput
            label="Depth"
            value={config.globalBounds.d}
            onChange={(v) => onUpdate({ globalBounds: { ...config.globalBounds, d: v } })}
            min={100}
            max={1000}
            showImperial={showImperial}
          />
        </div>
      </Section>

      <Section title="Material">
        <div className="grid grid-cols-2 gap-4">
          <SelectInput
            label="Thickness Preset"
            value={String(config.material.thickness)}
            onChange={(v) => onUpdate({ material: { ...config.material, thickness: Number(v) } })}
            options={[
              { value: String(MATERIAL_THICKNESSES.STANDARD_18MM), label: '18mm (3/4")' },
              { value: String(MATERIAL_THICKNESSES.PLYWOOD_19MM), label: '19.05mm (Actual 3/4")' },
              { value: String(MATERIAL_THICKNESSES.HALF_INCH), label: '12.7mm (1/2")' },
            ]}
          />
          <NumberInput
            label="Custom Thickness"
            value={config.material.thickness}
            onChange={(v) => onUpdate({ material: { ...config.material, thickness: v } })}
            min={3}
            max={50}
            step={0.1}
            showImperial={showImperial}
          />
        </div>
        <NumberInput
          label="Kerf Width"
          value={config.material.kerf}
          onChange={(v) => onUpdate({ material: { ...config.material, kerf: v } })}
          min={0}
          max={10}
          step={0.1}
          showImperial={showImperial}
        />
        <p className="text-xs text-gray-500">Material removed by the saw blade per cut</p>

        <div className="border-t pt-4 mt-4">
          <h4 className="text-sm font-medium text-gray-600 mb-3">Secondary Materials</h4>
          <SelectInput
            label="Drawer Bottom Thickness"
            value={String(config.secondaryMaterial.drawerBottomThickness)}
            onChange={(v) =>
              onUpdate({
                secondaryMaterial: {
                  ...config.secondaryMaterial,
                  drawerBottomThickness: Number(v),
                },
              })
            }
            options={[
              { value: String(MATERIAL_THICKNESSES.HARDBOARD_3MM), label: '3mm Hardboard' },
              { value: String(MATERIAL_THICKNESSES.MDF_6MM), label: '6mm MDF' },
              { value: String(MATERIAL_THICKNESSES.QUARTER_INCH), label: '6.35mm (1/4")' },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
