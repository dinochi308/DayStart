import React, { useEffect, useRef } from 'react';
import { SeasonKey } from '../types';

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

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

/**
 * Summer Interactive Water-Ripple & Caustics Surface (Canvas inside z-index: 1)
 * - Idle: serene steady slow wave motion & caustics shimmer
 * - Scroll / Pointer / Touch: accelerates waves & emits smooth expanding concentric ripples
 * - Release: exponentially eases back to calm steady idle motion
 */
const SummerWaterSurface: React.FC<{
  isDark: boolean;
  hostRef: React.RefObject<HTMLElement | null>;
}> = ({ isDark, hostRef }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    let width = host.clientWidth || 320;
    let height = host.clientHeight || 180;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = Math.max(120, host.clientWidth || 320);
      height = Math.max(80, host.clientHeight || 180);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const ripples: Ripple[] = [];
    let phase = Math.random() * Math.PI * 2;
    let energy = 0; // 0 = steady idle; > 0 = boosted by scroll/pointer/touch
    let scrollBias = 0;
    let lastScrollY = window.scrollY;
    let lastSpawnAt = 0;

    const pushRipple = (x: number, y: number, boost = 0.55) => {
      const now = performance.now();
      if (now - lastSpawnAt < 85) return;
      lastSpawnAt = now;
      energy = Math.min(2.6, energy + boost);
      ripples.push({
        x,
        y,
        r: 6,
        maxR: Math.min(180, Math.max(85, Math.min(width, height) * 0.65)),
        alpha: isDark ? 0.34 : 0.42,
      });
      if (ripples.length > 7) ripples.shift();
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = host.getBoundingClientRect();
      pushRipple(e.clientX - rect.left, e.clientY - rect.top, 0.45);
    };

    const handleTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const rect = host.getBoundingClientRect();
      pushRipple(t.clientX - rect.left, t.clientY - rect.top, 0.55);
    };

    const handleScroll = () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      const mag = Math.min(1.8, Math.abs(dy) * 0.025);
      if (mag > 0.04) {
        energy = Math.min(2.4, energy + mag);
        scrollBias = Math.max(-1.6, Math.min(1.6, scrollBias + Math.sign(dy) * mag * 0.7));
      }
    };

    host.addEventListener('pointermove', handlePointerMove, { passive: true });
    host.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });

    let rafId = 0;
    let prevNow = performance.now();

    const drawFrame = (now: number) => {
      rafId = 0;
      const reduced = Boolean(motionMq?.matches);
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;

      // Steady idle wave speed + smooth decay of interactive boost
      const speed = reduced ? 0 : 0.95 + energy * 1.65;
      phase += dt * speed;
      energy *= Math.pow(0.22, dt); // Smoothly eases back to 0 within ~1.4s
      if (energy < 0.01) energy = 0;
      scrollBias *= Math.pow(0.18, dt);

      ctx.clearRect(0, 0, width, height);

      // 1. Soft sunlit aqua water caustic base tint
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (isDark) {
        bgGrad.addColorStop(0, 'rgba(96, 176, 214, 0.09)');
        bgGrad.addColorStop(0.55, 'rgba(64, 146, 188, 0.04)');
        bgGrad.addColorStop(1, 'rgba(128, 204, 232, 0.08)');
      } else {
        bgGrad.addColorStop(0, 'rgba(130, 214, 244, 0.14)');
        bgGrad.addColorStop(0.55, 'rgba(202, 240, 252, 0.06)');
        bgGrad.addColorStop(1, 'rgba(104, 198, 234, 0.15)');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Layered undulating translucent water-wave caustics
      const bands = 4;
      const ampBase = 5.5 + energy * 5.2;
      for (let b = 0; b < bands; b++) {
        const yBase = ((b + 0.65) / bands) * height + scrollBias * (b - 1.5) * 4;
        const freq = 0.014 + b * 0.0035;
        const bandPhase = phase * (1 + b * 0.18) + b * 1.7;

        ctx.beginPath();
        for (let x = 0; x <= width + 18; x += 18) {
          const y =
            yBase +
            Math.sin(x * freq + bandPhase) * ampBase +
            Math.cos(x * freq * 0.65 - bandPhase * 0.72) * (ampBase * 0.55);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = isDark
          ? `rgba(154, 218, 242, ${0.075 + (b % 2) * 0.03 + energy * 0.025})`
          : `rgba(255, 255, 255, ${0.34 + (b % 2) * 0.14 + energy * 0.06})`;
        ctx.lineWidth = b % 2 === 0 ? 1.8 : 1.25;
        ctx.stroke();

        // Secondary delicate aqua caustic ribbon
        ctx.beginPath();
        for (let x = 0; x <= width + 20; x += 20) {
          const y =
            yBase +
            6 +
            Math.sin(x * freq * 1.15 - bandPhase * 0.85) * (ampBase * 0.7);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isDark
          ? `rgba(102, 184, 224, ${0.06 + energy * 0.02})`
          : `rgba(92, 186, 226, ${0.14 + energy * 0.04})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }

      // 3. Expanding concentric interactive ripples (pointer / touch)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += dt * (58 + energy * 24);
        rp.alpha *= Math.pow(0.24, dt);

        if (rp.r >= rp.maxR || rp.alpha < 0.012) {
          ripples.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.strokeStyle = isDark
          ? `rgba(176, 228, 248, ${rp.alpha})`
          : `rgba(255, 255, 255, ${rp.alpha * 1.25})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (rp.r > 14) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r * 0.64, 0, Math.PI * 2);
          ctx.strokeStyle = isDark
            ? `rgba(116, 198, 234, ${rp.alpha * 0.65})`
            : `rgba(102, 194, 232, ${rp.alpha * 0.72})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }

      if (!reduced && !document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!motionMq?.matches && !rafId) {
        prevNow = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    rafId = requestAnimationFrame(drawFrame);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isDark, hostRef]);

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
          {season === 'summer' && <SummerWaterSurface isDark={isDark} hostRef={cardRef} />}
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
