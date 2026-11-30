// Nishan Vision and Document Geometry Types

export interface Point2D {
  x: number;
  y: number;
}

export interface QuadCorners {
  topLeft: Point2D;
  topRight: Point2D;
  bottomRight: Point2D;
  bottomLeft: Point2D;
}

// 3x3 matrix row-major representation:
// [ m00, m01, m02,
//   m10, m11, m12,
//   m20, m21, m22 ]
export type Matrix3x3 = [
  number, number, number,
  number, number, number,
  number, number, number
];

export type FrameStability = 'stable' | 'unstable' | 'unknown';
