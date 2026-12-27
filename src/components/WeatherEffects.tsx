import React, { useEffect, useRef } from 'react';
import { SeasonKey, WeatherFxPreview } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type DynamicWeatherMode = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow';

interface WeatherEffectsProps {
  enabled: boolean;
  weatherCode: number;
  resolvedTone: 'light' | 'dark';
  weatherFxPreview: WeatherFxPreview;
  night: boolean;
}

export function getCurrentSeason(date = new Date()): SeasonKey {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

export function resolveDynamicWeatherMode(
  weatherCode: number,
  preview: WeatherFxPreview
): DynamicWeatherMode {
  if (preview !== 'auto') return preview;

  const { group } = weatherCodeToZh(weatherCode);
  if (group === 'storm' || weatherCode === 65 || weatherCode === 82) return 'storm';
  if (group === 'rain' || group === 'drizzle') return 'rain';
  if (group === 'snow') return 'snow';
  if (group === 'clear') return 'clear';
  return 'cloudy';
}

interface Drop {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
}

interface Flake {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface CloudBand {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  alpha: number;
}

export const WeatherEffects: React.FC<WeatherEffectsProps> = ({
  enabled,
  weatherCode,
  resolvedTone,
  weatherFxPreview,
  night,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mode = resolveDynamicWeatherMode(
    weatherCode,
    weatherFxPreview
  );
  // 只有「即時自動」模式才在夜間晴天切換成月光；手動預覽「晴天光束」任何時段都顯示光束
  const showMoonlight = night && mode === 'clear' && weatherFxPreview === 'auto';

  useEffect(() => {
    if (!enabled || showMoonlight) return;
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

    const isMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia
        ? window.matchMedia('(max-width: 768px)').matches
        : window.innerWidth <= 768);

    const isDark = resolvedTone === 'dark';
    // 柔和光影/粒子不需要 2x 全螢幕填充率；手機端再降一檔以把 GPU 讓給捲動合成
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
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

    // Particle intensity follows the current weather, not the daily peak.
    const effectiveRainProb = mode === 'storm' ? 90 : mode === 'rain' ? 65 : 0;
    const baseDropCount =
      mode === 'storm'
        ? 68
        : mode === 'rain'
          ? Math.max(22, Math.min(58, Math.round(18 + effectiveRainProb * 0.45)))
          : 0;
    // 手機端雨滴數量降至約 6 成，減少每幀描邊與填充成本
    const dropCount = isMobile ? Math.round(baseDropCount * 0.6) : baseDropCount;

    const drops: Drop[] = Array.from({ length: dropCount }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * vw * 1.2 - vw * 0.1,
        y: Math.random() * vh,
        len: (mode === 'storm' ? 18 : 13) + depth * (mode === 'storm' ? 20 : 14),
        speed: (mode === 'storm' ? 9.5 : 7.0) + depth * (mode === 'storm' ? 6.5 : 4.5),
        alpha: (isDark ? 0.14 : 0.18) + depth * 0.16,
        width: 0.7 + depth * 0.55,
      };
    });

    // 2. Multi-depth soft-focus snowflakes（手機端上限 20 顆，避免搶佔主執行緒）
    const flakeCount = mode === 'snow' ? (isMobile ? 20 : 30) : 0;
    const flakes: Flake[] = Array.from({ length: flakeCount }, () => {
      const depth = Math.random();
      return {
        x: Math.random() * vw,
        y: Math.random() * vh,
        size: 1.8 + depth * 3.4,
        vx: (Math.random() - 0.35) * 0.28,
        vy: 0.3 + depth * 0.6,
        phase: Math.random() * Math.PI * 2,
        alpha: (isDark ? 0.22 : 0.34) + depth * 0.38,
      };
    });

    // 3. Large soft drifting cloud shadows (cloudy / overcast / fog) — 由左向右緩慢飄移，清楚可見的光暗流動
    const cloudTotal = isMobile ? 3 : 5;
    const clouds: CloudBand[] =
      mode === 'cloudy'
        ? Array.from({ length: cloudTotal }, (_, idx) => ({
            x: (idx / cloudTotal) * (vw + 520) - 260 + (idx % 2) * 140,
            y: vh * ((idx + 0.5) / cloudTotal) + (idx % 2 === 0 ? -vh * 0.04 : vh * 0.05),
            rx: Math.max(260, vw * (0.3 + (idx % 3) * 0.1)),
            ry: Math.max(95, vh * (0.11 + (idx % 2) * 0.07)),
            // 速度為 px/秒，依實際時間推進（與幀率無關）；0.16~0.34 px/frame 的舊速度幾乎靜止
            speed: 18 + (idx % 3) * 8,
            alpha: isDark ? 0.24 + (idx % 2) * 0.06 : 0.3 + (idx % 2) * 0.07,
          }))
        : [];

    // 4. Restrained distant storm glow
    let distantFlashAlpha = 0;
    let flashCenterX = vw * 0.65;
    let nextLightningMs = performance.now() + (mode === 'storm' ? 4800 + Math.random() * 4800 : Infinity);
    let rafId = 0;

    // 依模式與裝置限制重繪頻率：手機端再降一檔，把主執行緒讓給捲動（捲動期間則完全暫停）
    const frameInterval = isMobile
      ? mode === 'clear' || mode === 'cloudy'
        ? 66
        : 50
      : mode === 'clear' || mode === 'cloudy'
        ? 50
        : 33;
    let lastDraw = -Infinity;
    let lastCloudTick: number | null = null;
    let beamCanvas: HTMLCanvasElement | null = null;

    const draw = (now: number) => {
      if (now - lastDraw < frameInterval) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      ctx.clearRect(0, 0, vw, vh);

      // ===== CLEAR / SUNNY: Airy Feathered Warm-Gold Sunbeams + Breathing Halo =====
      if (mode === 'clear') {
        // 緩慢呼吸：整體亮度在 0.8–1.0 間起伏
        const pulse = 0.9 + 0.1 * Math.sin(now * 0.0011);
        const sunX = vw * 0.88;
        const sunY = -vh * 0.1;

        // 1) Warm corner sun halo：本身就是平滑 radial gradient，直接畫在主畫布（保持輕柔，讓光束成為主角）
        const haloR = Math.max(vw, vh) * 0.62;
        const halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, haloR);
        halo.addColorStop(
          0,
          isDark ? `rgba(255, 208, 136, ${0.28 * pulse})` : `rgba(255, 234, 166, ${0.32 * pulse})`
        );
        halo.addColorStop(
          0.42,
          isDark ? `rgba(240, 182, 108, ${0.12 * pulse})` : `rgba(255, 224, 148, ${0.13 * pulse})`
        );
        halo.addColorStop(1, 'rgba(255, 224, 152, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, vw, vh);

        // 2) Sunbeams：畫在 1/2 降採樣離屏畫布上，再以 blur + 2x 雙線性放大回主畫布（成本極低、徹底柔化）
        //    - 橫向漸層：兩側透明 0 → 柔和峰值 → 兩側透明 0（沒有任何直線邊界）
        //    - destination-in 放射漸層：由右上太陽沿照射方向自然衰減至透明
        if (!beamCanvas) beamCanvas = document.createElement('canvas');
        const bw = Math.max(64, Math.round(vw / 2));
        const bh = Math.max(64, Math.round(vh / 2));
        if (beamCanvas.width !== bw || beamCanvas.height !== bh) {
          beamCanvas.width = bw;
          beamCanvas.height = bh;
        }
        const bctx = beamCanvas.getContext('2d');
        if (bctx) {
          bctx.setTransform(1, 0, 0, 1, 0, 0);
          bctx.clearRect(0, 0, bw, bh);
          bctx.save();
          bctx.scale(bw / vw, bh / vh);
          bctx.globalCompositeOperation = 'lighter';

          const rays = [
            { angle: 0.48, spread: 0.085, sway: 0.026, strength: 1.0, phase: 0 },
            { angle: 0.66, spread: 0.065, sway: -0.02, strength: 0.88, phase: 1.7 },
            { angle: 0.84, spread: 0.08, sway: 0.018, strength: 0.78, phase: 3.1 },
            { angle: 1.02, spread: 0.06, sway: -0.016, strength: 0.64, phase: 4.4 },
          ];
          const rayLen = Math.hypot(vw, vh) * 0.95;
          for (const r of rays) {
            const breathe = 0.83 + 0.17 * Math.sin(now * 0.0009 + r.phase);
            const a = r.angle + Math.sin(now * 0.00045 + r.phase) * r.sway;
            const sx = sunX + Math.sin(now * 0.0003 + r.phase) * vw * 0.02;
            const sy = sunY;
            const x1 = sx - Math.cos(a - r.spread) * rayLen;
            const y1 = sy + Math.sin(a - r.spread) * rayLen;
            const x2 = sx - Math.cos(a + r.spread) * rayLen;
            const y2 = sy + Math.sin(a + r.spread) * rayLen;
            // 垂直於光束軸向的橫向漸層（中點寬度 = 光束在該處的半寬，端點落在完全透明處）
            const dx = -Math.cos(a);
            const dy = Math.sin(a);
            const px = Math.sin(a);
            const py = Math.cos(a);
            const midX = sx + dx * rayLen * 0.5;
            const midY = sy + dy * rayLen * 0.5;
            const halfW = rayLen * 0.5 * Math.tan(r.spread);
            const g = bctx.createLinearGradient(
              midX - px * halfW,
              midY - py * halfW,
              midX + px * halfW,
              midY + py * halfW
            );
            // 峰值回到 0.18–0.28 區間（blur + screen 之後亮度更自然，不再是黃色色塊）
            const peak = 0.28 * r.strength * breathe;
            g.addColorStop(0, 'rgba(255, 244, 202, 0)');
            g.addColorStop(0.22, `rgba(255, 244, 202, ${peak * 0.08})`);
            g.addColorStop(0.4, `rgba(255, 244, 202, ${peak * 0.58})`);
            g.addColorStop(0.5, `rgba(255, 244, 202, ${peak})`);
            g.addColorStop(0.6, `rgba(255, 244, 202, ${peak * 0.58})`);
            g.addColorStop(0.78, `rgba(255, 244, 202, ${peak * 0.08})`);
            g.addColorStop(1, 'rgba(255, 244, 202, 0)');
            bctx.fillStyle = g;
            bctx.beginPath();
            bctx.moveTo(sx, sy);
            bctx.lineTo(x1, y1);
            bctx.lineTo(x2, y2);
            bctx.closePath();
            bctx.fill();
          }

          // 沿照射方向（左下）快速衰減至透明
          bctx.globalCompositeOperation = 'destination-in';
          const fadeR = Math.hypot(vw, vh) * 0.92;
          const fade = bctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, fadeR);
          fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
          fade.addColorStop(0.2, 'rgba(0, 0, 0, 0.95)');
          fade.addColorStop(0.5, 'rgba(0, 0, 0, 0.62)');
          fade.addColorStop(0.8, 'rgba(0, 0, 0, 0.2)');
          fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
          bctx.fillStyle = fade;
          bctx.fillRect(0, 0, vw, vh);
          bctx.restore();

          // 主畫布：blur 化開光束邊緣（不支援 ctx.filter 的瀏覽器仍靠 1/4 降採樣 + 羽化漸層保持柔和）
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          const blurPx = isMobile ? 8 : 12;
          if ('filter' in ctx) ctx.filter = `blur(${blurPx}px)`;
          ctx.drawImage(beamCanvas, 0, 0, bw, bh, 0, 0, vw, vh);
          ctx.restore();
        }
      }

      // ===== CLOUDY / OVERCAST: Large Soft Drifting Cloud Shadows =====
      if (mode === 'cloudy') {
        const dt = lastCloudTick === null ? 0 : Math.min(0.12, (now - lastCloudTick) / 1000);
        lastCloudTick = now;
        for (const c of clouds) {
          c.x += c.speed * dt;
          if (c.x - c.rx > vw + 80) c.x = -c.rx - 80;

          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.scale(1, c.ry / c.rx);
          const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, c.rx);
          if (isDark) {
            // 深色主題：淺灰藍雲霧團塊，在暗底上仍清楚可見
            cg.addColorStop(0, `rgba(162, 182, 210, ${c.alpha})`);
            cg.addColorStop(0.5, `rgba(162, 182, 210, ${c.alpha * 0.82})`);
            cg.addColorStop(0.8, `rgba(162, 182, 210, ${c.alpha * 0.32})`);
            cg.addColorStop(1, 'rgba(162, 182, 210, 0)');
          } else {
            // 淺色主題：大片深灰雲影，緩慢飄過造成明顯的光暗流動
            cg.addColorStop(0, `rgba(84, 100, 124, ${c.alpha})`);
            cg.addColorStop(0.5, `rgba(84, 100, 124, ${c.alpha * 0.82})`);
            cg.addColorStop(0.8, `rgba(84, 100, 124, ${c.alpha * 0.32})`);
            cg.addColorStop(1, 'rgba(84, 100, 124, 0)');
          }
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // ===== STORM: Low-Frequency Restrained Distant Lightning Glow =====
      if (mode === 'storm') {
        if (now >= nextLightningMs) {
          distantFlashAlpha = isDark ? 0.15 : 0.18;
          flashCenterX = vw * (0.24 + Math.random() * 0.56);
          nextLightningMs = now + 6800 + Math.random() * 6400;
        }
        if (distantFlashAlpha > 0.005) {
          const r = Math.max(vw, vh) * 0.55;
          const fg = ctx.createRadialGradient(flashCenterX, vh * 0.1, 0, flashCenterX, vh * 0.1, r);
          fg.addColorStop(0, `rgba(226, 236, 250, ${distantFlashAlpha})`);
          fg.addColorStop(1, 'rgba(226, 236, 250, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(0, 0, vw, vh);
          distantFlashAlpha *= 0.9;
        }
      }

      // ===== RAIN / STORM: Crisp Lightweight Slanted Rain Streaks =====
      if (drops.length > 0) {
        ctx.lineCap = 'round';
        const windDx = mode === 'storm' ? -2.8 : -1.45;
        for (const d of drops) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + windDx * (d.len / 14), d.y + d.len);
          ctx.strokeStyle = isDark
            ? `rgba(212, 226, 242, ${d.alpha})`
            : `rgba(88, 114, 142, ${d.alpha})`;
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

      // ===== SNOW: Multi-Depth Soft-Focus Snowflakes =====
      if (flakes.length > 0) {
        for (const f of flakes) {
          f.phase += 0.013;
          f.x += f.vx + Math.sin(f.phase) * 0.34;
          f.y += f.vy;

          if (f.y > vh + 14) {
            f.y = -10;
            f.x = Math.random() * vw;
          }
          if (f.x > vw + 14) f.x = -10;
          if (f.x < -14) f.x = vw + 10;

          const sg = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size * 1.65);
          sg.addColorStop(0, isDark ? 'rgba(232, 240, 250, 0.92)' : 'rgba(255, 255, 255, 0.96)');
          sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.globalAlpha = f.alpha;
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.size * 1.65, 0, Math.PI * 2);
          ctx.fill();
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

    // 捲動期間暫停背景粒子重繪（passive + capture 監聽，不阻擋原生慣性捲動，也能捕捉 .app-shell 的捲動）
    let scrollIdleTimer = 0;
    const handleScroll = () => {
      stopLoop();
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        scrollIdleTimer = 0;
        startLoop();
      }, 140);
    };
    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });

    const handleVisibility = () => {
      paused = document.hidden;
      if (paused) {
        stopLoop();
      } else {
        if (mode === 'storm') {
          nextLightningMs = performance.now() + 4500 + Math.random() * 4500;
        }
        if (!scrollIdleTimer) startLoop();
      }
    };

    const handleMotionChange = () => {
      if (motionMq?.matches) {
        stopLoop();
        ctx.clearRect(0, 0, vw, vh);
      } else if (!scrollIdleTimer) {
        startLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    motionMq?.addEventListener?.('change', handleMotionChange);
    startLoop();

    return () => {
      stopLoop();
      window.clearTimeout(scrollIdleTimer);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionMq?.removeEventListener?.('change', handleMotionChange);
    };
  }, [enabled, mode, resolvedTone, showMoonlight]);

  if (!enabled) return null;
  if (showMoonlight) {
    return (
      <div key="moonlight" className="weather-fx-layer weather-fx-moonlight" aria-hidden="true">
        <div className="weather-fx-stars" />
      </div>
    );
  }

  return (
    <canvas
      key={mode}
      ref={canvasRef}
      className={`weather-fx-layer weather-fx-canvas${mode === 'clear' ? ' weather-fx-canvas--clear' : ''}`}
      aria-hidden="true"
    />
  );
};
