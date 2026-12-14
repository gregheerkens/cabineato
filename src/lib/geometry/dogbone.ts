/**
 * Dogbone Fillet Processor
 *
 * Adds circular reliefs (dogbones) at internal corners of slots, dados, and notches
 * so that square mating panels seat fully when cut with a round CNC router bit.
 *
 * Geometry:
 * For a 90° internal corner cut by a round bit of radius R, the circle's perimeter
 * must pass through the sharp corner point. Moving the center along the 45° bisector
 * by distance R (i.e., ±R/√2 on each axis) ensures dist(center, corner) === R.
 */

import type { Vector2 } from '../types';

/**
 * Direction of the dogbone relative to the corner
 */
export type DogboneDirection = 'diagonal' | 'horizontal' | 'vertical';

/**
 * Dogbone fillet data
 */
export interface DogboneFillet {
  /** Center point of the dogbone circle */
  center: Vector2;
  /** Radius of the dogbone (bitDiameter / 2) */
  radius: number;
  /** The corner this dogbone is for */
  cornerIndex: number;
}

/**
 * Calculate the dogbone center position for a corner.
 *
 * For a diagonal dogbone on a 90° corner, the center is placed at distance
 * `bitRadius` along the angle bisector from the corner so the circle's
 * perimeter passes directly through the corner vertex.
 */
export function calculateDogboneCenter(
  corner: Vector2,
  bitRadius: number,
  prevPoint: Vector2,
  nextPoint: Vector2,
  direction: DogboneDirection = 'diagonal'
): Vector2 {
  const [cx, cy] = corner;
  const [px, py] = prevPoint;
  const [nx, ny] = nextPoint;

  const v1x = px - cx;
  const v1y = py - cy;
  const v2x = nx - cx;
  const v2y = ny - cy;

  if (direction === 'diagonal') {
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 === 0 || len2 === 0) {
      return corner;
    }

    const n1x = v1x / len1;
    const n1y = v1y / len1;
    const n2x = v2x / len2;
    const n2y = v2y / len2;

    const bisectorX = n1x + n2x;
    const bisectorY = n1y + n2y;
    const bisectorLen = Math.hypot(bisectorX, bisectorY);

    if (bisectorLen === 0) {
      return corner;
    }

    const bx = bisectorX / bisectorLen;
    const by = bisectorY / bisectorLen;

    // Distance = bitRadius ensures circle of radius bitRadius touches corner exactly
    return [cx + bx * bitRadius, cy + by * bitRadius];
  } else if (direction === 'horizontal') {
    const dirX = v1x !== 0 ? Math.sign(v1x) : Math.sign(v2x);
    return [cx + dirX * bitRadius, cy];
  } else {
    const dirY = v1y !== 0 ? Math.sign(v1y) : Math.sign(v2y);
    return [cx, cy + dirY * bitRadius];
  }
}

/**
 * Determine if a corner is internal (concave) for a counter-clockwise path.
 */
export function isInternalCorner(
  prevPoint: Vector2,
  corner: Vector2,
  nextPoint: Vector2
): boolean {
  const [px, py] = prevPoint;
  const [cx, cy] = corner;
  const [nx, ny] = nextPoint;

  const v1x = px - cx;
  const v1y = py - cy;
  const v2x = nx - cx;
  const v2y = ny - cy;

  const cross = v1x * v2y - v1y * v2x;
  return cross > 0;
}

/**
 * Generate dogbone fillets for a rectangular slot/pocket (all 4 corners are internal).
 */
export function generateRectangleDogbones(
  x: number,
  y: number,
  width: number,
  height: number,
  bitDiameter: number
): DogboneFillet[] {
  const bitRadius = bitDiameter / 2;
  const dogbones: DogboneFillet[] = [];

  const corners: Vector2[] = [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
  ];

  for (let i = 0; i < 4; i++) {
    const prev = corners[(i + 3) % 4];
    const curr = corners[i];
    const next = corners[(i + 1) % 4];

    const center = calculateDogboneCenter(curr, bitRadius, prev, next, 'diagonal');
    dogbones.push({
      center,
      radius: bitRadius,
      cornerIndex: i,
    });
  }

  return dogbones;
}

/**
 * Generate dogbone fillet for a corner notch (e.g. toe kick).
 *
 * A rectangular corner notch has exactly 1 internal (concave) 90° corner —
 * the inner corner where the two notch cuts meet inside the panel.
 * The two outer corners where the notch meets the panel perimeter are external
 * 270° corners that an outside-profile router bit cuts sharply without relief.
 */
export function generateNotchDogbones(
  x: number,
  y: number,
  width: number,
  height: number,
  corner: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right',
  bitDiameter: number
): DogboneFillet[] {
  const bitRadius = bitDiameter / 2;
  const step = bitRadius / Math.SQRT2;

  // Inner concave corner + direction back toward the open notch space
  let center: Vector2;

  switch (corner) {
    case 'bottom-left':
      // Inner corner is (x + width, y + height); open notch is toward (-x, -y)
      center = [x + width - step, y + height - step];
      break;
    case 'bottom-right':
      // Inner corner is (x, y + height); open notch is toward (+x, -y)
      center = [x + step, y + height - step];
      break;
    case 'top-left':
      // Inner corner is (x + width, y); open notch is toward (-x, +y)
      center = [x + width - step, y + step];
      break;
    case 'top-right':
      // Inner corner is (x, y); open notch is toward (+x, +y)
      center = [x + step, y + step];
      break;
  }

  return [
    {
      center,
      radius: bitRadius,
      cornerIndex: 0,
    },
  ];
}

/**
 * Apply dogbone fillets to a closed counter-clockwise path.
 */
export function applyDogbonesToPath(
  path: Vector2[],
  bitDiameter: number
): { path: Vector2[]; dogbones: DogboneFillet[] } {
  if (path.length < 3) {
    return { path, dogbones: [] };
  }

  const bitRadius = bitDiameter / 2;
  const dogbones: DogboneFillet[] = [];
  const modifiedPath: Vector2[] = [];

  for (let i = 0; i < path.length; i++) {
    const prev = path[(i + path.length - 1) % path.length];
    const curr = path[i];
    const next = path[(i + 1) % path.length];

    modifiedPath.push(curr);

    if (isInternalCorner(prev, curr, next)) {
      const center = calculateDogboneCenter(curr, bitRadius, prev, next, 'diagonal');
      dogbones.push({
        center,
        radius: bitRadius,
        cornerIndex: i,
      });
    }
  }

  return { path: modifiedPath, dogbones };
}
