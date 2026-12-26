import React, { useEffect, useRef } from 'react';
import { EffectPreview } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

type Season = 'spring' | 'summer' | 'autumn' | 'winter';
type RainLevel = 'none' | 'drizzle' | 'rain' | 'heavy' | 'storm';

interface WeatherEffectsProps {
  enabled: boolean;
  weatherCode: number;
  rainProb: number;
  resolvedTone: 'light' | 'dark';
  effectPreview: EffectPreview;
}

export function getCurrentSeason(date = new Date()): Season {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

function getRainLevel(code: number, preview: EffectPreview, rainProb: number): RainLevel {
  if (preview === 'light-rain') return 'rain';
  if (preview === 'heavy-storm') return 'storm';
  if (preview !== 'auto') return 'none';

  // Enforce unified < 15% threshold: never rain in auto mode if consensus rain prob < 15%
  if (rainProb < 15) return 'none';
  if (code >= 95) return 'storm';
  if (code === 65 || code === 82) return 'storm';
  if (code === 63 || code === 81) return 'heavy';
  if (code === 61 || code === 66 || code === 67 || code === 80) return 'rain';
  if (code >= 51 && code <= 57) return 'drizzle';
  return 'none';
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
}

interface Particle {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  phase: number;
  alpha: number;
  color: string;
}

function drawMapleLeaf(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.28, -r * 0.42);
  ctx.lineTo(r * 0.85, -r * 0.62);
  ctx.lineTo(r * 0.52, -r * 0.08);
  ctx.lineTo(r * 0.98, r * 0.2);
  ctx.lineTo(r * 0.42, r * 0.34);
  ctx.lineTo(r * 0.52, r * 0.72);
  ctx.lineTo(r * 0.08, r * 0.45);
  ctx.lineTo(0, r * 0.92);
  ctx.lineTo(-r * 0.08, r * 0.45);
  ctx.lineTo(-r * 0.52, r * 0.72);
  ctx.lineTo(-r * 0.42, r * 0.34);
  ctx.lineTo(-r * 0.98, r * 0.2);
  ctx.lineTo(-r * 0.52, -r * 0.08);
  ctx.lineTo(-r * 0.85, -r * 0.62);
  ctx.lineTo(-r * 0.28, -r * 0.42);
  ctx.closePath();
  ctx.fill();
}

export const WeatherEffects: React.FC<WeatherEffectsProps> = ({
  enabled,
  weatherCode,
  rainProb,
  resolvedTone,
  effectPreview,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (motionMq?.matches) {
      const clearCtx = canvas.getContext('2d');
      clearCtx?.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const activeSeason: Season =
      effectPreview === 'spring' ||
      effectPreview === 'summer' ||
      effectPreview === 'autumn' ||
      effectPreview === 'winter'
        ? effectPreview
        : getCurrentSeason();

    const rainLevel = getRainLevel(weatherCode, effectPreview, rainProb);
    const { group } = weatherCodeToZh(weatherCode);
    const isSnowCode = group === 'snow';
    const effectiveSeason: Season = isSnowCode && effectPreview === 'auto' ? 'winter' : activeSeason;
    const showSeasonAmbient =
      rainLevel === 'none' ||
      effectPreview === 'spring' ||
      effectPreview === 'summer' ||
      effectPreview === 'autumn' ||
      effectPreview === 'winter';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    canvas.width = vw * dpr;
    canvas.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const handleResize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = vw * dpr;
      canvas.height = vh * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', handleResize);

    // Restrained, delicate, low-opacity rain streaks (never distracting from text)
    const dropCount =
      rainLevel === 'storm'
        ? 58
        : rainLevel === 'heavy'
          ? 44
          : rainLevel === 'rain'
            ? 30
            : rainLevel === 'drizzle'
              ? 18
              : 0;

    const drops: Drop[] = Array.from({ length: dropCount }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * vw * 1.2 - vw * 0.1,
        y: Math.random() * vh,
        len: (rainLevel === 'drizzle' ? 11 : 15) + depth * (rainLevel === 'storm' ? 20 : 14),
        speed: (rainLevel === 'drizzle' ? 5.2 : 8.0) + depth * (rainLevel === 'storm' ? 6.8 : 5.0),
        alpha: (resolvedTone === 'dark' ? 0.11 : 0.14) + depth * 0.14,
        width: 0.65 + depth * 0.5,
      };
    });

    // Ultra-sparse, poetic seasonal motion (ZERO repetitive particle fatigue! Summer has 0 dots.)
    const seasonColors: Record<Season, string[]> = {
      spring: resolvedTone === 'dark' ? ['#e6b6c6', '#d8a6b8'] : ['#eeb6c8', '#f6cddb'],
      summer: [],
      autumn: resolvedTone === 'dark' ? ['#cf854f', '#ba683c', '#d8a868'] : ['#cc7440', '#b55c34', '#d89b4e'],
      winter: resolvedTone === 'dark' ? ['#dce6f2', '#ecf2f8'] : ['#ffffff', '#e8f1fa'],
    };

    const particleCount = showSeasonAmbient
      ? effectiveSeason === 'winter'
        ? 18
        : effectiveSeason === 'spring'
          ? 8
          : effectiveSeason === 'autumn'
            ? 7
            : 0
      : 0;

    const particles: Particle[] = Array.from({ length: particleCount }, () => {
      const palette = seasonColors[effectiveSeason];
      const depth = Math.random();
      return {
        x: Math.random() * vw,
        y: Math.random() * vh,
        size:
          effectiveSeason === 'winter'
            ? 1.8 + depth * 3.0
            : effectiveSeason === 'autumn'
              ? 5.5 + depth * 4.2
              : 4.2 + depth * 3.2,
        vx:
          effectiveSeason === 'winter'
            ? (Math.random() - 0.35) * 0.2
            : 0.22 + depth * 0.32,
        vy:
          effectiveSeason === 'winter'
            ? 0.24 + depth * 0.46
            : 0.32 + depth * 0.42,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.015,
        phase: Math.random() * Math.PI * 2,
        alpha:
          effectiveSeason === 'winter'
            ? (resolvedTone === 'dark' ? 0.16 : 0.26) + depth * 0.28
            : 0.22 + depth * 0.2,
        color: palette[Math.floor(Math.random() * palette.length)] ?? '#ffffff',
      };
    });

    // Very soft distant horizon lightning glow (zero eye-straining bright flashes)
    let distantFlashAlpha = 0;
    let flashCenterX = vw * 0.72;
    let nextLightningMs = performance.now() + (rainLevel === 'storm' ? 4200 + Math.random() * 4500 : Infinity);
    let rafId = 0;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, vw, vh);

      // Summer gentle breathing sunlight shimmer on upper sky & lower water
      if (showSeasonAmbient && effectiveSeason === 'summer') {
        const pulse = 0.82 + 0.18 * Math.sin(now * 0.00075);
        const r = Math.min(vw, vh) * 0.48;
        const g = ctx.createRadialGradient(vw * 0.84, vh * 0.1, 0, vw * 0.84, vh * 0.1, r);
        g.addColorStop(
          0,
          resolvedTone === 'dark'
            ? `rgba(168, 206, 240, ${0.08 * pulse})`
            : `rgba(255, 232, 168, ${0.22 * pulse})`
        );
        g.addColorStop(1, 'rgba(255, 232, 168, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, vw, vh);
      }

      // Soft distant storm glow (restrained, never blinding)
      if (rainLevel === 'storm') {
        if (now >= nextLightningMs) {
          distantFlashAlpha = resolvedTone === 'dark' ? 0.14 : 0.18;
          flashCenterX = vw * (0.25 + Math.random() * 0.55);
          nextLightningMs = now + 6200 + Math.random() * 5800;
        }
        if (distantFlashAlpha > 0.005) {
          const r = Math.max(vw, vh) * 0.55;
          const fg = ctx.createRadialGradient(flashCenterX, vh * 0.12, 0, flashCenterX, vh * 0.12, r);
          fg.addColorStop(0, `rgba(224, 234, 248, ${distantFlashAlpha})`);
          fg.addColorStop(1, 'rgba(224, 234, 248, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(0, 0, vw, vh);
          distantFlashAlpha *= 0.91;
        }
      }

      // Delicate fine angled rain streaks
      if (drops.length > 0) {
        ctx.lineCap = 'round';
        const windDx = rainLevel === 'storm' ? -2.6 : rainLevel === 'heavy' ? -1.9 : -1.2;
        for (const d of drops) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + windDx * (d.len / 14), d.y + d.len);
          ctx.strokeStyle =
            resolvedTone === 'dark'
              ? `rgba(204, 218, 234, ${d.alpha})`
              : `rgba(104, 128, 152, ${d.alpha})`;
          ctx.lineWidth = d.width;
          ctx.stroke();

          d.x += windDx * 0.72;
          d.y += d.speed;
          if (d.y > vh + 24 || d.x < -30) {
            d.y = -20 - Math.random() * 50;
            d.x = Math.random() * (vw + 100);
          }
        }
      }

      // Ultra-sparse poetic seasonal drift
      for (const p of particles) {
        p.phase += 0.012;
        const sway = Math.sin(p.phase) * (effectiveSeason === 'winter' ? 0.32 : 0.36);
        p.x += p.vx + sway;
        p.y += p.vy;
        p.rot += p.vrot;

        if (effectiveSeason === 'winter') {
          if (p.y > vh + 14) {
            p.y = -10;
            p.x = Math.random() * vw;
          }
          if (p.x > vw + 14) p.x = -10;
          if (p.x < -14) p.x = vw + 10;

          const sg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 1.6);
          sg.addColorStop(0, p.color);
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          if (p.y > vh + 20 || p.x > vw + 24) {
            p.y = -18 - Math.random() * 44;
            p.x = Math.random() * vw - 24;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          if (effectiveSeason === 'spring') {
            ctx.beginPath();
            ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawMapleLeaf(ctx, p.size);
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(draw);
    };

    let paused = document.hidden;

    const startLoop = () => {
      if (paused || motionMq?.matches || rafId) return;
      rafId = requestAnimationFrame(draw);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibility = () => {
      paused = document.hidden;
      if (paused) {
        stopLoop();
      } else {
        if (rainLevel === 'storm') {
          nextLightningMs = performance.now() + 4500 + Math.random() * 4500;
        }
        startLoop();
      }
    };

    const handleMotionChange = () => {
      if (motionMq?.matches) {
        stopLoop();
        ctx.clearRect(0, 0, vw, vh);
      } else {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    motionMq?.addEventListener?.('change', handleMotionChange);

    startLoop();

    return () => {
      stopLoop();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionMq?.removeEventListener?.('change', handleMotionChange);
    };
  }, [enabled, weatherCode, rainProb, resolvedTone, effectPreview]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      className="weather-fx-canvas"
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};
