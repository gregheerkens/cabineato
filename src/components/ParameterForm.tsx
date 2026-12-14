'use client';

/**
 * Parameter Form Component
 *
 * Orchestrates modular configuration sections plus quick presets,
 * JSON import/export, and reset-to-defaults controls.
 */

import React, { useRef } from 'react';
import type { AssemblyConfig } from '@/lib/types';
import {
  CABINET_PRESETS,
  DEFAULT_ASSEMBLY_CONFIG,
  mergeAssemblyConfig,
} from '@/lib/types';
import { downloadFile } from '@/lib/export';
import { DimensionsAndMaterialSection } from './form/DimensionsAndMaterialSection';
import { CarcassAndBackSection } from './form/CarcassAndBackSection';
import { StorageSection } from './form/StorageSection';
import { MachiningAndPredrillsSection } from './form/MachiningAndPredrillsSection';

interface ParameterFormProps {
  config: AssemblyConfig;
  onChange: (config: AssemblyConfig) => void;
  onUpdate: (updates: Partial<AssemblyConfig>) => void;
  onReset: () => void;
  showImperial?: boolean;
}

export function ParameterForm({
  config,
  onChange,
  onUpdate,
  onReset,
  showImperial = false,
}: ParameterFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportJSON = () => {
    downloadFile(JSON.stringify(config, null, 2), 'cabineato-config.json', 'application/json');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AssemblyConfig>;
        if (parsed && typeof parsed === 'object' && parsed.globalBounds) {
          onChange(mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, parsed));
        }
      } catch {
        // Ignore invalid JSON files
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 p-4 bg-white rounded-lg shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Cabinet Parameters</h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportJSON}
            title="Save config as JSON"
            className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Load config from JSON"
            className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
          >
            Load
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset to defaults"
            className="px-2 py-1 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded transition-colors"
          >
            Reset
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJSON}
            className="hidden"
          />
        </div>
      </div>

      {/* Quick Presets */}
      <div className="space-y-1.5">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">
          Quick Presets
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {CABINET_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange(preset.config)}
              title={preset.description}
              className="px-2.5 py-1.5 text-xs font-medium text-left text-gray-700 bg-gray-50 hover:bg-blue-50 hover:text-blue-700 border border-gray-200 hover:border-blue-300 rounded transition-colors truncate"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <DimensionsAndMaterialSection
        config={config}
        onUpdate={onUpdate}
        showImperial={showImperial}
      />
      <CarcassAndBackSection
        config={config}
        onUpdate={onUpdate}
        showImperial={showImperial}
      />
      <StorageSection
        config={config}
        onUpdate={onUpdate}
        showImperial={showImperial}
      />
      <MachiningAndPredrillsSection
        config={config}
        onUpdate={onUpdate}
        showImperial={showImperial}
      />
    </div>
  );
}

export default ParameterForm;
