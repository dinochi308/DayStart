import React from 'react';
import { SeasonKey } from '../types';
import { SnowCap } from './SnowCap';

interface SeasonCardProps {
  as?: 'section' | 'article' | 'div';
  id?: string;
  className?: string;
  season: SeasonKey;
  resolvedTone: 'light' | 'dark';
  cardIndex?: number;
  ariaLabel?: string;
  children: React.ReactNode;
}

/**
 * Spring Dappled Tree-Shade & Soft Breeze Light (inside z-index: 1, strictly below content)
 */
const SpringDappledShade: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const shade = isDark ? 'rgba(6, 10, 14, 0.28)' : 'rgba(128, 92, 102, 0.095)';
  const sunDapple = isDark ? 'rgba(255, 212, 226, 0.075)' : 'rgba(255, 250, 240, 0.42)';
  return (
    <svg
      className="spring-dapple-svg"
      viewBox="0 0 600 260"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <filter id="cardShadeBlur" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
      </defs>
      <g filter="url(#cardShadeBlur)">
        {/* Diagonal dappled leaf-canopy shadows */}
        <ellipse cx="95" cy="36" rx="115" ry="38" fill={shade} transform="rotate(-18 95 36)" />
        <ellipse cx="220" cy="88" rx="92" ry="26" fill={shade} transform="rotate(-16 220 88)" />
        <ellipse cx="490" cy="46" rx="125" ry="42" fill={shade} transform="rotate(-22 490 46)" />
        <ellipse cx="530" cy="185" rx="108" ry="34" fill={shade} transform="rotate(-14 530 185)" />
        {/* Warm sunlit gaps filtering through the leaves */}
        <ellipse cx="170" cy="42" rx="68" ry="22" fill={sunDapple} transform="rotate(-18 170 42)" />
        <ellipse cx="360" cy="128" rx="92" ry="30" fill={sunDapple} transform="rotate(-16 360 128)" />
        <ellipse cx="430" cy="54" rx="54" ry="18" fill={sunDapple} transform="rotate(-20 430 54)" />
      </g>
    </svg>
  );
};

/**
 * Autumn Corner Piled Fallen Leaves (z-index: 20, pointer-events: none, mirrored on even cards)
 */
const AutumnCornerLeaves: React.FC<{ mirror: boolean; isDark: boolean }> = ({ mirror, isDark }) => (
  <div
    className={`autumn-ornament-layer ${mirror ? 'season-ornament--mirror' : ''}`}
    style={{ opacity: isDark ? 0.88 : 1 }}
  >
    {/* Top-Right Outer Corner Pile: Maple + Ginkgo + Dry Oak Leaf */}
    <svg
      className="autumn-corner autumn-corner--tr"
      viewBox="0 0 108 76"
      aria-hidden="true"
    >
      {/* Dry oak leaf underneath */}
      <g transform="translate(36 22) rotate(-28)">
        <path
          d="M-18 0 C-12 -10, -4 -12, 2 -6 C8 -12, 16 -8, 22 0 C16 8, 8 12, 2 6 C-4 12, -12 10, -18 0 Z"
          fill="#b87a46"
          stroke="#6e4122"
          strokeWidth="1.2"
        />
        <path d="M-16 0 L18 0" stroke="#6e4122" strokeWidth="1" opacity="0.55" fill="none" />
      </g>
      {/* Golden ginkgo fan leaf */}
      <g transform="translate(82 40) rotate(28)">
        <path
          d="M0 16 L0 6 C-12 2, -17 -7, -12 -15 C-6 -19, -2 -13, 0 -9 C2 -13, 6 -19, 12 -15 C17 -7, 12 2, 0 6 Z"
          fill="#ebba54"
          stroke="#8a5a22"
          strokeWidth="1.2"
        />
        <path d="M0 5 L-7 -10 M0 5 L0 -7 M0 5 L7 -10" stroke="#8a5a22" strokeWidth="0.9" opacity="0.48" fill="none" />
      </g>
      {/* Hero warm terracotta-red maple leaf */}
      <g transform="translate(62 25) rotate(14) scale(0.76)">
        <path
          d="M0 -30 L8 -12 L26 -19 L16 -3 L31 6 L13 10 L16 22 L3 14 L0 29 L-3 14 L-16 22 L-13 10 L-31 6 L-16 -3 L-26 -19 L-8 -12 Z"
          fill="#d46338"
          stroke="#753118"
          strokeWidth="1.4"
        />
        <path
          d="M0 -21 L0 18 M0 1 L14 -8 M0 3 L-14 -6 M0 8 L10 5 M0 8 L-10 5"
          stroke="#f7c89a"
          strokeWidth="1.2"
          opacity="0.6"
          fill="none"
        />
      </g>
    </svg>

    {/* Bottom-Left Outer Corner Accent: Petite Layered Amber Maple + Ginkgo */}
    <svg
      className="autumn-corner autumn-corner--bl"
      viewBox="0 0 66 48"
      aria-hidden="true"
    >
      <g transform="translate(40 30) rotate(24) scale(0.78)">
        <path
          d="M0 15 L0 5 C-11 2, -15 -6, -11 -13 C-5 -16, -2 -11, 0 -7 C2 -11, 5 -16, 11 -13 C15 -6, 11 2, 0 5 Z"
          fill="#ebb74d"
          stroke="#82531f"
          strokeWidth="1.2"
        />
      </g>
      <g transform="translate(22 24) rotate(-22) scale(0.56)">
        <path
          d="M0 -30 L8 -12 L26 -19 L16 -3 L31 6 L13 10 L16 22 L3 14 L0 29 L-3 14 L-16 22 L-13 10 L-31 6 L-16 -3 L-26 -19 L-8 -12 Z"
          fill="#dc7d3c"
          stroke="#7c3c18"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  </div>
);

export const SeasonCard: React.FC<SeasonCardProps> = ({
  as = 'section',
  id,
  className = '',
  season,
  resolvedTone,
  cardIndex = 0,
  ariaLabel,
  children,
}) => {
  const isDark = resolvedTone === 'dark';
  const mirror = cardIndex % 2 === 1;
  const Tag = as;

  return (
    <Tag
      id={id}
      aria-label={ariaLabel}
      className={`glass-panel glass-card season-card ${className}`}
    >
      {/* Layer 1: Surface FX strictly underneath content (z-index: 1, clipped inside border-radius: 24px) */}
      {season === 'spring' && (
        <div className="season-card__surface-fx" aria-hidden="true">
          <SpringDappledShade isDark={isDark} />
        </div>
      )}
      {season === 'summer' && (
        <div className="season-card__surface-fx summer-water-light" aria-hidden="true" />
      )}

      {/* Layer 2: Razor-sharp unobstructed content (z-index: 10) */}
      <div className="season-card__content">{children}</div>

      {/* Layer 3: Exterior edge & corner trims (z-index: 20, pointer-events: none, overflow: visible) */}
      {(season === 'autumn' || season === 'winter') && (
        <div className="season-card__ornament" aria-hidden="true">
          {season === 'autumn' && <AutumnCornerLeaves mirror={mirror} isDark={isDark} />}
          {season === 'winter' && <SnowCap mirror={mirror} dark={isDark} />}
        </div>
      )}
    </Tag>
  );
};
