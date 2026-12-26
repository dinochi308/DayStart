import React, { useEffect, useRef, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type CapyAction =
  | 'idle'
  | 'happy'
  | 'eating'
  | 'yawning'
  | 'phone'
  | 'onsen'
  | 'blanket'
  | 'walk'
  | 'grabbed';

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

type OriginalPoseKey = 'chill' | 'sleep' | 'phone' | 'onsen' | 'eat' | 'blanket' | 'yawn' | 'walk';
type MeshAnimMode = OriginalPoseKey | 'grabbed';

// Exclusively uses the exact original illustrations uploaded by the user
const ORIGINAL_POSES: Record<OriginalPoseKey, { src: string; alt: string }> = {
  chill: { src: './capy/capy-chill.png', alt: '頂著橘子的卡比巴拉' },
  sleep: { src: './capy/capy-sleep.png', alt: '趴著睡覺的卡比巴拉' },
  phone: { src: './capy/capy-phone.png', alt: '靠在抱枕上滑手機的卡比巴拉' },
  onsen: { src: './capy/capy-onsen.png', alt: '在木桶裡泡溫泉的卡比巴拉' },
  eat: { src: './capy/capy-eat.png', alt: '正在嚼嚼吃菜葉的卡比巴拉' },
  blanket: { src: './capy/capy-blanket.png', alt: '裹著奶油毛毯的卡比巴拉' },
  yawn: { src: './capy/capy-yawn.png', alt: '伸大懶腰打哈欠的卡比巴拉' },
  walk: { src: './capy/capy-walk.png', alt: '四腳邁步走路的卡比巴拉' },
};

function moodToOriginalPose(mood: CapybaraMood): OriginalPoseKey {
  switch (mood) {
    case 'sleepy':
      return 'sleep';
    case 'hot':
      return 'phone';
    case 'cozy-home':
      return 'onsen';
    case 'eating':
      return 'eat';
    case 'cold':
    case 'rainy':
    case 'storm':
      return 'blanket';
    case 'holiday-outing':
      return 'yawn';
    default:
      return 'chill';
  }
}

const imgCache = new Map<string, HTMLImageElement>();

function loadCachedImage(src: string): Promise<HTMLImageElement> {
  const existing = imgCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve, reject) => {
    const img = existing ?? new Image();
    img.onload = () => {
      imgCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    if (!existing) img.src = src;
  });
}

if (typeof window !== 'undefined') {
  Object.values(ORIGINAL_POSES).forEach((pose) => {
    loadCachedImage(pose.src).catch(() => undefined);
  });
}

export function resolveCapybaraMood(
  weather: AggregatedWeather | null,
  briefing: MorningBriefing | null
): CapybaraMood {
  const hour = new Date().getHours();
  if (!weather) return hour >= 23 || hour < 5 ? 'sleepy' : 'sunny';

  const { group } = weatherCodeToZh(weather.current.weatherCode);

  if (briefing?.outing.applicable && briefing.outing.verdict === 'stay-home') return 'cozy-home';
  if (group === 'storm' || weather.today.weatherCode >= 95) return 'storm';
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
    `嚼嚼嚼…嫩嫩的菜葉配橘子超好吃！謝謝你 🥬🍊`,
    `啊嗚～（慢悠悠咀嚼）${n} 的元氣補滿 100% 了 ✨`,
    `吃飽飽最幸福了～再摸摸我頭頂嘛 💛`,
  ];

  switch (mood) {
    case 'rainy':
      return {
        badge: `${n} 裹好毛毯提醒你記得帶傘 ☂️`,
        petLines: [
          `下雨天路面滑滑的，出門要跟 ${n} 一樣慢慢走喔 ☂️`,
          `${n} 幫你比對完四個氣象台了，記得帶傘最安心！`,
          `聽著滴答雨聲窩在毛毯裡發呆其實超療癒的 💧`,
        ],
        feedLines: commonFeed,
      };
    case 'storm':
      return {
        badge: `${n} 縮進毛毯為你護航 ⚡`,
        petLines: [
          `外面雷雨好大！${n} 裹緊毛毯陪你，出門一定要注意安全喔 ⚡`,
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
          `靠在抱枕上幫你滑完最新氣象和行事曆囉 📱✨`,
          `太陽大的話記得多喝水防曬，進冷氣房最舒服～`,
          `班表和紅休 ${n} 都幫你記在手機裡了！`,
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

function gauss(u: number, v: number, cu: number, cv: number, ru: number, rv: number): number {
  const du = (u - cu) / ru;
  const dv = (v - cv) / rv;
  const d2 = du * du + dv * dv;
  if (d2 > 4.5) return 0;
  return Math.exp(-d2 * 1.45);
}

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
 * Face-safe Live2D mesh deformation tailored to the EXACT 7 original drawings:
 * preserves 100% original facial proportions & brush lines while animating limbs,
 * breathing, ears, tangerine, arms, chewing, tub bobbing, and head-pat squish!
 */
function deformOriginalPose(
  u: number,
  v: number,
  pose: MeshAnimMode,
  t: number,
  petWave: number,
  waveBoost: number
): [number, number] {
  let du = 0;
  let dv = 0;

  // Soft elastic head-pat squish when tapped
  if (petWave > 0.005) {
    const headU = pose === 'sleep' ? 0.34 : 0.5;
    const headV = pose === 'sleep' ? 0.44 : 0.28;
    const headPatW = gauss(u, v, headU, headV, 0.32, 0.24);
    const spreadW = gauss(u, v, 0.5, 0.62, 0.38, 0.28);
    dv += headPatW * 0.068 * petWave;
    du += (u - headU) * spreadW * 0.1 * petWave;
  }

  switch (pose) {
    case 'chill': {
      // Bottom grounded, gentle upper body sway + breathing tummy + flicking ears + waving paws + kicking feet
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.6));
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.64, Math.sin(t * 1.9) * 0.065, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.4) * 0.014 * upper;

      // Belly breathing
      const bellyW = gauss(u, v, 0.42, 0.68, 0.24, 0.18);
      const breath = Math.sin(t * 2.4);
      du += (u - 0.42) * bellyW * 0.05 * breath;
      dv += (v - 0.68) * bellyW * 0.036 * breath;

      // Tangerine gentle balance on head (0.51, 0.14)
      const yuzuW = gauss(u, v, 0.51, 0.14, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.51, 0.22, Math.sin(t * 1.9 - 0.45) * 0.18, yuzuW);
      du += ydu;
      dv += ydv;

      // Independent Ear twitches
      const earCycle = Math.pow(Math.max(0, Math.sin(t * 1.6)), 10);
      const [eldu, eldv] = addPivotRot(u, v, 0.39, 0.25, -0.3 * earCycle, gauss(u, v, 0.36, 0.21, 0.07, 0.07));
      const [erdu, erdv] = addPivotRot(u, v, 0.63, 0.26, 0.3 * earCycle, gauss(u, v, 0.67, 0.24, 0.075, 0.075));
      du += eldu + erdu;
      dv += eldv + erdv;

      // Paws patting tummy / waving!
      const pawAmp = 0.2 + waveBoost * 0.48;
      const pawFreq = waveBoost > 0.1 ? 9.5 : 3.2;
      const [pldu, pldv] = addPivotRot(u, v, 0.27, 0.54, Math.sin(t * pawFreq) * pawAmp, gauss(u, v, 0.31, 0.62, 0.095, 0.09));
      const [prdu, prdv] = addPivotRot(u, v, 0.56, 0.57, Math.sin(t * pawFreq + 0.9) * pawAmp, gauss(u, v, 0.49, 0.63, 0.105, 0.09));
      du += pldu + prdu;
      dv += pldv + prdv - waveBoost * 0.028 * (gauss(u, v, 0.31, 0.62, 0.1, 0.1) + gauss(u, v, 0.49, 0.63, 0.1, 0.1));

      // Feet alternating cute kicks!
      const kickL = Math.pow(Math.max(0, Math.sin(t * 2.1)), 4);
      const kickR = Math.pow(Math.max(0, Math.sin(t * 2.1 + Math.PI)), 4);
      const [fldu, fldv] = addPivotRot(u, v, 0.22, 0.81, -0.24 * kickL, gauss(u, v, 0.15, 0.82, 0.095, 0.085));
      const [frdu, frdv] = addPivotRot(u, v, 0.53, 0.82, 0.22 * kickR, gauss(u, v, 0.48, 0.85, 0.085, 0.085));
      du += fldu + frdu;
      dv += fldv + frdv;

      // Star, Bubbles & zZZ floating gently
      const starW = gauss(u, v, 0.2, 0.28, 0.08, 0.08);
      const [sdu, sdv] = addPivotRot(u, v, 0.2, 0.28, Math.sin(t * 2.6) * 0.26, starW);
      du += sdu;
      dv += sdv + Math.sin(t * 2.6) * 0.018 * starW;
      dv += Math.sin(t * 2.2) * 0.024 * gauss(u, v, 0.86, 0.35, 0.11, 0.13);
      const zzzW = gauss(u, v, 0.76, 0.11, 0.13, 0.1);
      du += Math.sin(t * 2.0) * 0.016 * zzzW;
      dv -= ((Math.sin(t * 2.0) + 1) * 0.016) * zzzW;
      break;
    }

    case 'yawn': {
      // Arms stretch outward & upward while chest inhales & feet kick!
      const stretch = 0.5 + 0.5 * Math.sin(t * 2.2 - Math.PI / 2);
      const quiver = stretch > 0.75 ? Math.sin(t * 24) * 0.006 * (stretch - 0.75) : 0;

      const armLW = gauss(u, v, 0.31, 0.48, 0.12, 0.13);
      const [aldu, aldv] = addPivotRot(u, v, 0.42, 0.56, 0.2 * stretch + quiver * 6, armLW);
      du += aldu - 0.022 * stretch * armLW;
      dv += aldv - 0.034 * stretch * armLW;

      const armRW = gauss(u, v, 0.83, 0.51, 0.13, 0.13);
      const [ardu, ardv] = addPivotRot(u, v, 0.72, 0.58, -0.2 * stretch - quiver * 6, armRW);
      du += ardu + 0.024 * stretch * armRW;
      dv += ardv - 0.034 * stretch * armRW;

      const chestW = Math.max(0, 1 - Math.pow(Math.max(0, v / 0.86), 2));
      dv -= 0.028 * stretch * chestW;

      const yuzuW = gauss(u, v, 0.61, 0.22, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.61, 0.28, Math.sin(t * 2.2) * 0.15, yuzuW);
      du += ydu;
      dv += ydv;

      const [fldu, fldv] = addPivotRot(u, v, 0.34, 0.82, -0.18 * stretch, gauss(u, v, 0.27, 0.82, 0.09, 0.09));
      du += fldu;
      dv += fldv;
      dv -= stretch * 0.024 * gauss(u, v, 0.32, 0.27, 0.1, 0.11);
      break;
    }

    case 'eat': {
      // Hand lifts green leaf to mouth while mouth/cheeks rhythmically chew!
      const chew = Math.sin(t * 11.0);
      const chewAbs = Math.max(0, chew);

      const leafPawW = gauss(u, v, 0.68, 0.56, 0.14, 0.14);
      const [lpdu, lpdv] = addPivotRot(u, v, 0.74, 0.64, -0.18 * chewAbs, leafPawW);
      du += lpdu - 0.016 * chewAbs * leafPawW;
      dv += lpdv - 0.028 * chewAbs * leafPawW;

      const jawW = gauss(u, v, 0.58, 0.46, 0.11, 0.09);
      du += (u - 0.58) * jawW * 0.1 * chew;
      dv += (v - 0.46) * jawW * 0.12 * (-chew);

      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.7));
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.62, Math.sin(t * 5.5) * 0.04, upper);
      du += hdu;
      dv += hdv + 0.008 * chewAbs * upper;

      const yuzuW = gauss(u, v, 0.46, 0.14, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.46, 0.22, Math.sin(t * 5.5 - 0.4) * 0.16, yuzuW);
      du += ydu;
      dv += ydv;

      const [pldu, pldv] = addPivotRot(u, v, 0.42, 0.62, Math.sin(t * 5.5) * 0.16, gauss(u, v, 0.46, 0.68, 0.1, 0.09));
      const [frdu, frdv] = addPivotRot(u, v, 0.75, 0.82, Math.sin(t * 4.2) * 0.18, gauss(u, v, 0.81, 0.81, 0.1, 0.09));
      du += pldu + frdu;
      dv += pldv + frdv;
      dv -= (Math.sin(t * 2.8) + 1) * 0.015 * gauss(u, v, 0.78, 0.24, 0.11, 0.14);
      break;
    }

    case 'onsen': {
      // Wooden tub stays 100% STILL while Capybara gently bobs inside the hot water!
      const inTubMask = Math.max(0, Math.min(1, (0.49 - v) / 0.13)) * gauss(u, v, 0.56, 0.3, 0.34, 0.34);
      const bob = Math.sin(t * 2.2);
      const [bdu, bdv] = addPivotRot(u, v, 0.56, 0.5, Math.sin(t * 1.4) * 0.055, inTubMask);
      du += bdu;
      dv += bdv + bob * 0.022 * inTubMask;

      const yuzuW = gauss(u, v, 0.57, 0.14, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.57, 0.21, Math.sin(t * 1.4 - 0.5) * 0.16, yuzuW);
      du += ydu;
      dv += ydv + Math.sin(t * 2.2 - 0.4) * 0.01 * yuzuW;

      const waterW = gauss(u, v, 0.54, 0.52, 0.32, 0.05);
      du += Math.sin(t * 3.0 + u * 12) * 0.008 * waterW;

      const steamW = gauss(u, v, 0.28, 0.28, 0.1, 0.16) + gauss(u, v, 0.82, 0.34, 0.08, 0.14);
      du += Math.sin(t * 3.2 + v * 16) * 0.013 * steamW;
      dv -= ((Math.sin(t * 2.2) + 1) * 0.011) * steamW;
      break;
    }

    case 'phone': {
      // Pillow stays anchored while Capybara gently nods, taps phone, & wiggles foot!
      const notPillow = 1 - gauss(u, v, 0.16, 0.68, 0.15, 0.22);
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.6)) * notPillow;
      const [hdu, hdv] = addPivotRot(u, v, 0.46, 0.6, Math.sin(t * 2.0) * 0.055, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.6) * 0.011 * upper;

      const phoneW = gauss(u, v, 0.66, 0.54, 0.16, 0.16);
      const tap = Math.pow(Math.max(0, Math.sin(t * 5.0)), 6);
      dv -= tap * 0.015 * phoneW;

      const yuzuW = gauss(u, v, 0.40, 0.15, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.40, 0.22, Math.sin(t * 2.0 - 0.5) * 0.15, yuzuW);
      du += ydu;
      dv += ydv;

      const [fdu, fdv] = addPivotRot(u, v, 0.78, 0.78, Math.sin(t * 3.0) * 0.2, gauss(u, v, 0.86, 0.78, 0.11, 0.1));
      du += fdu;
      dv += fdv;
      dv += Math.sin(t * 3.4) * 0.016 * gauss(u, v, 0.78, 0.2, 0.14, 0.12);
      break;
    }

    case 'blanket': {
      // Bottom hem stays anchored while cozy blanketed shoulders snuggle-sway!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.8));
      const snuggle = Math.sin(t * 2.1) * 0.075;
      const shiverBurst = Math.pow(Math.max(0, Math.sin(t * 1.1)), 12);
      const shiver = Math.sin(t * 34) * 0.011 * shiverBurst;

      const [sdu, sdv] = addPivotRot(u, v, 0.54, 0.82, snuggle, upper);
      du += sdu + shiver * upper;
      dv += sdv + Math.sin(t * 2.7) * 0.011 * upper;

      const yuzuW = gauss(u, v, 0.54, 0.2, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.54, 0.27, Math.sin(t * 2.1 - 0.4) * 0.16, yuzuW);
      du += ydu;
      dv += ydv;

      dv += Math.sin(t * 3.2) * 0.015 * (gauss(u, v, 0.21, 0.4, 0.1, 0.1) + gauss(u, v, 0.8, 0.25, 0.1, 0.1));
      break;
    }

    case 'sleep': {
      // Belly stays flat on floor while back & tangerine rise & fall deeply!
      const aboveFloor = Math.max(0, Math.min(1, (0.68 - v) / 0.42));
      const sleepBreath = Math.sin(t * 1.9);

      const backW = gauss(u, v, 0.58, 0.44, 0.32, 0.22) * aboveFloor;
      dv -= sleepBreath * 0.036 * backW;
      du += (u - 0.55) * sleepBreath * 0.018 * backW;

      const headW = gauss(u, v, 0.32, 0.42, 0.24, 0.24) * aboveFloor;
      dv -= sleepBreath * 0.02 * headW;

      const yuzuW = gauss(u, v, 0.32, 0.3, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.32, 0.37, Math.sin(t * 1.9 - 0.5) * 0.13, yuzuW);
      du += ydu;
      dv += ydv;

      const dreamTwitch = Math.pow(Math.max(0, Math.sin(t * 1.3)), 14);
      const [edu, edv] = addPivotRot(u, v, 0.44, 0.39, 0.28 * dreamTwitch, gauss(u, v, 0.47, 0.36, 0.07, 0.07));
      du += edu;
      dv += edv;

      const zW = gauss(u, v, 0.54, 0.16, 0.14, 0.12);
      du += Math.sin(t * 1.9) * 0.016 * zW;
      dv -= ((Math.sin(t * 1.9) + 1) * 0.02) * zW;
      break;
    }

    case 'walk': {
      // True 4-legged diagonal quadruped walking gait on user's exact capy-walk.png!
      const stride = t * 7.8;
      const phaseA = Math.sin(stride); // Back-Left & Front-Right pair
      const phaseB = Math.sin(stride + Math.PI); // Back-Right & Front-Left pair
      const liftA = Math.max(0, phaseA);
      const liftB = Math.max(0, phaseB);

      // Gentle rhythmic body bounce & cozy waddle pitch with every step
      const hop = Math.abs(Math.sin(stride)) * 0.032;
      const bodyW = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.1) / 0.88), 2.8));
      const [bdu, bdv] = addPivotRot(u, v, 0.48, 0.62, Math.sin(stride) * 0.045, bodyW);
      du += bdu;
      dv += bdv - hop * bodyW;

      // 1. Back-Left Leg (hip 0.16, 0.72 -> foot 0.16, 0.86)
      const blW = gauss(u, v, 0.16, 0.85, 0.09, 0.12);
      const [bldu, bldv] = addPivotRot(u, v, 0.16, 0.70, -phaseA * 0.42, blW);
      du += bldu + phaseA * 0.028 * blW;
      dv += bldv - liftA * 0.042 * blW;

      // 2. Back-Right Leg (hip 0.34, 0.75 -> foot 0.36, 0.85)
      const brW = gauss(u, v, 0.36, 0.85, 0.085, 0.105);
      const [brdu, brdv] = addPivotRot(u, v, 0.34, 0.74, -phaseB * 0.4, brW);
      du += brdu + phaseB * 0.025 * brW;
      dv += brdv - liftB * 0.038 * brW;

      // 3. Front-Left Leg (shoulder 0.54, 0.74 -> foot 0.57, 0.88)
      const flW = gauss(u, v, 0.57, 0.86, 0.09, 0.12);
      const [fldu, fldv] = addPivotRot(u, v, 0.54, 0.72, -phaseB * 0.42, flW);
      du += fldu + phaseB * 0.028 * flW;
      dv += fldv - liftB * 0.044 * flW;

      // 4. Front-Right Lifted Paw (shoulder 0.70, 0.70 -> paw 0.76, 0.82)
      const frW = gauss(u, v, 0.75, 0.81, 0.095, 0.115);
      const [frdu, frdv] = addPivotRot(u, v, 0.69, 0.69, -phaseA * 0.46, frW);
      du += frdu + phaseA * 0.03 * frW;
      dv += frdv - liftA * 0.046 * frW;

      // 5. Tangerine (0.68, 0.16) & Ears bobbing with follow-through!
      const yuzuW = gauss(u, v, 0.68, 0.16, 0.13, 0.12);
      const [ydu, ydv] = addPivotRot(u, v, 0.68, 0.24, Math.sin(stride - 0.55) * 0.2, yuzuW);
      du += ydu;
      dv += ydv - Math.abs(Math.sin(stride - 0.4)) * 0.018 * yuzuW;

      // 6. Floating Bubbles (0.36, 0.23) gently bobbing behind head
      dv -= (Math.sin(stride * 0.6) + 1) * 0.016 * gauss(u, v, 0.36, 0.23, 0.11, 0.12);
      break;
    }

    case 'grabbed': {
      // Shimeji picked-up dangling pose on original capy-yawn.png!
      // Body hangs elongated vertically from scruff while arms flail & feet kick fast in mid-air!
      const flail = t * 14.5;

      // Gentle gravity hang stretch below neck
      if (v > 0.32) {
        dv += (v - 0.32) * 0.095;
        du += (u - 0.52) * -0.055 * Math.min(1, (v - 0.32) * 1.6);
      }

      // Left & Right raised arms flailing cutely!
      const armLW = gauss(u, v, 0.31, 0.48, 0.14, 0.14);
      const armRW = gauss(u, v, 0.83, 0.51, 0.14, 0.14);
      const [aldu, aldv] = addPivotRot(u, v, 0.42, 0.56, Math.sin(flail) * 0.34, armLW);
      const [ardu, ardv] = addPivotRot(u, v, 0.72, 0.58, Math.sin(flail + Math.PI) * 0.34, armRW);
      du += aldu + ardu;
      dv += aldv + ardv;

      // Left & Right dangling feet kicking frantically in mid-air!
      const footLW = gauss(u, v, 0.27, 0.82, 0.11, 0.11);
      const footRW = gauss(u, v, 0.58, 0.84, 0.11, 0.11);
      const [fldu, fldv] = addPivotRot(u, v, 0.34, 0.78, Math.sin(flail * 1.15) * 0.42, footLW);
      const [frdu, frdv] = addPivotRot(u, v, 0.6, 0.78, Math.sin(flail * 1.15 + Math.PI) * 0.42, footRW);
      du += fldu + frdu;
      dv += fldv + frdv;

      // Tangerine wobbling precariously on head!
      const yuzuW = gauss(u, v, 0.61, 0.22, 0.13, 0.12);
      const [ydu, ydv] = addPivotRot(u, v, 0.61, 0.28, Math.sin(flail * 0.7) * 0.28, yuzuW);
      du += ydu;
      dv += ydv;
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
  const [canvasReady, setCanvasReady] = useState(false);
  const [activeAction, setActiveAction] = useState<CapyAction>('idle');
  const [autoPoseOverride, setAutoPoseOverride] = useState<OriginalPoseKey | null>(null);
  const [particles, setParticles] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  const petImpulseRef = useRef(0);
  const waveImpulseRef = useRef(0);

  // Autonomous acting cycle cycling cleanly across the user's exact original illustrations!
  useEffect(() => {
    if (!autonomous) return;
    let t1 = 0;
    let t2 = 0;
    const skits: OriginalPoseKey[] = ['yawn', 'phone', 'eat', 'onsen', 'blanket'];
    let step = 0;

    const nextAct = () => {
      t1 = window.setTimeout(() => {
        if (mood === 'sunny') {
          const pick = skits[step % skits.length];
          step += 1;
          setAutoPoseOverride(pick);
          t2 = window.setTimeout(() => {
            setAutoPoseOverride(null);
            nextAct();
          }, 3400);
        } else {
          nextAct();
        }
      }, 6000);
    };

    nextAct();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [autonomous, mood]);

  useEffect(() => {
    if (!actionNonce || action === 'idle') return;
    setAutoPoseOverride(null);
    setActiveAction(action);

    if (action === 'happy') {
      petImpulseRef.current = 1;
      spawnBurst(['♥', '✨', '🍊']);
    } else if (action === 'onsen') {
      spawnBurst(['♨️', '✨', '🍊']);
    } else if (action === 'blanket') {
      spawnBurst(['✨', '💛', '🍊']);
    } else if (action === 'eating') {
      spawnBurst(['🥬', '✨', '🍊']);
    } else if (action === 'yawning') {
      spawnBurst(['zZ', '✨', '☁️']);
    } else if (action === 'phone') {
      spawnBurst(['📱', '✨', '🍊']);
    }

    const dur = action === 'happy' ? 1800 : 3800;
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
    waveImpulseRef.current = 0.75;
    spawnBurst(['♥', '✨', '🍊']);
    onPet?.();
  };

  const effectiveAction = activeAction !== 'idle' ? activeAction : action;

  const poseKey: OriginalPoseKey =
    effectiveAction === 'eating'
      ? 'eat'
      : effectiveAction === 'yawning' || effectiveAction === 'grabbed'
        ? 'yawn'
        : effectiveAction === 'phone'
          ? 'phone'
          : effectiveAction === 'onsen'
            ? 'onsen'
            : effectiveAction === 'blanket'
              ? 'blanket'
              : effectiveAction === 'walk'
                ? 'walk'
                : autoPoseOverride ?? moodToOriginalPose(mood);

  const animMode: MeshAnimMode =
    effectiveAction === 'walk'
      ? 'walk'
      : effectiveAction === 'grabbed'
        ? 'grabbed'
        : poseKey;

  const poseInfo = ORIGINAL_POSES[poseKey];
  const isWeatherRainy = (mood === 'rainy' || mood === 'storm') && effectiveAction === 'idle' && !autoPoseOverride;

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

    const gridN = size >= 100 ? 12 : 8;
    const startMs = performance.now();

    const fxDrops = Array.from({ length: 6 }, (_, i) => ({
      u: 0.14 + (i / 5) * 0.74,
      phase: i * 0.39,
    }));

    loadCachedImage(poseInfo.src)
      .then((img) => {
        if (cancelled) return;
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const vx = new Float32Array((gridN + 1) * (gridN + 1));
        const vy = new Float32Array((gridN + 1) * (gridN + 1));

        let paintedFirst = false;

        const render = (now: number) => {
          if (cancelled) return;
          const t = (now - startMs) / 1000;

          petImpulseRef.current *= 0.955;
          if (petImpulseRef.current < 0.004) petImpulseRef.current = 0;
          waveImpulseRef.current *= 0.982;
          if (waveImpulseRef.current < 0.004) waveImpulseRef.current = 0;

          const petWave = petImpulseRef.current * Math.sin((1 - petImpulseRef.current) * Math.PI * 2.5 + 0.6);

          const pad = size * 0.035;
          const drawSize = size - pad * 2;
          for (let j = 0; j <= gridN; j++) {
            const v = j / gridN;
            for (let i = 0; i <= gridN; i++) {
              const u = i / gridN;
              const [du, dv] = deformOriginalPose(u, v, animMode, t, Math.max(0, petWave), waveImpulseRef.current);
              const idx = j * (gridN + 1) + i;
              vx[idx] = pad + (u + du) * drawSize;
              vy[idx] = pad + (v + dv) * drawSize;
            }
          }

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, size, size);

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

          // Delicate ambient scene props (never covers or alters the original face!)
          if (poseKey === 'eat') {
            ctx.fillStyle = '#76B55E';
            ctx.strokeStyle = '#5E3A26';
            ctx.lineWidth = 1.2;
            for (let k = 0; k < 3; k++) {
              const prog = (t * 1.45 + k * 0.34) % 1;
              const cx = pad + (0.56 + (k - 1) * 0.055 + Math.sin(prog * 5 + k) * 0.015) * drawSize;
              const cy = pad + (0.49 + prog * 0.19) * drawSize;
              ctx.globalAlpha = prog < 0.2 ? prog * 5 : 1 - prog;
              ctx.beginPath();
              ctx.arc(cx, cy, Math.max(1.8, size * 0.014), 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          } else if (poseKey === 'onsen') {
            ctx.strokeStyle = 'rgba(255, 252, 244, 0.72)';
            ctx.lineWidth = Math.max(1.5, size * 0.012);
            ctx.lineCap = 'round';
            for (let k = 0; k < 3; k++) {
              const prog = (t * 0.45 + k * 0.33) % 1;
              const sx = pad + (0.26 + k * 0.28 + Math.sin(prog * 6 + k) * 0.025) * drawSize;
              const sy = pad + (0.42 - prog * 0.3) * drawSize;
              ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.65;
              ctx.beginPath();
              ctx.moveTo(sx, sy + size * 0.05);
              ctx.quadraticCurveTo(sx - 4, sy + size * 0.025, sx, sy);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          } else if (isWeatherRainy) {
            ctx.strokeStyle = 'rgba(116, 182, 238, 0.8)';
            ctx.lineWidth = Math.max(1.3, size * 0.01);
            ctx.lineCap = 'round';
            for (const d of fxDrops) {
              const prog = (t * 1.15 + d.phase) % 1;
              const rx = pad + (d.u - prog * 0.05) * drawSize;
              const ry = pad + (0.04 + prog * 0.56) * drawSize;
              ctx.globalAlpha = prog < 0.15 ? prog * 6 : prog > 0.8 ? (1 - prog) * 5 : 0.78;
              ctx.beginPath();
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - 1.5, ry + size * 0.042);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }

          if (!paintedFirst) {
            paintedFirst = true;
            setCanvasReady(true);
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
  }, [poseKey, animMode, poseInfo.src, size, isWeatherRainy]);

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
      aria-label={interactive ? `互動：${poseInfo.alt}` : poseInfo.alt}
      title={interactive ? '點一下摸摸巴拉 🍊' : poseInfo.alt}
    >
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

      {/* Instant fallback original image until canvas renders frame 1 */}
      {!canvasReady && (
        <img
          src={poseInfo.src}
          alt={poseInfo.alt}
          width={size}
          height={size}
          style={{ position: 'absolute', inset: 0, width: size, height: size, objectFit: 'contain' }}
        />
      )}

      <canvas
        ref={canvasRef}
        style={{
          width: size,
          height: size,
          display: 'block',
          pointerEvents: 'none',
          opacity: canvasReady ? 1 : 0,
        }}
      />
    </div>
  );
};
