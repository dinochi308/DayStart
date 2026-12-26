import React, { useId, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

interface CapybaraMascotProps {
  mood: CapybaraMood;
  size?: number;
  interactive?: boolean;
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
} {
  const n = mascotName.trim() || '巴拉';
  switch (mood) {
    case 'rainy':
      return {
        badge: `${n} 撐好小傘等你出門 ☂️`,
        petLines: [
          `下雨天路面滑滑的，出門要跟 ${n} 一樣慢慢走喔 ☂️`,
          `${n} 幫你把四個氣象台都比對過了，記得帶傘最安心！`,
          `聽著雨聲發呆其實也很療癒對吧～ 💧`,
        ],
      };
    case 'storm':
      return {
        badge: `${n} 穿好小雨衣護航中 ⚡`,
        petLines: [
          `外面雷雨好大！${n} 縮在小雨衣裡陪你，出門要注意安全喔 ⚡`,
          `這種天氣記得拿防風傘，別被風吹走啦～`,
          `忙完趕快回家跟 ${n} 一起窩在暖暖的地方吧 🍊`,
        ],
      };
    case 'cold':
      return {
        badge: `${n} 圍上暖暖圍巾了 🧣`,
        petLines: [
          `呼～今天涼涼的，${n} 幫你把圍巾和熱飲都準備好囉 🧣`,
          `記得洋蔥式穿搭，才不會著涼喔！`,
          `摸摸 ${n} 的毛毛，分你一點暖呼呼的體溫 💛`,
        ],
      };
    case 'hot':
      return {
        badge: `${n} 戴墨鏡防曬中 🕶️`,
        petLines: [
          `太陽公公今天超熱情！記得多喝水不要曬暈了 💧`,
          `${n} 頭上的橘子都要變溫熱橘子汁了，出門要防曬喔 🍊`,
          `進冷氣房前先擦擦汗，這樣最舒服～`,
        ],
      };
    case 'cozy-home':
      return {
        badge: `${n} 正在泡橘子溫泉耍廢 ♨️`,
        petLines: [
          `今天休息沒行程，就跟 ${n} 一起理直氣壯宅在家吧 ♨️`,
          `泡杯喜歡的熱茶、蓋上被子，這才是完美的休假節奏 🍊`,
          `什麼都不做也是一種超棒的充電方式喔！`,
        ],
      };
    case 'holiday-outing':
      return {
        badge: `${n} 戴草帽準備去散步 🌿`,
        petLines: [
          `今天紅休又沒排事、天氣還這麼棒！跟 ${n} 出去曬曬太陽吧 ☀️`,
          `散步配一杯好喝的飲料，心情馬上加 100 分 🍊`,
          `走吧走吧，好天氣是不等人的～ ✨`,
        ],
      };
    case 'sleepy':
      return {
        badge: `${n} 正在打盹準備明早叫你 🌙`,
        petLines: [
          `夜深了還沒睡嗎？${n} 已經先把明天的天氣看好囉 🌙`,
          `早點休息，明早我會從螢幕上方輕輕跳出來叫你起床～`,
          `晚安 zZz… 頭上的小橘子也睡著了 🍊`,
        ],
      };
    default:
      return {
        badge: `${n} 頂著小橘子陪你開始一天 🍊`,
        petLines: [
          `早安呀！今天也要跟 ${n} 一樣不慌不忙、開心過一天 🍊`,
          `摸摸頭～頭上的小橘子差點滾下來了哈哈 ✨`,
          `有什麼行程都可以記進班表，${n} 會幫你盯著天氣跟紅休喔！`,
        ],
      };
  }
}

export const CapybaraMascot: React.FC<CapybaraMascotProps> = ({
  mood,
  size = 112,
  interactive = false,
  onPet,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [squishing, setSquishing] = useState(false);
  const [hearts, setHearts] = useState<number[]>([]);

  const handleClick = () => {
    if (!interactive) return;
    setSquishing(false);
    window.requestAnimationFrame(() => setSquishing(true));
    const id = Date.now() + Math.random();
    setHearts((prev) => [...prev.slice(-3), id]);
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((x) => x !== id));
    }, 950);
    onPet?.();
  };

  return (
    <div
      className={`capy-wrap ${interactive ? 'capy-wrap--interactive' : ''} ${
        squishing ? 'capy-wrap--squish' : ''
      } ${className}`}
      style={{ width: size, height: size }}
      onClick={handleClick}
      onAnimationEnd={() => setSquishing(false)}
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
      aria-label={interactive ? '摸摸水豚小精靈' : undefined}
      title={interactive ? '點一下摸摸巴拉 🍊' : undefined}
    >
      {/* Floating cute hearts on tap */}
      {hearts.map((id, i) => (
        <span
          key={id}
          className="capy-heart"
          style={{ left: `${36 + ((i * 19) % 34)}%` }}
          aria-hidden="true"
        >
          {i % 2 === 0 ? '♥' : '✦'}
        </span>
      ))}

      <svg
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className="capy-svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-body`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#DCAD80" />
            <stop offset="65%" stopColor="#C48F5F" />
            <stop offset="100%" stopColor="#B0794B" />
          </linearGradient>
          <linearGradient id={`${uid}-belly`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F6E9D8" />
            <stop offset="100%" stopColor="#EBD4BA" />
          </linearGradient>
          <linearGradient id={`${uid}-yuzu`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFBC57" />
            <stop offset="100%" stopColor="#F48B29" />
          </linearGradient>
          <linearGradient id={`${uid}-tub`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D7A778" />
            <stop offset="100%" stopColor="#A97447" />
          </linearGradient>
          <linearGradient id={`${uid}-umb`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9ED3FF" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#5FA8F5" stopOpacity="0.82" />
          </linearGradient>
        </defs>

        {/* Soft ground shadow */}
        <ellipse cx="100" cy="176" rx="54" ry="11" fill="rgba(50, 32, 18, 0.14)" />

        {/* Cozy Hot-Spring Tub Back Rim */}
        {mood === 'cozy-home' && (
          <g>
            {/* Gentle rising steam */}
            <path d="M52 104 Q47 92 54 80" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="3.2" strokeLinecap="round" className="capy-steam" />
            <path d="M148 102 Q154 88 146 76" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3.2" strokeLinecap="round" className="capy-steam capy-steam--delay" />
            <ellipse cx="100" cy="134" rx="68" ry="16" fill="#CBE7F8" opacity="0.88" />
          </g>
        )}

        {/* Rainy / Storm Transparent Cute Umbrella Behind/Over Head */}
        {mood === 'rainy' && (
          <g className="capy-umbrella">
            <line x1="146" y1="62" x2="146" y2="144" stroke="#7A563A" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M146 144 Q146 153 139 153" fill="none" stroke="#7A563A" strokeWidth="3.5" strokeLinecap="round" />
            <path
              d="M92 66 C98 28, 192 28, 196 66 Q178 58 162 66 Q146 58 130 66 Q112 58 92 66 Z"
              fill={`url(#${uid}-umb)`}
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
            <circle cx="144" cy="30" r="3.5" fill="#5FA8F5" />
          </g>
        )}

        {/* Main Capybara Group (gentle breathing animation) */}
        <g className="capy-body-bob">
          {/* Ears */}
          <g className="capy-ear-l">
            <ellipse cx="58" cy="82" rx="14" ry="16" transform="rotate(-20 58 82)" fill="#B37D4E" />
            <ellipse cx="59" cy="83" rx="7" ry="8.5" transform="rotate(-20 59 83)" fill="#F0BEB0" />
          </g>
          <g className="capy-ear-r">
            <ellipse cx="142" cy="82" rx="14" ry="16" transform="rotate(20 142 82)" fill="#B37D4E" />
            <ellipse cx="141" cy="83" rx="7" ry="8.5" transform="rotate(20 141 83)" fill="#F0BEB0" />
          </g>

          {/* Plump rounded body & head silhouette */}
          <path
            d="M42 136 C42 84, 64 56, 100 56 C136 56, 158 84, 158 136 C158 164, 134 176, 100 176 C66 176, 42 164, 42 136 Z"
            fill={`url(#${uid}-body)`}
          />

          {/* Soft tummy highlight */}
          <ellipse cx="100" cy="154" rx="36" ry="18" fill={`url(#${uid}-belly)`} opacity="0.82" />

          {/* Storm yellow cute raincoat hood */}
          {mood === 'storm' && (
            <g>
              <path
                d="M44 128 C40 78, 64 50, 100 50 C136 50, 160 78, 156 128 C149 116, 144 96, 140 86 C128 70, 72 70, 60 86 C56 96, 51 116, 44 128 Z"
                fill="#FFD45C"
                stroke="#F2B830"
                strokeWidth="2.5"
              />
              <path d="M52 138 Q100 154 148 138 L154 166 Q100 178 46 166 Z" fill="#FFD45C" opacity="0.95" />
              <circle cx="100" cy="155" r="3.5" fill="#E39A1E" />
              <circle cx="100" cy="166" r="3.5" fill="#E39A1E" />
            </g>
          )}

          {/* Cold knitted pastel scarf */}
          {mood === 'cold' && (
            <g>
              <path
                d="M52 128 Q100 145 148 128 Q151 138 145 146 Q100 162 55 146 Q49 138 52 128 Z"
                fill="#F08A8A"
              />
              <path d="M122 142 L136 166 Q126 172 115 166 L108 145 Z" fill="#E37676" />
              <path d="M68 136 L65 147 M84 141 L82 152 M100 143 L100 154 M116 141 L118 152" stroke="#FFD6D6" strokeWidth="2.4" strokeLinecap="round" />
            </g>
          )}

          {/* Eyes based on mood */}
          {mood === 'hot' ? (
            /* Tiny cool round sunglasses */
            <g>
              <circle cx="75" cy="103" r="13" fill="#2A2624" stroke="#F7D08A" strokeWidth="2.4" />
              <circle cx="125" cy="103" r="13" fill="#2A2624" stroke="#F7D08A" strokeWidth="2.4" />
              <line x1="88" y1="103" x2="112" y2="103" stroke="#F7D08A" strokeWidth="2.6" />
              <path d="M69 98 L75 95" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
              <path d="M119 98 L125 95" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
            </g>
          ) : mood === 'sleepy' ? (
            <g>
              <path d="M66 104 Q74 110 82 104" fill="none" stroke="#4D3220" strokeWidth="3.8" strokeLinecap="round" />
              <path d="M118 104 Q126 110 134 104" fill="none" stroke="#4D3220" strokeWidth="3.8" strokeLinecap="round" />
              <text x="148" y="68" fill="#7CA8DC" fontSize="15" fontWeight="700" className="capy-zzz">z</text>
              <text x="160" y="54" fill="#9EC0EA" fontSize="12" fontWeight="700" className="capy-zzz capy-zzz--2">z</text>
            </g>
          ) : mood === 'storm' ? (
            <g>
              <circle cx="74" cy="103" r="5.5" fill="#462D1D" />
              <circle cx="72" cy="101" r="2" fill="#FFFFFF" />
              <circle cx="126" cy="103" r="5.5" fill="#462D1D" />
              <circle cx="124" cy="101" r="2" fill="#FFFFFF" />
            </g>
          ) : (
            /* Signature chill happy curved eyes */
            <g className="capy-blink">
              <path d="M66 104 Q74 96 82 104" fill="none" stroke="#4A301F" strokeWidth="4.2" strokeLinecap="round" />
              <path d="M118 104 Q126 96 134 104" fill="none" stroke="#4A301F" strokeWidth="4.2" strokeLinecap="round" />
            </g>
          )}

          {/* Rosy peach cheeks */}
          <ellipse cx="59" cy="116" rx="10" ry="6" fill="#F59B9B" opacity="0.65" />
          <ellipse cx="141" cy="116" rx="10" ry="6" fill="#F59B9B" opacity="0.65" />

          {/* Adorable snout & smile */}
          <ellipse cx="100" cy="117" rx="20" ry="15" fill="#EDD1B2" />
          <ellipse cx="100" cy="111" rx="6.5" ry="4.6" fill="#5A3A25" />
          <path
            d="M92 121 Q96 126 100 122 Q104 126 108 121"
            fill="none"
            stroke="#5A3A25"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Little stubby paws */}
          {mood !== 'cozy-home' && (
            <g>
              <ellipse cx="70" cy="161" rx="11" ry="8" fill="#A97346" />
              <ellipse cx="130" cy="161" rx="11" ry="8" fill="#A97346" />
            </g>
          )}

          {/* Headwear: Straw hat on holiday-outing, otherwise signature Yuzu tangerine! */}
          {mood === 'holiday-outing' ? (
            <g>
              <ellipse cx="100" cy="57" rx="44" ry="10" fill="#F3D59B" stroke="#D9B26F" strokeWidth="2" />
              <path d="M72 56 C74 34, 126 34, 128 56 Z" fill="#F5DCAB" stroke="#D9B26F" strokeWidth="2" />
              <path d="M73 51 Q100 56 127 51" fill="none" stroke="#EA7B7B" strokeWidth="5" strokeLinecap="round" />
              {/* Mini yuzu perched cute on hat brim */}
              <circle cx="122" cy="48" r="7.5" fill={`url(#${uid}-yuzu)`} />
              <path d="M123 41 Q129 36 132 40" fill="none" stroke="#5CB85C" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ) : (
            /* Signature Yuzu / Tangerine on head */
            <g className="capy-yuzu">
              <ellipse cx="100" cy="44" rx="17" ry="14" fill={`url(#${uid}-yuzu)`} />
              <ellipse cx="94" cy="39" rx="5.5" ry="3" transform="rotate(-18 94 39)" fill="#FFE0A3" opacity="0.85" />
              <path d="M100 30 C102 22, 111 19, 117 24 C112 30, 105 31, 100 30 Z" fill="#5CB85C" />
              <line x1="100" y1="31" x2="99" y2="25" stroke="#7A5230" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          )}
        </g>

        {/* Cozy Hot-Spring Tub Front Wooden Rim */}
        {mood === 'cozy-home' && (
          <g>
            <path
              d="M34 134 C34 146, 166 146, 166 134 L160 172 C158 182, 42 182, 40 172 Z"
              fill={`url(#${uid}-tub)`}
              stroke="#8C5D36"
              strokeWidth="2"
            />
            <path d="M36 146 Q100 156 164 146" fill="none" stroke="#8C5D36" strokeWidth="2.5" opacity="0.6" />
            <path d="M39 160 Q100 169 161 160" fill="none" stroke="#8C5D36" strokeWidth="2.5" opacity="0.6" />
            {/* Tiny floating yuzu in the hot spring */}
            <circle cx="56" cy="136" r="7" fill={`url(#${uid}-yuzu)`} />
            <circle cx="144" cy="135" r="6" fill={`url(#${uid}-yuzu)`} />
          </g>
        )}

        {/* Cute floating sparkle stars for sunny / holiday */}
        {(mood === 'sunny' || mood === 'holiday-outing') && (
          <g fill="#FFCA64" opacity="0.85">
            <path d="M34 56 L36.5 62 L42.5 64.5 L36.5 67 L34 73 L31.5 67 L25.5 64.5 L31.5 62 Z" />
            <path d="M166 44 L168 48.5 L172.5 50.5 L168 52.5 L166 57 L164 52.5 L159.5 50.5 L164 48.5 Z" />
          </g>
        )}
      </svg>
    </div>
  );
};
