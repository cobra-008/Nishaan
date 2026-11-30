// Nishan 3x3 Homography Matrix Solver & Projection
// Pure TypeScript implementation for AR document alignment

import { Point2D, QuadCorners, Matrix3x3 } from './types';
import { NormalizedBBox } from '../engine/validator';

export const IDENTITY_MATRIX: Matrix3x3 = [
  1, 0, 0,
  0, 1, 0,
  0, 0, 1,
];

/**
 * Returns an identity 3x3 matrix.
 */
export function identityMatrix(): Matrix3x3 {
  return [...IDENTITY_MATRIX];
}

/**
 * Applies a 3x3 homography matrix to a 2D point.
 */
export function applyHomography(point: Point2D, H: Matrix3x3): Point2D {
  const x = point.x;
  const y = point.y;

  const w = H[6] * x + H[7] * y + H[8];
  if (Math.abs(w) < 1e-7) {
    return { x, y };
  }

  const px = (H[0] * x + H[1] * y + H[2]) / w;
  const py = (H[3] * x + H[4] * y + H[5]) / w;

  return { x: px, y: py };
}

/**
 * Computes a 3x3 homography matrix mapping src quad to dst quad.
 * Uses Gaussian elimination to solve the 8x8 linear system for DLT with h22 = 1.
 */
export function computeHomography(src: QuadCorners, dst: QuadCorners): Matrix3x3 {
  const srcPts: Point2D[] = [src.topLeft, src.topRight, src.bottomRight, src.bottomLeft];
  const dstPts: Point2D[] = [dst.topLeft, dst.topRight, dst.bottomRight, dst.bottomLeft];

  // System A * h = b (8x8)
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = srcPts[i].x;
    const sy = srcPts[i].y;
    const dx = dstPts[i].x;
    const dy = dstPts[i].y;

    // Row 2*i: sx*h00 + sy*h01 + h02 - dx*sx*h20 - dx*sy*h21 = dx
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);

    // Row 2*i + 1: sx*h10 + sy*h11 + h12 - dy*sx*h20 - dy*sy*h21 = dy
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  const h = solve8x8(A, b);
  if (!h) {
    return identityMatrix();
  }

  return [
    h[0], h[1], h[2],
    h[3], h[4], h[5],
    h[6], h[7], 1.0,
  ];
}

/**
 * Inverts a 3x3 matrix.
 */
export function invertMatrix3x3(m: Matrix3x3): Matrix3x3 {
  const [
    a, b, c,
    d, e, f,
    g, h, i,
  ] = m;

  const det =
    a * (e * i - f * h) -
    b * (d * i - f * g) +
    c * (d * h - e * g);

  if (Math.abs(det) < 1e-9) {
    return identityMatrix();
  }

  const invDet = 1.0 / det;

  return [
    (e * i - f * h) * invDet,
    (c * h - b * i) * invDet,
    (b * f - c * e) * invDet,

    (f * g - d * i) * invDet,
    (a * i - c * g) * invDet,
    (c * d - a * f) * invDet,

    (d * h - e * g) * invDet,
    (b * g - a * h) * invDet,
    (a * e - b * d) * invDet,
  ];
}

/**
 * Projects a normalized bounding box through a homography matrix
 * and calculates the enclosing axis-aligned normalized bounding box.
 */
export function projectBBox(bbox: NormalizedBBox, H: Matrix3x3): NormalizedBBox {
  const corners: Point2D[] = [
    { x: bbox.x, y: bbox.y },
    { x: bbox.x + bbox.w, y: bbox.y },
    { x: bbox.x + bbox.w, y: bbox.y + bbox.h },
    { x: bbox.x, y: bbox.y + bbox.h },
  ];

  const projected = corners.map(p => applyHomography(p, H));

  const minX = Math.min(...projected.map(p => p.x));
  const maxX = Math.max(...projected.map(p => p.x));
  const minY = Math.min(...projected.map(p => p.y));
  const maxY = Math.max(...projected.map(p => p.y));

  return {
    x: Math.max(0, Math.min(1, minX)),
    y: Math.max(0, Math.min(1, minY)),
    w: Math.max(0.01, Math.min(1 - minX, maxX - minX)),
    h: Math.max(0.01, Math.min(1 - minY, maxY - minY)),
  };
}

/**
 * Projects a 4-corner polygon through a homography matrix.
 */
export function projectQuad(quad: QuadCorners, H: Matrix3x3): QuadCorners {
  return {
    topLeft: applyHomography(quad.topLeft, H),
    topRight: applyHomography(quad.topRight, H),
    bottomRight: applyHomography(quad.bottomRight, H),
    bottomLeft: applyHomography(quad.bottomLeft, H),
  };
}

/**
 * Solves 8x8 linear system Ax = b using Gaussian elimination with partial pivoting.
 */
function solve8x8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M: number[][] = [];

  for (let i = 0; i < n; i++) {
    M.push([...A[i], b[i]]);
  }

  for (let col = 0; col < n; col++) {
    // Find pivot
    let maxRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(M[row][col]) > maxVal) {
        maxVal = Math.abs(M[row][col]);
        maxRow = row;
      }
    }

    if (maxVal < 1e-9) {
      return null; // Singular matrix
    }

    // Swap pivot row
    if (maxRow !== col) {
      const temp = M[col];
      M[col] = M[maxRow];
      M[maxRow] = temp;
    }

    // Eliminate below
    for (let row = col + 1; row < n; row++) {
      const factor = M[row][col] / M[col][col];
      M[row][col] = 0;
      for (let k = col + 1; k <= n; k++) {
        M[row][k] -= factor * M[col][k];
      }
    }
  }

  // Back-substitution
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = M[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= M[i][j] * x[j];
    }
    x[i] = sum / M[i][i];
  }

  return x;
}
