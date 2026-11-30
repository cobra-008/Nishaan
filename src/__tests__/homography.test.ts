// Tests for Homography Solver & Bounding Box Projection

import {
  identityMatrix,
  applyHomography,
  computeHomography,
  invertMatrix3x3,
  projectBBox,
} from '../vision/homography';
import { QuadCorners, Point2D } from '../vision/types';

describe('Homography Matrix Solver', () => {
  test('identityMatrix returns 3x3 identity', () => {
    const I = identityMatrix();
    expect(I).toEqual([
      1, 0, 0,
      0, 1, 0,
      0, 0, 1,
    ]);
  });

  test('applyHomography with identity leaves 2D point unchanged', () => {
    const I = identityMatrix();
    const pt: Point2D = { x: 0.25, y: 0.75 };
    const res = applyHomography(pt, I);
    expect(res.x).toBeCloseTo(0.25, 4);
    expect(res.y).toBeCloseTo(0.75, 4);
  });

  test('computeHomography maps unit square to translated square', () => {
    const src: QuadCorners = {
      topLeft: { x: 0, y: 0 },
      topRight: { x: 1, y: 0 },
      bottomRight: { x: 1, y: 1 },
      bottomLeft: { x: 0, y: 1 },
    };

    // Translated by (0.1, 0.2)
    const dst: QuadCorners = {
      topLeft: { x: 0.1, y: 0.2 },
      topRight: { x: 1.1, y: 0.2 },
      bottomRight: { x: 1.1, y: 1.2 },
      bottomLeft: { x: 0.1, y: 1.2 },
    };

    const H = computeHomography(src, dst);

    const projectedTL = applyHomography(src.topLeft, H);
    expect(projectedTL.x).toBeCloseTo(0.1, 3);
    expect(projectedTL.y).toBeCloseTo(0.2, 3);

    const projectedBR = applyHomography(src.bottomRight, H);
    expect(projectedBR.x).toBeCloseTo(1.1, 3);
    expect(projectedBR.y).toBeCloseTo(1.2, 3);
  });

  test('invertMatrix3x3 inverts translation matrix', () => {
    const H: [number, number, number, number, number, number, number, number, number] = [
      1, 0, 0.2,
      0, 1, 0.3,
      0, 0, 1,
    ];

    const inv = invertMatrix3x3(H);
    const pt: Point2D = { x: 0.5, y: 0.5 };
    const shifted = applyHomography(pt, H);
    const restored = applyHomography(shifted, inv);

    expect(restored.x).toBeCloseTo(0.5, 4);
    expect(restored.y).toBeCloseTo(0.5, 4);
  });

  test('projectBBox transforms bounding box correctly', () => {
    const I = identityMatrix();
    const bbox = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
    const projected = projectBBox(bbox, I);

    expect(projected.x).toBeCloseTo(0.1, 3);
    expect(projected.y).toBeCloseTo(0.2, 3);
    expect(projected.w).toBeCloseTo(0.3, 3);
    expect(projected.h).toBeCloseTo(0.4, 3);
  });
});
