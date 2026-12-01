import { useId } from 'react';
import './NordicPhotoPlaceholder.css';

interface NordicPhotoPlaceholderProps {
  order: number;
}

const DEFAULT_PALETTE = {
  top: '#8db4d8',
  mid: '#c6dced',
  horizon: '#e9eef2',
  ridgeBack: '#5a7e9e',
  ridgeFront: '#385d7c',
  water: '#5882a6',
};

const SKY_PALETTES = [
  DEFAULT_PALETTE,
  {
    top: '#86accf',
    mid: '#c2d8ea',
    horizon: '#edeae2',
    ridgeBack: '#607f99',
    ridgeFront: '#3b5b75',
    water: '#557d9e',
  },
  {
    top: '#7fa6cc',
    mid: '#bfd6e8',
    horizon: '#e7edf0',
    ridgeBack: '#537796',
    ridgeFront: '#335573',
    water: '#4f7a9e',
  },
  {
    top: '#8db0d2',
    mid: '#c9dce9',
    horizon: '#f0ece4',
    ridgeBack: '#5d7c97',
    ridgeFront: '#3d5c76',
    water: '#5c84a3',
  },
];

/**
 * Fallback Nordic fjord scene displayed whenever a step has no photograph configured in trip.json.
 */
export function NordicPhotoPlaceholder({ order }: NordicPhotoPlaceholderProps) {
  const uid = useId();
  const palette = SKY_PALETTES[Math.abs(order - 1) % SKY_PALETTES.length] ?? DEFAULT_PALETTE;
  const gradId = `nordic-sky-${uid}`;
  const waterId = `nordic-water-${uid}`;

  return (
    <div className="nordic-placeholder">
      <svg
        className="nordic-placeholder__svg"
        viewBox="0 0 600 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.top} />
            <stop offset="60%" stopColor={palette.mid} />
            <stop offset="100%" stopColor={palette.horizon} />
          </linearGradient>
          <linearGradient id={waterId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.water} />
            <stop offset="100%" stopColor="#2c4f6e" />
          </linearGradient>
        </defs>

        <rect width="600" height="270" fill={`url(#${gradId})`} />

        <ellipse cx="170" cy="86" rx="110" ry="26" fill="#ffffff" opacity="0.34" />
        <ellipse cx="420" cy="72" rx="135" ry="30" fill="#ffffff" opacity="0.3" />
        <ellipse cx="510" cy="110" rx="95" ry="20" fill="#ffffff" opacity="0.22" />

        <path
          d="M 0 250 L 95 162 L 165 198 L 270 132 L 365 186 L 475 118 L 560 174 L 600 156 L 600 265 L 0 265 Z"
          fill={palette.ridgeBack}
          opacity="0.72"
        />
        <path
          d="M 0 265 L 55 210 L 140 236 L 245 192 L 330 232 L 430 166 L 525 212 L 600 190 L 600 268 L 0 268 Z"
          fill={palette.ridgeFront}
          opacity="0.88"
        />

        <rect y="264" width="600" height="136" fill={`url(#${waterId})`} />

        <g stroke="#ffffff" strokeLinecap="round" opacity="0.24">
          <line x1="65" y1="292" x2="185" y2="292" strokeWidth="2" />
          <line x1="340" y1="306" x2="510" y2="306" strokeWidth="2" />
          <line x1="120" y1="330" x2="290" y2="330" strokeWidth="1.5" />
          <line x1="390" y1="352" x2="540" y2="352" strokeWidth="1.5" />
        </g>

        <g transform="translate(178 242)">
          <rect x="0" y="10" width="22" height="14" fill="#b92222" />
          <polygon points="-2,10 11,2 24,10" fill="#5e1414" />
          <rect x="26" y="8" width="26" height="16" fill="#c92929" />
          <polygon points="24,8 39,0 54,8" fill="#5e1414" />
          <rect x="56" y="11" width="20" height="13" fill="#a81d1d" />
          <polygon points="54,11 66,4 78,11" fill="#5e1414" />
          <rect x="6" y="14" width="4" height="4" fill="#f7eedc" />
          <rect x="34" y="13" width="4" height="4" fill="#f7eedc" />
          <rect x="43" y="13" width="4" height="4" fill="#f7eedc" />
          <rect x="64" y="15" width="4" height="4" fill="#f7eedc" />
        </g>
        <rect x="178" y="268" width="76" height="18" fill="#b92222" opacity="0.22" rx="4" />
      </svg>
    </div>
  );
}
