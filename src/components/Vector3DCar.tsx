import React, { useId } from 'react';

interface Vector3DCarProps {
  direction: 'up' | 'down';
  className?: string;
}

/**
 * Detailed Waze/Uber-style 3D-shaded vector car SVG viewed from a slight
 * 3D rear-angle (upward traffic) or front-angle (downward oncoming traffic).
 */
export const Vector3DCar: React.FC<Vector3DCarProps> = ({ direction, className = '' }) => {
  const isUpward = direction === 'up';
  const instanceId = useId().replace(/:/g, '');
  const uid = `${isUpward ? 'up' : 'down'}-${instanceId}`;

  return (
    <svg
      viewBox="-36 -54 72 136"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        {/* Soft radial blur gradient for grounded drop shadow (GPU-friendly 60fps) */}
        <radialGradient id={`car-shadow-blur-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#020617" stopOpacity="0.45" />
          <stop offset="58%" stopColor="#020617" stopOpacity="0.34" />
          <stop offset="85%" stopColor="#020617" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#020617" stopOpacity="0" />
        </radialGradient>

        {/* Metallic paint curvature: crisp silver-white upward / soft ice-blue oncoming */}
        <linearGradient id={`car-body-paint-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor={isUpward ? '#F8FAFC' : '#E0F2FE'} />
          <stop offset="55%" stopColor={isUpward ? '#E2E8F0' : '#BAE6FD'} />
          <stop offset="100%" stopColor={isUpward ? '#CBD5E1' : '#93C5FD'} />
        </linearGradient>

        {/* Sculpted side shading for 3D cylindrical fender highlight */}
        <linearGradient id={`car-side-highlight-${uid}`} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.45" />
          <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="78%" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#64748B" stopOpacity="0.45" />
        </linearGradient>

        {/* Forward headlight beam cone gradient for oncoming downward traffic */}
        <linearGradient id={`headlight-cone-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#FDE68A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
        </linearGradient>

        {/* Subtle rear taillight glow */}
        <linearGradient id={`taillight-glow-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#F97316" stopOpacity="0.7" />
          <stop offset="60%" stopColor="#EF4444" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 1. Ground Drop Shadow: soft dark blurred oval slightly offset underneath */}
      <ellipse
        cx="1.5"
        cy="4"
        rx="22"
        ry="38"
        fill={`url(#car-shadow-blur-${uid})`}
      />

      {/* Downward oncoming headlight light cones projecting onto road ahead */}
      {!isUpward && (
        <g>
          <path
            d="M -14 33 L -28 80 L -2 80 L -7 33 Z"
            fill={`url(#headlight-cone-${uid})`}
          />
          <path
            d="M 14 33 L 28 80 L 2 80 L 7 33 Z"
            fill={`url(#headlight-cone-${uid})`}
          />
        </g>
      )}

      {/* Upward subtle rear taillight emission trails */}
      {isUpward && (
        <g>
          <path
            d="M -15 33 L -20 66 L -6 66 L -8 33 Z"
            fill={`url(#taillight-glow-${uid})`}
          />
          <path
            d="M 15 33 L 20 66 L 6 66 L 8 33 Z"
            fill={`url(#taillight-glow-${uid})`}
          />
        </g>
      )}

      {/* 2. Side-View Mirrors (protruding width="4" height="6") */}
      <rect
        x="-22.5"
        y={isUpward ? '-10' : '2'}
        width="4"
        height="6"
        rx="1.6"
        fill={isUpward ? '#E2E8F0' : '#BAE6FD'}
        stroke="#475569"
        strokeWidth="0.6"
      />
      <rect
        x="18.5"
        y={isUpward ? '-10' : '2'}
        width="4"
        height="6"
        rx="1.6"
        fill={isUpward ? '#E2E8F0' : '#BAE6FD'}
        stroke="#475569"
        strokeWidth="0.6"
      />

      {/* 2. Sculpted Aerodynamic Car Body (width="38" height="68" inside x=-19..+19, y=-34..+34) */}
      <path
        d={
          isUpward
            ? 'M -17 -26 C -17 -32 -10 -34 0 -34 C 10 -34 17 -32 17 -26 L 19 -14 C 19.5 -7 19.5 8 19 16 L 18 28 C 17.5 32.5 11 34 0 34 C -11 34 -17.5 32.5 -18 28 L -19 16 C -19.5 8 -19.5 -7 -19 -14 Z'
            : 'M -18 -28 C -17.5 -32.5 -11 -34 0 -34 C 11 -34 17.5 -32.5 18 -28 L 19 -16 C 19.5 -8 19.5 7 19 14 L 17 26 C 17 32 10 34 0 34 C -10 34 -17 32 -17 26 L -19 14 C -19.5 7 -19.5 -8 -19 -16 Z'
        }
        fill={`url(#car-body-paint-${uid})`}
      />

      {/* Subtle metallic curvature overlay & wheel-arch fender definition */}
      <rect
        x="-19"
        y="-34"
        width="38"
        height="68"
        rx="13"
        fill={`url(#car-side-highlight-${uid})`}
        opacity="0.35"
      />

      {/* Hood / decklid sculptural crease lines */}
      {isUpward ? (
        <>
          <path d="M -11 -29 Q -9 -19 -10 -15" stroke="#94A3B8" strokeWidth="0.9" strokeOpacity="0.55" strokeLinecap="round" />
          <path d="M 11 -29 Q 9 -19 10 -15" stroke="#94A3B8" strokeWidth="0.9" strokeOpacity="0.55" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M -11 29 Q -9 18 -10 13" stroke="#60A5FA" strokeWidth="0.9" strokeOpacity="0.55" strokeLinecap="round" />
          <path d="M 11 29 Q 9 18 10 13" stroke="#60A5FA" strokeWidth="0.9" strokeOpacity="0.55" strokeLinecap="round" />
        </>
      )}

      {/* 3. Recessed Cabin & Tinted Windows (#0F172A windows + #1E293B angled roof) */}
      {/* Outer dark-tinted glass greenhouse */}
      <path
        d={
          isUpward
            ? 'M -12.5 -16 C -11 -21 11 -21 12.5 -16 L 14.5 14 C 13 22 -13 22 -14.5 14 Z'
            : 'M -14 -14 C -12 -21 12 -21 14 -14 L 13 17 C 11 23 -11 23 -13 17 Z'
        }
        fill="#0F172A"
      />

      {/* Side window recesses */}
      <path
        d={
          isUpward
            ? 'M -13.5 -10 L -15 -6 L -15 11 L -13.8 14 Z'
            : 'M -14.2 -12 L -15.2 -8 L -14.8 9 L -13.2 13 Z'
        }
        fill="#0F172A"
      />
      <path
        d={
          isUpward
            ? 'M 13.5 -10 L 15 -6 L 15 11 L 13.8 14 Z'
            : 'M 14.2 -12 L 15.2 -8 L 14.8 9 L 13.2 13 Z'
        }
        fill="#0F172A"
      />

      {/* Darker angled roof panel (#1E293B) */}
      <path
        d={
          isUpward
            ? 'M -9.5 -7 C -9 -9 9 -9 9.5 -7 L 10.5 8 C 9.5 10.5 -9.5 10.5 -10.5 8 Z'
            : 'M -10 -10 C -9 -12 9 -12 10 -10 L 9.5 6 C 8.5 8.5 -8.5 8.5 -9.5 6 Z'
        }
        fill="#1E293B"
        stroke="#334155"
        strokeWidth="0.7"
      />

      {/* Subtle diagonal white glass highlight streak across windshield */}
      {isUpward ? (
        <>
          <polygon
            points="-9,12 -3,12 4,19 -2,19"
            fill="#FFFFFF"
            fillOpacity="0.24"
          />
          <polygon
            points="-8,-17 -4,-17 1,-10 -3,-10"
            fill="#FFFFFF"
            fillOpacity="0.2"
          />
        </>
      ) : (
        <polygon
          points="-9,8 -2,8 6,19 -1,19"
          fill="#FFFFFF"
          fillOpacity="0.26"
        />
      )}

      {/* 4. Realistic Headlights & Taillights */}
      {isUpward ? (
        /* Upward rear-angle: two sharp glowing red-orange LED taillights (#F97316 / #EF4444) */
        <g>
          <rect x="-15.5" y="29" width="8.5" height="3.6" rx="1.6" fill="#EF4444" />
          <rect x="-14.5" y="29.6" width="6.5" height="2" rx="1" fill="#F97316" />
          <rect x="7" y="29" width="8.5" height="3.6" rx="1.6" fill="#EF4444" />
          <rect x="8" y="29.6" width="6.5" height="2" rx="1" fill="#F97316" />
          {/* Rear trunk license recess */}
          <rect x="-4.5" y="32" width="9" height="1.6" rx="0.8" fill="#64748B" fillOpacity="0.7" />
        </g>
      ) : (
        /* Downward oncoming front-angle: two crisp white/warm-amber headlights (#FEF3C7) */
        <g>
          <rect x="-15" y="28.5" width="7.5" height="3.8" rx="1.7" fill="#FEF3C7" />
          <rect x="7.5" y="28.5" width="7.5" height="3.8" rx="1.7" fill="#FEF3C7" />
          {/* Front subtle grille recess */}
          <rect x="-5.5" y="31.2" width="11" height="2" rx="1" fill="#1E293B" fillOpacity="0.8" />
        </g>
      )}
    </svg>
  );
};
