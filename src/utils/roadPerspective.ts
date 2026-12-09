export type TrafficDirection = 'up' | 'down';

/** Road trapezoid geometry inside SVG viewBox="0 0 390 420" */
export const ROAD_SVG_WIDTH = 390;
export const ROAD_LANE_WIDTH_TOP_SVG = 60; // At y=0 (x=135..195 and 195..255)
export const ROAD_LANE_WIDTH_BOTTOM_SVG = 130; // At y=420 (x=65..195 and 195..325)
export const ROAD_LANE_WIDTH_DELTA_SVG = ROAD_LANE_WIDTH_BOTTOM_SVG - ROAD_LANE_WIDTH_TOP_SVG; // 70

/** Vector3DCar sculpted body width in SVG units (x=-19..+19 inside viewBox="-36 -54 72 136") */
export const CAR_BODY_SVG_WIDTH = 38;
export const TARGET_LANE_OCCUPANCY = 0.55;

/** Full-road travel bounds extending past -15% top and 110% bottom so 100% opaque cars clear both edges cleanly */
export const TRAVEL_TOP_FRACTION = -0.18;
export const TRAVEL_BOTTOM_FRACTION = 1.26;

export const TRAFFIC_CYCLE_MS = 11000;
export const IDLE_PLAYBACK_RATE = 1;
export const ACTIVE_PLAYBACK_RATE = 2.4;

export interface RoadFrameGeometry {
  fraction: number;
  laneWidthPx: number;
  xPx: number;
  yPx: number;
  scale: number;
  carBodyWidthPx: number;
  occupancyRatio: number;
}

export interface PerspectiveKeyframe {
  offset: number;
  transform: string;
  [key: string]: string | number | null | undefined;
}

/**
 * Exact lane width in SVG units along the road trapezoid at vertical fraction `f` (0 = top, 1 = bottom).
 */
export function getLaneWidthSvg(fraction: number): number {
  return ROAD_LANE_WIDTH_TOP_SVG + ROAD_LANE_WIDTH_DELTA_SVG * fraction;
}

/**
 * Exact horizontal center offset from the highway centerline (x=195) in SVG units.
 * Right lane (+): upward traffic; Left lane (-): downward oncoming traffic.
 */
export function getLaneCenterOffsetSvg(fraction: number, direction: TrafficDirection): number {
  const halfLaneWidth = getLaneWidthSvg(fraction) / 2;
  return direction === 'up' ? halfLaneWidth : -halfLaneWidth;
}

/**
 * Converts normalized constant-3D-speed animation progress `p in [0, 1]` into screen vertical fraction `f`.
 * Because screen lane width `W(f)` is inversely proportional to 3D distance `D`, linear interpolation of `1 / W(f)`
 * moves each car at constant physical speed in 3D space (faster near bottom foreground, decelerating toward horizon).
 */
export function progressToRoadFraction(
  progress: number,
  direction: TrafficDirection,
  topFraction = TRAVEL_TOP_FRACTION,
  bottomFraction = TRAVEL_BOTTOM_FRACTION
): number {
  const p = Math.min(1, Math.max(0, progress));
  const invTop = 1 / getLaneWidthSvg(topFraction);
  const invBottom = 1 / getLaneWidthSvg(bottomFraction);

  const invWidth =
    direction === 'up'
      ? invBottom + p * (invTop - invBottom)
      : invTop + p * (invBottom - invTop);

  const laneWidthSvg = 1 / invWidth;
  return (laneWidthSvg - ROAD_LANE_WIDTH_TOP_SVG) / ROAD_LANE_WIDTH_DELTA_SVG;
}

/**
 * Locks exact car X offset, Y position, and uniform scale to the road trapezoid's lane width
 * at vertical fraction `f` for a hero container of dimensions `(heroWidth, heroHeight)`.
 */
export function computeRoadFrameAtFraction(
  fraction: number,
  direction: TrafficDirection,
  heroWidth: number,
  heroHeight: number
): RoadFrameGeometry {
  const safeWidth = Math.max(1, heroWidth);
  const safeHeight = Math.max(1, heroHeight);

  const laneWidthSvg = getLaneWidthSvg(fraction);
  const laneWidthPx = (laneWidthSvg / ROAD_SVG_WIDTH) * safeWidth;
  const xPx = (getLaneCenterOffsetSvg(fraction, direction) / ROAD_SVG_WIDTH) * safeWidth;
  const yPx = fraction * safeHeight;

  const targetBodyWidthPx = TARGET_LANE_OCCUPANCY * laneWidthPx;
  const scale = targetBodyWidthPx / CAR_BODY_SVG_WIDTH;
  const carBodyWidthPx = CAR_BODY_SVG_WIDTH * scale;

  return {
    fraction,
    laneWidthPx,
    xPx,
    yPx,
    scale,
    carBodyWidthPx,
    occupancyRatio: carBodyWidthPx / laneWidthPx,
  };
}

/**
 * Generates dense GPU-composited `translate3d(x, y, 0) scale(s)` WAAPI keyframes
 * locked to the exact road perspective geometry.
 */
export function buildPerspectiveKeyframes(
  direction: TrafficDirection,
  heroWidth: number,
  heroHeight: number,
  steps = 28
): PerspectiveKeyframe[] {
  const count = Math.max(4, steps);
  const keyframes: PerspectiveKeyframe[] = [];

  for (let i = 0; i <= count; i++) {
    const offset = i / count;
    const fraction = progressToRoadFraction(offset, direction);
    const frame = computeRoadFrameAtFraction(fraction, direction, heroWidth, heroHeight);
    keyframes.push({
      offset,
      transform: `translate3d(${frame.xPx.toFixed(2)}px, ${frame.yPx.toFixed(2)}px, 0) scale(${frame.scale.toFixed(4)})`,
    });
  }

  return keyframes;
}
