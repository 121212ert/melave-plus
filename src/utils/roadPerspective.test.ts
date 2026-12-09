import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPerspectiveKeyframes,
  computeRoadFrameAtFraction,
  progressToRoadFraction,
  TARGET_LANE_OCCUPANCY,
  TRAVEL_BOTTOM_FRACTION,
  TRAVEL_TOP_FRACTION,
} from './roadPerspective';

test('computeRoadFrameAtFraction locks car body to 55% of lane width and exact lane centers', () => {
  const heroWidth = 390;
  const heroHeight = 420;
  const testFractions = [-0.15, 0, 0.5, 1, 1.1];

  for (const f of testFractions) {
    const up = computeRoadFrameAtFraction(f, 'up', heroWidth, heroHeight);
    const down = computeRoadFrameAtFraction(f, 'down', heroWidth, heroHeight);

    assert.ok(
      Math.abs(up.occupancyRatio - TARGET_LANE_OCCUPANCY) < 1e-9,
      `up occupancy at f=${f} should be 0.55, got ${up.occupancyRatio}`
    );
    assert.ok(
      Math.abs(down.occupancyRatio - TARGET_LANE_OCCUPANCY) < 1e-9,
      `down occupancy at f=${f} should be 0.55, got ${down.occupancyRatio}`
    );

    // At 390px wide, SVG units == CSS px:
    // Top f=0: lane width 60, right center +30, left center -30
    // Bottom f=1: lane width 130, right center +65, left center -65
    assert.ok(up.xPx > 0, 'upward car must be in right lane (+X)');
    assert.ok(down.xPx < 0, 'downward car must be in left lane (-X)');
    assert.ok(Math.abs(up.xPx - up.laneWidthPx / 2) < 1e-9);
    assert.ok(Math.abs(down.xPx + down.laneWidthPx / 2) < 1e-9);
    assert.ok(Math.abs(up.yPx - f * heroHeight) < 1e-9);
  }

  // Verify scales across responsive hero width (400px desktop)
  const desktopTop = computeRoadFrameAtFraction(0, 'up', 400, 409);
  const desktopBottom = computeRoadFrameAtFraction(1, 'up', 400, 409);
  assert.ok(
    Math.abs(desktopBottom.scale / desktopTop.scale - 130 / 60) < 1e-9,
    'scale ratio from bottom to top must match exact 130:60 road width ratio'
  );
});

test('progressToRoadFraction applies true 3D perspective foreshortening across full off-screen travel', () => {
  // Upward traffic travels bottom -> top
  const upStart = progressToRoadFraction(0, 'up');
  const upQ1 = progressToRoadFraction(0.25, 'up');
  const upQ3 = progressToRoadFraction(0.75, 'up');
  const upEnd = progressToRoadFraction(1, 'up');

  assert.ok(Math.abs(upStart - TRAVEL_BOTTOM_FRACTION) < 1e-9);
  assert.ok(Math.abs(upEnd - TRAVEL_TOP_FRACTION) < 1e-9);
  assert.ok(upStart > 1.1 && upEnd < -0.15, 'must cover -15% through 110% cleanly');

  const bottomForegroundDelta = Math.abs(upQ1 - upStart);
  const topHorizonDelta = Math.abs(upEnd - upQ3);
  assert.ok(
    bottomForegroundDelta > topHorizonDelta * 2,
    `bottom foreground pixel speed (${bottomForegroundDelta}) must be much faster than top horizon (${topHorizonDelta})`
  );

  // Downward traffic travels top -> bottom
  const downStart = progressToRoadFraction(0, 'down');
  const downQ1 = progressToRoadFraction(0.25, 'down');
  const downQ3 = progressToRoadFraction(0.75, 'down');
  const downEnd = progressToRoadFraction(1, 'down');

  assert.ok(Math.abs(downStart - TRAVEL_TOP_FRACTION) < 1e-9);
  assert.ok(Math.abs(downEnd - TRAVEL_BOTTOM_FRACTION) < 1e-9);
  assert.ok(
    Math.abs(downEnd - downQ3) > Math.abs(downQ1 - downStart) * 2,
    'downward oncoming traffic must accelerate across screen pixels as it approaches foreground'
  );
});

test('buildPerspectiveKeyframes produces GPU translate3d + scale transforms spanning 0..1', () => {
  const frames = buildPerspectiveKeyframes('up', 400, 409, 20);
  assert.equal(frames.length, 21);
  assert.equal(frames[0].offset, 0);
  assert.equal(frames[frames.length - 1].offset, 1);

  for (const frame of frames) {
    assert.match(frame.transform, /^translate3d\(-?\d+\.\d+px, -?\d+\.\d+px, 0\) scale\(\d+\.\d+\)$/);
  }
});
