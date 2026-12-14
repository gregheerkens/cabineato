'use client';

/**
 * Export Panel Component
 *
 * Provides export buttons for SVG, DXF, cut list, and nested exports,
 * with dogbone/label toggles and a live CNC layer summary.
 */

import React, { useState, useMemo } from 'react';
import type { Assembly } from '@/lib/types';
import type { NestingResult } from '@/lib/nesting';
import {
  downloadSVG,
  downloadDXF,
  downloadCutList,
  generateNestedSVGs,
  generateNestedDXFs,
  downloadFile,
} from '@/lib/export';
import {
  getLayerFeatureCounts,
  CNC_LAYER_ORDER,
  LAYER_CONFIGS,
} from '@/lib/geometry';

interface ExportPanelProps {
  assembly: Assembly;
  nestingResult?: NestingResult | null;
  showImperial?: boolean;
  className?: string;
}

export function ExportPanel({
  assembly,
  nestingResult,
  showImperial = false,
  className = '',
}: ExportPanelProps) {
  const [includeDogbones, setIncludeDogbones] = useState(true);
  const [includeLabels, setIncludeLabels] = useState(true);

  const activeLayers = useMemo(() => {
    const counts = getLayerFeatureCounts(assembly);
    return CNC_LAYER_ORDER.filter((layer) => counts[layer] > 0).map((layer) => ({
      layer,
      count: counts[layer],
      config: LAYER_CONFIGS[layer],
    }));
  }, [assembly]);

  const handleExportSVG = () => {
    downloadSVG(assembly, 'cabinet.svg', {
      includeDogbones,
      bitDiameter: assembly.config.machining.bitDiameter,
      includeLabels,
    });
  };

  const handleExportDXF = () => {
    downloadDXF(assembly, 'cabinet.dxf', {
      includeDogbones,
      bitDiameter: assembly.config.machining.bitDiameter,
    });
  };

  const handleExportCutList = () => {
    downloadCutList(assembly, 'cutlist.md', {
      showImperial,
      groupByRole: true,
      includeFeatures: true,
    });
  };

  const handleExportNestedSVG = () => {
    if (!nestingResult) return;
    const files = generateNestedSVGs(nestingResult, assembly.components, {
      includeDogbones,
      bitDiameter: assembly.config.machining.bitDiameter,
      includeLabels,
    });
    for (const file of files) {
      downloadFile(file.content, file.filename, 'image/svg+xml');
    }
  };

  const handleExportNestedDXF = () => {
    if (!nestingResult) return;
    const files = generateNestedDXFs(nestingResult, assembly.components, {
      includeDogbones,
      bitDiameter: assembly.config.machining.bitDiameter,
    });
    for (const file of files) {
      downloadFile(file.content, file.filename, 'application/dxf');
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-sm p-4 ${className}`}>
      <h2 className="text-lg font-semibold text-gray-900 mb-3">Export</h2>

      {/* Export options */}
      <div className="flex items-center gap-4 mb-3 text-xs text-gray-600">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={includeDogbones}
            onChange={(e) => setIncludeDogbones(e.target.checked)}
            className="rounded border-gray-300"
          />
          <span>Dogbones</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={includeLabels}
            onChange={(e) => setIncludeLabels(e.target.checked)}
            className="rounded border-gray-300"
          />
          <span>SVG Labels</span>
        </label>
      </div>

      <div className="space-y-2">
        <button
          type="button"
          onClick={handleExportSVG}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          Download SVG
        </button>

        <button
          type="button"
          onClick={handleExportDXF}
          className="w-full px-4 py-2 bg-emerald-600 text-white rounded hover:bg-emerald-700 transition-colors text-sm font-medium"
        >
          Download DXF
        </button>

        <button
          type="button"
          onClick={handleExportCutList}
          className="w-full px-4 py-2 bg-gray-700 text-white rounded hover:bg-gray-800 transition-colors text-sm font-medium"
        >
          Download Cut List (.md)
        </button>
      </div>

      {/* Nested export buttons */}
      {nestingResult && nestingResult.sheets.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-200 space-y-2">
          <p className="text-xs font-semibold text-gray-700 mb-2">
            Nested ({nestingResult.sheetCount} sheet{nestingResult.sheetCount > 1 ? 's' : ''})
          </p>
          <button
            type="button"
            onClick={handleExportNestedSVG}
            className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors text-sm font-medium"
          >
            Download Nested SVG
          </button>
          <button
            type="button"
            onClick={handleExportNestedDXF}
            className="w-full px-4 py-2 bg-emerald-500 text-white rounded hover:bg-emerald-600 transition-colors text-sm font-medium"
          >
            Download Nested DXF
          </button>
        </div>
      )}

      {/* Active CNC Layers preview */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="text-xs font-semibold text-gray-700 mb-2">
          Active CNC Layers ({activeLayers.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {activeLayers.map(({ layer, count, config }) => (
            <span
              key={layer}
              title={`${config.description} — ${config.operation}`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono bg-gray-100 text-gray-700 border border-gray-200"
            >
              <span
                className="w-2 h-2 rounded-full inline-block"
                style={{ backgroundColor: config.color }}
              />
              {layer}
              <span className="text-gray-400">({count})</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ExportPanel;
