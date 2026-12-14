'use client';

import React from 'react';
import type { AssemblyConfig } from '@/lib/types';
import {
  BIT_DIAMETERS,
  ASSEMBLY_PREDRILL_DEFAULTS,
  calculateCountersinkDepth,
} from '@/lib/types';
import { NumberInput, SelectInput, Toggle, Section } from './FormControls';

interface Props {
  config: AssemblyConfig;
  onUpdate: (updates: Partial<AssemblyConfig>) => void;
  showImperial: boolean;
}

export function MachiningAndPredrillsSection({ config, onUpdate, showImperial }: Props) {
  const { predrills, machining, features } = config;
  const csAngle = predrills.assembly.countersinkAngle ?? ASSEMBLY_PREDRILL_DEFAULTS.COUNTERSINK_ANGLE;
  const csDepth = calculateCountersinkDepth(predrills.assembly.countersinkDiameter, csAngle);

  return (
    <>
      <Section
        title="Pre-Drills"
        defaultOpen={false}
        badge={predrills.assembly.enabled || predrills.slides.enabled ? 'on' : undefined}
      >
        <div className="space-y-3">
          <Toggle
            label="Assembly Pre-drills"
            checked={predrills.assembly.enabled}
            onChange={(v) =>
              onUpdate({
                predrills: {
                  ...predrills,
                  assembly: { ...predrills.assembly, enabled: v },
                },
              })
            }
          />
          <p className="text-xs text-gray-500">
            Pre-drilled pilot holes in side panels for screwing into top/bottom panels.
          </p>
          {predrills.assembly.enabled && (
            <div className="space-y-3 mt-2">
              <Toggle
                label="Add Countersink"
                checked={predrills.assembly.countersink}
                onChange={(v) =>
                  onUpdate({
                    predrills: {
                      ...predrills,
                      assembly: { ...predrills.assembly, countersink: v },
                    },
                  })
                }
              />
              <div className="grid grid-cols-2 gap-4">
                <NumberInput
                  label="Pilot Diameter"
                  value={predrills.assembly.pilotDiameter}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        assembly: { ...predrills.assembly, pilotDiameter: v },
                      },
                    })
                  }
                  min={2}
                  max={6}
                  step={0.5}
                  showImperial={showImperial}
                />
                {predrills.assembly.countersink && (
                  <NumberInput
                    label="Countersink Dia."
                    value={predrills.assembly.countersinkDiameter}
                    onChange={(v) =>
                      onUpdate({
                        predrills: {
                          ...predrills,
                          assembly: { ...predrills.assembly, countersinkDiameter: v },
                        },
                      })
                    }
                    min={4}
                    max={16}
                    step={0.5}
                    showImperial={showImperial}
                  />
                )}
              </div>

              {predrills.assembly.countersink && (
                <div className="space-y-1">
                  <SelectInput
                    label="Countersink Angle"
                    value={String(csAngle)}
                    onChange={(v) =>
                      onUpdate({
                        predrills: {
                          ...predrills,
                          assembly: {
                            ...predrills.assembly,
                            countersinkAngle: Number(v) as 82 | 90,
                          },
                        },
                      })
                    }
                    options={[
                      { value: '82', label: '82° (Imperial / US Standard)' },
                      { value: '90', label: '90° (Metric Standard)' },
                    ]}
                  />
                  <p className="text-xs text-gray-500">
                    Computed Z-depth (apex): <span className="font-medium text-gray-700">{csDepth.toFixed(2)}mm</span>
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <NumberInput
                  label="Edge Distance"
                  value={predrills.assembly.edgeDistance}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        assembly: { ...predrills.assembly, edgeDistance: v },
                      },
                    })
                  }
                  min={15}
                  max={100}
                  showImperial={showImperial}
                />
                <NumberInput
                  label="Screw Spacing"
                  value={predrills.assembly.screwSpacing}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        assembly: { ...predrills.assembly, screwSpacing: v },
                      },
                    })
                  }
                  min={50}
                  max={400}
                  showImperial={showImperial}
                />
              </div>
            </div>
          )}
        </div>

        {features.drawers.enabled && (
          <div className="border-t pt-4 mt-4 space-y-3">
            <Toggle
              label="Drawer Slide Pre-drills"
              checked={predrills.slides.enabled}
              onChange={(v) =>
                onUpdate({
                  predrills: {
                    ...predrills,
                    slides: { ...predrills.slides, enabled: v },
                  },
                })
              }
            />
            <p className="text-xs text-gray-500">
              Pre-drilled holes in side panels for mounting drawer slides.
            </p>
            {predrills.slides.enabled && (
              <div className="grid grid-cols-2 gap-4 mt-2">
                <NumberInput
                  label="Hole Diameter"
                  value={predrills.slides.holeDiameter}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        slides: { ...predrills.slides, holeDiameter: v },
                      },
                    })
                  }
                  min={3}
                  max={8}
                  step={0.5}
                  showImperial={showImperial}
                />
                <NumberInput
                  label="Front Offset"
                  value={predrills.slides.frontOffset}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        slides: { ...predrills.slides, frontOffset: v },
                      },
                    })
                  }
                  min={20}
                  max={100}
                  showImperial={showImperial}
                />
                <NumberInput
                  label="Hole Spacing"
                  value={predrills.slides.holeSpacing}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        slides: { ...predrills.slides, holeSpacing: v },
                      },
                    })
                  }
                  min={20}
                  max={100}
                  showImperial={showImperial}
                />
                <NumberInput
                  label="Holes Per Slide"
                  value={predrills.slides.holesPerSlide}
                  onChange={(v) =>
                    onUpdate({
                      predrills: {
                        ...predrills,
                        slides: { ...predrills.slides, holesPerSlide: v },
                      },
                    })
                  }
                  min={2}
                  max={6}
                  unit="holes"
                />
              </div>
            )}
          </div>
        )}
      </Section>

      <Section title="CNC Settings" defaultOpen={false}>
        <div className="grid grid-cols-2 gap-4">
          <SelectInput
            label="Router Bit Diameter"
            value={String(machining.bitDiameter)}
            onChange={(v) => onUpdate({ machining: { ...machining, bitDiameter: Number(v) } })}
            options={[
              { value: String(BIT_DIAMETERS.MM_6), label: '6mm' },
              { value: String(BIT_DIAMETERS.QUARTER_INCH), label: '6.35mm (1/4")' },
              { value: String(BIT_DIAMETERS.MM_8), label: '8mm' },
              { value: String(BIT_DIAMETERS.HALF_INCH), label: '12.7mm (1/2")' },
            ]}
          />
          <SelectInput
            label="Toolpath Compensation"
            value={machining.compensation}
            onChange={(v) =>
              onUpdate({
                machining: {
                  ...machining,
                  compensation: v as 'outside' | 'inside' | 'center',
                },
              })
            }
            options={[
              { value: 'outside', label: 'Outside (parts)' },
              { value: 'inside', label: 'Inside (holes)' },
              { value: 'center', label: 'On line' },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
