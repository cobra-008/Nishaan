// Nishan Document Tracker & Anti-Drift Stability Engine
// Manages corner smoothing, camera homography tracking, and motion stability

import { Accelerometer, Gyroscope } from 'expo-sensors';
import { Point2D, QuadCorners, Matrix3x3, FrameStability } from './types';
import { computeHomography, identityMatrix } from './homography';

// Default portrait A4 document frame normalized to 1.0 x 1.0
export const DEFAULT_A4_FRAME: QuadCorners = {
  topLeft: { x: 0.08, y: 0.12 },
  topRight: { x: 0.92, y: 0.12 },
  bottomRight: { x: 0.92, y: 0.88 },
  bottomLeft: { x: 0.08, y: 0.88 },
};

// Stability thresholds
const ACCEL_VARIANCE_THRESHOLD = 0.08;
const GYRO_SPEED_THRESHOLD = 0.05; // rad/s
const WINDOW_SIZE = 10;
const CORNER_SMOOTHING_ALPHA = 0.35; // Exponential moving average weight

export interface StabilityMetrics {
  isStable: boolean;
  stability: FrameStability;
  accelVariance: number;
  gyroMagnitude: number;
}

export class DocumentTracker {
  private capturedCorners: QuadCorners = { ...DEFAULT_A4_FRAME };
  private currentCorners: QuadCorners = { ...DEFAULT_A4_FRAME };
  private smoothedCorners: QuadCorners = { ...DEFAULT_A4_FRAME };

  // Sensor rolling windows
  private accelWindow: { x: number; y: number; z: number }[] = [];
  private gyroWindow: { x: number; y: number; z: number }[] = [];
  private accelSubscription: any = null;
  private gyroSubscription: any = null;

  private onStabilityChange?: (metrics: StabilityMetrics) => void;
  private lastStability: FrameStability = 'stable';

  constructor() {
    this.capturedCorners = { ...DEFAULT_A4_FRAME };
    this.currentCorners = { ...DEFAULT_A4_FRAME };
    this.smoothedCorners = { ...DEFAULT_A4_FRAME };
  }

  /**
   * Start listening to device sensors for anti-drift detection.
   */
  public startTracking(onStability?: (metrics: StabilityMetrics) => void) {
    this.onStabilityChange = onStability;
    try {
      Accelerometer.setUpdateInterval(100);
      Gyroscope.setUpdateInterval(100);

      this.accelSubscription = Accelerometer.addListener((data) => {
        this.accelWindow.push(data);
        if (this.accelWindow.length > WINDOW_SIZE) {
          this.accelWindow.shift();
        }
        this.evaluateStability();
      });

      this.gyroSubscription = Gyroscope.addListener((data) => {
        this.gyroWindow.push(data);
        if (this.gyroWindow.length > WINDOW_SIZE) {
          this.gyroWindow.shift();
        }
        this.evaluateStability();
      });
    } catch {
      // Running in environment without sensors (e.g. simulator)
      this.lastStability = 'stable';
      if (this.onStabilityChange) {
        this.onStabilityChange({
          isStable: true,
          stability: 'stable',
          accelVariance: 0,
          gyroMagnitude: 0,
        });
      }
    }
  }

  /**
   * Stop sensor subscriptions.
   */
  public stopTracking() {
    if (this.accelSubscription) {
      this.accelSubscription.remove();
      this.accelSubscription = null;
    }
    if (this.gyroSubscription) {
      this.gyroSubscription.remove();
      this.gyroSubscription = null;
    }
    this.accelWindow = [];
    this.gyroWindow = [];
  }

  /**
   * Sets the reference quad when photo is captured.
   */
  public setCapturedCorners(corners: QuadCorners) {
    this.capturedCorners = { ...corners };
    this.currentCorners = { ...corners };
    this.smoothedCorners = { ...corners };
  }

  /**
   * Updates current tracked corners with exponential moving average smoothing.
   */
  public updateCurrentCorners(corners: QuadCorners): QuadCorners {
    this.currentCorners = corners;
    this.smoothedCorners = {
      topLeft: this.smoothPoint(this.smoothedCorners.topLeft, corners.topLeft),
      topRight: this.smoothPoint(this.smoothedCorners.topRight, corners.topRight),
      bottomRight: this.smoothPoint(this.smoothedCorners.bottomRight, corners.bottomRight),
      bottomLeft: this.smoothPoint(this.smoothedCorners.bottomLeft, corners.bottomLeft),
    };
    return this.smoothedCorners;
  }

  /**
   * Computes the 3x3 homography matrix between captured corners and current smoothed corners.
   */
  public getHomographyMatrix(): Matrix3x3 {
    if (!this.capturedCorners || !this.smoothedCorners) {
      return identityMatrix();
    }
    return computeHomography(this.capturedCorners, this.smoothedCorners);
  }

  /**
   * Returns current smoothed corners.
   */
  public getSmoothedCorners(): QuadCorners {
    return { ...this.smoothedCorners };
  }

  private smoothPoint(prev: Point2D, target: Point2D): Point2D {
    return {
      x: prev.x * (1 - CORNER_SMOOTHING_ALPHA) + target.x * CORNER_SMOOTHING_ALPHA,
      y: prev.y * (1 - CORNER_SMOOTHING_ALPHA) + target.y * CORNER_SMOOTHING_ALPHA,
    };
  }

  private evaluateStability() {
    if (this.accelWindow.length < 3) return;

    // Acceleration magnitude variance
    const mags = this.accelWindow.map(
      (a) => Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z)
    );
    const meanMag = mags.reduce((acc, m) => acc + m, 0) / mags.length;
    const accelVariance =
      mags.reduce((acc, m) => acc + Math.pow(m - meanMag, 2), 0) / mags.length;

    // Gyroscope magnitude
    let gyroMag = 0;
    if (this.gyroWindow.length > 0) {
      const latest = this.gyroWindow[this.gyroWindow.length - 1];
      gyroMag = Math.sqrt(
        latest.x * latest.x + latest.y * latest.y + latest.z * latest.z
      );
    }

    const isStable =
      accelVariance < ACCEL_VARIANCE_THRESHOLD && gyroMag < GYRO_SPEED_THRESHOLD;
    const stability: FrameStability = isStable ? 'stable' : 'unstable';

    if (stability !== this.lastStability) {
      this.lastStability = stability;
      if (this.onStabilityChange) {
        this.onStabilityChange({
          isStable,
          stability,
          accelVariance,
          gyroMagnitude: gyroMag,
        });
      }
    }
  }
}
