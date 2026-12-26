import React, { useEffect, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type CapyAction = 'idle' | 'happy' | 'eating' | 'yawning';

interface CapybaraMascotProps {
  mood: CapybaraMood;
  size?: number;
  interactive?: boolean;
  action?: CapyAction;
  actionNonce?: number;
  onPet?: () => void;
  className?: string;
}

export const CAPY_ART_MAP: Record<CapybaraMood, { src: string; alt: string; animClass: string }> = {
  sunny: { src: './capy/capy-chill.png', alt: '頂著橘子發呆的卡比巴拉', animClass: 'capy-anim--chill' },
  rainy: { src: './capy/capy-rain.png', alt: '撐著藍色透明雨傘的卡比巴拉', animClass: 'capy-anim--rain' },
  storm: { src: './capy/capy-storm.png', alt: '穿著黃色雨衣的卡比巴拉', animClass: 'capy-anim--storm' },
  cold: { src: './capy/capy-blanket.png', alt: '裹著奶油毛毯保暖的卡比巴拉', animClass: 'capy-anim--blanket' },
  hot: { src: './capy/capy-phone.png', alt: '靠在抱枕上滑手機吹冷氣的卡比巴拉', animClass: 'capy-anim--phone' },
  'cozy-home': { src: './capy/capy-onsen.png', alt: '在木桶裡泡溫泉的卡比巴拉', animClass: 'capy-anim--onsen' },
  'holiday-outing': { src: './capy/capy-yawn.png', alt: '伸大懶腰迎接假期的卡比巴拉', animClass: 'capy-anim--yawn' },
  sleepy: { src: './capy/capy-sleep.png', alt: '趴著睡午覺的卡比巴拉', animClass: 'capy-anim--sleep' },
  eating: { src: './capy/capy-eat.png', alt: '正在嚼嚼吃菜葉的卡比巴拉', animClass: 'capy-anim--eat' },
};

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
    `啊嗚～（臉頰鼓鼓）${n} 的元氣補滿 100% 了 ✨`,
    `慢悠悠吃點心最幸福了～再陪我發呆一下嘛 💛`,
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
        badge: `${n} 靠枕吹冷氣滑手機中 📱`,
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
        badge: `${n} 伸大懶腰準備迎接今天 ✨`,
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
        badge: `${n} 正在嚼嚼吃點心 🥬`,
        petLines: commonFeed,
        feedLines: commonFeed,
      };
    default:
      return {
        badge: `${n} 頂著橘子慢悠悠陪你 🍊`,
        petLines: [
          `早安呀！今天也要跟 ${n} 一樣情緒穩定、慢慢過一天 🍊`,
          `摸摸頭好舒服～頭上的小橘子差點滾下來了 ✨`,
          `班表和行事曆交給 ${n}，有紅休或節日我會提早跟你說喔！`,
        ],
        feedLines: commonFeed,
      };
  }
}

export const CapybaraMascot: React.FC<CapybaraMascotProps> = ({
  mood,
  size = 136,
  interactive = false,
  action = 'idle',
  actionNonce = 0,
  onPet,
  className = '',
}) => {
  const [localAction, setLocalAction] = useState<CapyAction>('idle');
  const [particles, setParticles] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  useEffect(() => {
    if (!actionNonce || action === 'idle') return;
    setLocalAction(action);
    const glyphs =
      action === 'eating'
        ? ['🥬', '✨', '🍊']
        : action === 'yawning'
          ? ['zZ', '✨', '☁️']
          : ['♥', '✨', '🍊'];
    spawnBurst(glyphs);
    const duration = action === 'eating' ? 3000 : action === 'yawning' ? 2400 : 1400;
    const timer = window.setTimeout(() => setLocalAction('idle'), duration);
    return () => window.clearTimeout(timer);
  }, [actionNonce, action]);

  const spawnBurst = (glyphs: string[]) => {
    const batch = glyphs.map((glyph, idx) => ({
      id: Date.now() + Math.random() + idx,
      glyph,
      left: 20 + idx * 27 + Math.round(Math.random() * 8 - 4),
    }));
    setParticles((prev) => [...prev.slice(-4), ...batch]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
    }, 1150);
  };

  const handleClick = () => {
    if (!interactive) return;
    setLocalAction('happy');
    spawnBurst(['♥', '✨', '🍊']);
    window.setTimeout(() => setLocalAction('idle'), 1100);
    onPet?.();
  };

  const effectiveAction = localAction !== 'idle' ? localAction : action;
  const effectiveMood: CapybaraMood =
    effectiveAction === 'eating'
      ? 'eating'
      : effectiveAction === 'yawning'
        ? 'holiday-outing'
        : mood;

  const art = CAPY_ART_MAP[effectiveMood] || CAPY_ART_MAP.sunny;

  return (
    <div
      className={`capy-wrap ${interactive ? 'capy-wrap--interactive' : ''} ${
        effectiveAction === 'happy'
          ? 'capy-wrap--jump'
          : effectiveAction === 'eating'
            ? 'capy-wrap--munch'
            : ''
      } ${className}`}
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
      aria-label={interactive ? '摸摸卡比巴拉小精靈' : undefined}
      title={interactive ? '點一下摸摸牠 🍊' : undefined}
    >
      {/* Animated ambient props layered dynamically over each pose */}
      {effectiveMood === 'cozy-home' && (
        <div className="capy-fx-layer" aria-hidden="true">
          <span className="capy-fx-steam capy-fx-steam--1">〰</span>
          <span className="capy-fx-steam capy-fx-steam--2">〰</span>
        </div>
      )}

      {effectiveMood === 'rainy' && (
        <div className="capy-fx-layer" aria-hidden="true">
          <span className="capy-fx-drop capy-fx-drop--1" />
          <span className="capy-fx-drop capy-fx-drop--2" />
          <span className="capy-fx-drop capy-fx-drop--3" />
        </div>
      )}

      {effectiveMood === 'storm' && (
        <div className="capy-fx-layer" aria-hidden="true">
          <span className="capy-fx-spark capy-fx-spark--1">✦</span>
          <span className="capy-fx-spark capy-fx-spark--2">⚡</span>
        </div>
      )}

      {(effectiveMood === 'sleepy' || effectiveMood === 'sunny') && (
        <div className="capy-fx-layer" aria-hidden="true">
          <span className="capy-fx-zzz capy-fx-zzz--1">z</span>
          <span className="capy-fx-zzz capy-fx-zzz--2">Z</span>
        </div>
      )}

      {(effectiveMood === 'cold' || effectiveMood === 'hot' || effectiveMood === 'holiday-outing') && (
        <div className="capy-fx-layer" aria-hidden="true">
          <span className="capy-fx-twinkle capy-fx-twinkle--1">✦</span>
          <span className="capy-fx-twinkle capy-fx-twinkle--2">✧</span>
        </div>
      )}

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

      {/* Real illustrated Capybara sticker with pose-specific living motion */}
      <div className={`capy-sticker-motion ${art.animClass}`}>
        <img
          src={art.src}
          alt={art.alt}
          width={size}
          height={size}
          draggable={false}
          className="capy-sticker-img"
        />
      </div>
    </div>
  );
};
