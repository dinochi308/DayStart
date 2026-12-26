import React, { useEffect, useRef } from 'react';
import { EffectPreview } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

type Season = 'spring' | 'summer' | 'autumn' | 'winter';
type RainLevel = 'none' | 'drizzle' | 'rain' | 'heavy' | 'storm';

interface WeatherEffectsProps {
  enabled: boolean;
  weatherCode: number;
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

function getRainLevel(code: number, preview: EffectPreview): RainLevel {
  if (preview === 'light-rain') return 'rain';
  if (preview === 'heavy-storm') return 'storm';
  if (preview !== 'auto') return 'none';

  if (code >= 95) return 'storm';
  if (code === 65 || code === 82) return 'storm'; // Heavy rain / violent showers get occasional distant lightning too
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

interface BoltSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

function generateBolt(width: number, height: number): BoltSegment[] {
  const segs: BoltSegment[] = [];
  let x = width * (0.2 + Math.random() * 0.6);
  let y = 0;
  const maxY = height * (0.52 + Math.random() * 0.25);
  const steps = 11 + Math.floor(Math.random() * 5);
  const dy = maxY / steps;

  for (let i = 0; i < steps; i++) {
    const nx = x + (Math.random() - 0.5) * 68;
    const ny = y + dy * (0.85 + Math.random() * 0.35);
    segs.push({ x1: x, y1: y, x2: nx, y2: ny, width: Math.max(0.8, 2.6 - i * 0.16) });

    // Subtle secondary branch
    if (i > 1 && i < steps - 2 && Math.random() < 0.32) {
      let bx = nx;
      let by = ny;
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let b = 0; b < 3; b++) {
        const bnx = bx + dir * (18 + Math.random() * 34);
        const bny = by + dy * (0.7 + Math.random() * 0.4);
        segs.push({ x1: bx, y1: by, x2: bnx, y2: bny, width: Math.max(0.5, 1.3 - b * 0.3) });
        bx = bnx;
        by = bny;
      }
    }

    x = nx;
    y = ny;
  }
  return segs;
}

export const WeatherEffects: React.FC<WeatherEffectsProps> = ({
  enabled,
  weatherCode,
  resolvedTone,
  effectPreview,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const activeSeason: Season =
      effectPreview === 'spring' ||
      effectPreview === 'summer' ||
      effectPreview === 'autumn' ||
      effectPreview === 'winter'
        ? effectPreview
        : getCurrentSeason();

    const rainLevel = getRainLevel(weatherCode, effectPreview);
    const { group } = weatherCodeToZh(weatherCode);
    const showSeasonParticles = rainLevel === 'none' || effectPreview === 'spring' || effectPreview === 'summer' || effectPreview === 'autumn' || effectPreview === 'winter';
    const isFoggy = effectPreview === 'auto' && (group === 'fog' || group === 'cloudy');

    let w = (canvas.width = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2));
    let h = (canvas.height = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = window.innerWidth;
    let vh = window.innerHeight;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const handleResize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      w = canvas.width = vw * dpr;
      h = canvas.height = vh * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener('resize', handleResize);

    // Rain drops
    const dropCount =
      rainLevel === 'storm'
        ? 135
        : rainLevel === 'heavy'
          ? 95
          : rainLevel === 'rain'
            ? 58
            : rainLevel === 'drizzle'
              ? 30
              : 0;

    const drops: Drop[] = Array.from({ length: dropCount }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * vw * 1.2 - vw * 0.1,
        y: Math.random() * vh,
        len: (rainLevel === 'drizzle' ? 12 : 18) + depth * (rainLevel === 'storm' ? 28 : 20),
        speed: (rainLevel === 'drizzle' ? 7 : 12) + depth * (rainLevel === 'storm' ? 11 : 7),
        alpha: (resolvedTone === 'dark' ? 0.2 : 0.24) + depth * 0.28,
        width: 0.7 + depth * 0.9,
      };
    });

    // Seasonal ambient particles
    const seasonColors: Record<Season, string[]> = {
      spring: resolvedTone === 'dark' ? ['#f7c6d4', '#f2a8be', '#fde2ea'] : ['#f6b4c8', '#ee9eb8', '#fbd6e2'],
      summer: resolvedTone === 'dark' ? ['#ffe8a3', '#ffd27d', '#fff3cc'] : ['#ffe39e', '#fff4cc', '#ffd180'],
      autumn: resolvedTone === 'dark' ? ['#e69d5c', '#d87a4a', '#ecc17a'] : ['#d98643', '#c8663b', '#e5b361'],
      winter: resolvedTone === 'dark' ? ['#e6f0ff', '#cfe2ff', '#ffffff'] : ['#ffffff', '#e6f0fb', '#d6e5f5'],
    };

    const particleCount = showSeasonParticles
      ? activeSeason === 'summer'
        ? 22
        : activeSeason === 'winter'
          ? 34
          : 20
      : 0;

    const particles: Particle[] = Array.from({ length: particleCount }, () => {
      const palette = seasonColors[activeSeason];
      return {
        x: Math.random() * vw,
        y: Math.random() * vh,
        size:
          activeSeason === 'summer'
            ? 2.2 + Math.random() * 4.5
            : activeSeason === 'winter'
              ? 1.5 + Math.random() * 3.0
              : 4.5 + Math.random() * 4.5,
        vx: activeSeason === 'summer' ? (Math.random() - 0.5) * 0.3 : 0.25 + Math.random() * 0.65,
        vy:
          activeSeason === 'summer'
            ? -(0.18 + Math.random() * 0.35)
            : activeSeason === 'winter'
              ? 0.45 + Math.random() * 0.75
              : 0.65 + Math.random() * 0.9,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.03,
        phase: Math.random() * Math.PI * 2,
        alpha: activeSeason === 'summer' ? 0.25 + Math.random() * 0.4 : 0.4 + Math.random() * 0.4,
        color: palette[Math.floor(Math.random() * palette.length)],
      };
    });

    // Lightning state (for storm / heavy downpours)
    let flashAlpha = 0;
    let activeBolt: BoltSegment[] | null = null;
    let nextLightningMs = performance.now() + (rainLevel === 'storm' ? 2200 + Math.random() * 3200 : Infinity);
    let fogOffset = 0;
    let rafId = 0;

    const draw = (now: number) => {
      ctx.clearRect(0, 0, vw, vh);

      // Subtle drifting cloud/mist band on foggy or rainy days
      if (isFoggy || rainLevel !== 'none') {
        fogOffset = (fogOffset + 0.12) % vw;
        const grad = ctx.createLinearGradient(0, vh * 0.62, 0, vh);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(
          1,
          resolvedTone === 'dark'
            ? `rgba(180, 200, 224, ${rainLevel !== 'none' ? 0.06 : 0.04})`
            : `rgba(255, 255, 255, ${rainLevel !== 'none' ? 0.18 : 0.22})`
        );
        ctx.fillStyle = grad;
        ctx.fillRect(0, vh * 0.62, vw, vh * 0.38);
      }

      // Rain streaks
      if (drops.length > 0) {
        ctx.lineCap = 'round';
        const windDx = rainLevel === 'storm' ? -4.2 : rainLevel === 'heavy' ? -2.8 : -1.6;
        for (const d of drops) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + windDx * (d.len / 14), d.y + d.len);
          ctx.strokeStyle =
            resolvedTone === 'dark'
              ? `rgba(210, 228, 255, ${d.alpha})`
              : `rgba(92, 126, 166, ${d.alpha})`;
          ctx.lineWidth = d.width;
          ctx.stroke();

          d.x += windDx * 0.9;
          d.y += d.speed;
          if (d.y > vh + 30 || d.x < -40) {
            d.y = -25 - Math.random() * 60;
            d.x = Math.random() * (vw + 140);
          }
        }
      }

      // Seasonal particles
      for (const p of particles) {
        p.phase += 0.02;
        const sway = Math.sin(p.phase) * 0.45;
        p.x += p.vx + sway;
        p.y += p.vy;
        p.rot += p.vrot;

        if (activeSeason === 'summer') {
          if (p.y < -20) {
            p.y = vh + 16;
            p.x = Math.random() * vw;
          }
          const pulse = 0.65 + 0.35 * Math.sin(p.phase * 1.4);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha * pulse;
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
          ctx.fill();
          ctx.shadowBlur = 0;
        } else if (activeSeason === 'winter') {
          if (p.y > vh + 16) {
            p.y = -12;
            p.x = Math.random() * vw;
          }
          if (p.x > vw + 16) p.x = -12;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.fill();
        } else {
          // Spring cherry petals / Autumn warm leaves
          if (p.y > vh + 20 || p.x > vw + 24) {
            p.y = -18 - Math.random() * 40;
            p.x = Math.random() * vw - 30;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          if (activeSeason === 'spring') {
            ctx.ellipse(0, 0, p.size, p.size * 0.56, 0, 0, Math.PI * 2);
          } else {
            // Delicate tapered autumn leaf shape
            ctx.moveTo(0, -p.size);
            ctx.quadraticCurveTo(p.size * 0.85, 0, 0, p.size);
            ctx.quadraticCurveTo(-p.size * 0.85, 0, 0, -p.size);
          }
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      // Thunderstorm lightning & sky flash
      if (rainLevel === 'storm') {
        if (now >= nextLightningMs) {
          flashAlpha = resolvedTone === 'dark' ? 0.55 : 0.42;
          activeBolt = generateBolt(vw, vh);
          nextLightningMs = now + 4200 + Math.random() * 5800;
        }

        if (flashAlpha > 0.01) {
          ctx.fillStyle =
            resolvedTone === 'dark'
              ? `rgba(225, 238, 255, ${flashAlpha * 0.45})`
              : `rgba(255, 255, 255, ${flashAlpha * 0.65})`;
          ctx.fillRect(0, 0, vw, vh);

          if (activeBolt && flashAlpha > 0.14) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.shadowBlur = 18;
            ctx.shadowColor = 'rgba(190, 222, 255, 0.95)';
            for (const s of activeBolt) {
              ctx.beginPath();
              ctx.moveTo(s.x1, s.y1);
              ctx.lineTo(s.x2, s.y2);
              ctx.strokeStyle = `rgba(244, 248, 255, ${Math.min(1, flashAlpha * 1.9)})`;
              ctx.lineWidth = s.width;
              ctx.stroke();
            }
            ctx.restore();
          }

          flashAlpha *= 0.88;
        } else {
          activeBolt = null;
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      // Keep unused variables clear
      void w;
      void h;
    };
  }, [enabled, weatherCode, resolvedTone, effectPreview]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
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
