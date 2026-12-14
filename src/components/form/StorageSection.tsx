'use client';

import React, { useState } from 'react';
import type {
  AssemblyConfig,
  DoorHanding,
  DoorUndercutEdge,
  DrawerPullType,
  DrawerRunnerMode,
} from '@/lib/types';
import { MATERIAL_THICKNESSES, DRAWER_PULL_DEFAULTS } from '@/lib/types';
import { NumberInput, SelectInput, Toggle, Section } from './FormControls';

interface Props {
  config: AssemblyConfig;
  onUpdate: (updates: Partial<AssemblyConfig>) => void;
  showImperial: boolean;
}

export function StorageSection({ config, onUpdate, showImperial }: Props) {
  const { features } = config;
  const { adjustable, fixed, runners } = features.shelves;

  const positionsString = fixed.positions.join(', ');
  const [editingPositions, setEditingPositions] = useState<string | null>(null);
  const fixedPositionsInput = editingPositions ?? positionsString;

  return (
    <>
      <Section
        title="Adjustable Shelves"
        badge={adjustable.enabled ? `${adjustable.count}` : undefined}
      >
        <Toggle
          label="Enable Shelf Pin Holes"
          checked={adjustable.enabled}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                shelves: {
                  ...features.shelves,
                  adjustable: { ...adjustable, enabled: v },
                  fixed: v ? { ...fixed, enabled: false } : fixed,
                },
              },
            })
          }
        />
        <p className="text-xs text-gray-500 -mt-2">Disables fixed shelf dados</p>
        {adjustable.enabled && (
          <div className="grid grid-cols-2 gap-4 mt-4">
            <NumberInput
              label="Number of Shelves"
              value={adjustable.count}
              onChange={(v) =>
                onUpdate({
                  features: {
                    ...features,
                    shelves: {
                      ...features.shelves,
                      adjustable: { ...adjustable, count: v },
                    },
                  },
                })
              }
              min={0}
              max={10}
              unit="shelves"
            />
            <NumberInput
              label="Front Setback"
              value={adjustable.frontSetback}
              onChange={(v) =>
                onUpdate({
                  features: {
                    ...features,
                    shelves: {
                      ...features.shelves,
                      adjustable: { ...adjustable, frontSetback: v },
                    },
                  },
                })
              }
              min={20}
              max={100}
              showImperial={showImperial}
            />
          </div>
        )}
      </Section>

      <Section
        title="Fixed Shelves (Dados)"
        defaultOpen={false}
        badge={fixed.enabled ? `${fixed.positions.length}` : undefined}
      >
        <Toggle
          label="Enable Fixed Shelves"
          checked={fixed.enabled}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                shelves: {
                  ...features.shelves,
                  fixed: { ...fixed, enabled: v },
                  adjustable: v ? { ...adjustable, enabled: false } : adjustable,
                },
              },
            })
          }
        />
        <p className="text-xs text-gray-500 -mt-2">Disables adjustable shelf pin holes</p>
        {fixed.enabled && (
          <div className="space-y-4 mt-4">
            <p className="text-xs text-gray-500">
              Enter positions as heights from the bottom interior (mm), comma-separated.
            </p>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700">
                Shelf Positions (mm from bottom)
              </label>
              <input
                type="text"
                value={fixedPositionsInput}
                onFocus={() => setEditingPositions(positionsString)}
                onChange={(e) => setEditingPositions(e.target.value)}
                onBlur={() => {
                  const raw = editingPositions ?? positionsString;
                  const positions = raw
                    .split(',')
                    .map((s) => parseFloat(s.trim()))
                    .filter((n) => !Number.isNaN(n) && n >= 0);
                  setEditingPositions(null);
                  onUpdate({
                    features: {
                      ...features,
                      shelves: { ...features.shelves, fixed: { ...fixed, positions } },
                    },
                  });
                }}
                placeholder="e.g. 200, 400"
                className="px-2 py-1 border border-gray-300 rounded text-sm bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <NumberInput
                label="Dado Depth"
                value={fixed.dadoDepth}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      shelves: { ...features.shelves, fixed: { ...fixed, dadoDepth: v } },
                    },
                  })
                }
                min={3}
                max={12}
                step={0.5}
                showImperial={showImperial}
              />
              <Toggle
                label="Use Secondary Thickness"
                checked={fixed.useSecondaryMaterial}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      shelves: {
                        ...features.shelves,
                        fixed: { ...fixed, useSecondaryMaterial: v },
                      },
                    },
                  })
                }
              />
            </div>
            {fixed.useSecondaryMaterial && (
              <SelectInput
                label="Fixed Shelf Thickness"
                value={String(
                  config.secondaryMaterial.fixedShelfThickness ?? MATERIAL_THICKNESSES.HALF_INCH
                )}
                onChange={(v) =>
                  onUpdate({
                    secondaryMaterial: {
                      ...config.secondaryMaterial,
                      fixedShelfThickness: Number(v),
                    },
                  })
                }
                options={[
                  { value: String(MATERIAL_THICKNESSES.MDF_6MM), label: '6mm MDF' },
                  { value: String(MATERIAL_THICKNESSES.QUARTER_INCH), label: '6.35mm (1/4")' },
                  { value: String(MATERIAL_THICKNESSES.HALF_INCH), label: '12.7mm (1/2")' },
                  { value: String(MATERIAL_THICKNESSES.STANDARD_18MM), label: '18mm (3/4")' },
                ]}
              />
            )}
          </div>
        )}
      </Section>

      <Section
        title="Drawers"
        defaultOpen={false}
        badge={features.drawers.enabled ? `${features.drawers.count}` : undefined}
      >
        <Toggle
          label="Enable Drawers"
          checked={features.drawers.enabled}
          onChange={(v) => {
            const nextCount = v && features.drawers.count === 0 ? 3 : features.drawers.count;
            onUpdate({
              features: {
                ...features,
                drawers: { ...features.drawers, enabled: v, count: nextCount },
                doors: v ? { ...features.doors, enabled: false } : features.doors,
              },
              predrills: v
                ? {
                    ...config.predrills,
                    slides: { ...config.predrills.slides, enabled: true },
                  }
                : config.predrills,
            });
          }}
        />
        <p className="text-xs text-gray-500 -mt-2">Mutually exclusive with doors.</p>
        {features.drawers.enabled && (
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <NumberInput
                label="Number of Drawers"
                value={features.drawers.count}
                onChange={(v) =>
                  onUpdate({
                    features: { ...features, drawers: { ...features.drawers, count: v } },
                  })
                }
                min={1}
                max={8}
                unit="drawers"
              />
              {!runners.enabled && (
                <NumberInput
                  label="Slide Clearance"
                  value={features.drawers.slideWidth}
                  onChange={(v) =>
                    onUpdate({
                      features: {
                        ...features,
                        drawers: { ...features.drawers, slideWidth: v },
                      },
                    })
                  }
                  min={10}
                  max={20}
                  step={0.1}
                  showImperial={showImperial}
                />
              )}
            </div>

            <div className="border-t pt-4">
              <h4 className="text-sm font-medium text-gray-600 mb-3">Pull/Handle Holes</h4>
              <SelectInput
                label="Pull Hole Type"
                value={features.drawers.pullHoles.type}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      drawers: {
                        ...features.drawers,
                        pullHoles: {
                          ...features.drawers.pullHoles,
                          type: v as DrawerPullType,
                        },
                      },
                    },
                  })
                }
                options={[
                  { value: 'none', label: 'None' },
                  { value: 'single', label: 'Single Hole (knob)' },
                  { value: 'double', label: 'Two Holes (bar pull)' },
                ]}
              />
              {features.drawers.pullHoles.type !== 'none' && (
                <div className="grid grid-cols-2 gap-4 mt-3">
                  <NumberInput
                    label="Hole Diameter"
                    value={features.drawers.pullHoles.holeDiameter}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          drawers: {
                            ...features.drawers,
                            pullHoles: { ...features.drawers.pullHoles, holeDiameter: v },
                          },
                        },
                      })
                    }
                    min={3}
                    max={12}
                    step={0.5}
                    showImperial={showImperial}
                  />
                  <NumberInput
                    label="Vertical Offset"
                    value={features.drawers.pullHoles.verticalOffset}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          drawers: {
                            ...features.drawers,
                            pullHoles: { ...features.drawers.pullHoles, verticalOffset: v },
                          },
                        },
                      })
                    }
                    min={20}
                    max={100}
                    showImperial={showImperial}
                  />
                </div>
              )}
              {features.drawers.pullHoles.type === 'double' && (
                <div className="mt-3">
                  <SelectInput
                    label="Hole Spacing"
                    value={String(features.drawers.pullHoles.holeSpacing)}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          drawers: {
                            ...features.drawers,
                            pullHoles: {
                              ...features.drawers.pullHoles,
                              holeSpacing: Number(v),
                            },
                          },
                        },
                      })
                    }
                    options={[
                      { value: String(DRAWER_PULL_DEFAULTS.SPACING_64MM), label: '64mm (2.5")' },
                      { value: String(DRAWER_PULL_DEFAULTS.SPACING_96MM), label: '96mm (3.75")' },
                      { value: String(DRAWER_PULL_DEFAULTS.SPACING_128MM), label: '128mm (5")' },
                      { value: String(DRAWER_PULL_DEFAULTS.SPACING_160MM), label: '160mm (6.3")' },
                    ]}
                  />
                </div>
              )}
            </div>

            <div className="border-t pt-4">
              <h4 className="text-sm font-medium text-gray-600 mb-3">Drawer Runners</h4>
              <Toggle
                label="Use Wooden Runners"
                checked={runners.enabled}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      shelves: {
                        ...features.shelves,
                        runners: { ...runners, enabled: v },
                      },
                    },
                  })
                }
              />
              <p className="text-xs text-gray-500 mt-1">
                Wooden strips as alternative to ball-bearing slides. One pair per drawer.
              </p>
              {runners.enabled && (
                <div className="space-y-3 mt-3">
                  <SelectInput
                    label="Runner Mode"
                    value={runners.mode}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          shelves: {
                            ...features.shelves,
                            runners: { ...runners, mode: v as DrawerRunnerMode },
                          },
                        },
                      })
                    }
                    options={[
                      { value: 'full_width', label: 'Full Width (drawer slides on runners)' },
                      { value: 'matching', label: 'Matching (wall + drawer runners)' },
                    ]}
                  />
                  <NumberInput
                    label="Front Setback"
                    value={runners.frontSetback}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          shelves: {
                            ...features.shelves,
                            runners: { ...runners, frontSetback: v },
                          },
                        },
                      })
                    }
                    min={20}
                    max={100}
                    showImperial={showImperial}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </Section>

      <Section
        title="Doors"
        defaultOpen={false}
        badge={features.doors.enabled ? `${features.doors.count}` : undefined}
      >
        <Toggle
          label="Enable Doors"
          checked={features.doors.enabled}
          onChange={(v) =>
            onUpdate({
              features: {
                ...features,
                doors: { ...features.doors, enabled: v },
                drawers: v ? { ...features.drawers, enabled: false } : features.drawers,
              },
            })
          }
        />
        <p className="text-xs text-gray-500 -mt-2">
          Slab doors with euro hinge boring. Mutually exclusive with drawers.
        </p>
        {features.doors.enabled && (
          <div className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <SelectInput
                label="Door Count"
                value={String(features.doors.count)}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      doors: { ...features.doors, count: Number(v) as 1 | 2 },
                    },
                  })
                }
                options={[
                  { value: '1', label: 'Single Door' },
                  { value: '2', label: 'Pair (Split)' },
                ]}
              />
              {features.doors.count === 1 && (
                <SelectInput
                  label="Hinge Side"
                  value={features.doors.handing}
                  onChange={(v) =>
                    onUpdate({
                      features: {
                        ...features,
                        doors: { ...features.doors, handing: v as DoorHanding },
                      },
                    })
                  }
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'right', label: 'Right' },
                  ]}
                />
              )}
            </div>
            <NumberInput
              label="Overlay Amount"
              value={features.doors.overlayAmount}
              onChange={(v) =>
                onUpdate({
                  features: {
                    ...features,
                    doors: { ...features.doors, overlayAmount: v },
                  },
                })
              }
              min={0}
              max={25}
              step={0.5}
              showImperial={showImperial}
            />

            <div className="border-t pt-4">
              <h4 className="text-sm font-medium text-gray-600 mb-3">Euro Hinges</h4>
              <div className="grid grid-cols-2 gap-4">
                <SelectInput
                  label="Hinges Per Door"
                  value={String(features.doors.hinges.count)}
                  onChange={(v) =>
                    onUpdate({
                      features: {
                        ...features,
                        doors: {
                          ...features.doors,
                          hinges: { ...features.doors.hinges, count: Number(v) },
                        },
                      },
                    })
                  }
                  options={[
                    { value: '2', label: '2 Hinges' },
                    { value: '3', label: '3 Hinges' },
                  ]}
                />
                <NumberInput
                  label="Edge Offset"
                  value={features.doors.hinges.edgeOffset}
                  onChange={(v) =>
                    onUpdate({
                      features: {
                        ...features,
                        doors: {
                          ...features.doors,
                          hinges: { ...features.doors.hinges, edgeOffset: v },
                        },
                      },
                    })
                  }
                  min={50}
                  max={200}
                  showImperial={showImperial}
                />
              </div>
              <div className="mt-3">
                <NumberInput
                  label="Cup Diameter"
                  value={features.doors.hinges.cupDiameter}
                  onChange={(v) =>
                    onUpdate({
                      features: {
                        ...features,
                        doors: {
                          ...features.doors,
                          hinges: { ...features.doors.hinges, cupDiameter: v },
                        },
                      },
                    })
                  }
                  min={25}
                  max={40}
                  step={0.5}
                  showImperial={showImperial}
                />
              </div>
            </div>

            <div className="border-t pt-4">
              <h4 className="text-sm font-medium text-gray-600 mb-3">Undercut Handle</h4>
              <Toggle
                label="Enable Undercut"
                checked={features.doors.undercut.enabled}
                onChange={(v) =>
                  onUpdate({
                    features: {
                      ...features,
                      doors: {
                        ...features.doors,
                        undercut: { ...features.doors.undercut, enabled: v },
                      },
                    },
                  })
                }
              />
              {features.doors.undercut.enabled && (
                <div className="space-y-3 mt-3">
                  <SelectInput
                    label="Edge"
                    value={features.doors.undercut.edge}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          doors: {
                            ...features.doors,
                            undercut: {
                              ...features.doors.undercut,
                              edge: v as DoorUndercutEdge,
                            },
                          },
                        },
                      })
                    }
                    options={[
                      { value: 'top', label: 'Top (centered)' },
                      { value: 'bottom', label: 'Bottom (centered)' },
                      { value: 'hinge_opposite', label: 'Hinge-Opposite (centered)' },
                      { value: 'top_corner_vertical', label: 'Top Corner (vertical)' },
                      { value: 'top_corner_horizontal', label: 'Top Corner (horizontal)' },
                      { value: 'bottom_corner_vertical', label: 'Bottom Corner (vertical)' },
                      { value: 'bottom_corner_horizontal', label: 'Bottom Corner (horizontal)' },
                    ]}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <NumberInput
                      label="Cutaway Length"
                      value={features.doors.undercut.length}
                      onChange={(v) =>
                        onUpdate({
                          features: {
                            ...features,
                            doors: {
                              ...features.doors,
                              undercut: { ...features.doors.undercut, length: v },
                            },
                          },
                        })
                      }
                      min={50}
                      max={300}
                      showImperial={showImperial}
                    />
                    <NumberInput
                      label="Cutaway Width"
                      value={features.doors.undercut.width}
                      onChange={(v) =>
                        onUpdate({
                          features: {
                            ...features,
                            doors: {
                              ...features.doors,
                              undercut: { ...features.doors.undercut, width: v },
                            },
                          },
                        })
                      }
                      min={20}
                      max={100}
                      showImperial={showImperial}
                    />
                  </div>
                  <NumberInput
                    label="Pocket Depth"
                    value={features.doors.undercut.depth}
                    onChange={(v) =>
                      onUpdate({
                        features: {
                          ...features,
                          doors: {
                            ...features.doors,
                            undercut: { ...features.doors.undercut, depth: v },
                          },
                        },
                      })
                    }
                    min={3}
                    max={15}
                    step={0.5}
                    showImperial={showImperial}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </Section>
    </>
  );
}
