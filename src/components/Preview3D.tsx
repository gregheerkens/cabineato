'use client';

/**
 * 3D Preview Component
 *
 * Renders the cabinet assembly in 3D using React Three Fiber.
 * Supports orbit controls, camera reset, exploded view, toe-kick notch geometry,
 * and component selection/highlighting.
 */

import React, { useMemo, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, Html } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { Assembly, Component, ComponentRole, NotchFeature } from '@/lib/types';
import { formatAsInches } from '@/lib/types';
import { getFlatDimensions } from '@/lib/nesting/flatDimensions';

const ROLE_COLORS: Record<ComponentRole, string> = {
  side_panel_left: '#8B4513',
  side_panel_right: '#8B4513',
  top_panel: '#A0522D',
  bottom_panel: '#A0522D',
  back_panel: '#D2B48C',
  shelf: '#DEB887',
  fixed_shelf: '#DEB887',
  adjustable_shelf: '#DEB887',
  drawer_front: '#CD853F',
  drawer_side: '#F5DEB3',
  drawer_back: '#F5DEB3',
  drawer_bottom: '#FFE4C4',
  toe_kick_panel: '#A0522D',
  runner_strip: '#CD853F',
  back_stretcher: '#A0522D',
  door_slab: '#CD853F',
  front_stretcher: '#A0522D',
};

const SCALE = 0.01; // 1 scene unit = 100mm

/**
 * Build extruded side-panel geometry with a real toe-kick notch cut out.
 */
function useNotchedSideGeometry(
  thickness: number,
  height: number,
  depth: number,
  notch: NotchFeature | undefined
): THREE.ExtrudeGeometry | null {
  return useMemo(() => {
    if (!notch) return null;

    // Shape in the YZ plane: x_shape = Z (0..depth), y_shape = Y (0..height)
    // Toe kick notch is always at the FRONT bottom (Z = 0..notch.width, Y = 0..notch.height)
    const shape = new THREE.Shape();
    const nw = notch.width * SCALE;
    const nh = notch.height * SCALE;
    const d = depth * SCALE;
    const h = height * SCALE;

    shape.moveTo(nw, 0);
    shape.lineTo(d, 0);
    shape.lineTo(d, h);
    shape.lineTo(0, h);
    shape.lineTo(0, nh);
    shape.lineTo(nw, nh);
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: thickness * SCALE,
      bevelEnabled: false,
    });

    // ExtrudeGeometry extrudes along +Z from XY plane.
    // Rotate +90° around Y so shape X -> -Z, then flip: better to rotateY(-PI/2) so shape X -> +Z and extrusion -> +X.
    // Wait: with rotateY(-PI/2): (x, y, z) -> (-z, y, x). Shift X by +thickness*SCALE so extrusion spans [0, thickness].
    geom.rotateY(-Math.PI / 2);
    geom.translate(thickness * SCALE, 0, 0);
    return geom;
  }, [thickness, height, depth, notch]);
}

function Panel({
  component,
  selected,
  onSelect,
}: {
  component: Component;
  selected: boolean;
  onSelect?: (id: string) => void;
}) {
  const [width, height, depth] = component.dimensions;
  const [posX, posY, posZ] = component.position;
  const color = ROLE_COLORS[component.role] || '#888888';

  const isSidePanel =
    component.role === 'side_panel_left' || component.role === 'side_panel_right';
  const notch = isSidePanel
    ? component.features.find((f): f is NotchFeature => f.type === 'notch')
    : undefined;

  const notchedGeometry = useNotchedSideGeometry(width, height, depth, notch);

  if (notchedGeometry) {
    return (
      <mesh
        geometry={notchedGeometry}
        position={[posX * SCALE, posY * SCALE, posZ * SCALE]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.(component.id);
        }}
      >
        <meshStandardMaterial
          color={color}
          transparent={selected}
          opacity={selected ? 0.85 : 1}
          emissive={selected ? '#3b82f6' : '#000000'}
          emissiveIntensity={selected ? 0.3 : 0}
        />
      </mesh>
    );
  }

  return (
    <mesh
      position={[
        (posX + width / 2) * SCALE,
        (posY + height / 2) * SCALE,
        (posZ + depth / 2) * SCALE,
      ]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.(component.id);
      }}
    >
      <boxGeometry args={[width * SCALE, height * SCALE, depth * SCALE]} />
      <meshStandardMaterial
        color={color}
        transparent={selected}
        opacity={selected ? 0.85 : 1}
        emissive={selected ? '#3b82f6' : '#000000'}
        emissiveIntensity={selected ? 0.3 : 0}
      />
    </mesh>
  );
}

function AssemblyView({
  assembly,
  selectedId,
  onSelectComponent,
  exploded = false,
}: {
  assembly: Assembly;
  selectedId?: string;
  onSelectComponent?: (id: string) => void;
  exploded?: boolean;
}) {
  const centerOffset = useMemo(() => {
    const { w, h, d } = assembly.config.globalBounds;
    return {
      x: (-w / 2) * SCALE,
      y: (-h / 2) * SCALE,
      z: (-d / 2) * SCALE,
    };
  }, [assembly.config.globalBounds]);

  const getExplosionOffset = (role: ComponentRole): [number, number, number] => {
    if (!exploded) return [0, 0, 0];

    const offset = 0.5;
    switch (role) {
      case 'side_panel_left':
        return [-offset, 0, 0];
      case 'side_panel_right':
        return [offset, 0, 0];
      case 'top_panel':
        return [0, offset, 0];
      case 'bottom_panel':
      case 'toe_kick_panel':
        return [0, -offset, 0];
      case 'back_panel':
      case 'back_stretcher':
        return [0, 0, offset];
      case 'shelf':
      case 'fixed_shelf':
      case 'adjustable_shelf':
      case 'drawer_side':
        return [0, 0, -offset * 0.5];
      case 'drawer_front':
      case 'door_slab':
      case 'front_stretcher':
        return [0, 0, -offset];
      case 'drawer_back':
        return [0, 0, offset * 0.5];
      case 'drawer_bottom':
        return [0, -offset * 0.3, 0];
      case 'runner_strip':
        return [0, 0, -offset * 0.3];
      default:
        return [0, 0, 0];
    }
  };

  return (
    <group position={[centerOffset.x, centerOffset.y, centerOffset.z]}>
      {assembly.components.map((component) => {
        const [ex, ey, ez] = getExplosionOffset(component.role);
        return (
          <group key={component.id} position={[ex, ey, ez]}>
            <Panel
              component={component}
              selected={selectedId === component.id}
              onSelect={onSelectComponent}
            />
          </group>
        );
      })}
    </group>
  );
}

function LoadingFallback() {
  return (
    <Html center>
      <div className="text-gray-500 text-sm">Loading 3D preview...</div>
    </Html>
  );
}

function Scene({
  assembly,
  selectedId,
  onSelectComponent,
  exploded,
  controlsRef,
}: {
  assembly: Assembly;
  selectedId?: string;
  onSelectComponent?: (id: string) => void;
  exploded: boolean;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
      <directionalLight position={[-10, -10, -5]} intensity={0.35} />

      <Grid
        args={[20, 20]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#6e6e6e"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#9d4b4b"
        fadeDistance={30}
        fadeStrength={1}
        followCamera={false}
        position={[0, -assembly.config.globalBounds.h * SCALE * 0.5, 0]}
      />

      <Suspense fallback={<LoadingFallback />}>
        <AssemblyView
          assembly={assembly}
          selectedId={selectedId}
          onSelectComponent={onSelectComponent}
          exploded={exploded}
        />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        minDistance={2}
        maxDistance={25}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
      />
    </>
  );
}

export interface Preview3DProps {
  assembly: Assembly;
  selectedComponentId?: string;
  onSelectComponent?: (id: string) => void;
  showImperial?: boolean;
  className?: string;
}

export function Preview3D({
  assembly,
  selectedComponentId,
  onSelectComponent,
  showImperial = false,
  className = '',
}: Preview3DProps) {
  const [exploded, setExploded] = React.useState(false);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const selectedComponent = selectedComponentId
    ? assembly.components.find((c) => c.id === selectedComponentId)
    : undefined;

  const handleResetCamera = () => {
    controlsRef.current?.reset();
  };

  return (
    <div className={`relative bg-gray-100 rounded-lg overflow-hidden ${className}`}>
      {/* Controls overlay */}
      <div className="absolute top-2 left-2 z-10 flex gap-2">
        <button
          type="button"
          onClick={() => setExploded(!exploded)}
          className={`px-3 py-1 text-sm rounded shadow-sm transition-colors ${
            exploded
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
          }`}
        >
          {exploded ? 'Assembled' : 'Exploded'}
        </button>
        <button
          type="button"
          onClick={handleResetCamera}
          className="px-3 py-1 text-sm rounded shadow-sm bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 transition-colors"
        >
          Reset View
        </button>
      </div>

      {/* Component info overlay */}
      {selectedComponent && (
        <div className="absolute bottom-2 left-2 z-10 bg-white/95 px-3 py-2 rounded shadow-sm border border-gray-200">
          <p className="text-sm font-medium text-gray-900">{selectedComponent.label}</p>
          {(() => {
            const flat = getFlatDimensions(selectedComponent);
            return (
              <p className="text-xs text-gray-600">
                Cut: {flat.width} × {flat.height} × {selectedComponent.materialThickness}mm
                {showImperial && (
                  <span className="text-red-500 ml-1">
                    ({formatAsInches(flat.width)} × {formatAsInches(flat.height)})
                  </span>
                )}
              </p>
            );
          })()}
        </div>
      )}

      <Canvas
        camera={{ position: [8, 6, 8], fov: 50 }}
        shadows
        onPointerMissed={() => onSelectComponent?.('')}
      >
        <Scene
          assembly={assembly}
          selectedId={selectedComponentId}
          onSelectComponent={onSelectComponent}
          exploded={exploded}
          controlsRef={controlsRef}
        />
      </Canvas>
    </div>
  );
}

export default Preview3D;
