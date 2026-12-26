import React, { useEffect, useId, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type CapyAction = 'idle' | 'happy' | 'eating';

interface CapybaraMascotProps {
  mood: CapybaraMood;
  size?: number;
  interactive?: boolean;
  action?: CapyAction;
  actionNonce?: number;
  onPet?: () => void;
  className?: string;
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
  if (weather.current.temp <= 16.5 || weather.today.maxTemp <= 17) return 'cold';
  if (weather.current.temp >= 30 || weather.today.maxTemp >= 31) return 'hot';
  if (briefing?.outing.applicable && briefing.outing.verdict === 'go-out') return 'holiday-outing';
  return 'sunny';
}

export function getCapybaraMoodMeta(mood: CapybaraMood, mascotName = '巴拉'): {
  badge: string;
  petLines: string[];
  feedLines: string[];
} {
  const n = mascotName.trim() || '巴拉';
  const commonFeed = [
    `嚼嚼嚼…這顆橘子好甜喔！謝謝你 🍊💛`,
    `啊嗚一口吃掉！${n} 的元氣瞬間補滿 100% ✨`,
    `（臉頰鼓鼓的）好好吃～再給我摸摸頭嘛 🍊`,
  ];

  switch (mood) {
    case 'rainy':
      return {
        badge: `${n} 撐好小傘等你出門 ☂️`,
        petLines: [
          `下雨天路面滑滑的，出門要跟 ${n} 一樣慢慢走喔 ☂️`,
          `${n} 幫你把四個氣象台都比對過了，記得帶傘最安心！`,
          `嘻嘻～聽著雨聲發呆其實超療癒的 💧`,
        ],
        feedLines: commonFeed,
      };
    case 'storm':
      return {
        badge: `${n} 穿好小雨衣護航中 ⚡`,
        petLines: [
          `外面打雷好大聲！${n} 穿好小黃雨衣陪你，出門要注意安全喔 ⚡`,
          `記得帶穩固一點的防風傘，別被風吹走啦～`,
          `忙完趕快回家跟 ${n} 一起窩在暖暖的地方吧 💛`,
        ],
        feedLines: commonFeed,
      };
    case 'cold':
      return {
        badge: `${n} 圍上暖暖圍巾抱熱可可 🧣`,
        petLines: [
          `呼～今天冷冷的，${n} 幫你把圍巾和熱飲都準備好囉 🧣`,
          `出門記得洋蔥式穿搭，才不會著涼喔！`,
          `靠過來一點，分你 ${n} 暖呼呼的毛毛體溫 💛`,
        ],
        feedLines: commonFeed,
      };
    case 'hot':
      return {
        badge: `${n} 戴墨鏡防曬耍酷中 🕶️`,
        petLines: [
          `太陽公公今天超熱情！記得多喝水不要曬暈了 💧`,
          `${n} 頭上的橘子都要變溫熱橘子汁了，要防曬喔 🍊`,
          `進冷氣房前先擦擦汗，這樣最舒服～`,
        ],
        feedLines: commonFeed,
      };
    case 'cozy-home':
      return {
        badge: `${n} 正在泡橘子溫泉耍廢 ♨️`,
        petLines: [
          `今天休息沒行程，就跟 ${n} 一起理直氣壯宅在家泡湯吧 ♨️`,
          `泡杯喜歡的熱茶、蓋上被子，這才是滿分的休假節奏 🍊`,
          `什麼都不做也是一種超棒的充電方式喔！`,
        ],
        feedLines: commonFeed,
      };
    case 'holiday-outing':
      return {
        badge: `${n} 戴小草帽準備去散步 🌿`,
        petLines: [
          `今天紅休又沒排事、天氣還這麼棒！跟 ${n} 出去曬太陽吧 ☀️`,
          `散步配一杯好喝的飲料，心情馬上加 100 分 🍊`,
          `走吧走吧，好天氣是不等人的～ ✨`,
        ],
        feedLines: commonFeed,
      };
    case 'sleepy':
      return {
        badge: `${n} 戴睡帽打盹等你睡覺 🌙`,
        petLines: [
          `夜深了還沒睡嗎？${n} 已經先把明天的天氣看好囉 🌙`,
          `早點休息，明早我會從螢幕上方蹦出來叫你起床～`,
          `晚安 zZz… 頭上的小橘子也睡著了 🍊`,
        ],
        feedLines: commonFeed,
      };
    default:
      return {
        badge: `${n} 頂著小橘子元氣滿滿 🍊`,
        petLines: [
          `早安呀！今天也要跟 ${n} 一樣軟呼呼、開心過一天 🍊`,
          `摸摸頭好舒服～頭上的小橘子差點滾下來了哈哈 ✨`,
          `有什麼行程都可以記進班表，${n} 會幫你盯著天氣跟紅休喔！`,
        ],
        feedLines: commonFeed,
      };
  }
}

export const CapybaraMascot: React.FC<CapybaraMascotProps> = ({
  mood,
  size = 128,
  interactive = false,
  action = 'idle',
  actionNonce = 0,
  onPet,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [blinking, setBlinking] = useState(false);
  const [localAction, setLocalAction] = useState<CapyAction>('idle');
  const [particles, setParticles] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  // Natural rhythmic eye blinking across all browsers (100% reliable on iOS/Android/Desktop)
  useEffect(() => {
    let blinkTimeout = 0;
    let scheduleTimeout = 0;

    const scheduleBlink = () => {
      const delay = 2300 + Math.random() * 2100;
      scheduleTimeout = window.setTimeout(() => {
        setBlinking(true);
        blinkTimeout = window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };

    scheduleBlink();
    return () => {
      window.clearTimeout(blinkTimeout);
      window.clearTimeout(scheduleTimeout);
    };
  }, []);

  // React to external action triggers (e.g. Feed Orange / Pet buttons)
  useEffect(() => {
    if (!actionNonce || action === 'idle') return;
    setLocalAction(action);
    spawnBurst(action === 'eating' ? ['🍊', '✨', '💛'] : ['💗', '✨', '♥']);
    const timer = window.setTimeout(() => setLocalAction('idle'), action === 'eating' ? 2100 : 1700);
    return () => window.clearTimeout(timer);
  }, [actionNonce, action]);

  const spawnBurst = (glyphs: string[]) => {
    const batch = glyphs.map((glyph, idx) => ({
      id: Date.now() + Math.random() + idx,
      glyph,
      left: 22 + idx * 26 + Math.round(Math.random() * 8 - 4),
    }));
    setParticles((prev) => [...prev.slice(-4), ...batch]);
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !batch.some((b) => b.id === p.id)));
    }, 1050);
  };

  const handleClick = () => {
    if (!interactive) return;
    setLocalAction('happy');
    spawnBurst(['💗', '✨', '🍊']);
    window.setTimeout(() => setLocalAction('idle'), 1600);
    onPet?.();
  };

  const effectiveAction = localAction !== 'idle' ? localAction : action;
  const isHappyFace = effectiveAction === 'happy' || effectiveAction === 'eating';
  const isEating = effectiveAction === 'eating';

  const outline = '#5A3921';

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
      aria-label={interactive ? '點一下摸摸卡比巴拉小精靈' : undefined}
      title={interactive ? '點點我摸摸頭 🍊' : undefined}
    >
      {/* Floating cute particle burst */}
      {particles.map((p, idx) => (
        <span
          key={p.id}
          className="capy-heart"
          style={{ left: `${p.left}%`, animationDelay: `${idx * 75}ms` }}
          aria-hidden="true"
        >
          {p.glyph}
        </span>
      ))}

      {/* Falling orange animation when eating */}
      {isEating && (
        <span className="capy-falling-orange" aria-hidden="true">
          🍊
        </span>
      )}

      <div className="capy-motion-stage">
        <svg
          viewBox="0 0 240 240"
          width={size}
          height={size}
          className="capy-svg"
          aria-hidden="true"
        >
        <defs>
          <linearGradient id={`${uid}-fur`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E6BA8A" />
            <stop offset="58%" stopColor="#D39D68" />
            <stop offset="100%" stopColor="#BC824E" />
          </linearGradient>
          <radialGradient id={`${uid}-forehead`} cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#F8DFBE" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#E6BA8A" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-belly`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF6E8" />
            <stop offset="100%" stopColor="#F5DEC0" />
          </linearGradient>
          <radialGradient id={`${uid}-yuzu`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFD26E" />
            <stop offset="60%" stopColor="#FF9E36" />
            <stop offset="100%" stopColor="#E87A18" />
          </radialGradient>
          <linearGradient id={`${uid}-tub`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E3B584" />
            <stop offset="100%" stopColor="#B87F4C" />
          </linearGradient>
          <linearGradient id={`${uid}-umb`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#BCE3FF" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#6BB4FA" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        {/* Ground shadow that breathes with Capybara's bounce */}
        <ellipse
          cx="120"
          cy="214"
          rx="66"
          ry="11"
          fill="rgba(54, 34, 18, 0.16)"
          className="capy-shadow-pulse"
        />

        {/* Cozy Hot-Spring Tub Back Water + Steam */}
        {mood === 'cozy-home' && (
          <g>
            <path d="M56 122 Q48 106 58 92" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="4" strokeLinecap="round" className="capy-steam" />
            <path d="M184 118 Q192 102 182 88" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="4" strokeLinecap="round" className="capy-steam capy-steam--delay" />
            <ellipse cx="120" cy="160" rx="84" ry="20" fill="#BCE6FA" stroke={outline} strokeWidth="3.5" />
          </g>
        )}

        {/* Rainy Cute Glass Polka-Dot Umbrella */}
        {mood === 'rainy' && (
          <g className="capy-umbrella-sway">
            <line x1="176" y1="68" x2="176" y2="174" stroke={outline} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M176 174 Q176 184 167 184" fill="none" stroke={outline} strokeWidth="4.5" strokeLinecap="round" />
            <path
              d="M112 76 C120 30, 224 30, 232 76 Q212 67 192 76 Q172 67 152 76 Q132 67 112 76 Z"
              fill={`url(#${uid}-umb)`}
              stroke={outline}
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="148" cy="54" r="4" fill="#FFFFFF" opacity="0.72" />
            <circle cx="176" cy="46" r="4.5" fill="#FFFFFF" opacity="0.78" />
            <circle cx="204" cy="56" r="3.8" fill="#FFFFFF" opacity="0.7" />
            <circle cx="172" cy="31" r="4.5" fill="#6BB4FA" stroke={outline} strokeWidth="3" />
          </g>
        )}

        {/* ===== Main Lively Bouncing Chibi Mochi Capybara ===== */}
        <g className="capy-mochi-bounce">
          {/* Cute Round Ears (independent twitch!) */}
          <g className="capy-ear-l">
            <ellipse cx="64" cy="94" rx="18" ry="19" transform="rotate(-24 64 94)" fill="#C98E59" stroke={outline} strokeWidth="4.5" />
            <ellipse cx="66" cy="96" rx="9" ry="10" transform="rotate(-24 66 96)" fill="#F9C1B6" />
          </g>
          <g className="capy-ear-r">
            <ellipse cx="176" cy="94" rx="18" ry="19" transform="rotate(24 176 94)" fill="#C98E59" stroke={outline} strokeWidth="4.5" />
            <ellipse cx="174" cy="96" rx="9" ry="10" transform="rotate(24 174 96)" fill="#F9C1B6" />
          </g>

          {/* Plump Squishy Mochi Pear Body (wider than tall = max kawaii!) */}
          <path
            d="M44 156 C44 102, 70 72, 120 72 C170 72, 196 102, 196 156 C196 196, 166 210, 120 210 C74 210, 44 196, 44 156 Z"
            fill={`url(#${uid}-fur)`}
            stroke={outline}
            strokeWidth="4.8"
            strokeLinejoin="round"
          />

          {/* Soft forehead glow sheen */}
          <ellipse cx="120" cy="100" rx="56" ry="26" fill={`url(#${uid}-forehead)`} />

          {/* Soft creamy round tummy patch */}
          <ellipse cx="120" cy="180" rx="46" ry="24" fill={`url(#${uid}-belly)`} opacity="0.92" />

          {/* Storm Adorable Duckling Yellow Raincoat */}
          {mood === 'storm' && (
            <g>
              <path
                d="M44 150 C38 94, 68 62, 120 62 C172 62, 202 94, 196 150 C186 136, 180 112, 174 102 C158 84, 82 84, 66 102 C60 112, 54 136, 44 150 Z"
                fill="#FFE066"
                stroke={outline}
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
              <path
                d="M52 162 Q120 182 188 162 L193 196 Q120 214 47 196 Z"
                fill="#FFE066"
                stroke={outline}
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              <circle cx="120" cy="183" r="4.5" fill="#F29E2E" stroke={outline} strokeWidth="2.5" />
              <circle cx="120" cy="197" r="4.5" fill="#F29E2E" stroke={outline} strokeWidth="2.5" />
            </g>
          )}

          {/* Cold Chunky Strawberry-Cream Knitted Scarf */}
          {mood === 'cold' && (
            <g>
              <path
                d="M54 156 Q120 178 186 156 Q190 169 182 178 Q120 198 58 178 Q50 169 54 156 Z"
                fill="#F58C96"
                stroke={outline}
                strokeWidth="4"
                strokeLinejoin="round"
              />
              <path
                d="M144 174 L162 204 Q150 212 138 204 L128 178 Z"
                fill="#E87280"
                stroke={outline}
                strokeWidth="3.8"
                strokeLinejoin="round"
              />
              <path
                d="M74 166 L70 179 M94 172 L92 185 M118 174 L118 187 M142 172 L144 185"
                stroke="#FFE3E6"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* ===== Expressive Kawaii Eyes ===== */}
          {mood === 'hot' && !isHappyFace ? (
            /* Pastel-framed cool glossy sunglasses */
            <g>
              <circle cx="88" cy="124" r="16" fill="#2E2623" stroke="#FFD685" strokeWidth="4" />
              <circle cx="152" cy="124" r="16" fill="#2E2623" stroke="#FFD685" strokeWidth="4" />
              <line x1="104" y1="124" x2="136" y2="124" stroke="#FFD685" strokeWidth="4.2" />
              <path d="M80 118 L89 113" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
              <path d="M144 118 L153 113" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
            </g>
          ) : isHappyFace || mood === 'cozy-home' ? (
            /* Super-happy sparkling crescent eyes */
            <g>
              <path d="M74 126 Q86 112 98 126" fill="none" stroke={outline} strokeWidth="5.2" strokeLinecap="round" />
              <path d="M142 126 Q154 112 166 126" fill="none" stroke={outline} strokeWidth="5.2" strokeLinecap="round" />
              {isHappyFace && (
                <>
                  <circle cx="71" cy="116" r="2.6" fill="#FFD166" />
                  <circle cx="169" cy="116" r="2.6" fill="#FFD166" />
                </>
              )}
            </g>
          ) : mood === 'sleepy' || blinking ? (
            /* Soft closed blinking / sleeping curved eyelids */
            <g>
              <path d="M75 124 Q86 132 97 124" fill="none" stroke={outline} strokeWidth="4.8" strokeLinecap="round" />
              <path d="M143 124 Q154 132 165 124" fill="none" stroke={outline} strokeWidth="4.8" strokeLinecap="round" />
            </g>
          ) : (
            /* Big Glossy Sparkling Mochi Eyes with dual catchlights! */
            <g>
              {/* Left Eye */}
              <ellipse cx="86" cy="123" rx="11.5" ry="12.8" fill="#3C2415" />
              <ellipse cx="86" cy="128" rx="6" ry="3.2" fill="#8C5834" opacity="0.55" />
              <circle cx="82" cy="118" r="4.5" fill="#FFFFFF" />
              <circle cx="90" cy="127" r="2" fill="#FFFFFF" />
              {/* Right Eye */}
              <ellipse cx="154" cy="123" rx="11.5" ry="12.8" fill="#3C2415" />
              <ellipse cx="154" cy="128" rx="6" ry="3.2" fill="#8C5834" opacity="0.55" />
              <circle cx="150" cy="118" r="4.5" fill="#FFFFFF" />
              <circle cx="158" cy="127" r="2" fill="#FFFFFF" />
            </g>
          )}

          {/* Juicy Rosy Blush Cheeks + Cute Anime Blush Ticks */}
          <g opacity={isHappyFace || mood === 'cozy-home' ? 0.92 : 0.72}>
            <ellipse cx="64" cy="140" rx="16" ry="9.5" fill="#FF92A5" />
            <path d="M58 142 L61 137 M65 143 L68 138" stroke="#FF6B86" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <ellipse cx="176" cy="140" rx="16" ry="9.5" fill="#FF92A5" />
            <path d="M172 143 L175 138 M179 142 L182 137" stroke="#FF6B86" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          </g>

          {/* Soft Cream Snout + Shiny Nose + Expressive Mouth */}
          <g className={isEating ? 'capy-snout-munch' : ''}>
            <ellipse cx="120" cy="140" rx="25" ry="18" fill="#F7E2C8" stroke={outline} strokeWidth="3.2" />
            {/* Cute rounded shiny nose */}
            <ellipse cx="120" cy="132" rx="8" ry="5.5" fill="#4F301C" />
            <ellipse cx="117.5" cy="130.5" rx="2.4" ry="1.3" fill="#FFFFFF" opacity="0.65" />

            {isHappyFace ? (
              /* Super happy open smile with cute pink tongue */
              <g>
                <path
                  d="M108 142 Q114 148 120 143 Q126 148 132 142"
                  fill="none"
                  stroke={outline}
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M113 145 Q120 157 127 145 Z"
                  fill="#FF869A"
                  stroke={outline}
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
              </g>
            ) : (
              /* Classic adorable ω smile */
              <path
                d="M109 143 Q114.5 150 120 144 Q125.5 150 131 143"
                fill="none"
                stroke={outline}
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>

          {/* Adorable Waving Little Front Paws */}
          {mood !== 'cozy-home' && (
            <g>
              <g className="capy-paw-l">
                <ellipse cx="80" cy="176" rx="14" ry="11" transform="rotate(18 80 176)" fill="#C68C58" stroke={outline} strokeWidth="4" />
                <ellipse cx="78" cy="177" rx="5" ry="4" fill="#F2C2B2" opacity="0.7" />
              </g>
              <g className="capy-paw-r">
                <ellipse cx="160" cy="176" rx="14" ry="11" transform="rotate(-18 160 176)" fill="#C68C58" stroke={outline} strokeWidth="4" />
                <ellipse cx="162" cy="177" rx="5" ry="4" fill="#F2C2B2" opacity="0.7" />
              </g>
            </g>
          )}

          {/* Cold tiny steaming cocoa mug held between paws */}
          {mood === 'cold' && (
            <g>
              <path d="M114 166 Q111 159 116 154" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="2.4" strokeLinecap="round" className="capy-steam" />
              <path d="M126 166 Q129 159 124 154" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2.4" strokeLinecap="round" className="capy-steam capy-steam--delay" />
              <rect x="106" y="172" width="28" height="24" rx="8" fill="#FFF7EB" stroke={outline} strokeWidth="3.5" />
              <path d="M134 178 Q142 178 142 184 Q142 190 134 190" fill="none" stroke={outline} strokeWidth="3.5" strokeLinecap="round" />
              <circle cx="120" cy="184" r="4" fill="#FF9E36" />
            </g>
          )}

          {/* ===== Headwear (with Elastic Secondary Bounce!) ===== */}
          <g className="capy-hat-bounce">
            {mood === 'holiday-outing' ? (
              /* Cute Straw Hat with Coral Ribbon + Mini Yuzu */
              <g>
                <ellipse cx="120" cy="74" rx="54" ry="13" fill="#F7DC9C" stroke={outline} strokeWidth="4" />
                <path d="M84 73 C86 44, 154 44, 156 73 Z" fill="#FAE4AE" stroke={outline} strokeWidth="4" strokeLinejoin="round" />
                <path d="M85 67 Q120 74 155 67" fill="none" stroke="#FF7B89" strokeWidth="7" strokeLinecap="round" />
                {/* Cute mini yuzu on brim */}
                <circle cx="148" cy="63" r="10" fill={`url(#${uid}-yuzu)`} stroke={outline} strokeWidth="3.2" />
                <path d="M150 54 C153 47 161 46 164 51 C159 55 154 55 150 54 Z" fill="#5CCB68" stroke={outline} strokeWidth="2.4" />
              </g>
            ) : mood === 'sleepy' ? (
              /* Cozy Pastel Sleep Nightcap + Pom-Pom */
              <g>
                <path
                  d="M78 78 C84 42, 144 36, 174 62 C164 68, 156 76, 156 80 Q118 70 78 78 Z"
                  fill="#9DC3F6"
                  stroke={outline}
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <circle cx="176" cy="64" r="11" fill="#FFF8EE" stroke={outline} strokeWidth="3.6" />
                <text x="180" y="96" fill="#7CA8DC" fontSize="18" fontWeight="700" className="capy-zzz">z</text>
                <text x="196" y="78" fill="#A5C7F2" fontSize="14" fontWeight="700" className="capy-zzz capy-zzz--2">z</text>
              </g>
            ) : (
              /* Signature Glossy Bouncy Yuzu Tangerine (plus tiny folded towel in hot spring!) */
              <g>
                {mood === 'cozy-home' && (
                  <rect
                    x="88"
                    y="61"
                    width="64"
                    height="15"
                    rx="7"
                    fill="#FFF7EE"
                    stroke={outline}
                    strokeWidth="3.6"
                  />
                )}
                <ellipse
                  cx="120"
                  cy={mood === 'cozy-home' ? 48 : 54}
                  rx="23"
                  ry="19"
                  fill={`url(#${uid}-yuzu)`}
                  stroke={outline}
                  strokeWidth="4"
                />
                <ellipse
                  cx="111"
                  cy={mood === 'cozy-home' ? 42 : 48}
                  rx="7"
                  ry="3.8"
                  transform={`rotate(-20 111 ${mood === 'cozy-home' ? 42 : 48})`}
                  fill="#FFF2C6"
                  opacity="0.9"
                />
                <path
                  d={`M120 ${mood === 'cozy-home' ? 29 : 35} C123 ${mood === 'cozy-home' ? 18 : 24}, 136 ${mood === 'cozy-home' ? 15 : 21}, 144 ${mood === 'cozy-home' ? 22 : 28} C137 ${mood === 'cozy-home' ? 30 : 36}, 127 ${mood === 'cozy-home' ? 31 : 37}, 120 ${mood === 'cozy-home' ? 29 : 35} Z`}
                  fill="#5CCB68"
                  stroke={outline}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                />
                <line
                  x1="120"
                  y1={mood === 'cozy-home' ? 31 : 37}
                  x2="119"
                  y2={mood === 'cozy-home' ? 23 : 29}
                  stroke={outline}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>
        </g>

        {/* Cozy Hot-Spring Tub Front Wooden Rim */}
        {mood === 'cozy-home' && (
          <g>
            <path
              d="M36 160 C36 176, 204 176, 204 160 L196 206 C194 218, 46 218, 44 206 Z"
              fill={`url(#${uid}-tub)`}
              stroke={outline}
              strokeWidth="4.4"
              strokeLinejoin="round"
            />
            <path d="M40 176 Q120 189 200 176" fill="none" stroke={outline} strokeWidth="3.2" opacity="0.55" />
            <path d="M43 194 Q120 206 197 194" fill="none" stroke={outline} strokeWidth="3.2" opacity="0.55" />
            {/* Two floating cute mini yuzus */}
            <circle cx="66" cy="162" r="9.5" fill={`url(#${uid}-yuzu)`} stroke={outline} strokeWidth="3" />
            <circle cx="174" cy="161" r="8.5" fill={`url(#${uid}-yuzu)`} stroke={outline} strokeWidth="3" />
          </g>
        )}

        {/* Twinkling Cute Sparkles */}
        {(mood === 'sunny' || mood === 'holiday-outing') && (
          <g className="capy-sparkle-twinkle" fill="#FFCA57">
            <path d="M36 62 L39.5 70 L47.5 73.5 L39.5 77 L36 85 L32.5 77 L24.5 73.5 L32.5 70 Z" />
            <path d="M204 48 L206.5 54 L212.5 56.5 L206.5 59 L204 65 L201.5 59 L195.5 56.5 L201.5 54 Z" />
          </g>
        )}
        </svg>
      </div>
    </div>
  );
};
