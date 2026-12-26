import React, { useEffect, useRef, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type CapyAction = 'idle' | 'happy' | 'eating' | 'yawning' | 'wave' | 'phone';

interface CapybaraMascotProps {
  mood: CapybaraMood;
  size?: number;
  interactive?: boolean;
  action?: CapyAction;
  actionNonce?: number;
  autonomous?: boolean;
  onPet?: () => void;
  className?: string;
}

interface EyeSpec {
  u: number;
  v: number;
  rx: number;
  ry: number;
  furColor: string;
}

interface PoseRigSpec {
  src: string;
  alt: string;
  eyes?: [EyeSpec, EyeSpec];
}

// Calibrated directly from pixel grids of the user's exact original artwork (420x420)
const POSE_RIGS: Record<CapybaraMood, PoseRigSpec> = {
  sunny: {
    src: './capy/capy-chill.png',
    alt: '頂著橘子的卡比巴拉',
    eyes: [
      { u: 0.335, v: 0.346, rx: 0.036, ry: 0.024, furColor: '#DFB587' },
      { u: 0.568, v: 0.358, rx: 0.038, ry: 0.025, furColor: '#DCAD7E' },
    ],
  },
  rainy: {
    src: './capy/capy-rain.png',
    alt: '撐著藍色透明雨傘的卡比巴拉',
    eyes: [
      { u: 0.288, v: 0.468, rx: 0.03, ry: 0.022, furColor: '#DFB687' },
      { u: 0.482, v: 0.476, rx: 0.034, ry: 0.024, furColor: '#DCB080' },
    ],
  },
  storm: {
    src: './capy/capy-storm.png',
    alt: '穿著黃色雨衣的卡比巴拉',
    eyes: [
      { u: 0.354, v: 0.36, rx: 0.032, ry: 0.034, furColor: '#DFB688' },
      { u: 0.578, v: 0.368, rx: 0.036, ry: 0.036, furColor: '#DCAD7E' },
    ],
  },
  cold: {
    src: './capy/capy-blanket.png',
    alt: '裹著奶油毛毯保暖的卡比巴拉',
    eyes: [
      { u: 0.432, v: 0.428, rx: 0.036, ry: 0.024, furColor: '#DEB486' },
      { u: 0.642, v: 0.428, rx: 0.036, ry: 0.024, furColor: '#DCAD7E' },
    ],
  },
  hot: {
    src: './capy/capy-phone.png',
    alt: '靠在抱枕上滑手機的卡比巴拉',
    eyes: [
      { u: 0.384, v: 0.356, rx: 0.038, ry: 0.025, furColor: '#DEB587' },
      { u: 0.606, v: 0.314, rx: 0.032, ry: 0.024, furColor: '#DCAE7F' },
    ],
  },
  'cozy-home': {
    src: './capy/capy-onsen.png',
    alt: '在木桶裡泡溫泉的卡比巴拉',
  },
  'holiday-outing': {
    src: './capy/capy-yawn.png',
    alt: '伸大懶腰打哈欠的卡比巴拉',
  },
  sleepy: {
    src: './capy/capy-sleep.png',
    alt: '趴著睡午覺的卡比巴拉',
  },
  eating: {
    src: './capy/capy-eat.png',
    alt: '正在嚼嚼吃菜葉的卡比巴拉',
    eyes: [
      { u: 0.418, v: 0.352, rx: 0.036, ry: 0.024, furColor: '#DEB485' },
      { u: 0.652, v: 0.332, rx: 0.032, ry: 0.022, furColor: '#DBAE7E' },
    ],
  },
};

// Global image cache so switching poses never flickers
const imgCache = new Map<string, HTMLImageElement>();

function loadCachedImage(src: string): Promise<HTMLImageElement> {
  const existing = imgCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = existing ?? new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    if (!existing) img.src = src;
  });
}

// Preload all 9 original poses quietly in background for instant transitions
if (typeof window !== 'undefined') {
  Object.values(POSE_RIGS).forEach((rig) => {
    loadCachedImage(rig.src).catch(() => undefined);
  });
}

export function resolveCapybaraMood(
  weather: AggregatedWeather | null,
  briefing: MorningBriefing | null
): CapybaraMood {
  const hour = new Date().getHours();
  if (!weather) return hour >= 23 || hour < 5 ? 'sleepy' : 'sunny';

  const { group } = weatherCodeToZh(weather.current.weatherCode);

  if (group === 'storm' || weather.today.weatherCode >= 95) return 'storm';
  if (briefing?.outing.applicable && briefing.outing.verdict === 'stay-home') return 'cozy-home';
  if (group === 'rain' || group === 'drizzle' || weather.today.maxRainProb >= 60) return 'rainy';
  if (hour >= 23 || hour < 5) return 'sleepy';
  if (weather.current.temp <= 17.5 || weather.today.maxTemp <= 18) return 'cold';
  if (weather.current.temp >= 30 || weather.today.maxTemp >= 31) return 'hot';
  if (briefing?.outing.applicable && briefing.outing.verdict === 'go-out') return 'holiday-outing';
  if (hour >= 6 && hour <= 9) return 'holiday-outing';
  return 'sunny';
}

export function getCapybaraMoodMeta(mood: CapybaraMood, mascotName = '巴拉'): {
  badge: string;
  petLines: string[];
  feedLines: string[];
} {
  const n = mascotName.trim() || '巴拉';
  const commonFeed = [
    `嚼嚼嚼…嫩嫩的葉子配橘子超好吃！謝謝你 🥬🍊`,
    `啊嗚～（嘴巴咬不停）${n} 的元氣補滿 100% 了 ✨`,
    `慢悠悠吃菜菜最幸福了～再摸摸我頭頂嘛 💛`,
  ];

  switch (mood) {
    case 'rainy':
      return {
        badge: `${n} 撐好小藍傘等你出門 ☂️`,
        petLines: [
          `下雨天路面滑滑的，出門要跟 ${n} 一樣慢慢走喔 ☂️`,
          `${n} 幫你比對完四個氣象台了，記得帶傘最安心！`,
          `聽著滴答雨聲發呆其實超療癒的 💧`,
        ],
        feedLines: commonFeed,
      };
    case 'storm':
      return {
        badge: `${n} 穿好小黃雨衣護航中 ⚡`,
        petLines: [
          `外面雷雨好大！${n} 套上小黃雨衣陪你，出門一定要小心喔 ⚡`,
          `記得帶穩固一點的防風傘，別被風吹走啦～`,
          `忙完趕快回家跟 ${n} 一起窩在暖暖的地方吧 💛`,
        ],
        feedLines: commonFeed,
      };
    case 'cold':
      return {
        badge: `${n} 裹進奶油毛毯保暖中 🧣`,
        petLines: [
          `呼～今天好涼喔，${n} 已經整隻包進毛毯裡了，你出門也要穿暖暖！`,
          `記得洋蔥式穿搭，才不會著涼喔 🍊`,
          `靠過來一點，分你毛毯裡暖呼呼的溫度 💛`,
        ],
        feedLines: commonFeed,
      };
    case 'hot':
      return {
        badge: `${n} 靠枕滑手機查天氣中 📱`,
        petLines: [
          `外面太陽超熱情！記得多喝水防曬不要中暑喔 💧`,
          `${n} 剛剛在手機上幫你滑完最新氣象和行事曆囉 ✨`,
          `進冷氣房前先擦擦汗，這樣最舒服～`,
        ],
        feedLines: commonFeed,
      };
    case 'cozy-home':
      return {
        badge: `${n} 正在木桶泡湯耍廢 ♨️`,
        petLines: [
          `今天休假沒行程，就跟 ${n} 一起理直氣壯宅在家泡湯放空吧 ♨️`,
          `泡杯喜歡的熱茶、什麼都不做，這才是滿分的休假節奏 🍊`,
          `把這週的疲勞全部泡掉～超舒服！`,
        ],
        feedLines: commonFeed,
      };
    case 'holiday-outing':
      return {
        badge: `${n} 伸大懶腰迎接今天 ✨`,
        petLines: [
          `啊～～伸個大懶腰！今天也要不慌不忙開心過喔 🍊`,
          `如果今日休息無事，天氣舒服就出門走走曬太陽吧 ☀️`,
          `剛醒來有點迷糊沒關係，${n} 幫你把穿搭和雨傘都看好了！`,
        ],
        feedLines: commonFeed,
      };
    case 'sleepy':
      return {
        badge: `${n} 趴平打盹準備明早叫你 🌙`,
        petLines: [
          `夜深了還沒睡嗎？${n} 已經先趴好幫你把明早天氣盯緊囉 🌙`,
          `早點休息，明早我會從螢幕上方跳出來跟你說早安～`,
          `晚安 zZz… 頭上的小橘子也乖乖不動了 🍊`,
        ],
        feedLines: commonFeed,
      };
    case 'eating':
      return {
        badge: `${n} 正在嚼嚼吃嫩葉 🥬`,
        petLines: commonFeed,
        feedLines: commonFeed,
      };
    default:
      return {
        badge: `${n} 頂著橘子慢悠悠陪你 🍊`,
        petLines: [
          `早安呀！今天也要跟 ${n} 一樣情緒穩定、慢慢過一天 🍊`,
          `摸摸頭好軟好舒服～頭上的小橘子差點滾下來了 ✨`,
          `班表和行事曆交給 ${n}，有紅休或節日我會提早跟你說喔！`,
        ],
        feedLines: commonFeed,
      };
  }
}

// Smooth Gaussian radial falloff for Live2D bone weights
function gauss(u: number, v: number, cu: number, cv: number, ru: number, rv: number): number {
  const du = (u - cu) / ru;
  const dv = (v - cv) / rv;
  const d2 = du * du + dv * dv;
  if (d2 > 4.5) return 0;
  return Math.exp(-d2 * 1.45);
}

// Apply localized Live2D bone rotation around pivot (pu, pv)
function addPivotRot(
  u: number,
  v: number,
  pu: number,
  pv: number,
  angle: number,
  weight: number
): [number, number] {
  if (weight < 0.001 || Math.abs(angle) < 0.0001) return [0, 0];
  const a = angle * weight;
  const c = Math.cos(a) - 1;
  const s = Math.sin(a);
  const dx = u - pu;
  const dy = v - pv;
  return [dx * c - dy * s, dx * s + dy * c];
}

// Piecewise-affine textured triangle renderer (zero seams via slight centroid pad)
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx0: number, sy0: number,
  sx1: number, sy1: number,
  sx2: number, sy2: number,
  dx0: number, dy0: number,
  dx1: number, dy1: number,
  dx2: number, dy2: number
) {
  const denom = sx0 * (sy1 - sy2) + sx1 * (sy2 - sy0) + sx2 * (sy0 - sy1);
  if (Math.abs(denom) < 1e-4) return;

  // Tiny 0.55px outward pad from destination centroid prevents sub-pixel hairline seams
  const cx = (dx0 + dx1 + dx2) / 3;
  const cy = (dy0 + dy1 + dy2) / 3;
  const pad = (x: number, y: number): [number, number] => {
    const vx = x - cx;
    const vy = y - cy;
    const len = Math.hypot(vx, vy) || 1;
    return [x + (vx / len) * 0.55, y + (vy / len) * 0.55];
  };
  const [p0x, p0y] = pad(dx0, dy0);
  const [p1x, p1y] = pad(dx1, dy1);
  const [p2x, p2y] = pad(dx2, dy2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p0x, p0y);
  ctx.lineTo(p1x, p1y);
  ctx.lineTo(p2x, p2y);
  ctx.closePath();
  ctx.clip();

  const a = (dx0 * (sy1 - sy2) + dx1 * (sy2 - sy0) + dx2 * (sy0 - sy1)) / denom;
  const b = (dy0 * (sy1 - sy2) + dy1 * (sy2 - sy0) + dy2 * (sy0 - sy1)) / denom;
  const c = (dx0 * (sx2 - sx1) + dx1 * (sx0 - sx2) + dx2 * (sx1 - sx0)) / denom;
  const d = (dy0 * (sx2 - sx1) + dy1 * (sx0 - sx2) + dy2 * (sx1 - sx0)) / denom;
  const e =
    (dx0 * (sx1 * sy2 - sx2 * sy1) + dx1 * (sx2 * sy0 - sx0 * sy2) + dx2 * (sx0 * sy1 - sx1 * sy0)) /
    denom;
  const f =
    (dy0 * (sx1 * sy2 - sx2 * sy1) + dy1 * (sx2 * sy0 - sx0 * sy2) + dy2 * (sx0 * sy1 - sx1 * sy0)) /
    denom;

  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Computes exact Live2D-style vertex displacement (du, dv) in normalized UV space
 * tailored to each of the user's 9 original Capybara illustrations!
 */
function deformVertex(
  u: number,
  v: number,
  mood: CapybaraMood,
  t: number,
  petWave: number, // 0..1 elastic head-pat squish impulse
  waveBoost: number // 0..1 paw waving action boost
): [number, number] {
  let du = 0;
  let dv = 0;

  // Elastic head-pat squish right on top of the head when petted!
  if (petWave > 0.005) {
    const headU = mood === 'sleepy' ? 0.34 : 0.5;
    const headV = mood === 'sleepy' ? 0.44 : 0.28;
    const headPatW = gauss(u, v, headU, headV, 0.32, 0.26);
    const bodySpreadW = gauss(u, v, 0.5, 0.58, 0.38, 0.3);
    dv += headPatW * 0.085 * petWave;
    du += (u - headU) * bodySpreadW * 0.14 * petWave;
  }

  switch (mood) {
    case 'sunny': {
      // Ground anchor: bottom stays solidly seated while upper parts move organically
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.6));

      // 1. Head gentle sway & curious nod
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.54, Math.sin(t * 1.9) * 0.085, gauss(u, v, 0.48, 0.32, 0.34, 0.26));
      du += hdu;
      dv += hdv + Math.sin(t * 2.4) * 0.014 * upper;

      // 2. Chubby belly breathing expansion
      const bellyW = gauss(u, v, 0.42, 0.68, 0.26, 0.2);
      const breath = Math.sin(t * 2.4);
      du += (u - 0.42) * bellyW * 0.055 * breath;
      dv += (v - 0.68) * bellyW * 0.04 * breath;

      // 3. Tangerine independent balance wobble on head! (214, 62) -> (0.51, 0.15)
      const yuzuW = gauss(u, v, 0.51, 0.14, 0.13, 0.12);
      const [ydu, ydv] = addPivotRot(u, v, 0.51, 0.22, Math.sin(t * 1.9 - 0.45) * 0.22 + Math.sin(t * 5.2) * 0.14 * petWave, yuzuW);
      du += ydu;
      dv += ydv - Math.abs(Math.sin(t * 2.4)) * 0.01 * yuzuW;

      // 4. Independent Ear flicks! Left (0.36, 0.22), Right (0.67, 0.24)
      const earCycle = Math.pow(Math.max(0, Math.sin(t * 1.6)), 10);
      const [eldu, eldv] = addPivotRot(u, v, 0.39, 0.25, -0.34 * earCycle, gauss(u, v, 0.36, 0.21, 0.075, 0.075));
      const [erdu, erdv] = addPivotRot(u, v, 0.63, 0.26, 0.34 * earCycle, gauss(u, v, 0.67, 0.24, 0.08, 0.08));
      du += eldu + erdu;
      dv += eldv + erdv;

      // 5. Left & Right Paws actively patting tummy / waving! (0.30, 0.62) & (0.49, 0.63)
      const pawAmp = 0.22 + waveBoost * 0.52;
      const pawFreq = waveBoost > 0.1 ? 9.5 : 3.2;
      const [pldu, pldv] = addPivotRot(u, v, 0.27, 0.54, Math.sin(t * pawFreq) * pawAmp, gauss(u, v, 0.31, 0.62, 0.1, 0.095));
      const [prdu, prdv] = addPivotRot(u, v, 0.56, 0.57, Math.sin(t * pawFreq + 0.9) * pawAmp, gauss(u, v, 0.49, 0.63, 0.11, 0.095));
      du += pldu + prdu;
      dv += pldv + prdv - waveBoost * 0.032 * (gauss(u, v, 0.31, 0.62, 0.1, 0.1) + gauss(u, v, 0.49, 0.63, 0.11, 0.1));

      // 6. Left & Right Back Feet cute alternating toe kicks! (0.15, 0.82) & (0.48, 0.85)
      const kickL = Math.pow(Math.max(0, Math.sin(t * 2.1)), 4);
      const kickR = Math.pow(Math.max(0, Math.sin(t * 2.1 + Math.PI)), 4);
      const [fldu, fldv] = addPivotRot(u, v, 0.22, 0.81, -0.26 * kickL, gauss(u, v, 0.15, 0.82, 0.1, 0.09));
      const [frdu, frdv] = addPivotRot(u, v, 0.53, 0.82, 0.24 * kickR, gauss(u, v, 0.48, 0.85, 0.09, 0.09));
      du += fldu + frdu;
      dv += fldv + frdv;

      // 7. Drawn Star (0.20, 0.28), Bubbles (0.87, 0.35), zZZ (0.76, 0.11) floating!
      const starW = gauss(u, v, 0.2, 0.28, 0.08, 0.08);
      const [sdu, sdv] = addPivotRot(u, v, 0.2, 0.28, Math.sin(t * 2.6) * 0.28, starW);
      du += sdu;
      dv += sdv + Math.sin(t * 2.6) * 0.02 * starW;
      dv += Math.sin(t * 2.2) * 0.026 * gauss(u, v, 0.86, 0.35, 0.11, 0.13);
      const zzzW = gauss(u, v, 0.76, 0.11, 0.13, 0.1);
      du += Math.sin(t * 2.0) * 0.018 * zzzW;
      dv -= ((Math.sin(t * 2.0) + 1) * 0.018) * zzzW;
      break;
    }

    case 'holiday-outing': {
      // capy-yawn.png — REAL BIG STRETCH & YAWN ANIMATION!
      const stretch = 0.5 + 0.5 * Math.sin(t * 2.1 - Math.PI / 2); // 0 -> 1 -> 0 smooth stretch cycle
      const quiver = stretch > 0.72 ? Math.sin(t * 24) * 0.008 * (stretch - 0.72) : 0;

      // Left raised arm (0.32, 0.48) pulls OUT-LEFT & UP!
      const armLW = gauss(u, v, 0.32, 0.48, 0.13, 0.14);
      const [aldu, aldv] = addPivotRot(u, v, 0.42, 0.56, 0.22 * stretch + quiver * 8, armLW);
      du += aldu - 0.024 * stretch * armLW;
      dv += aldv - 0.036 * stretch * armLW;

      // Right raised arm (0.83, 0.51) pulls OUT-RIGHT & UP!
      const armRW = gauss(u, v, 0.83, 0.51, 0.14, 0.14);
      const [ardu, ardv] = addPivotRot(u, v, 0.72, 0.58, -0.22 * stretch - quiver * 8, armRW);
      du += ardu + 0.026 * stretch * armRW;
      dv += ardv - 0.036 * stretch * armRW;

      // Yawning Mouth (0.51, 0.49) actually opens WIDER during peak yawn!
      const mouthW = gauss(u, v, 0.51, 0.49, 0.085, 0.095);
      dv += (v - 0.49) * mouthW * 0.34 * stretch;
      du += (u - 0.51) * mouthW * 0.18 * stretch;

      // Chest/head rises smoothly during big inhale while bottom stays planted
      const chestW = Math.max(0, 1 - Math.pow(Math.max(0, v / 0.86), 2));
      dv -= 0.034 * stretch * chestW;

      // Tangerine (0.61, 0.22) bounces slightly on top
      const yuzuW = gauss(u, v, 0.61, 0.22, 0.13, 0.12);
      const [ydu, ydv] = addPivotRot(u, v, 0.61, 0.28, Math.sin(t * 2.1) * 0.16, yuzuW);
      du += ydu;
      dv += ydv;

      // Feet kick happily
      const footLW = gauss(u, v, 0.27, 0.82, 0.09, 0.09);
      const [fldu, fldv] = addPivotRot(u, v, 0.34, 0.82, -0.18 * stretch, footLW);
      du += fldu;
      dv += fldv;

      // Floating zZ (0.32, 0.27)
      const zW = gauss(u, v, 0.32, 0.27, 0.1, 0.11);
      dv -= stretch * 0.028 * zW;
      break;
    }

    case 'eating': {
      // capy-eat.png — REAL JAW CHEWING & LEAF LIFTING ANIMATION!
      const chew = Math.sin(t * 11.5); // crisp lively chewing rhythm!
      const chewAbs = Math.max(0, chew);

      // Mouth & chubby chewing cheeks (0.58, 0.44) actively munch open/closed!
      const jawW = gauss(u, v, 0.58, 0.44, 0.13, 0.11);
      du += (u - 0.58) * jawW * 0.14 * chew;
      dv += (v - 0.44) * jawW * 0.18 * (-chew) + 0.012 * chewAbs * jawW;

      // Hand holding green leaf (0.68, 0.56) lifts leaf rhythmically up to mouth!
      const leafPawW = gauss(u, v, 0.68, 0.55, 0.14, 0.14);
      const [lpdu, lpdv] = addPivotRot(u, v, 0.74, 0.64, -0.18 * chewAbs, leafPawW);
      du += lpdu - 0.018 * chewAbs * leafPawW;
      dv += lpdv - 0.03 * chewAbs * leafPawW;

      // Head nods happily with each bite
      const headW = gauss(u, v, 0.48, 0.32, 0.32, 0.24);
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.52, Math.sin(t * 5.75) * 0.055, headW);
      du += hdu;
      dv += hdv + 0.01 * chewAbs * headW;

      // Tangerine (0.46, 0.15) bounces with each bite!
      const yuzuW = gauss(u, v, 0.46, 0.14, 0.13, 0.12);
      const [ydu, ydv] = addPivotRot(u, v, 0.46, 0.22, Math.sin(t * 5.75 - 0.4) * 0.18, yuzuW);
      du += ydu;
      dv += ydv;

      // Left paw & feet happy rhythm!
      const [pldu, pldv] = addPivotRot(u, v, 0.42, 0.62, Math.sin(t * 5.75) * 0.18, gauss(u, v, 0.46, 0.68, 0.1, 0.09));
      const [frdu, frdv] = addPivotRot(u, v, 0.75, 0.82, Math.sin(t * 4.5) * 0.18, gauss(u, v, 0.81, 0.81, 0.1, 0.09));
      du += pldu + frdu;
      dv += pldv + frdv;

      // Bubbles floating up (0.78, 0.24)
      dv -= (Math.sin(t * 2.8) + 1) * 0.016 * gauss(u, v, 0.78, 0.24, 0.11, 0.14);
      break;
    }

    case 'cozy-home': {
      // capy-onsen.png — TUB STAYS 100% STILL WHILE CAPYBARA BOBS INSIDE THE HOT SPRING!
      // Tub starts around v >= 0.46; Capybara head & shoulders live in v < 0.49, u in [0.33..0.79]
      const inTubMask = Math.max(0, Math.min(1, (0.50 - v) / 0.14)) * gauss(u, v, 0.56, 0.3, 0.34, 0.34);
      const bob = Math.sin(t * 2.2);
      const [bdu, bdv] = addPivotRot(u, v, 0.56, 0.5, Math.sin(t * 1.4) * 0.065, inTubMask);
      du += bdu;
      dv += bdv + bob * 0.024 * inTubMask;

      // Tangerine (0.57, 0.14) bobs softly out of phase
      const yuzuW = gauss(u, v, 0.57, 0.14, 0.13, 0.12);
      const [ydu, ydv] = addPivotRot(u, v, 0.57, 0.21, Math.sin(t * 1.4 - 0.5) * 0.18, yuzuW);
      du += ydu;
      dv += ydv + Math.sin(t * 2.2 - 0.4) * 0.012 * yuzuW;

      // Water surface gentle shimmer right inside tub rim (v ~ 0.48..0.58)
      const waterW = gauss(u, v, 0.54, 0.52, 0.32, 0.055);
      du += Math.sin(t * 3.0 + u * 12) * 0.009 * waterW;

      // Drawn Steam curves (0.28, 0.28) & (0.82, 0.34) wave smoothly upward!
      const steamLW = gauss(u, v, 0.28, 0.28, 0.1, 0.16);
      const steamRW = gauss(u, v, 0.82, 0.34, 0.08, 0.14);
      du += Math.sin(t * 3.2 + v * 16) * 0.014 * (steamLW + steamRW);
      dv -= ((Math.sin(t * 2.2) + 1) * 0.012) * (steamLW + steamRW);
      break;
    }

    case 'hot': {
      // capy-phone.png — PILLOW STAYS ANCHORED WHILE CAPYBARA READS & TAPS PHONE!
      // Pillow is left side u < 0.26, v > 0.45
      const notPillow = 1 - gauss(u, v, 0.16, 0.68, 0.15, 0.22);

      // Head nods gently reading the screen
      const headW = gauss(u, v, 0.48, 0.32, 0.3, 0.24) * notPillow;
      const [hdu, hdv] = addPivotRot(u, v, 0.46, 0.5, Math.sin(t * 2.1) * 0.07, headW);
      du += hdu;
      dv += hdv + Math.sin(t * 2.8) * 0.012 * headW;

      // Phone + Paws tapping gently (0.66, 0.54)
      const phoneW = gauss(u, v, 0.66, 0.54, 0.16, 0.16);
      const tap = Math.pow(Math.max(0, Math.sin(t * 5.0)), 6);
      dv -= tap * 0.016 * phoneW;
      du += Math.sin(t * 2.5) * 0.01 * phoneW;

      // Tangerine (0.40, 0.15) balance
      const yuzuW = gauss(u, v, 0.40, 0.15, 0.13, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.40, 0.22, Math.sin(t * 2.1 - 0.5) * 0.16, yuzuW);
      du += ydu;
      dv += ydv;

      // Right foot wiggling leisurely (0.86, 0.78)
      const footW = gauss(u, v, 0.86, 0.78, 0.11, 0.1);
      const [fdu, fdv] = addPivotRot(u, v, 0.78, 0.78, Math.sin(t * 3.0) * 0.2, footW);
      du += fdu;
      dv += fdv;

      // Sparkling stars (0.78, 0.2)
      const starW = gauss(u, v, 0.78, 0.2, 0.14, 0.12);
      dv += Math.sin(t * 3.4) * 0.018 * starW;
      break;
    }

    case 'cold': {
      // capy-blanket.png — BOTTOM HEM GROUNDED, SNUGGLY SHOULDER SWAY + SHIVER!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.8));
      const snuggle = Math.sin(t * 2.2) * 0.085;
      // Cute subtle cozy cold shiver every few seconds
      const shiverBurst = Math.pow(Math.max(0, Math.sin(t * 1.1)), 12);
      const shiver = Math.sin(t * 36) * 0.014 * shiverBurst;

      const [sdu, sdv] = addPivotRot(u, v, 0.54, 0.82, snuggle, upper);
      du += sdu + shiver * upper;
      dv += sdv + Math.sin(t * 2.8) * 0.012 * upper;

      // Ears & Tangerine follow-through
      const yuzuW = gauss(u, v, 0.54, 0.2, 0.13, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.54, 0.27, Math.sin(t * 2.2 - 0.4) * 0.18, yuzuW);
      du += ydu;
      dv += ydv;

      // Twinkling stars left (0.21, 0.4) & right (0.80, 0.25)
      dv += Math.sin(t * 3.2) * 0.016 * (gauss(u, v, 0.21, 0.4, 0.1, 0.1) + gauss(u, v, 0.8, 0.25, 0.1, 0.1));
      break;
    }

    case 'sleepy': {
      // capy-sleep.png — BELLY FLAT ON GROUND, BACK & TANGERINE DEEP SLEEP BREATHING!
      // Bottom contact line is around v = 0.68
      const aboveFloor = Math.max(0, Math.min(1, (0.68 - v) / 0.42));
      const sleepBreath = Math.sin(t * 1.9);

      // Back loaf rises & falls deeply (0.58, 0.44)
      const backW = gauss(u, v, 0.58, 0.44, 0.32, 0.22) * aboveFloor;
      dv -= sleepBreath * 0.036 * backW;
      du += (u - 0.55) * sleepBreath * 0.02 * backW;

      // Head & Tangerine (0.32, 0.30) gently bob with breath
      const headW = gauss(u, v, 0.32, 0.42, 0.24, 0.24) * aboveFloor;
      dv -= sleepBreath * 0.022 * headW;
      const yuzuW = gauss(u, v, 0.32, 0.3, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.32, 0.37, Math.sin(t * 1.9 - 0.5) * 0.14, yuzuW);
      du += ydu;
      dv += ydv;

      // Dream ear twitch (0.47, 0.36)
      const dreamTwitch = Math.pow(Math.max(0, Math.sin(t * 1.3)), 14);
      const [edu, edv] = addPivotRot(u, v, 0.44, 0.39, 0.3 * dreamTwitch, gauss(u, v, 0.47, 0.36, 0.07, 0.07));
      du += edu;
      dv += edv;

      // Floating zZZ (0.54, 0.16)
      const zW = gauss(u, v, 0.54, 0.16, 0.14, 0.12);
      du += Math.sin(t * 1.9) * 0.018 * zW;
      dv -= ((Math.sin(t * 1.9) + 1) * 0.022) * zW;
      break;
    }

    case 'rainy': {
      // capy-rain.png — UMBRELLA TILTS AGAINST RAIN WHILE CAPYBARA BREATHES & PATS BELLY!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.18) / 0.72), 1.7));
      const tilt = Math.sin(t * 2.1) * 0.08;

      // Umbrella canopy tilts gently around hand grip (0.46, 0.66)
      const umbW = gauss(u, v, 0.52, 0.24, 0.42, 0.26);
      const [udu, udv] = addPivotRot(u, v, 0.46, 0.66, tilt, umbW);
      du += udu;
      dv += udv;

      // Capybara head & breathing
      const bodyW = gauss(u, v, 0.42, 0.54, 0.26, 0.28) * upper;
      dv += Math.sin(t * 2.5) * 0.014 * bodyW;

      // Left paw wave / pat (0.26, 0.68)
      const [pldu, pldv] = addPivotRot(u, v, 0.24, 0.6, Math.sin(t * 3.4) * (0.18 + waveBoost * 0.4), gauss(u, v, 0.26, 0.68, 0.09, 0.09));
      du += pldu;
      dv += pldv;

      // Left foot wiggle (0.14, 0.85)
      const [fldu, fldv] = addPivotRot(u, v, 0.2, 0.85, Math.sin(t * 2.4) * 0.18, gauss(u, v, 0.14, 0.85, 0.09, 0.09));
      du += fldu;
      dv += fldv;

      // Drawn raindrops bobbing down
      dv += Math.sin(t * 4.5) * 0.022 * (gauss(u, v, 0.18, 0.38, 0.06, 0.07) + gauss(u, v, 0.72, 0.52, 0.06, 0.07));
      break;
    }

    case 'storm': {
      // capy-storm.png — BRAVE RAINCOAT SHIVER + WAVING SLEEVES + LIGHTNING FLASH!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.14) / 0.76), 1.8));
      const shiverBurst = Math.pow(Math.max(0, Math.sin(t * 1.4)), 8);
      const shiver = Math.sin(t * 32) * 0.013 * shiverBurst;

      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.64, Math.sin(t * 2.3) * 0.065, upper);
      du += hdu + shiver * upper;
      dv += hdv + Math.sin(t * 2.8) * 0.015 * upper;

      // Raincoat sleeves & paws (0.33, 0.66) & (0.50, 0.68)
      const [pldu, pldv] = addPivotRot(u, v, 0.3, 0.58, Math.sin(t * 4.2) * (0.2 + waveBoost * 0.4), gauss(u, v, 0.33, 0.66, 0.1, 0.1));
      const [prdu, prdv] = addPivotRot(u, v, 0.56, 0.6, Math.sin(t * 4.2 + 0.8) * (0.2 + waveBoost * 0.4), gauss(u, v, 0.5, 0.68, 0.1, 0.1));
      du += pldu + prdu;
      dv += pldv + prdv;

      // Tangerine bounce on top of hood (0.51, 0.14)
      const yuzuW = gauss(u, v, 0.51, 0.14, 0.13, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.51, 0.22, Math.sin(t * 2.3 - 0.4) * 0.2, yuzuW);
      du += ydu;
      dv += ydv;

      // Drawn Lightning bolts pulsing! (0.16, 0.52) & (0.84, 0.26)
      const boltW = gauss(u, v, 0.16, 0.52, 0.09, 0.11) + gauss(u, v, 0.84, 0.26, 0.09, 0.11);
      dv += Math.sin(t * 7.0) * 0.016 * boltW;
      break;
    }
  }

  return [du, dv];
}

export const CapybaraMascot: React.FC<CapybaraMascotProps> = ({
  mood,
  size = 144,
  interactive = false,
  action = 'idle',
  actionNonce = 0,
  autonomous = false,
  onPet,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeAction, setActiveAction] = useState<CapyAction>('idle');
  const [autoMoodOverride, setAutoMoodOverride] = useState<CapybaraMood | null>(null);
  const [particles, setParticles] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  // Animation impulse refs (updated smoothly inside requestAnimationFrame without re-rendering React!)
  const petImpulseRef = useRef(0);
  const waveImpulseRef = useRef(0);
  const happyEyesUntilRef = useRef(0);
  const blinkStateRef = useRef({ nextBlink: performance.now() + 2000, blinkEnd: 0 });

  // Autonomous real acting cycle on Home stage (smoothly acts out real poses from your illustrations!)
  useEffect(() => {
    if (!autonomous) return;
    let t1 = 0;
    let t2 = 0;
    const sequence: Array<'wave' | 'holiday-outing' | 'hot' | 'eating'> = [
      'wave',
      'holiday-outing',
      'wave',
      'hot',
      'eating',
    ];
    let step = 0;

    const nextAct = () => {
      t1 = window.setTimeout(() => {
        // Only run autonomous skits when resting on default sunny/chill mood
        if (mood === 'sunny') {
          const pick = sequence[step % sequence.length];
          step += 1;
          if (pick === 'wave') {
            waveImpulseRef.current = 1;
            t2 = window.setTimeout(nextAct, 2400);
          } else {
            setAutoMoodOverride(pick);
            t2 = window.setTimeout(() => {
              setAutoMoodOverride(null);
              nextAct();
            }, 3400);
          }
        } else {
          nextAct();
        }
      }, 6200);
    };

    nextAct();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [autonomous, mood]);

  // Respond to user action triggers
  useEffect(() => {
    if (!actionNonce || action === 'idle') return;
    setAutoMoodOverride(null);
    setActiveAction(action);

    if (action === 'happy') {
      petImpulseRef.current = 1;
      happyEyesUntilRef.current = performance.now() + 1800;
      spawnBurst(['♥', '✨', '🍊']);
    } else if (action === 'wave') {
      waveImpulseRef.current = 1;
      happyEyesUntilRef.current = performance.now() + 1700;
      spawnBurst(['🐾', '✨', '♥']);
    } else if (action === 'eating') {
      spawnBurst(['🥬', '✨', '🍊']);
    } else if (action === 'yawning') {
      spawnBurst(['zZ', '✨', '☁️']);
    } else if (action === 'phone') {
      spawnBurst(['📱', '✨', '🍊']);
    }

    const dur = action === 'eating' || action === 'yawning' || action === 'phone' ? 3500 : 1800;
    const timer = window.setTimeout(() => setActiveAction('idle'), dur);
    return () => window.clearTimeout(timer);
  }, [actionNonce, action]);

  const spawnBurst = (glyphs: string[]) => {
    const batch = glyphs.map((glyph, idx) => ({
      id: Date.now() + Math.random() + idx,
      glyph,
      left: 18 + idx * 28 + Math.round(Math.random() * 8 - 4),
    }));
    setParticles((prev) => [...prev.slice(-4), ...batch]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
    }, 1150);
  };

  const handleClick = () => {
    if (!interactive) return;
    petImpulseRef.current = 1;
    waveImpulseRef.current = 0.7;
    happyEyesUntilRef.current = performance.now() + 1800;
    spawnBurst(['♥', '✨', '🍊']);
    onPet?.();
  };

  const displayMood: CapybaraMood =
    activeAction === 'eating'
      ? 'eating'
      : activeAction === 'yawning'
        ? 'holiday-outing'
        : activeAction === 'phone'
          ? 'hot'
          : activeAction === 'wave' && (mood === 'sleepy' || mood === 'cozy-home' || mood === 'cold')
            ? 'sunny'
            : autoMoodOverride ?? mood;

  const rig = POSE_RIGS[displayMood] || POSE_RIGS.sunny;

  // 60fps Live2D Canvas Mesh Deformation Loop on the EXACT Original Illustration!
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    // Use 12x12 mesh for main stage (>=100px) and lighter 8x8 mesh for mini badges/gallery
    const gridN = size >= 100 ? 12 : 8;
    const startMs = performance.now();

    // Dynamic ambient particle states (crumbs, raindrops, steam wisps)
    const fxDrops = Array.from({ length: 7 }, (_, i) => ({
      u: 0.14 + (i / 6) * 0.74,
      phase: i * 0.37,
    }));

    loadCachedImage(rig.src)
      .then((img) => {
        if (cancelled) return;
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;

        const vx = new Float32Array((gridN + 1) * (gridN + 1));
        const vy = new Float32Array((gridN + 1) * (gridN + 1));

        const render = (now: number) => {
          if (cancelled) return;
          const t = (now - startMs) / 1000;

          // Smooth elastic decay for pet & wave impulses
          petImpulseRef.current *= 0.955;
          if (petImpulseRef.current < 0.004) petImpulseRef.current = 0;
          waveImpulseRef.current *= 0.982;
          if (waveImpulseRef.current < 0.004) waveImpulseRef.current = 0;

          // Natural blinking timer
          const bs = blinkStateRef.current;
          if (now >= bs.nextBlink) {
            bs.blinkEnd = now + 165;
            bs.nextBlink = now + 2600 + Math.random() * 2400;
          }
          const isBlinking = now < bs.blinkEnd;
          const isHappyEyes = now < happyEyesUntilRef.current;

          const petWave = petImpulseRef.current * Math.sin((1 - petImpulseRef.current) * Math.PI * 2.5 + 0.6);

          // Compute all deformed mesh vertices
          const pad = size * 0.04;
          const drawSize = size - pad * 2;
          for (let j = 0; j <= gridN; j++) {
            const v = j / gridN;
            for (let i = 0; i <= gridN; i++) {
              const u = i / gridN;
              const [du, dv] = deformVertex(u, v, displayMood, t, Math.max(0, petWave), waveImpulseRef.current);
              const idx = j * (gridN + 1) + i;
              vx[idx] = pad + (u + du) * drawSize;
              vy[idx] = pad + (v + dv) * drawSize;
            }
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, size, size);

          // Draw 2*gridN*gridN Live2D deformed textured triangles from the EXACT original artwork!
          for (let j = 0; j < gridN; j++) {
            const sy0 = (j / gridN) * ih;
            const sy1 = ((j + 1) / gridN) * ih;
            for (let i = 0; i < gridN; i++) {
              const sx0 = (i / gridN) * iw;
              const sx1 = ((i + 1) / gridN) * iw;

              const i00 = j * (gridN + 1) + i;
              const i10 = i00 + 1;
              const i01 = i00 + (gridN + 1);
              const i11 = i01 + 1;

              drawTexturedTriangle(
                ctx,
                img,
                sx0, sy0, sx1, sy0, sx0, sy1,
                vx[i00], vy[i00], vx[i10], vy[i10], vx[i01], vy[i01]
              );
              drawTexturedTriangle(
                ctx,
                img,
                sx1, sy0, sx1, sy1, sx0, sy1,
                vx[i10], vy[i10], vx[i11], vy[i11], vx[i01], vy[i01]
              );
            }
          }

          // ===== Live Seamless Animated Eyelids Over the EXACT Original Eyes! =====
          if (rig.eyes && (isBlinking || isHappyEyes)) {
            for (const eye of rig.eyes) {
              const [edu, edv] = deformVertex(
                eye.u,
                eye.v,
                displayMood,
                t,
                Math.max(0, petWave),
                waveImpulseRef.current
              );
              const ex = pad + (eye.u + edu) * drawSize;
              const ey = pad + (eye.v + edv) * drawSize;
              const erx = eye.rx * drawSize;
              const ery = eye.ry * drawSize;

              // Feathered fur-matched eyelid patch seamlessly hides open eye underneath
              const grad = ctx.createRadialGradient(ex, ey, erx * 0.35, ex, ey, erx * 1.45);
              grad.addColorStop(0, eye.furColor);
              grad.addColorStop(0.76, eye.furColor);
              grad.addColorStop(1, 'rgba(222, 180, 134, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.ellipse(ex, ey, erx * 1.45, ery * 1.45, 0, 0, Math.PI * 2);
              ctx.fill();

              // Crisp hand-drawn closed/happy eyelid line matching #5E3A26 ink
              ctx.strokeStyle = '#5E3A26';
              ctx.lineWidth = Math.max(1.8, size * 0.017);
              ctx.lineCap = 'round';
              ctx.beginPath();
              if (isHappyEyes) {
                // Joyful smiling arc ⌒
                ctx.moveTo(ex - erx * 0.9, ey + ery * 0.15);
                ctx.quadraticCurveTo(ex, ey - ery * 0.85, ex + erx * 0.9, ey + ery * 0.15);
              } else {
                // Soft peaceful blink curve ◡
                ctx.moveTo(ex - erx * 0.85, ey - ery * 0.1);
                ctx.quadraticCurveTo(ex, ey + ery * 0.55, ex + erx * 0.85, ey - ery * 0.1);
              }
              ctx.stroke();
            }
          }

          // ===== Live Animated Scene Overlays (Crumbs / Rain Splash / Steam / Phone Glow) =====
          if (displayMood === 'eating') {
            // Live falling green leaf crumbs from his munching mouth!
            ctx.fillStyle = '#76B55E';
            ctx.strokeStyle = '#5E3A26';
            ctx.lineWidth = 1.2;
            for (let k = 0; k < 3; k++) {
              const prog = ((t * 1.5 + k * 0.34) % 1);
              const cx = pad + (0.56 + (k - 1) * 0.055 + Math.sin(prog * 5 + k) * 0.015) * drawSize;
              const cy = pad + (0.49 + prog * 0.19) * drawSize;
              ctx.globalAlpha = prog < 0.2 ? prog * 5 : 1 - prog;
              ctx.beginPath();
              ctx.arc(cx, cy, Math.max(1.8, size * 0.015), 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          } else if (displayMood === 'rainy') {
            // Animated raindrops cascading down & splashing off the umbrella!
            ctx.strokeStyle = 'rgba(116, 182, 238, 0.85)';
            ctx.lineWidth = Math.max(1.4, size * 0.011);
            ctx.lineCap = 'round';
            for (const d of fxDrops) {
              const prog = (t * 1.15 + d.phase) % 1;
              const rx = pad + (d.u - prog * 0.05) * drawSize;
              const ry = pad + (0.04 + prog * 0.62) * drawSize;
              ctx.globalAlpha = prog < 0.15 ? prog * 6 : prog > 0.8 ? (1 - prog) * 5 : 0.82;
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 1.5, ry + size * 0.045);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          } else if (displayMood === 'cozy-home') {
            // Soft rising translucent steam wisps above hot spring!
            ctx.strokeStyle = 'rgba(255, 252, 244, 0.72)';
            ctx.lineWidth = Math.max(1.6, size * 0.013);
            ctx.lineCap = 'round';
            for (let k = 0; k < 3; k++) {
              const prog = (t * 0.45 + k * 0.33) % 1;
              const sx = pad + (0.26 + k * 0.28 + Math.sin(prog * 6 + k) * 0.025) * drawSize;
              const sy = pad + (0.42 - prog * 0.3) * drawSize;
              ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.7;
              ctx.beginPath();
              ctx.moveTo(sx, sy + size * 0.05);
              ctx.quadraticCurveTo(sx - 4, sy + size * 0.025, sx, sy);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          } else if (displayMood === 'storm') {
            // Subtle warm lightning glint glow around the yellow raincoat
            const flash = Math.pow(Math.max(0, Math.sin(t * 2.2)), 16);
            if (flash > 0.05) {
              ctx.fillStyle = `rgba(255, 240, 166, ${flash * 0.28})`;
              ctx.beginPath();
              ctx.arc(size * 0.5, size * 0.48, size * 0.42, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          rafId = requestAnimationFrame(render);
        };

        rafId = requestAnimationFrame(render);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
    };
  }, [displayMood, rig.src, size]);

  return (
    <div
      className={`capy-wrap ${interactive ? 'capy-wrap--interactive' : ''} ${className}`}
      style={{ width: size, height: size }}
      onClick={handleClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClick();
              }
            }
          : undefined
      }
      aria-label={interactive ? `互動：${rig.alt}` : rig.alt}
      title={interactive ? '點一下摸摸巴拉的頭 🍊' : rig.alt}
    >
      {/* Interactive pop burst */}
      {particles.map((p, idx) => (
        <span
          key={p.id}
          className="capy-heart"
          style={{ left: `${p.left}%`, animationDelay: `${idx * 80}ms` }}
          aria-hidden="true"
        >
          {p.glyph}
        </span>
      ))}

      <canvas
        ref={canvasRef}
        style={{
          width: size,
          height: size,
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
