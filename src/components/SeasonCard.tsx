import React, { useEffect, useRef } from 'react';
import { SeasonKey } from '../types';
import { CausticTarget, causticsEngine } from '../services/causticsEngine';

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
 * Pure-Transparent Sunlight Caustics Overlay (Canvas inside z-index: 1, background: transparent)
 * - Powered by shared single-context WebGL Voronoi caustics engine (zero blue tint fill!)
 * - Pauses automatically when scrolled off-screen via IntersectionObserver
 * - Responds to scroll, pointermove, touchmove, and click with expanding concentric refraction ripples
 */
const SummerCausticsSurface: React.FC<{
  isDark: boolean;
  cardIndex: number;
  hostRef: React.RefObject<HTMLElement | null>;
}> = ({ isDark, cardIndex, hostRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef<CausticTarget | null>(null);

  useEffect(() => {
    if (targetRef.current) {
      targetRef.current.isDark = isDark;
      targetRef.current.needsStaticPaint = true;
    }
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const syncSize = () => {
      // Lightweight resolution scaled cleanly by CSS for crisp, smooth GPU caustics
      const w = Math.max(160, Math.min(480, Math.round((host.clientWidth || 320) * 0.75)));
      const h = Math.max(100, Math.min(340, Math.round((host.clientHeight || 180) * 0.75)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        if (targetRef.current) targetRef.current.needsStaticPaint = true;
      }
    };
    syncSize();

    const target: CausticTarget = {
      canvas,
      ctx2d,
      seedX: (cardIndex * 1.73 + 0.41) % 7.0,
      seedY: (cardIndex * 2.19 + 0.83) % 7.0,
      isDark,
      isVisible: true,
      energy: 0,
      scrollShift: 0,
      ripples: [],
      needsStaticPaint: true,
    };
    targetRef.current = target;
    causticsEngine.register(target);

    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          target.isVisible = entry.isIntersecting;
          if (entry.isIntersecting) {
            target.needsStaticPaint = true;
          }
        },
        { rootMargin: '60px 0px' }
      );
      io.observe(host);
    }

    let lastMoveSpawn = 0;

    const emitRipple = (clientX: number, clientY: number, strength: number, throttleMs: number) => {
      const now = performance.now();
      if (throttleMs > 0 && now - lastMoveSpawn < throttleMs) return;
      lastMoveSpawn = now;

      const rect = host.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));

      target.energy = Math.min(2.4, target.energy + strength * 0.65);
      target.ripples.push({ x: nx, y: ny, age: 0, strength });
      if (target.ripples.length > 6) target.ripples.shift();
    };

    const handlePointerMove = (e: PointerEvent) => {
      emitRipple(e.clientX, e.clientY, 0.55, 115);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      emitRipple(t.clientX, t.clientY, 0.68, 110);
    };

    const handleClick = (e: MouseEvent) => {
      emitRipple(e.clientX, e.clientY, 0.95, 0);
    };

    host.addEventListener('pointermove', handlePointerMove, { passive: true });
    host.addEventListener('touchmove', handleTouchMove, { passive: true });
    host.addEventListener('click', handleClick, { passive: true });

    return () => {
      causticsEngine.unregister(target);
      targetRef.current = null;
      ro.disconnect();
      io?.disconnect();
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('touchmove', handleTouchMove);
      host.removeEventListener('click', handleClick);
    };
  }, [cardIndex, hostRef]);

  return <canvas ref={canvasRef} className="summer-water-canvas" aria-hidden="true" />;
};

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

/**
 * Winter 30px Thick Sculpted Rounded 3D Snow Cap
 * - Thickness: 30px, protruding upward above card top edge & wrapping left/right rounded corners
 * - Dark mode opacity: 0.90
 * - Even cards mirrored via transform: scaleX(-1)
 */
const WinterSnowCap: React.FC<{ mirror: boolean; isDark: boolean }> = ({ mirror, isDark }) => {
  const gradId = `snowCapGrad-${mirror ? 'm' : 'n'}-${isDark ? 'd' : 'l'}`;
  const shadeId = `snowCapShade-${mirror ? 'm' : 'n'}-${isDark ? 'd' : 'l'}`;
  return (
    <svg
      className={`winter-snow-cap ${mirror ? 'season-ornament--mirror' : ''}`}
      viewBox="0 0 600 44"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isDark ? '#eef4fa' : '#ffffff'} />
          <stop offset="56%" stopColor={isDark ? '#dbe5f0' : '#f4f9fe'} />
          <stop offset="100%" stopColor={isDark ? '#b8c8da' : '#d5e4f2'} />
        </linearGradient>
        <linearGradient id={shadeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={isDark ? '0.68' : '0.96'} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Plump asymmetrical 3D rounded snow mound hugging left/right 24px corners and puffing upward */}
      <path
        d="M 2 34
           C 0 21, 9 9, 26 7
           C 54 4, 82 2, 118 5
           C 156 8, 188 1, 232 3
           C 278 5, 314 10, 358 6
           C 402 2, 444 1, 488 6
           C 526 10, 554 4, 576 8
           C 591 11, 600 22, 598 35
           C 595 40, 588 37, 583 31
           C 574 22, 558 26, 536 27
           C 510 28, 488 21, 456 24
           C 424 27, 396 31, 360 25
           C 324 19, 294 28, 254 27
           C 214 26, 186 20, 146 25
           C 108 30, 76 23, 44 26
           C 24 28, 12 39, 5 39
           C 2 39, 2 37, 2 34 Z"
        fill={`url(#${gradId})`}
      />

      {/* Rounded 3D top specular highlight ridge */}
      <path
        d="M 24 12 C 88 7, 166 10, 234 8 C 304 6, 376 12, 450 8 C 508 5, 550 9, 578 14"
        stroke={`url(#${shadeId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
};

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
  const cardRef = useRef<HTMLElement | null>(null);
  const isDark = resolvedTone === 'dark';
  const mirror = cardIndex % 2 === 1;
  const Tag = as;

  return (
    <Tag
      ref={cardRef as React.RefObject<never>}
      id={id}
      aria-label={ariaLabel}
      className={`glass-panel glass-card season-card ${className}`}
    >
      {/* Layer 1: Surface FX strictly underneath content (z-index: 1, clipped inside border-radius: 24px) */}
      {(season === 'spring' || season === 'summer') && (
        <div className="season-card__surface-fx" aria-hidden="true">
          {season === 'spring' && <SpringDappledShade isDark={isDark} />}
          {season === 'summer' && (
            <SummerCausticsSurface isDark={isDark} cardIndex={cardIndex} hostRef={cardRef} />
          )}
        </div>
      )}

      {/* Layer 2: Razor-sharp unobstructed content (z-index: 10) */}
      <div className="season-card__content">{children}</div>

      {/* Layer 3: Exterior edge & corner trims (z-index: 20, pointer-events: none, overflow: visible) */}
      {(season === 'autumn' || season === 'winter') && (
        <div className="season-card__ornament" aria-hidden="true">
          {season === 'autumn' && <AutumnCornerLeaves mirror={mirror} isDark={isDark} />}
          {season === 'winter' && <WinterSnowCap mirror={mirror} isDark={isDark} />}
        </div>
      )}
    </Tag>
  );
};
