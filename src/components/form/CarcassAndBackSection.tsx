'use client';

import React from 'react';
import type { AssemblyConfig, BackPanelType, CarcassJointType } from '@/lib/types';
import { MATERIAL_THICKNESSES } from '@/lib/types';
import { NumberInput, SelectInput, Toggle, Section } from './FormControls';

interface Props {
  config: AssemblyConfig;
  onUpdate: (updates: Partial<AssemblyConfig>) => void;
  showImperial: boolean;
}

export function CarcassAndBackSection({ config, onUpdate, showImperial }: Props) {
  const { features, backPanel } = config;

  const updateBackThickness = (thickness: number) => {
    onUpdate({
      backPanel: { ...backPanel, thickness },
      secondaryMaterial: { ...config.secondaryMaterial, backPanelThickness: thickness },
    });
  };

  return (
    <>
      <Section title="Back Panel" badge={backPanel.type !== 'none' ? backPanel.type : undefined}>
        <SelectInput
          label="Back Panel Type"
          value={backPanel.type}
          onChange={(v) => onUpdate({ backPanel: { ...backPanel, type: v as BackPanelType } })}
          options={[
            { value: 'applied', label: 'Applied (nailed to rear)' },
            { value: 'inset', label: 'Inset (in dado/groove)' },
            { value: 'none', label: 'None' },
          ]}
        />
        {backPanel.type !== 'none' && (
          <div className="grid grid-cols-2 gap-4">
            <SelectInput
              label="Back Thickness"
              value={String(backPanel.thickness)}
              onChange={(v) => updateBackThickness(Number(v))}
              options={[
                { value: String(MATERIAL_THICKNESSES.MDF_6MM), label: '6mm MDF' },
                { value: String(MATERIAL_THICKNESSES.QUARTER_INCH), label: '6.35mm (1/4")' },
                { value: String(MATERIAL_THICKNESSES.HARDBOARD_3MM), label: '3mm Hardboard' },
              ]}
            />
            {backPanel.type === 'inset' && (
              <NumberInput
                label="Dado Depth"
                value={backPanel.dadoDepth ?? 6}
                onChange={(v) => onUpdate({ backPanel: { ...backPanel, dadoDepth: v } })}
                min={3}
                max={15}
                step={0.5}
                showImperial={showImperial}
              />
            )}
          </div>
        )}
      </Section>

      <Section
        title="Carcass Joints"
        defaultOpen={false}
        badge={features.carcassJoint.type === 'rebate' ? 'rebate' : undefined}
      >
        <SelectInput
          label="Joint Type"
          value={features.carcassJoint.type}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                carcassJoint: { ...features.carcassJoint, type: v as CarcassJointType },
              },
            })
          }
          options={[
            { value: 'butt', label: 'Butt Joint' },
            { value: 'rebate', label: 'Rebate (Rabbet)' },
          ]}
        />
        <Toggle
          label="Pocket Hole Registration Marks"
          checked={features.carcassJoint.pocketHoleMarks}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                carcassJoint: { ...features.carcassJoint, pocketHoleMarks: v },
              },
            })
          }
        />
        <p className="text-xs text-gray-500 -mt-2">
          Through-drill points on side panels for Kreg jig alignment
        </p>
      </Section>

      <Section
        title="Back Stretchers"
        defaultOpen={false}
        badge={features.backStretchers.enabled ? 'on' : undefined}
      >
        <Toggle
          label="Enable Back Stretchers"
          checked={features.backStretchers.enabled}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                backStretchers: { ...features.backStretchers, enabled: v },
              },
            })
          }
        />
        <p className="text-xs text-gray-500 -mt-2">
          Horizontal rails at the rear for structural reinforcement
        </p>
        {features.backStretchers.enabled && (
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <Toggle
                label="Top Stretcher"
                checked={features.backStretchers.top}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      backStretchers: { ...features.backStretchers, top: v },
                    },
                  })
                }
              />
              <Toggle
                label="Bottom Stretcher"
                checked={features.backStretchers.bottom}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      backStretchers: { ...features.backStretchers, bottom: v },
                    },
                  })
                }
              />
            </div>
            <NumberInput
              label="Stretcher Height"
              value={features.backStretchers.height}
              onChange={(v) =>
                onUpdate({
                  features: {
                    ...features,
                    backStretchers: { ...features.backStretchers, height: v },
                  },
                })
              }
              min={25}
              max={150}
              showImperial={showImperial}
            />
          </div>
        )}
      </Section>

      <Section
        title="Front Stretchers"
        defaultOpen={false}
        badge={features.frontStretchers.enabled ? 'on' : undefined}
      >
        <Toggle
          label="Enable Front Stretchers"
          checked={features.frontStretchers.enabled}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                frontStretchers: { ...features.frontStretchers, enabled: v },
              },
            })
          }
        />
        <p className="text-xs text-gray-500 -mt-2">
          Horizontal rails at the front for door stops and reinforcement
        </p>
        {features.frontStretchers.enabled && (
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <Toggle
                label="Top Stretcher"
                checked={features.frontStretchers.top}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      frontStretchers: { ...features.frontStretchers, top: v },
                    },
                  })
                }
              />
              <Toggle
                label="Bottom Stretcher"
                checked={features.frontStretchers.bottom}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      frontStretchers: { ...features.frontStretchers, bottom: v },
                    },
                  })
                }
              />
            </div>
            <NumberInput
              label="Stretcher Height"
              value={features.frontStretchers.height}
              onChange={(v) =>
                onUpdate({
                  features: {
                    ...features,
                    frontStretchers: { ...features.frontStretchers, height: v },
                  },
                })
              }
              min={25}
              max={150}
              showImperial={showImperial}
            />
          </div>
        )}
      </Section>

      <Section
        title="Toe Kick"
        defaultOpen={false}
        badge={features.toeKick.enabled ? `${features.toeKick.height}mm` : undefined}
      >
        <Toggle
          label="Enable Toe Kick"
          checked={features.toeKick.enabled}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                toeKick: { ...features.toeKick, enabled: v },
              },
            })
          }
        />
        {features.toeKick.enabled && (
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <NumberInput
                label="Height"
                value={features.toeKick.height}
                onChange={(v) =>
                  onUpdate({
                    features: { ...features, toeKick: { ...features.toeKick, height: v } },
                  })
                }
                min={50}
                max={200}
                showImperial={showImperial}
              />
              <NumberInput
                label="Depth"
                value={features.toeKick.depth}
                onChange={(v) =>
                  onUpdate({
                    features: { ...features, toeKick: { ...features.toeKick, depth: v } },
                  })
                }
                min={25}
                max={150}
                showImperial={showImperial}
              />
            </div>
            <Toggle
              label="Generate Front Panel"
              checked={features.toeKick.generatePanel}
              onChange={(v) =>
                onUpdate({
                  features: {
                    ...features,
                    toeKick: { ...features.toeKick, generatePanel: v },
                  },
                })
              }
            />
          </div>
        )}
      </Section>
    </>
  );
}
