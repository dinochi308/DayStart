import React, { useEffect, useRef, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type CapyAction =
  | 'idle'
  | 'happy'
  | 'roll'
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

type PoseKey =
  | 'chill'
  | 'sleep'
  | 'phone'
  | 'onsen'
  | 'eat'
  | 'blanket'
  | 'yawn'
  | 'walk-stand'
  | 'leaf-rain'
  | 'melt'
  | 'windy'
  | 'cocoa'
  | 'puffer'
  | 'sunbathe'
  | 'roll'
  | 'thermo'
  | 'floatie'
  | 'mask'
  | 'storm-box'
  | 'rainbow'
  | 'autumn'
  | 'bed-holiday'
  | 'commute'
  | 'cafe'
  | 'party'
  | 'notify-bell';

type MeshAnimMode = PoseKey | 'walk' | 'grabbed';

// Complete library of 100%-original user-uploaded Capybara illustrations
const POSES: Record<PoseKey, { src: string; alt: string }> = {
  chill: { src: './capy/capy-chill.webp', alt: '頂著橘子發呆的卡比巴拉' },
  sleep: { src: './capy/capy-sleep.webp', alt: '趴著睡覺的卡比巴拉' },
  phone: { src: './capy/capy-phone.webp', alt: '靠在抱枕上滑手機的卡比巴拉' },
  onsen: { src: './capy/capy-onsen.webp', alt: '在木桶裡泡溫泉的卡比巴拉' },
  eat: { src: './capy/capy-eat.webp', alt: '正在嚼嚼吃菜葉的卡比巴拉' },
  blanket: { src: './capy/capy-blanket.webp', alt: '裹著奶油毛毯的卡比巴拉' },
  yawn: { src: './capy/capy-yawn.webp', alt: '伸大懶腰打哈欠的卡比巴拉' },
  'walk-stand': { src: './capy/capy-walk-stand.webp', alt: '四腳漫步走路的卡比巴拉' },
  'leaf-rain': { src: './capy/capy-leaf-rain.webp', alt: '撐著荷葉雨傘的卡比巴拉' },
  melt: { src: './capy/capy-melt.webp', alt: '熱到融化吹小電扇的卡比巴拉' },
  windy: { src: './capy/capy-windy.webp', alt: '強風中護著頭上橘子的卡比巴拉' },
  cocoa: { src: './capy/capy-cocoa.webp', alt: '圍著紅條紋圍巾喝熱可可的卡比巴拉' },
  puffer: { src: './capy/capy-puffer.webp', alt: '穿著奶油羽絨外套保暖的卡比巴拉' },
  sunbathe: { src: './capy/capy-sunbathe.webp', alt: '戴墨鏡在野餐墊曬太陽的卡比巴拉' },
  roll: { src: './capy/capy-roll.webp', alt: '翻肚打滾撒嬌的卡比巴拉' },
  thermo: { src: './capy/capy-thermo.webp', alt: '拿著溫度計量溫差的卡比巴拉' },
  floatie: { src: './capy/capy-floatie.webp', alt: '在紅白泳圈上漂浮的卡比巴拉' },
  mask: { src: './capy/capy-mask.webp', alt: '戴著口罩防空污的卡比巴拉' },
  'storm-box': { src: './capy/capy-storm-box.webp', alt: '雷雨天躲在紙箱裡的卡比巴拉' },
  rainbow: { src: './capy/capy-rainbow.webp', alt: '在彩虹下賞花的卡比巴拉' },
  autumn: { src: './capy/capy-autumn.webp', alt: '戴毛帽吃烤地瓜的卡比巴拉' },
  'bed-holiday': { src: './capy/capy-bed-holiday.webp', alt: '放假日在被窩賴床的卡比巴拉' },
  commute: { src: './capy/capy-commute.webp', alt: '背著小背包準備出門的卡比巴拉' },
  cafe: { src: './capy/capy-cafe.webp', alt: '在咖啡廳喝熱咖啡配鬆餅的卡比巴拉' },
  party: { src: './capy/capy-party.webp', alt: '戴派對帽拿仙女棒慶祝節日的卡比巴拉' },
  'notify-bell': { src: './capy/capy-notify-bell.webp', alt: '趴在上方通知條上搖鈴鐺的卡比巴拉' },
};

function moodToPoseKey(mood: CapybaraMood): PoseKey {
  switch (mood) {
    case 'rainbow':
      return 'rainbow';
    case 'rainy':
      return 'leaf-rain';
    case 'storm':
      return 'storm-box';
    case 'windy':
      return 'windy';
    case 'air-quality':
      return 'mask';
    case 'cold':
      return 'cocoa';
    case 'puffer':
      return 'puffer';
    case 'autumn':
      return 'autumn';
    case 'hot':
      return 'melt';
    case 'summer-float':
      return 'floatie';
    case 'cozy-home':
      return 'onsen';
    case 'holiday-outing':
      return 'sunbathe';
    case 'bed-holiday':
      return 'bed-holiday';
    case 'commute':
      return 'commute';
    case 'cafe':
      return 'cafe';
    case 'party':
      return 'party';
    case 'notify-bell':
      return 'notify-bell';
    case 'blanket':
      return 'blanket';
    case 'phone':
      return 'phone';
    case 'yawn':
      return 'yawn';
    case 'sleepy':
      return 'sleep';
    case 'eating':
      return 'eat';
    case 'roll':
      return 'roll';
    case 'thermo':
      return 'thermo';
    default:
      return 'chill';
  }
}

const imgCache = new Map<string, Promise<HTMLImageElement>>();

function loadCachedImage(src: string): Promise<HTMLImageElement> {
  const existing = imgCache.get(src);
  if (existing) return existing;
  const pending = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  }).catch(error => {
    imgCache.delete(src);
    throw error;
  });
  imgCache.set(src, pending);
  return pending;
}

/** 全部卡比巴拉姿勢圖（提供啟動預載層並行預載與 decode 使用） */
export const CAPYBARA_POSE_SRCS: string[] = Array.from(
  new Set(Object.values(POSES).map((pose) => pose.src))
);

/**
 * 並行預載並 decode 所有卡比巴拉動作圖，完成一張回呼一次進度。
 * 寫入同一個 imgCache，之後 CapybaraMascot 切換姿勢時可直接取用已解碼圖片，不再閃白。
 */
export function preloadCapybaraPoses(onProgress?: (done: number, total: number) => void): Promise<void> {
  const total = CAPYBARA_POSE_SRCS.length;
  let done = 0;
  const markDone = () => {
    done += 1;
    onProgress?.(done, total);
  };
  return Promise.all(
    CAPYBARA_POSE_SRCS.map((src) =>
      loadCachedImage(src)
        .then((img) => (typeof img.decode === 'function' ? img.decode().catch(() => undefined) : undefined))
        .catch(() => undefined)
        .then(markDone)
    )
  ).then(() => undefined);
}

export function resolveCapybaraMood(
  weather: AggregatedWeather | null,
  briefing: MorningBriefing | null
): CapybaraMood {
  const hour = new Date().getHours();
  if (!weather) return 'thermo';

  const { group } = weatherCodeToZh(weather.current.weatherCode);
  const month = new Date().getMonth() + 1;

  if (group === 'storm' || weather.today.weatherCode >= 95) return 'storm';
  if ((weather.current.aqi ?? 0) >= 101) return 'air-quality';
  if (briefing?.outing.applicable && briefing.outing.verdict === 'stay-home') return 'cozy-home';
  if (group === 'rain' || group === 'drizzle' || weather.today.maxRainProb >= 60) return 'rainy';
  if (weather.today.maxWindSpeed >= 24 || weather.current.windSpeed >= 20) return 'windy';
  if (hour >= 23 || hour < 5) return 'sleepy';
  if (weather.current.temp <= 16.5 || weather.today.maxTemp <= 17) return 'cold';
  if (weather.current.temp >= 30 || weather.today.maxTemp >= 31) return 'hot';
  if (briefing?.outing.applicable && briefing.outing.verdict === 'go-out') {
    return month >= 6 && month <= 8 ? 'summer-float' : 'holiday-outing';
  }
  if (month >= 9 && month <= 11 && weather.current.temp <= 23) return 'autumn';
  if (month >= 3 && month <= 5 && group === 'clear') return 'rainbow';
  if (hour >= 6 && hour <= 8) return 'yawn';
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
    `吃飽飽最幸福了～再摸摸我肚肚嘛 💛`,
  ];

  switch (mood) {
    case 'rainy':
      return {
        badge: `${n} 撐起大荷葉傘等你出門 🌿☂️`,
        petLines: [
          `下雨天路面滑滑的，${n} 撐好荷葉傘了，你出門也別忘帶傘喔 ☂️`,
          `${n} 幫你比對完四個氣象台了，今天真的有機會飄雨！`,
          `踩水坑濺起小小水花，記得穿不怕濕的鞋 💧`,
        ],
        feedLines: commonFeed,
      };
    case 'storm':
      return {
        badge: `${n} 躲進紙箱聽雷聲發抖中 ⚡📦`,
        petLines: [
          `轟隆隆～外面雷雨好大！${n} 躲在紙箱屋裡幫你加油，出門一定要注意安全 ⚡`,
          `這種天氣記得拿防風傘，平安回家最重要！`,
          `忙完趕快回來跟 ${n} 一起躲在暖暖的室內吧 💛`,
        ],
        feedLines: commonFeed,
      };
    case 'windy':
      return {
        badge: `${n} 雙手壓住頭上橘子抗強風 💨`,
        petLines: [
          `呼呼呼～今天風超大！${n} 差點把頭上的橘子吹飛了 🍊💨`,
          `出門建議穿防風外套，頭髮才不會被吹亂喔！`,
          `騎車或撐傘要小心陣風喔～`,
        ],
        feedLines: commonFeed,
      };
    case 'air-quality':
      return {
        badge: `${n} 戴好口罩防空污提醒 😷`,
        petLines: [
          `今天空氣有點霧濛濛的，${n} 已經乖乖戴上口罩囉 😷`,
          `戶外活動記得配戴口罩、回家多喝水潤潤喉！`,
          `待在室內開空氣清淨機會舒服很多喔 ✨`,
        ],
        feedLines: commonFeed,
      };
    case 'cold':
      return {
        badge: `${n} 圍紅圍巾捧熱可可取暖 🧣☕`,
        petLines: [
          `呼～冷到吐出白煙了！${n} 幫你泡好熱可可，出門記得洋蔥式保暖喔 ☕`,
          `脖子暖了全身就暖，別忘了帶圍巾或厚外套 🧣`,
          `靠過來一點，分你熱可可的暖呼呼香氣 💛`,
        ],
        feedLines: commonFeed,
      };
    case 'autumn':
      return {
        badge: `${n} 戴毛帽吃熱騰騰烤地瓜 🍠🍁`,
        petLines: [
          `微涼的天氣最適合配一顆熱呼呼的烤地瓜了 🍠✨`,
          `早晚涼意很明顯，出門加件針織衫或薄外套最剛好！`,
          `落葉飄飄的好舒服，今天也要慢慢享受生活 🍁`,
        ],
        feedLines: commonFeed,
      };
    case 'hot':
      return {
        badge: `${n} 熱到融化狂吹小電扇 🥵🪭`,
        petLines: [
          `好熱啊～${n} 已經融化成一灘奶油水豚了 🥵`,
          `出門一定要記得多補水、擦防曬、穿最透氣的衣服喔 💧`,
          `快找個有冷氣的地方吹一下涼風吧！`,
        ],
        feedLines: commonFeed,
      };
    case 'summer-float':
      return {
        badge: `${n} 套泳圈清涼漂浮渡假中 🏖️`,
        petLines: [
          `休假的好天氣就該像 ${n} 一樣漂在水上放空呀 🏖️`,
          `想出門避暑可以去咖啡廳、海邊或有冷氣的展覽喔 ✨`,
          `記得帶墨鏡和防曬，開心享受假期！`,
        ],
        feedLines: commonFeed,
      };
    case 'holiday-outing':
      return {
        badge: `${n} 戴墨鏡在野餐墊曬太陽 🕶️☀️`,
        petLines: [
          `今天休息無事天氣又超棒！快跟 ${n} 一起出門曬太陽野餐吧 ☀️`,
          `不趕時間的散步配一杯好喝的飲料，滿分假期 🍊`,
          `墨鏡戴好，出門換個好心情！`,
        ],
        feedLines: commonFeed,
      };
    case 'rainbow':
      return {
        badge: `${n} 在彩虹下賞花心情滿分 🌈🌼`,
        petLines: [
          `雨過天晴最療癒了！${n} 摘了一朵小花送給你 🌼🌈`,
          `清爽舒適的好天氣，很適合到處走走看看喔！`,
          `願你今天也有像彩虹一樣的好心情 ✨`,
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
    case 'blanket':
      return {
        badge: `${n} 裹進奶油毛毯耍賴中 🧣`,
        petLines: [
          `整隻包進奶油毛毯裡軟綿綿的，完全不想出門啦 🧣💛`,
          `天涼的時候待在被窩最幸福了～`,
        ],
        feedLines: commonFeed,
      };
    case 'phone':
      return {
        badge: `${n} 靠枕滑手機盯氣象中 📱`,
        petLines: [
          `靠在抱枕上幫你把多方氣象和班表都滑過一遍囉 📱✨`,
          `有假日或節日我都會提早從螢幕上方跳出來提醒你！`,
        ],
        feedLines: commonFeed,
      };
    case 'yawn':
      return {
        badge: `${n} 伸大懶腰打哈欠醒腦中 ✨`,
        petLines: [
          `啊～～伸個大懶腰！剛起床慢慢來沒關係喔 🍊`,
          `${n} 已經幫你把今天的穿搭和雨傘都看好了！`,
        ],
        feedLines: commonFeed,
      };
    case 'roll':
      return {
        badge: `${n} 開心翻肚打滾撒嬌中 ✨`,
        petLines: [
          `翻肚肚打滾～摸摸肚皮最開心了 💛✨`,
          `滾過來滾過去～今天也要開開心心喔 🍊`,
        ],
        feedLines: commonFeed,
      };
    case 'thermo':
      return {
        badge: `${n} 拿溫度計精密量測中 🌡️`,
        petLines: [
          `${n} 正在幫你核對歐、日、美多方氣象溫度喔 🌡️`,
          `日夜溫差交給我盯著，絕不讓你穿太冷或太熱！`,
        ],
        feedLines: commonFeed,
      };
    case 'sleepy':
      return {
        badge: `${n} 趴平打盹準備明早叫你 🌙`,
        petLines: [
          `夜深了還沒睡嗎？${n} 已經先趴好幫你把明早天氣盯緊囉 🌙`,
          `早點休息，明早我會從螢幕上方跳出來跟你說早安～`,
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
          `班表和行事曆交給 ${n}，有假日或節日我會提早跟你說喔！`,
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

function deformOriginalPose(
  u: number,
  v: number,
  pose: MeshAnimMode,
  t: number,
  petWave: number
): [number, number] {
  let du = 0;
  let dv = 0;

  if (petWave > 0.005) {
    const headU = pose === 'sleep' || pose === 'sunbathe' ? 0.36 : 0.5;
    const headV = pose === 'sleep' ? 0.44 : 0.28;
    const headPatW = gauss(u, v, headU, headV, 0.32, 0.24);
    const spreadW = gauss(u, v, 0.5, 0.62, 0.38, 0.28);
    dv += headPatW * 0.068 * petWave;
    du += (u - headU) * spreadW * 0.1 * petWave;
  }

  switch (pose) {
    case 'chill': {
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.6));
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.64, Math.sin(t * 1.9) * 0.065, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.4) * 0.014 * upper;

      const bellyW = gauss(u, v, 0.42, 0.68, 0.24, 0.18);
      const breath = Math.sin(t * 2.4);
      du += (u - 0.42) * bellyW * 0.048 * breath;
      dv += (v - 0.68) * bellyW * 0.036 * breath;

      const yuzuW = gauss(u, v, 0.51, 0.14, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.51, 0.22, Math.sin(t * 1.9 - 0.45) * 0.18, yuzuW);
      du += ydu;
      dv += ydv;

      const earCycle = Math.pow(Math.max(0, Math.sin(t * 1.6)), 10);
      const [eldu, eldv] = addPivotRot(u, v, 0.39, 0.25, -0.3 * earCycle, gauss(u, v, 0.36, 0.21, 0.07, 0.07));
      const [erdu, erdv] = addPivotRot(u, v, 0.63, 0.26, 0.3 * earCycle, gauss(u, v, 0.67, 0.24, 0.075, 0.075));
      du += eldu + erdu;
      dv += eldv + erdv;

      const [pldu, pldv] = addPivotRot(u, v, 0.27, 0.54, Math.sin(t * 3.2) * 0.2, gauss(u, v, 0.31, 0.62, 0.095, 0.09));
      const [prdu, prdv] = addPivotRot(u, v, 0.56, 0.57, Math.sin(t * 3.2 + 0.9) * 0.2, gauss(u, v, 0.49, 0.63, 0.105, 0.09));
      du += pldu + prdu;
      dv += pldv + prdv;

      const kickL = Math.pow(Math.max(0, Math.sin(t * 2.1)), 4);
      const kickR = Math.pow(Math.max(0, Math.sin(t * 2.1 + Math.PI)), 4);
      const [fldu, fldv] = addPivotRot(u, v, 0.22, 0.81, -0.24 * kickL, gauss(u, v, 0.15, 0.82, 0.095, 0.085));
      const [frdu, frdv] = addPivotRot(u, v, 0.53, 0.82, 0.22 * kickR, gauss(u, v, 0.48, 0.85, 0.085, 0.085));
      du += fldu + frdu;
      dv += fldv + frdv;
      break;
    }

    case 'leaf-rain': {
      // Giant green lotus leaf gently rocks against raindrops while puddles stay grounded!
      const leafW = gauss(u, v, 0.44, 0.24, 0.42, 0.22);
      const [ldu, ldv] = addPivotRot(u, v, 0.32, 0.62, Math.sin(t * 2.1) * 0.095, leafW);
      du += ldu;
      dv += ldv;
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.14) / 0.72), 1.8));
      dv += Math.sin(t * 2.5) * 0.012 * upper;
      // Raindrops falling rhythm
      dv += Math.sin(t * 5.2 + u * 8) * 0.014 * (1 - gauss(u, v, 0.52, 0.62, 0.35, 0.35));
      break;
    }

    case 'melt': {
      // Melted caramel puddle slowly oozes wider & fan blades/hand shake furiously!
      const ooze = Math.sin(t * 1.8);
      const puddleW = gauss(u, v, 0.5, 0.72, 0.46, 0.16);
      du += (u - 0.5) * puddleW * 0.055 * ooze;
      // Exhausted panting belly/head
      const bodyW = gauss(u, v, 0.44, 0.52, 0.34, 0.22);
      dv += Math.sin(t * 3.8) * 0.018 * bodyW;
      // Handheld fan vibrating briskly (0.81, 0.50)
      const fanW = gauss(u, v, 0.81, 0.48, 0.14, 0.2);
      const [fdu, fdv] = addPivotRot(u, v, 0.78, 0.66, Math.sin(t * 14) * 0.09, fanW);
      du += fdu;
      dv += fdv;
      break;
    }

    case 'windy': {
      // Bracing against strong wind gusts! Leaning right-left + flying leaves!
      const gust = Math.sin(t * 3.8) + 0.4 * Math.sin(t * 9.5);
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.1) / 0.8), 1.6));
      const [wdu, wdv] = addPivotRot(u, v, 0.5, 0.84, 0.065 * gust, upper);
      du += wdu;
      dv += wdv;
      // Yuzu clinging tight & wobbling
      const yuzuW = gauss(u, v, 0.54, 0.2, 0.13, 0.11);
      du += Math.sin(t * 11) * 0.015 * yuzuW;
      // Wind swirls & flying leaves whipping horizontally
      const leafW = gauss(u, v, 0.18, 0.48, 0.14, 0.24) + gauss(u, v, 0.85, 0.56, 0.14, 0.24);
      du += Math.sin(t * 6.5) * 0.025 * leafW;
      dv += Math.cos(t * 5.5) * 0.018 * leafW;
      break;
    }

    case 'cocoa': {
      // Shivering slightly in snow + cozy warm sip tilt + rising cocoa steam!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.76), 1.8));
      const shiverBurst = Math.pow(Math.max(0, Math.sin(t * 1.5)), 8);
      const shiver = Math.sin(t * 34) * 0.013 * shiverBurst;
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.76, Math.sin(t * 2.0) * 0.055, upper);
      du += hdu + shiver * upper;
      dv += hdv + Math.sin(t * 2.6) * 0.012 * upper;
      // Breath cloud puffing (0.76, 0.52)
      const puffW = gauss(u, v, 0.76, 0.52, 0.11, 0.09);
      du += (Math.sin(t * 2.6) + 1) * 0.016 * puffW;
      break;
    }

    case 'sunbathe': {
      // Picnic mat stays flat while Capybara breathes lazily & sun rays sparkle!
      const matMask = 1 - gauss(u, v, 0.5, 0.82, 0.46, 0.14);
      const bodyW = gauss(u, v, 0.5, 0.52, 0.34, 0.24) * matMask;
      dv -= Math.sin(t * 2.0) * 0.018 * bodyW;
      // Sun (0.76, 0.24) pulsing warmly
      const sunW = gauss(u, v, 0.76, 0.24, 0.15, 0.15);
      const [sdu, sdv] = addPivotRot(u, v, 0.76, 0.24, Math.sin(t * 1.8) * 0.18, sunW);
      du += sdu;
      dv += sdv;
      // Back foot wiggling lazily (0.82, 0.68)
      const [fdu, fdv] = addPivotRot(u, v, 0.75, 0.68, Math.sin(t * 2.8) * 0.22, gauss(u, v, 0.82, 0.68, 0.09, 0.09));
      du += fdu;
      dv += fdv;
      break;
    }

    case 'roll': {
      // Adorable joyful rocking roll on his chubby back with feet kicking in the air!
      const rock = Math.sin(t * 3.4) * 0.14;
      const bodyW = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.1) / 0.86), 2.4));
      const [rdu, rdv] = addPivotRot(u, v, 0.52, 0.72, rock, bodyW);
      du += rdu;
      dv += rdv - Math.abs(Math.sin(t * 3.4)) * 0.016 * bodyW;
      // Kicking paws & feet in the air!
      const [fdu, fdv] = addPivotRot(u, v, 0.32, 0.68, Math.sin(t * 7.2) * 0.26, gauss(u, v, 0.19, 0.64, 0.12, 0.14));
      du += fdu;
      dv += fdv;
      // Stars twinkling (0.56, 0.24) & (0.26, 0.44)
      dv += Math.sin(t * 4.0) * 0.02 * (gauss(u, v, 0.56, 0.24, 0.1, 0.1) + gauss(u, v, 0.26, 0.44, 0.1, 0.1));
      break;
    }

    case 'thermo': {
      // Holding thermometer up & checking mercury reading!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.7));
      const [hdu, hdv] = addPivotRot(u, v, 0.44, 0.68, Math.sin(t * 2.0) * 0.055, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.6) * 0.012 * upper;
      // Thermometer gently tilting (0.66, 0.52)
      const thW = gauss(u, v, 0.66, 0.5, 0.16, 0.26);
      const [tdu, tdv] = addPivotRot(u, v, 0.58, 0.66, Math.sin(t * 3.0) * 0.14, thW);
      du += tdu;
      dv += tdv;
      break;
    }

    case 'floatie': {
      // Buoyant gentle swimming-ring drift on waves!
      const waveY = Math.sin(t * 2.2) * 0.032;
      const tilt = Math.sin(t * 1.6) * 0.07;
      const capyRingW = gauss(u, v, 0.5, 0.48, 0.42, 0.38);
      const [rdu, rdv] = addPivotRot(u, v, 0.5, 0.58, tilt, capyRingW);
      du += rdu + Math.sin(t * 1.4) * 0.014 * capyRingW;
      dv += rdv + waveY * capyRingW;
      // Water ripples below
      const waterW = gauss(u, v, 0.5, 0.72, 0.48, 0.2);
      du += Math.sin(t * 2.8 + v * 12) * 0.012 * waterW;
      break;
    }

    case 'mask': {
      // Subtle cautious breathing + grumpy dust clouds floating nearby!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.7));
      const [hdu, hdv] = addPivotRot(u, v, 0.5, 0.66, Math.sin(t * 1.8) * 0.05, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.4) * 0.014 * upper;
      // Grumpy dust clouds bobbing left (0.22, 0.44) & right (0.86, 0.38)
      const dustW = gauss(u, v, 0.22, 0.44, 0.12, 0.16) + gauss(u, v, 0.86, 0.38, 0.1, 0.12);
      du += Math.sin(t * 2.4) * 0.016 * dustW;
      dv += Math.cos(t * 2.6) * 0.02 * dustW;
      break;
    }

    case 'storm-box': {
      // Nervous shiver inside cardboard shelter while storm cloud shakes overhead!
      const shiver = Math.sin(t * 28) * 0.01 * (0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(t * 1.8)), 4));
      const capyW = gauss(u, v, 0.54, 0.64, 0.34, 0.24);
      du += shiver * capyW;
      dv += Math.sin(t * 4.0) * 0.012 * capyW;
      // Storm cloud & lightning bolt pulsing overhead (0.74, 0.24)
      const cloudW = gauss(u, v, 0.74, 0.24, 0.2, 0.18);
      dv += Math.sin(t * 3.5) * 0.018 * cloudW;
      break;
    }

    case 'rainbow': {
      // Grass grounded; Capybara sways joyfully waving flower under shimmering rainbow!
      const capyW = gauss(u, v, 0.48, 0.6, 0.3, 0.28);
      const [hdu, hdv] = addPivotRot(u, v, 0.46, 0.76, Math.sin(t * 2.2) * 0.065, capyW);
      du += hdu;
      dv += hdv + Math.sin(t * 2.8) * 0.014 * capyW;
      // Little flower paw waving gently (0.68, 0.58)
      const flW = gauss(u, v, 0.68, 0.56, 0.11, 0.14);
      const [fdu, fdv] = addPivotRot(u, v, 0.62, 0.64, Math.sin(t * 4.2) * 0.24, flW);
      du += fdu;
      dv += fdv;
      // Rainbow gentle glow wave
      dv += Math.sin(t * 2.0 + u * 5) * 0.01 * gauss(u, v, 0.5, 0.26, 0.42, 0.18);
      break;
    }

    case 'autumn': {
      // Cozy knit-hat Capybara eating sweet potato + drifting autumn leaves!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.7));
      const [hdu, hdv] = addPivotRot(u, v, 0.48, 0.68, Math.sin(t * 2.0) * 0.06, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 3.2) * 0.014 * upper;
      // Sweet potato paw lifting slightly (0.44, 0.64)
      dv -= Math.max(0, Math.sin(t * 4.5)) * 0.016 * gauss(u, v, 0.44, 0.64, 0.13, 0.14);
      // Blowing autumn leaves (0.20, 0.58) & (0.85, 0.44)
      const leafW = gauss(u, v, 0.2, 0.56, 0.12, 0.18) + gauss(u, v, 0.85, 0.44, 0.12, 0.16);
      du += Math.sin(t * 3.4) * 0.02 * leafW;
      dv += Math.cos(t * 2.8) * 0.022 * leafW;
      break;
    }

    case 'yawn': {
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
      break;
    }

    case 'eat': {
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
      break;
    }

    case 'onsen': {
      const inTubMask = Math.max(0, Math.min(1, (0.49 - v) / 0.13)) * gauss(u, v, 0.56, 0.3, 0.34, 0.34);
      const bob = Math.sin(t * 2.2);
      const [bdu, bdv] = addPivotRot(u, v, 0.56, 0.5, Math.sin(t * 1.4) * 0.055, inTubMask);
      du += bdu;
      dv += bdv + bob * 0.022 * inTubMask;

      const waterW = gauss(u, v, 0.54, 0.52, 0.32, 0.05);
      du += Math.sin(t * 3.0 + u * 12) * 0.008 * waterW;

      const steamW = gauss(u, v, 0.28, 0.28, 0.1, 0.16) + gauss(u, v, 0.82, 0.34, 0.08, 0.14);
      du += Math.sin(t * 3.2 + v * 16) * 0.013 * steamW;
      dv -= ((Math.sin(t * 2.2) + 1) * 0.011) * steamW;
      break;
    }

    case 'phone': {
      const notPillow = 1 - gauss(u, v, 0.16, 0.68, 0.15, 0.22);
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.6)) * notPillow;
      const [hdu, hdv] = addPivotRot(u, v, 0.46, 0.6, Math.sin(t * 2.0) * 0.055, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.6) * 0.011 * upper;

      const phoneW = gauss(u, v, 0.66, 0.54, 0.16, 0.16);
      dv -= Math.pow(Math.max(0, Math.sin(t * 5.0)), 6) * 0.015 * phoneW;

      const [fdu, fdv] = addPivotRot(u, v, 0.78, 0.78, Math.sin(t * 3.0) * 0.2, gauss(u, v, 0.86, 0.78, 0.11, 0.1));
      du += fdu;
      dv += fdv;
      break;
    }

    case 'blanket': {
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.8));
      const snuggle = Math.sin(t * 2.1) * 0.075;
      const shiverBurst = Math.pow(Math.max(0, Math.sin(t * 1.1)), 12);
      const shiver = Math.sin(t * 34) * 0.011 * shiverBurst;
      const [sdu, sdv] = addPivotRot(u, v, 0.54, 0.82, snuggle, upper);
      du += sdu + shiver * upper;
      dv += sdv + Math.sin(t * 2.7) * 0.011 * upper;
      break;
    }

    case 'sleep': {
      const aboveFloor = Math.max(0, Math.min(1, (0.68 - v) / 0.42));
      const sleepBreath = Math.sin(t * 1.9);
      const backW = gauss(u, v, 0.58, 0.44, 0.32, 0.22) * aboveFloor;
      dv -= sleepBreath * 0.036 * backW;
      const headW = gauss(u, v, 0.32, 0.42, 0.24, 0.24) * aboveFloor;
      dv -= sleepBreath * 0.02 * headW;
      const dreamTwitch = Math.pow(Math.max(0, Math.sin(t * 1.3)), 14);
      const [edu, edv] = addPivotRot(u, v, 0.44, 0.39, 0.28 * dreamTwitch, gauss(u, v, 0.47, 0.36, 0.07, 0.07));
      du += edu;
      dv += edv;
      break;
    }

    case 'puffer':
    case 'commute': {
      // Standing cozy puffer jacket / commute backpack gentle sway + breathing
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.1) / 0.8), 1.8));
      const [hdu, hdv] = addPivotRot(u, v, 0.5, 0.82, Math.sin(t * 1.9) * 0.055, upper);
      du += hdu;
      dv += hdv + Math.sin(t * 2.5) * 0.012 * upper;
      break;
    }

    case 'bed-holiday': {
      // Cozy deep sleep-in breathing under blanket
      const aboveBed = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.7));
      dv -= Math.sin(t * 1.8) * 0.018 * aboveBed;
      break;
    }

    case 'cafe': {
      // Table stays stationary while Capybara gently nods & sips hot coffee!
      const notTable = 1 - gauss(u, v, 0.68, 0.72, 0.28, 0.18);
      const capyW = gauss(u, v, 0.44, 0.46, 0.3, 0.34) * notTable;
      const [hdu, hdv] = addPivotRot(u, v, 0.42, 0.66, Math.sin(t * 1.9) * 0.055, capyW);
      du += hdu;
      dv += hdv + Math.sin(t * 2.4) * 0.012 * capyW;
      break;
    }

    case 'party': {
      // Celebrating holiday with sparkler waving gently!
      const upper = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.12) / 0.78), 1.7));
      const [hdu, hdv] = addPivotRot(u, v, 0.54, 0.72, Math.sin(t * 2.4) * 0.055, upper);
      du += hdu;
      dv += hdv - Math.abs(Math.sin(t * 2.4)) * 0.012 * upper;
      // Sparkler arm wave (0.28, 0.50)
      const spW = gauss(u, v, 0.28, 0.46, 0.15, 0.22);
      const [sdu, sdv] = addPivotRot(u, v, 0.36, 0.64, Math.sin(t * 5.2) * 0.2, spW);
      du += sdu;
      dv += sdv;
      break;
    }

    case 'notify-bell': {
      // Notification bar stays level while Capybara peeks & bell jingles!
      const capyW = Math.max(0, Math.min(1, (0.66 - v) / 0.18));
      dv += Math.sin(t * 2.4) * 0.015 * capyW;
      const bellW = gauss(u, v, 0.77, 0.35, 0.12, 0.14);
      const [bdu, bdv] = addPivotRot(u, v, 0.77, 0.29, Math.sin(t * 9.0) * 0.24, bellW);
      du += bdu;
      dv += bdv;
      break;
    }

    case 'walk':
    case 'walk-stand': {
      // Steady, calm, ZERO-scale-jumping 4-legged Capybara stroll on new capy-walk-stand.png!
      const stride = t * 5.2;
      const phaseA = Math.sin(stride);
      const phaseB = Math.sin(stride + Math.PI);
      const liftA = Math.max(0, phaseA);
      const liftB = Math.max(0, phaseB);

      // Gentle vertical step bob without shrinking/growing the character!
      const hop = Math.abs(Math.sin(stride)) * 0.018;
      const bodyW = Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.08) / 0.88), 3.0));
      const [bdu, bdv] = addPivotRot(u, v, 0.5, 0.64, Math.sin(stride) * 0.028, bodyW);
      du += bdu;
      dv += bdv - hop * bodyW;

      // 4 legs stepping cleanly in diagonal quadruped rhythm
      const blW = gauss(u, v, 0.24, 0.85, 0.09, 0.12);
      const [bldu, bldv] = addPivotRot(u, v, 0.24, 0.72, -phaseA * 0.34, blW);
      du += bldu + phaseA * 0.02 * blW;
      dv += bldv - liftA * 0.03 * blW;

      const brW = gauss(u, v, 0.4, 0.84, 0.085, 0.11);
      const [brdu, brdv] = addPivotRot(u, v, 0.38, 0.74, -phaseB * 0.32, brW);
      du += brdu + phaseB * 0.018 * brW;
      dv += brdv - liftB * 0.028 * brW;

      const flW = gauss(u, v, 0.59, 0.86, 0.09, 0.12);
      const [fldu, fldv] = addPivotRot(u, v, 0.57, 0.72, -phaseB * 0.34, flW);
      du += fldu + phaseB * 0.02 * flW;
      dv += fldv - liftB * 0.032 * flW;

      const frW = gauss(u, v, 0.73, 0.84, 0.09, 0.12);
      const [frdu, frdv] = addPivotRot(u, v, 0.7, 0.71, -phaseA * 0.36, frW);
      du += frdu + phaseA * 0.022 * frW;
      dv += frdv - liftA * 0.034 * frW;

      // Subtle tangerine follow-through wobble
      const yuzuW = gauss(u, v, 0.68, 0.18, 0.12, 0.11);
      const [ydu, ydv] = addPivotRot(u, v, 0.68, 0.25, Math.sin(stride - 0.5) * 0.14, yuzuW);
      du += ydu;
      dv += ydv;
      break;
    }

    case 'grabbed': {
      // Shimeji picked-up dangling pose on original capy-yawn.png
      const flail = t * 14.5;
      if (v > 0.32) {
        dv += (v - 0.32) * 0.095;
        du += (u - 0.52) * -0.055 * Math.min(1, (v - 0.32) * 1.6);
      }
      const armLW = gauss(u, v, 0.31, 0.48, 0.14, 0.14);
      const armRW = gauss(u, v, 0.83, 0.51, 0.14, 0.14);
      const [aldu, aldv] = addPivotRot(u, v, 0.42, 0.56, Math.sin(flail) * 0.34, armLW);
      const [ardu, ardv] = addPivotRot(u, v, 0.72, 0.58, Math.sin(flail + Math.PI) * 0.34, armRW);
      du += aldu + ardu;
      dv += aldv + ardv;

      const footLW = gauss(u, v, 0.27, 0.82, 0.11, 0.11);
      const footRW = gauss(u, v, 0.58, 0.84, 0.11, 0.11);
      const [fldu, fldv] = addPivotRot(u, v, 0.34, 0.78, Math.sin(flail * 1.15) * 0.42, footLW);
      const [frdu, frdv] = addPivotRot(u, v, 0.6, 0.78, Math.sin(flail * 1.15 + Math.PI) * 0.42, footRW);
      du += fldu + frdu;
      dv += fldv + frdv;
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
  const [paintedPose, setPaintedPose] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<CapyAction>('idle');
  const [autoPoseOverride, setAutoPoseOverride] = useState<PoseKey | null>(null);
  const [particles, setParticles] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  const petImpulseRef = useRef(0);

  useEffect(() => {
    if (!autonomous) return;
    let t1 = 0;
    let t2 = 0;
    const skits: PoseKey[] = ['yawn', 'phone', 'eat', 'roll', 'onsen'];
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
      }, 6500);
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

    if (action === 'happy' || action === 'roll') {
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
    spawnBurst(['♥', '✨', '🍊']);
    onPet?.();
  };

  const effectiveAction = activeAction !== 'idle' ? activeAction : action;
  const isWalking = effectiveAction === 'walk';

  const poseKey: PoseKey =
    effectiveAction === 'roll'
      ? 'roll'
      : effectiveAction === 'eating'
        ? 'eat'
        : effectiveAction === 'yawning' || effectiveAction === 'grabbed'
          ? 'yawn'
          : effectiveAction === 'phone'
            ? 'phone'
            : effectiveAction === 'onsen'
              ? 'onsen'
              : effectiveAction === 'blanket'
                ? 'blanket'
                : isWalking
                  ? 'walk-stand'
                  : autoPoseOverride ?? moodToPoseKey(mood);

  const animMode: MeshAnimMode = isWalking
    ? 'walk'
    : effectiveAction === 'grabbed'
      ? 'grabbed'
      : poseKey;

  const poseInfo = POSES[poseKey];
  const canvasKey = `${poseKey}:${animMode}:${size}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;
    const motionMq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const gridN = size >= 100 ? 12 : 8;
    const startMs = performance.now();
    let cleanupVisibility: (() => void) | null = null;
    let cleanupScroll: (() => void) | null = null;
    // 捲動期間暫停高成本的網格變形重繪，把主執行緒讓給原生慣性捲動
    let scrolling = false;
    let scrollIdleTimer = 0;

    // Always load single crisp pose image (eliminates any frame-to-frame size jumping!)
    loadCachedImage(poseInfo.src)
      .then((activeImg) => {
        if (cancelled) return;
        // 尺寸真的變了才重設畫布（重設會清空內容）。切換姿勢／動作時保留上一幀畫面，
        // 等新姿勢第一幀畫好直接覆蓋，避免「舊圖卸載 → 新圖未解碼」之間閃白。
        const targetW = Math.round(size * dpr);
        const targetH = Math.round(size * dpr);
        if (canvas.width !== targetW) canvas.width = targetW;
        if (canvas.height !== targetH) canvas.height = targetH;
        const iw = activeImg.naturalWidth;
        const ih = activeImg.naturalHeight;
        const vx = new Float32Array((gridN + 1) * (gridN + 1));
        const vy = new Float32Array((gridN + 1) * (gridN + 1));

        let paintedFirst = false;

        const render = (now: number) => {
          if (cancelled) return;
          rafId = 0;
          if (scrolling) {
            rafId = requestAnimationFrame(render);
            return;
          }
          const reduced = Boolean(motionMq?.matches);
          const t = reduced ? 0 : (now - startMs) / 1000;

          petImpulseRef.current *= 0.955;
          if (petImpulseRef.current < 0.004) petImpulseRef.current = 0;

          const petWave = reduced
            ? 0
            : petImpulseRef.current * Math.sin((1 - petImpulseRef.current) * Math.PI * 2.5 + 0.6);

          const pad = size * 0.035;
          const drawSize = size - pad * 2;
          for (let j = 0; j <= gridN; j++) {
            const v = j / gridN;
            for (let i = 0; i <= gridN; i++) {
              const u = i / gridN;
              const [du, dv] = reduced
                ? [0, 0]
                : deformOriginalPose(u, v, animMode, t, Math.max(0, petWave));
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
                activeImg,
                sx0, sy0, sx1, sy0, sx0, sy1,
                vx[i00], vy[i00], vx[i10], vy[i10], vx[i01], vy[i01]
              );
              drawTexturedTriangle(
                ctx,
                activeImg,
                sx1, sy0, sx1, sy1, sx0, sy1,
                vx[i10], vy[i10], vx[i11], vy[i11], vx[i01], vy[i01]
              );
            }
          }

          // Subtle live particles for eating & hot spring (skipped in reduced-motion)
          if (!reduced && poseKey === 'eat') {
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
          } else if (!reduced && poseKey === 'onsen') {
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
          }

          if (!paintedFirst) {
            paintedFirst = true;
            setPaintedPose(canvasKey);
          }

          if (!reduced && !document.hidden) {
            rafId = requestAnimationFrame(render);
          }
        };

        const handleVisibility = () => {
          if (document.hidden) {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          } else if (!cancelled && !motionMq?.matches && !rafId) {
            rafId = requestAnimationFrame(render);
          }
        };

        const handleScroll = () => {
          scrolling = true;
          window.clearTimeout(scrollIdleTimer);
          scrollIdleTimer = window.setTimeout(() => {
            scrolling = false;
          }, 140);
        };

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
        cleanupVisibility = () => document.removeEventListener('visibilitychange', handleVisibility);
        cleanupScroll = () => {
          window.clearTimeout(scrollIdleTimer);
          window.removeEventListener('scroll', handleScroll, true);
        };

        rafId = requestAnimationFrame(render);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      cleanupVisibility?.();
      cleanupScroll?.();
    };
  }, [canvasKey, animMode, poseInfo.src, isWalking, size]);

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

      {paintedPose === null && (
        <img
          src={poseInfo.src}
          alt={poseInfo.alt}
          width={size}
          height={size}
          decoding="sync"
          draggable={false}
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
          opacity: paintedPose === null ? 0 : 1,
        }}
      />
    </div>
  );
};
