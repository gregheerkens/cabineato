/**
 * Accuracy & Export Regression Tests (v0.2.0)
 *
 * Verifies CNC physical accuracy across:
 * - Countersink depth formulas (82° / 90°) and COUNTERSINK layer export
 * - Diameter-based CNC drill layer routing (3mm, 4mm, 5mm, 8mm, 35mm)
 * - Right side panel coordinate mirroring vs. toe-kick notch
 * - Dogbone fillet geometry (center-to-corner distance === bitRadius)
 * - Vertical DXF slot placement
 * - Rotated nested SVG & DXF output
 * - Flat dimensions & Cut List completeness
 */

import { describe, it, expect } from 'vitest';
import makerjs from 'makerjs';
import {
  DEFAULT_ASSEMBLY_CONFIG,
  mergeAssemblyConfig,
  calculateCountersinkDepth,
} from '../types';
import {
  buildAssembly,
  generateLeftSidePanel,
  generateRightSidePanel,
  generateBackPanelDado,
  generateSidePanelHingePlateHoles,
  generateSidePanelShelfHoles,
  generateRectangleDogbones,
  generateNotchDogbones,
  getLayerFeatureCounts,
} from './index';
import {
  generateSVG,
  generateDXF,
  generateDXFModel,
  generateCutList,
  generateNestedSVGs,
  generateNestedDXFs,
} from '../export';
import { getFlatDimensions, nestParts } from '../nesting';
import type { CountersinkFeature, NotchFeature } from '../types';

describe('Countersink Geometry & Export', () => {
  it('computes accurate 82° and 90° countersink apex depths', () => {
    // 82°: (8/2) / tan(41°) ≈ 4.601mm
    expect(calculateCountersinkDepth(8, 82)).toBeCloseTo(4.601, 2);
    // 90°: (8/2) / tan(45°) = 4.000mm
    expect(calculateCountersinkDepth(8, 90)).toBeCloseTo(4.0, 3);
  });

  it('exports countersink circles onto the COUNTERSINK layer in SVG and DXF', () => {
    const config = mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      predrills: {
        ...DEFAULT_ASSEMBLY_CONFIG.predrills,
        assembly: {
          ...DEFAULT_ASSEMBLY_CONFIG.predrills.assembly,
          enabled: true,
          countersink: true,
          pilotDiameter: 3,
          countersinkDiameter: 9,
          countersinkAngle: 82,
        },
      },
    });

    const assembly = buildAssembly(config);
    const leftSide = assembly.components.find((c) => c.role === 'side_panel_left')!;
    const csFeatures = leftSide.features.filter(
      (f): f is CountersinkFeature => f.type === 'countersink'
    );
    expect(csFeatures.length).toBeGreaterThan(0);
    expect(csFeatures[0].countersinkDepth).toBeCloseTo(calculateCountersinkDepth(9, 82), 3);

    const svg = generateSVG(assembly);
    expect(svg).toContain('id="COUNTERSINK"');
    expect(svg).toContain('id="DRILL_3MM"');
    expect(svg).toContain('r="4.5"'); // 9mm / 2

    const dxf = generateDXF(assembly);
    expect(dxf).toContain('COUNTERSINK');
    expect(dxf).toContain('DRILL_3MM');
  });
});

describe('Side Panel Mirroring (Handedness)', () => {
  it('mirrors right side panel features relative to its bottom-right toe kick notch', () => {
    const config = mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      globalBounds: { w: 600, h: 720, d: 560 },
      backPanel: { ...DEFAULT_ASSEMBLY_CONFIG.backPanel, type: 'inset', insetDistance: 10, thickness: 6 },
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        doors: { ...DEFAULT_ASSEMBLY_CONFIG.features.doors, enabled: true, count: 2 },
        shelves: {
          ...DEFAULT_ASSEMBLY_CONFIG.features.shelves,
          adjustable: {
            ...DEFAULT_ASSEMBLY_CONFIG.features.shelves.adjustable,
            enabled: true,
            frontSetback: 37,
            rearSetback: 50,
          },
        },
      },
    });

    const d = config.globalBounds.d;

    // Right toe kick notch position should be positive at panelDepth - toeKick.depth
    const leftPanel = generateLeftSidePanel(config);
    const rightPanel = generateRightSidePanel(config);
    const leftNotch = leftPanel.features.find((f): f is NotchFeature => f.type === 'notch')!;
    const rightNotch = rightPanel.features.find((f): f is NotchFeature => f.type === 'notch')!;
    expect(leftNotch.pos[0]).toBe(0);
    expect(rightNotch.pos[0]).toBe(d - config.features.toeKick.depth);

    // Hinge plate holes: front edge is X=0 on left, X=d on right
    const leftHinges = generateSidePanelHingePlateHoles(config, 'left');
    const rightHinges = generateSidePanelHingePlateHoles(config, 'right');
    expect(leftHinges[0].pos[0]).toBeCloseTo(22.5, 2);
    expect(rightHinges[0].pos[0]).toBeCloseTo(d - 22.5, 2);

    // Inset back panel dado: near rear (X=d-13 on left, X=13 on right)
    const leftDado = generateBackPanelDado(config, 'left');
    const rightDado = generateBackPanelDado(config, 'right');
    expect(leftDado.path[0][0]).toBeCloseTo(d - 13, 2);
    expect(rightDado.path[0][0]).toBeCloseTo(13, 2);

    // Shelf pin holes with asymmetric setbacks mirror cleanly in X while keeping Y identical
    const leftPins = generateSidePanelShelfHoles(config, 'left');
    const rightPins = generateSidePanelShelfHoles(config, 'right');
    expect(leftPins[0].pos[0]).toBe(37);
    expect(rightPins[0].pos[0]).toBe(d - 37);
    expect(leftPins[0].pos[1]).toBe(rightPins[0].pos[1]);
  });
});

describe('Dogbone Geometry Accuracy', () => {
  it('places rectangle dogbone centers at exact distance bitRadius from each corner', () => {
    const bitDiameter = 6.35;
    const bitRadius = bitDiameter / 2;
    const dogbones = generateRectangleDogbones(10, 20, 100, 18, bitDiameter);

    expect(dogbones).toHaveLength(4);
    const corners: [number, number][] = [
      [10, 20],
      [110, 20],
      [110, 38],
      [10, 38],
    ];

    dogbones.forEach((db, i) => {
      const dist = Math.hypot(db.center[0] - corners[i][0], db.center[1] - corners[i][1]);
      expect(dist).toBeCloseTo(bitRadius, 5);
    });
  });

  it('places a single notch dogbone at exact distance bitRadius from the inner concave corner', () => {
    const bitDiameter = 6.35;
    const bitRadius = bitDiameter / 2;
    const dogbones = generateNotchDogbones(0, 0, 75, 100, 'bottom-left', bitDiameter);

    expect(dogbones).toHaveLength(1);
    const innerCorner: [number, number] = [75, 100];
    const dist = Math.hypot(
      dogbones[0].center[0] - innerCorner[0],
      dogbones[0].center[1] - innerCorner[1]
    );
    expect(dist).toBeCloseTo(bitRadius, 5);
  });
});

describe('Multi-Layer CNC Routing & Vertical DXF Slots', () => {
  it('routes 35mm hinge cups to DRILL_35MM and 3mm plate holes to DRILL_3MM', () => {
    const config = mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        doors: { ...DEFAULT_ASSEMBLY_CONFIG.features.doors, enabled: true, count: 1 },
      },
    });
    const assembly = buildAssembly(config);
    const counts = getLayerFeatureCounts(assembly);

    expect(counts.DRILL_35MM).toBeGreaterThan(0);
    expect(counts.DRILL_3MM).toBeGreaterThan(0);
    expect(counts.DRILL_5MM).toBeGreaterThan(0);

    const svg = generateSVG(assembly);
    expect(svg).toContain('id="DRILL_35MM"');
    expect(svg).toContain('id="DRILL_3MM"');
  });

  it('centers vertical inset back panel slots accurately in DXF', () => {
    const config = mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      globalBounds: { w: 600, h: 720, d: 560 },
      backPanel: { ...DEFAULT_ASSEMBLY_CONFIG.backPanel, type: 'inset', insetDistance: 10, thickness: 6 },
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        toeKick: { ...DEFAULT_ASSEMBLY_CONFIG.features.toeKick, enabled: false },
      },
    });

    const assembly = buildAssembly(config);
    const model = generateDXFModel(assembly, { includeDogbones: false, margin: 0 });
    const leftPocket = model.models?.POCKET_DADO?.models?.side_panel_left;
    expect(leftPocket).toBeDefined();

    const extents = makerjs.measure.modelExtents(leftPocket!);
    expect(extents).not.toBeNull();
    // Left side panel is placed at x=0, y=0; dado is at x = 560 - 10 - 3 = 547, width = 6 -> [544..550]
    expect(extents!.low[0]).toBeCloseTo(544, 1);
    expect(extents!.high[0]).toBeCloseTo(550, 1);
    // Vertical span: 0..720
    expect(extents!.low[1]).toBeCloseTo(0, 1);
    expect(extents!.high[1]).toBeCloseTo(720, 1);
  });
});

describe('Rotated Nested Exports & Cut List Completeness', () => {
  it('rotates geometry in nested SVG and DXF when packer sets rotated=true', () => {
    const config = mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      globalBounds: { w: 800, h: 400, d: 300 },
      backPanel: { ...DEFAULT_ASSEMBLY_CONFIG.backPanel, type: 'none' },
      features: {
        ...DEFAULT_ASSEMBLY_CONFIG.features,
        shelves: {
          ...DEFAULT_ASSEMBLY_CONFIG.features.shelves,
          adjustable: { ...DEFAULT_ASSEMBLY_CONFIG.features.shelves.adjustable, enabled: false },
        },
        toeKick: { ...DEFAULT_ASSEMBLY_CONFIG.features.toeKick, enabled: false },
      },
    });

    const assembly = buildAssembly(config);
    // Narrow bed forces wide top/bottom panels (764x300) to rotate to (300x764)
    const nesting = nestParts(assembly, {
      bedSize: [500, 1200],
      edgeMargin: 15,
      partSpacing: 8,
      allowRotation: true,
      bitDiameter: 6.35,
    });

    const hasRotated = nesting.sheets.some((s) => s.placements.some((p) => p.part.rotated));
    expect(hasRotated).toBe(true);

    const svgs = generateNestedSVGs(nesting, assembly.components);
    expect(svgs.some((f) => f.content.includes('rotate(90)'))).toBe(true);

    const dxfs = generateNestedDXFs(nesting, assembly.components);
    expect(dxfs.length).toBeGreaterThan(0);
    expect(dxfs[0].content).toContain('OUTSIDE_CUT');
  });

  it('includes adjustable shelves and true 2D flat dimensions in Cut List', () => {
    const config = mergeAssemblyConfig(DEFAULT_ASSEMBLY_CONFIG, {
      globalBounds: { w: 300, h: 720, d: 560 }, // Narrow deep cabinet!
    });
    const assembly = buildAssembly(config);

    // Adjustable shelf flat dimensions should preserve width=interiorW-1, height=depth (NOT swap!)
    const shelf = assembly.components.find((c) => c.role === 'adjustable_shelf')!;
    const flatShelf = getFlatDimensions(shelf);
    expect(flatShelf.width).toBe(shelf.dimensions[0]);
    expect(flatShelf.height).toBe(shelf.dimensions[2]);

    const markdown = generateCutList(assembly, { showImperial: false });
    expect(markdown).toContain('Adjustable Shelf 1');
    // Left Side Panel flat dimensions are 560 x 720 (not 18 x 720!)
    expect(markdown).toContain('| 1 | Left Side Panel | 560 | 720 | 18mm |');
  });
});
