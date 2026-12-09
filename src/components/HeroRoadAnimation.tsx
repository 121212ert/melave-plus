import React, { useEffect, useLayoutEffect, useRef } from 'react';
import {
  ACTIVE_PLAYBACK_RATE,
  buildPerspectiveKeyframes,
  IDLE_PLAYBACK_RATE,
  TRAFFIC_CYCLE_MS,
  type TrafficDirection,
} from '../utils/roadPerspective';
import { Vector3DCar } from './Vector3DCar';

interface HeroRoadAnimationProps {
  isActiveDrive: boolean;
}

interface TrafficSlot {
  id: string;
  direction: TrafficDirection;
  delayMs: number;
}

const TRAFFIC_SLOTS: readonly TrafficSlot[] = [
  { id: 'car-up-1', direction: 'up', delayMs: -2400 },
  { id: 'car-up-2', direction: 'up', delayMs: -7900 },
  { id: 'car-down-1', direction: 'down', delayMs: -4200 },
  { id: 'car-down-2', direction: 'down', delayMs: -9700 },
];

const DASH_ANIMATION_ID = 'road-dash-scroll';
const DASH_CYCLE_MS = 3000;
const RATE_TRANSITION_MS = 600;

export const HeroRoadAnimation: React.FC<HeroRoadAnimationProps> = React.memo(({ isActiveDrive }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dashRef = useRef<SVGGElement | null>(null);
  const carRefs = useRef<Array<HTMLDivElement | null>>([]);
  const currentRateRef = useRef<number>(
    isActiveDrive ? ACTIVE_PLAYBACK_RATE : IDLE_PLAYBACK_RATE
  );
  const hasInitializedRateRef = useRef<boolean>(false);

  // Lock car transforms strictly to live hero road geometry & update keyframes smoothly on resize
  useLayoutEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof stageEl.animate !== 'function') {
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const syncGeometry = () => {
      const rect = stageEl.getBoundingClientRect();
      const heroWidth = rect.width || 400;
      const heroHeight = rect.height || 409;

      TRAFFIC_SLOTS.forEach((slot, index) => {
        const carEl = carRefs.current[index];
        if (!carEl || typeof carEl.animate !== 'function') return;

        const keyframes = buildPerspectiveKeyframes(slot.direction, heroWidth, heroHeight, 28);
        const existing = carEl.getAnimations().find((anim) => anim.id === slot.id);

        if (existing && existing.effect instanceof KeyframeEffect) {
          existing.effect.setKeyframes(keyframes);
        } else {
          const anim = carEl.animate(keyframes, {
            id: slot.id,
            duration: TRAFFIC_CYCLE_MS,
            iterations: Infinity,
            easing: 'linear',
            delay: slot.delayMs,
          });
          anim.playbackRate = currentRateRef.current;
          if (reducedMotion) {
            anim.pause();
          }
        }
      });

      const dashEl = dashRef.current;
      if (dashEl && typeof dashEl.animate === 'function') {
        const existingDash = dashEl.getAnimations().find((anim) => anim.id === DASH_ANIMATION_ID);
        if (!existingDash) {
          const dashAnim = dashEl.animate(
            [
              { transform: 'translate3d(0, -60px, 0)' },
              { transform: 'translate3d(0, 0, 0)' },
            ],
            {
              id: DASH_ANIMATION_ID,
              duration: DASH_CYCLE_MS,
              iterations: Infinity,
              easing: 'linear',
            }
          );
          dashAnim.playbackRate = currentRateRef.current;
          if (reducedMotion) {
            dashAnim.pause();
          }
        }
      }
    };

    syncGeometry();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        syncGeometry();
      });
      observer.observe(stageEl);
    }

    return () => {
      observer?.disconnect();
      for (const carEl of carRefs.current) {
        if (!carEl) continue;
        for (const anim of carEl.getAnimations()) {
          anim.cancel();
        }
      }
      if (dashRef.current) {
        for (const anim of dashRef.current.getAnimations()) {
          anim.cancel();
        }
      }
    };
  }, []);

  // Smoothly accelerate/decelerate via Web Animations API without jumping or resetting positions
  useEffect(() => {
    const targetRate = isActiveDrive ? ACTIVE_PLAYBACK_RATE : IDLE_PLAYBACK_RATE;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyRateToAll = (rate: number) => {
      currentRateRef.current = rate;
      const animatedNodes: Array<Element | null> = [...carRefs.current, dashRef.current];
      for (const node of animatedNodes) {
        if (!node || typeof node.getAnimations !== 'function') continue;
        for (const anim of node.getAnimations()) {
          if (typeof anim.updatePlaybackRate === 'function') {
            anim.updatePlaybackRate(rate);
          } else {
            anim.playbackRate = rate;
          }
        }
      }
    };

    if (reducedMotion || !hasInitializedRateRef.current) {
      hasInitializedRateRef.current = true;
      applyRateToAll(targetRate);
      return;
    }

    const startRate = currentRateRef.current;
    if (Math.abs(startRate - targetRate) < 0.001) {
      applyRateToAll(targetRate);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / RATE_TRANSITION_MS);
      const easedT =
        rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
      const nextRate = startRate + (targetRate - startRate) * easedT;

      applyRateToAll(nextRate);

      if (rawT < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
    };
  }, [isActiveDrive]);

  return (
    <div
      ref={stageRef}
      data-testid="hero-road-animation"
      data-driving-mode={isActiveDrive ? 'active' : 'idle'}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* Existing perspective road geometry & lane layout (untouched) */}
      <svg
        className="h-full w-full"
        viewBox="0 0 390 420"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 135 0 L 255 0 L 325 420 L 65 420 Z"
          fill="#043A59"
          fillOpacity="0.16"
        />
        <path
          d="M 135 0 L 65 420"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeOpacity="0.14"
        />
        <path
          d="M 255 0 L 325 420"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeOpacity="0.14"
        />
        {/* Gentle scrolling center divider separating upward & oncoming lanes */}
        <g ref={dashRef} className="hero-perspective-dash">
          <line
            x1="195"
            y1="-60"
            x2="195"
            y2="480"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeDasharray="34 26"
            strokeLinecap="round"
            strokeOpacity="0.12"
          />
        </g>
      </svg>

      {/* Subtle parent traffic container; individual cars remain opacity: 1 for 0%-100% */}
      <div
        data-testid="traffic-layer"
        className="pointer-events-none absolute inset-0 opacity-40"
      >
        {TRAFFIC_SLOTS.map((slot, index) => (
          <div
            key={slot.id}
            ref={(el) => {
              carRefs.current[index] = el;
            }}
            data-testid="traffic-car"
            data-direction={slot.direction}
            className="hero-traffic-car absolute left-1/2 top-0 -ml-[36px] -mt-[54px] h-[136px] w-[72px] opacity-100"
          >
            <Vector3DCar direction={slot.direction} className="h-full w-full overflow-visible" />
          </div>
        ))}
      </div>
    </div>
  );
});
