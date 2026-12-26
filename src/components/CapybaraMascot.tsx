import React, { useEffect, useId, useState } from 'react';
import { AggregatedWeather, CapybaraMood, MorningBriefing } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

export type CapyAction = 'idle' | 'happy' | 'eating' | 'yawning' | 'wave';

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
    `啊嗚～（嘴巴動個不停）${n} 的元氣補滿 100% 了 ✨`,
    `慢悠悠吃菜菜最幸福了～再摸摸我嘛 💛`,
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
          `摸摸頭好舒服～頭上的小橘子差點滾下來了 ✨`,
          `班表和行事曆交給 ${n}，有紅休或節日我會提早跟你說喔！`,
        ],
        feedLines: commonFeed,
      };
  }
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
  const uid = useId().replace(/:/g, '');
  const [blinking, setBlinking] = useState(false);
  const [chewOpen, setChewOpen] = useState(false);
  const [yawnPhase, setYawnPhase] = useState<0 | 1 | 2>(0); // 0=none, 1=stretching/wide, 2=settling
  const [activeAction, setActiveAction] = useState<CapyAction>('idle');
  const [autoBehavior, setAutoBehavior] = useState<'none' | 'wave' | 'yawn' | 'chew'>('none');
  const [particles, setParticles] = useState<Array<{ id: number; glyph: string; left: number }>>([]);

  // 1. Natural live eye blinking
  useEffect(() => {
    let t1 = 0;
    let t2 = 0;
    const loop = () => {
      t1 = window.setTimeout(() => {
        setBlinking(true);
        t2 = window.setTimeout(() => {
          setBlinking(false);
          loop();
        }, 160);
      }, 2400 + Math.random() * 2200);
    };
    loop();
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  // 2. Autonomous living behavior cycle on main stage (periodically waves, yawns, or nibbles on its own!)
  useEffect(() => {
    if (!autonomous) return;
    let timer = 0;
    let resetTimer = 0;
    const behaviors: Array<'wave' | 'yawn' | 'chew'> = ['wave', 'yawn', 'wave', 'chew'];
    let idx = 0;

    const scheduleNext = () => {
      timer = window.setTimeout(() => {
        // Only perform autonomous action when seated & not busy
        if (mood !== 'sleepy' && mood !== 'cozy-home' && mood !== 'cold') {
          const next = behaviors[idx % behaviors.length];
          idx += 1;
          setAutoBehavior(next);
          resetTimer = window.setTimeout(() => {
            setAutoBehavior('none');
            scheduleNext();
          }, next === 'yawn' ? 2800 : next === 'chew' ? 3000 : 2100);
        } else {
          scheduleNext();
        }
      }, 5200);
    };

    scheduleNext();
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(resetTimer);
    };
  }, [autonomous, mood]);

  // 3. Respond to user-triggered actions (Pet / Feed Leaf / Stretch Yawn)
  useEffect(() => {
    if (!actionNonce || action === 'idle') return;
    setAutoBehavior('none');
    setActiveAction(action);

    if (action === 'eating') spawnBurst(['🥬', '✨', '🍊']);
    else if (action === 'yawning') spawnBurst(['zZ', '✨', '☁️']);
    else spawnBurst(['♥', '✨', '🍊']);

    const dur = action === 'eating' ? 3400 : action === 'yawning' ? 2900 : 1800;
    const t = window.setTimeout(() => setActiveAction('idle'), dur);
    return () => window.clearTimeout(t);
  }, [actionNonce, action]);

  const effectiveAction: CapyAction =
    activeAction !== 'idle'
      ? activeAction
      : autoBehavior === 'yawn'
        ? 'yawning'
        : autoBehavior === 'chew'
          ? 'eating'
          : autoBehavior === 'wave'
            ? 'wave'
            : action;

  const isEating = effectiveAction === 'eating' || mood === 'eating';
  const isYawning = effectiveAction === 'yawning' || mood === 'holiday-outing';
  const isHappy = effectiveAction === 'happy';
  const isWaving = effectiveAction === 'wave' || isHappy;

  // 4. Real rhythmic chewing jaw open/close toggle (230ms cadence!)
  useEffect(() => {
    if (!isEating) {
      setChewOpen(false);
      return;
    }
    const id = window.setInterval(() => setChewOpen((v) => !v), 230);
    return () => window.clearInterval(id);
  }, [isEating]);

  // 5. Real multi-stage yawning cycle (stretch wide -> hold -> relax!)
  useEffect(() => {
    if (!isYawning) {
      setYawnPhase(0);
      return;
    }
    let alive = true;
    const runCycle = () => {
      if (!alive) return;
      setYawnPhase(1);
      window.setTimeout(() => {
        if (!alive) return;
        setYawnPhase(2);
        window.setTimeout(() => {
          if (!alive) return;
          setYawnPhase(0);
        }, 700);
      }, 1550);
    };
    runCycle();
    // If mood itself is holiday-outing, gently repeat yawn every 4.2s
    const interval = mood === 'holiday-outing' ? window.setInterval(runCycle, 4200) : 0;
    return () => {
      alive = false;
      if (interval) window.clearInterval(interval);
    };
  }, [isYawning, mood, actionNonce]);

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
    setAutoBehavior('none');
    setActiveAction('happy');
    spawnBurst(['♥', '✨', '🍊']);
    window.setTimeout(() => setActiveAction('idle'), 1700);
    onPet?.();
  };

  const ink = '#5E3A26';
  const isSploot = mood === 'sleepy' && effectiveAction === 'idle';
  const isOnsen = mood === 'cozy-home' && effectiveAction !== 'eating' && effectiveAction !== 'yawning';
  const isBlanket = mood === 'cold' && effectiveAction !== 'eating' && effectiveAction !== 'yawning';
  const isPhone = mood === 'hot' && effectiveAction === 'idle';
  const isRain = mood === 'rainy' && effectiveAction !== 'eating' && effectiveAction !== 'yawning';
  const isStorm = mood === 'storm' && effectiveAction !== 'eating' && effectiveAction !== 'yawning';
  const wideYawn = yawnPhase === 1;

  return (
    <div
      className={`capy-wrap ${interactive ? 'capy-wrap--interactive' : ''} ${
        isHappy ? 'capy-wrap--jump' : ''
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
      title={interactive ? '點一下跟巴拉互動 🍊' : undefined}
    >
      {/* Floating heart / leaf / sparkle burst */}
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

      <svg
        viewBox="0 0 260 260"
        width={size}
        height={size}
        className="capy-rig-svg"
        aria-hidden="true"
      >
        <defs>
          {/* Exact warm sandy-caramel watercolor fur gradient from reference */}
          <linearGradient id={`${uid}-fur`} x1="15%" y1="0%" x2="88%" y2="100%">
            <stop offset="0%" stopColor="#E6BE91" />
            <stop offset="56%" stopColor="#DAB081" />
            <stop offset="100%" stopColor="#C99667" />
          </linearGradient>
          <radialGradient id={`${uid}-belly`} cx="48%" cy="50%" r="54%">
            <stop offset="0%" stopColor="#F8E8CB" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#F2DCB8" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#E1B789" stopOpacity="0" />
          </radialGradient>
          {/* Soft airbrushed snout patch (NO hard outline!) */}
          <radialGradient id={`${uid}-snout`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#A67652" stopOpacity="0.86" />
            <stop offset="62%" stopColor="#BF8D64" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#DEB485" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${uid}-paw`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#CFA073" />
            <stop offset="100%" stopColor="#9C6E4B" />
          </linearGradient>
          <radialGradient id={`${uid}-blush`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F08B7D" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#F08B7D" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-yuzu`} cx="36%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FFD36B" />
            <stop offset="55%" stopColor="#FFA235" />
            <stop offset="100%" stopColor="#EB7F1D" />
          </radialGradient>
          <linearGradient id={`${uid}-blanket`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFF6D8" />
            <stop offset="65%" stopColor="#FBE9B7" />
            <stop offset="100%" stopColor="#F0D492" />
          </linearGradient>
          <linearGradient id={`${uid}-tub`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#D7A170" />
            <stop offset="100%" stopColor="#B57B4B" />
          </linearGradient>
          <linearGradient id={`${uid}-umb`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D4EEFF" stopOpacity="0.94" />
            <stop offset="100%" stopColor="#8CC7F2" stopOpacity="0.86" />
          </linearGradient>
          <linearGradient id={`${uid}-raincoat`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFF0A8" />
            <stop offset="100%" stopColor="#F6D574" />
          </linearGradient>
        </defs>

        {/* ============================================================
            MODE 1: ARTICULATED SPLOOT NAP POSE (Image 2 Top-Left)
            ============================================================ */}
        {isSploot ? (
          <g>
            {/* Soft warm ground shadow */}
            <ellipse cx="132" cy="204" rx="94" ry="16" fill="#E4C19B" opacity="0.58" />

            {/* Floating animated zZZ */}
            <g className="rig-zzz-group" fill="#9E7B63" fontWeight="700" fontFamily="inherit">
              <text x="152" y="102" fontSize="16" className="rig-z1">z</text>
              <text x="169" y="88" fontSize="20" className="rig-z2">Z</text>
              <text x="190" y="72" fontSize="24" className="rig-z3">Z</text>
            </g>

            {/* Sploot breathing body */}
            <g className="rig-sploot-body">
              {/* Back stretched little foot wiggling in dream */}
              <g className="rig-foot-r">
                <path
                  d="M202 184 C216 184, 224 192, 218 198 C210 202, 196 198, 190 194 Z"
                  fill={`url(#${uid}-paw)`}
                  stroke={ink}
                  strokeWidth="3.4"
                  strokeLinejoin="round"
                />
              </g>

              {/* Flat round loaf sleeping body */}
              <path
                d="M42 178 C36 150, 56 126, 90 124 C112 122, 134 118, 166 120 C198 122, 216 146, 212 178 C210 194, 190 198, 132 198 C72 198, 46 194, 42 178 Z"
                fill={`url(#${uid}-fur)`}
                stroke={ink}
                strokeWidth="3.8"
                strokeLinejoin="round"
              />

              {/* Tiny fur detail lines */}
              <path d="M168 140 L172 145 M176 142 L179 147" stroke="#B68358" strokeWidth="2.2" strokeLinecap="round" />

              {/* Ears (gentle dream twitch!) */}
              <g className="rig-ear-l">
                <ellipse cx="64" cy="128" rx="9" ry="11" transform="rotate(-24 64 128)" fill="#BA885E" stroke={ink} strokeWidth="3.4" />
              </g>
              <g className="rig-ear-r">
                <ellipse cx="122" cy="128" rx="10" ry="12" transform="rotate(20 122 128)" fill="#BA885E" stroke={ink} strokeWidth="3.4" />
                <path d="M120 125 C124 126, 124 132, 120 133" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
              </g>

              {/* Soft airbrushed snout */}
              <ellipse cx="74" cy="172" rx="26" ry="20" fill={`url(#${uid}-snout)`} />
              <ellipse cx="66" cy="166" rx="3.4" ry="2.2" transform="rotate(-15 66 166)" fill={ink} />
              <ellipse cx="81" cy="166" rx="3.4" ry="2.2" transform="rotate(15 81 166)" fill={ink} />
              <path d="M73.5 170 L73.5 180 M66 183 Q73.5 179 81 183" fill="none" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />

              {/* Sleeping peaceful curved eyes */}
              <path d="M52 156 Q59 161 66 156" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M98 158 Q106 163 114 158" fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />

              {/* Rosy blush cheeks */}
              <ellipse cx="48" cy="168" rx="10" ry="6" fill={`url(#${uid}-blush)`} />
              <ellipse cx="114" cy="171" rx="12" ry="7" fill={`url(#${uid}-blush)`} />
              <path d="M108 173 L111 169 M113 174 L116 170 M118 173 L121 169" stroke="#DC7B6D" strokeWidth="1.8" strokeLinecap="round" />

              {/* Front stretched paw */}
              <path
                d="M116 196 C128 190, 144 190, 150 198 C142 204, 122 204, 114 200 Z"
                fill={`url(#${uid}-paw)`}
                stroke={ink}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
              <path
                d="M34 194 C44 188, 56 188, 60 196 C52 201, 40 201, 34 197 Z"
                fill={`url(#${uid}-paw)`}
                stroke={ink}
                strokeWidth="3.4"
                strokeLinejoin="round"
              />

              {/* Balanced Tangerine rising & falling with breathing */}
              <g className="rig-yuzu-sploot">
                <ellipse cx="92" cy="110" rx="22" ry="18" fill={`url(#${uid}-yuzu)`} stroke={ink} strokeWidth="3.4" />
                <ellipse cx="84" cy="104" rx="6" ry="3.2" transform="rotate(-20 84 104)" fill="#FFE4A0" opacity="0.88" />
                <circle cx="98" cy="116" r="1.4" fill="#D96E18" opacity="0.7" />
                <circle cx="104" cy="111" r="1.2" fill="#D96E18" opacity="0.7" />
                <path d="M92 92 C95 82, 108 80, 115 86 C108 93, 98 94, 92 92 Z" fill="#7EB265" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" />
                <line x1="92" y1="93" x2="90" y2="85" stroke={ink} strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>
          </g>
        ) : (
          /* ============================================================
             MODE 2: FULL ARTICULATED 3/4 SEATED CAPYBARA RIG
             (Exact Image 1 & Image 2 Silhouette + Real Moving Limbs/Face!)
             ============================================================ */
          <g>
            {/* Warm ground shadow */}
            <ellipse cx="132" cy="226" rx="76" ry="15" fill="#E4C19B" opacity="0.58" />

            {/* Soft cream pillow behind back when checking phone (Hot mode) */}
            {isPhone && (
              <g className="rig-pillow">
                <path
                  d="M42 146 C36 138, 66 128, 92 132 L106 206 C80 218, 52 214, 48 202 C44 190, 48 158, 42 146 Z"
                  fill="#FFF2CE"
                  stroke={ink}
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                />
                <path d="M52 152 Q66 172 62 198" fill="none" stroke="#E2C792" strokeWidth="2.6" strokeLinecap="round" />
              </g>
            )}

            {/* Wooden Hot-Spring Tub Back Rim & Animated Rising Steam */}
            {isOnsen && (
              <g>
                <g className="rig-steam-1">
                  <path d="M62 128 Q54 110 64 92 Q72 78 64 64" fill="none" stroke="#D8C2AE" strokeWidth="3.4" strokeLinecap="round" />
                </g>
                <g className="rig-steam-2">
                  <path d="M204 124 Q212 106 202 88 Q194 74 202 60" fill="none" stroke="#D8C2AE" strokeWidth="3.4" strokeLinecap="round" />
                </g>
                <ellipse cx="130" cy="156" rx="86" ry="22" fill="#D5E4DF" stroke={ink} strokeWidth="3.5" />
                <ellipse cx="130" cy="158" rx="76" ry="15" fill="#E9F2EE" className="rig-water-ripple" />
              </g>
            )}

            {/* Animated Falling Raindrops behind/around Umbrella (Rainy) */}
            {isRain && (
              <g>
                <path d="M52 122 Q48 130 52 134 Q56 130 52 122 Z" fill="#A6D5FA" stroke={ink} strokeWidth="2.2" className="rig-drop-1" />
                <path d="M214 134 Q210 142 214 146 Q218 142 214 134 Z" fill="#A6D5FA" stroke={ink} strokeWidth="2.2" className="rig-drop-2" />
                <path d="M66 158 Q63 164 66 167 Q69 164 66 158 Z" fill="#A6D5FA" stroke={ink} strokeWidth="2" className="rig-drop-3" />
              </g>
            )}

            {/* Storm Animated Doodle Lightning Bolts */}
            {isStorm && (
              <g>
                <path d="M56 132 L46 148 L56 148 L48 164" fill="#FFE27A" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" className="rig-bolt-1" />
                <path d="M210 92 L200 108 L210 108 L202 124" fill="#FFE27A" stroke={ink} strokeWidth="2.8" strokeLinejoin="round" className="rig-bolt-2" />
              </g>
            )}

            {/* Ambient Hand-drawn Star, Bubbles & zZZ (Chill / Sunny) */}
            {mood === 'sunny' && !isEating && !isYawning && (
              <g>
                <path
                  d="M54 102 L58 110 L67 111 L60 117 L62 126 L54 121 L46 126 L48 117 L41 111 L50 110 Z"
                  fill="#FFE68C"
                  stroke="#B8874A"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  className="rig-twinkle"
                />
                <circle cx="212" cy="122" r="9" fill="#FFF5DA" stroke="#C8A074" strokeWidth="2.2" className="rig-bubble-1" />
                <circle cx="198" cy="136" r="4.5" fill="#FFF5DA" stroke="#C8A074" strokeWidth="2" className="rig-bubble-2" />
                <g fill="#9E7B63" fontWeight="700" className="rig-zzz-group">
                  <text x="178" y="84" fontSize="14" className="rig-z1">z</text>
                  <text x="192" y="74" fontSize="18" className="rig-z2">Z</text>
                  <text x="208" y="64" fontSize="21" className="rig-z3">Z</text>
                </g>
              </g>
            )}

            {/* ===== MAIN ARTICULATED SEATED BODY ===== */}
            <g className={isOnsen ? 'rig-onsen-bob' : wideYawn ? 'rig-yawn-stretch' : 'rig-body-breathe'}>
              {/* Left Back Foot (Articulated! Actually kicks & wiggles!) */}
              {!isOnsen && !isBlanket && (
                <g className="rig-foot-l">
                  <path
                    d="M78 194 C64 196, 52 204, 54 214 C56 222, 74 224, 92 216 Z"
                    fill={`url(#${uid}-paw)`}
                    stroke={ink}
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                  {/* Cute 3 toes */}
                  <path d="M58 205 L66 209 M56 211 L65 213" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
                </g>
              )}

              {/* Left Articulated Arm (Raises HIGH for yawning, waves, or rests on tummy!) */}
              {!isOnsen && !isBlanket && (
                <g
                  className={`rig-arm-l ${
                    wideYawn
                      ? 'rig-arm-l--yawn'
                      : isWaving
                        ? 'rig-arm-l--wave'
                        : isEating
                          ? 'rig-arm-l--pat'
                          : 'rig-arm-l--idle'
                  }`}
                >
                  <path
                    d="M88 150 C70 156, 66 176, 82 184 C94 190, 106 184, 106 174 C106 166, 98 162, 96 154"
                    fill={`url(#${uid}-paw)`}
                    stroke={ink}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Little cute finger notches */}
                  <path d="M98 182 L94 176 M103 178 L98 173" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
                </g>
              )}

              {/* Chubby 3/4 Seated Pear Body Silhouette (Exact Image 1 Shape!) */}
              <path
                d={
                  isOnsen
                    ? 'M82 158 C78 134, 80 96, 106 84 C126 74, 156 76, 172 90 C186 104, 190 132, 190 158 Z'
                    : 'M86 144 C70 128, 72 90, 102 76 C124 66, 156 68, 172 84 C188 100, 194 130, 200 158 C208 190, 198 222, 152 228 C108 232, 74 216, 74 184 C74 166, 80 154, 86 144 Z'
                }
                fill={`url(#${uid}-fur)`}
                stroke={ink}
                strokeWidth="3.8"
                strokeLinejoin="round"
              />

              {/* Soft Cream Belly + Tiny Sketchy Fur Tufts */}
              {!isOnsen && (
                <g>
                  <ellipse cx="118" cy="192" rx="44" ry="30" fill={`url(#${uid}-belly)`} />
                  <path d="M104 164 L102 169 M110 163 L108 168 M116 164 L114 169" stroke="#B68358" strokeWidth="2" strokeLinecap="round" />
                  <path d="M180 184 L177 190 M186 188 L183 194 M174 152 L171 157" stroke="#B68358" strokeWidth="2" strokeLinecap="round" />
                </g>
              )}

              {/* Storm Cozy Butter-Yellow Raincoat + Hood */}
              {isStorm && (
                <g>
                  <path
                    d="M78 138 C68 100, 82 68, 128 66 C174 64, 196 94, 196 142 C188 132, 180 112, 174 100 C158 84, 104 82, 88 104 C82 114, 82 128, 78 138 Z"
                    fill={`url(#${uid}-raincoat)`}
                    stroke={ink}
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M78 148 Q130 168 196 150 L204 206 C182 224, 92 226, 70 202 Z"
                    fill={`url(#${uid}-raincoat)`}
                    stroke={ink}
                    strokeWidth="3.6"
                    strokeLinejoin="round"
                  />
                  <path d="M126 164 L126 218" stroke={ink} strokeWidth="2.8" strokeLinecap="round" />
                  <circle cx="116" cy="178" r="4" fill="#E6B24C" stroke={ink} strokeWidth="2.2" />
                  <circle cx="116" cy="196" r="4" fill="#E6B24C" stroke={ink} strokeWidth="2.2" />
                </g>
              )}

              {/* Cold Cozy Butter-Cream Wrapped Blanket (Image 2 Bottom-Middle!) */}
              {isBlanket && (
                <g className="rig-blanket-snuggle">
                  <path
                    d="M84 82 C108 66, 158 66, 178 84 C198 112, 212 162, 210 204 C208 224, 168 232, 130 232 C92 232, 54 222, 52 202 C50 162, 66 112, 84 82 Z"
                    fill={`url(#${uid}-blanket)`}
                    stroke={ink}
                    strokeWidth="3.8"
                    strokeLinejoin="round"
                  />
                  {/* Blanket wrapped folds */}
                  <path
                    d="M72 152 Q132 182 188 152 M66 206 Q124 186 154 226 M192 204 Q146 184 114 228"
                    fill="none"
                    stroke={ink}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Face opening peek-through */}
                  <ellipse cx="130" cy="124" rx="44" ry="38" fill={`url(#${uid}-fur)`} stroke={ink} strokeWidth="3.4" />
                  <path d="M62 110 L65 117 L72 120 L65 123 L62 130 L59 123 L52 120 L59 117 Z" fill="#FFE68C" stroke="#B8874A" strokeWidth="2" className="rig-twinkle" />
                  <path d="M198 92 L201 99 L208 102 L201 105 L198 112 L195 105 L188 102 L195 99 Z" fill="#FFE68C" stroke="#B8874A" strokeWidth="2" className="rig-twinkle" />
                </g>
              )}

              {/* ===== ARTICULATED HEAD / FACE LAYER ===== */}
              <g className={isEating ? 'rig-head-chew' : wideYawn ? 'rig-head-yawn' : 'rig-head-tilt'}>
                {/* Ears (independently twitching!) */}
                <g className="rig-ear-l">
                  <ellipse
                    cx={isBlanket ? 94 : 96}
                    cy="78"
                    rx="11"
                    ry="13"
                    transform={`rotate(-22 ${isBlanket ? 94 : 96} 78)`}
                    fill="#B8845B"
                    stroke={ink}
                    strokeWidth="3.4"
                  />
                </g>
                <g className="rig-ear-r">
                  <ellipse
                    cx={isBlanket ? 166 : 172}
                    cy="84"
                    rx="12"
                    ry="14"
                    transform={`rotate(24 ${isBlanket ? 166 : 172} 84)`}
                    fill="#B8845B"
                    stroke={ink}
                    strokeWidth="3.4"
                  />
                  <path
                    d={`M${isBlanket ? 164 : 170} 80 C${isBlanket ? 169 : 175} 82, ${isBlanket ? 169 : 175} 89, ${isBlanket ? 163 : 169} 90`}
                    fill="none"
                    stroke={ink}
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                </g>

                {/* Soft Airbrushed Snout (Exact Image 1 & 2 look — zero ugly snout box!) */}
                <ellipse
                  cx={isBlanket ? 130 : 112}
                  cy={isBlanket ? 134 : 124}
                  rx="24"
                  ry="20"
                  fill={`url(#${uid}-snout)`}
                />

                {/* Cute tilted bean nostrils */}
                <ellipse
                  cx={(isBlanket ? 130 : 112) - 8}
                  cy={(isBlanket ? 134 : 124) - 6}
                  rx="3.4"
                  ry="2.2"
                  transform={`rotate(-18 ${(isBlanket ? 130 : 112) - 8} ${(isBlanket ? 134 : 124) - 6})`}
                  fill={ink}
                />
                <ellipse
                  cx={(isBlanket ? 130 : 112) + 8}
                  cy={(isBlanket ? 134 : 124) - 6}
                  rx="3.4"
                  ry="2.2"
                  transform={`rotate(18 ${(isBlanket ? 130 : 112) + 8} ${(isBlanket ? 134 : 124) - 6})`}
                  fill={ink}
                />

                {/* ===== LIVE ANIMATED MOUTH ===== */}
                {wideYawn ? (
                  /* Real Wide-Open Yawning Mouth (Image 2 Bottom-Right!) */
                  <g className="rig-yawn-mouth">
                    <ellipse
                      cx={isBlanket ? 130 : 112}
                      cy={(isBlanket ? 134 : 124) + 12}
                      rx="11"
                      ry="14"
                      fill="#9B4D46"
                      stroke={ink}
                      strokeWidth="3"
                    />
                    <ellipse
                      cx={isBlanket ? 130 : 112}
                      cy={(isBlanket ? 134 : 124) + 18}
                      rx="7"
                      ry="6"
                      fill="#F08B82"
                    />
                  </g>
                ) : isEating ? (
                  /* Real Active Chewing Mouth (alternates open/closed every 230ms!) */
                  chewOpen ? (
                    <g>
                      <path
                        d={`M${(isBlanket ? 130 : 112) - 9} ${(isBlanket ? 134 : 124) + 4} Q${isBlanket ? 130 : 112} ${(isBlanket ? 134 : 124) + 15} ${(isBlanket ? 130 : 112) + 9} ${(isBlanket ? 134 : 124) + 4}`}
                        fill="#DF7B72"
                        stroke={ink}
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </g>
                  ) : (
                    <path
                      d={`M${(isBlanket ? 130 : 112) - 10} ${(isBlanket ? 134 : 124) + 7} Q${(isBlanket ? 130 : 112) - 5} ${(isBlanket ? 134 : 124) + 13} ${isBlanket ? 130 : 112} ${(isBlanket ? 134 : 124) + 8} Q${(isBlanket ? 130 : 112) + 5} ${(isBlanket ? 134 : 124) + 13} ${(isBlanket ? 130 : 112) + 10} ${(isBlanket ? 134 : 124) + 7}`}
                      fill="none"
                      stroke={ink}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  )
                ) : isHappy ? (
                  <path
                    d={`M${(isBlanket ? 130 : 112) - 9} ${(isBlanket ? 134 : 124) + 6} Q${isBlanket ? 130 : 112} ${(isBlanket ? 134 : 124) + 14} ${(isBlanket ? 130 : 112) + 9} ${(isBlanket ? 134 : 124) + 6}`}
                    fill="none"
                    stroke={ink}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                ) : (
                  /* Classic Zen Capybara I + curved mouth */
                  <path
                    d={`M${isBlanket ? 130 : 112} ${(isBlanket ? 134 : 124) - 1} L${isBlanket ? 130 : 112} ${(isBlanket ? 134 : 124) + 8} M${(isBlanket ? 130 : 112) - 8} ${(isBlanket ? 134 : 124) + 11} Q${isBlanket ? 130 : 112} ${(isBlanket ? 134 : 124) + 6} ${(isBlanket ? 130 : 112) + 8} ${(isBlanket ? 134 : 124) + 11}`}
                    fill="none"
                    stroke={ink}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                )}

                {/* ===== LIVE ANIMATED EYES (Exact Image 1 Zen Half-Lids + Real Expressions!) ===== */}
                {(() => {
                  const lx = isBlanket ? 105 : 90;
                  const rx = isBlanket ? 155 : 142;
                  const ly = isBlanket ? 118 : 107;
                  const ry = isBlanket ? 118 : 110;

                  if (wideYawn) {
                    /* Squeezed yawning eyes + glistening teardrop (Image 2 Bottom-Right!) */
                    return (
                      <g>
                        <path d={`M${lx - 7} ${ly + 2} Q${lx} ${ly - 4} ${lx + 7} ${ly + 2}`} fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
                        <path d={`M${rx + 7} ${ry - 4} L${rx - 5} ${ry + 1} L${rx + 7} ${ry + 5}`} fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                        {/* Tiny sparkling blue teardrop */}
                        <path
                          d={`M${rx + 7} ${ry + 4} Q${rx + 18} ${ry + 6} ${rx + 16} ${ry + 13} Q${rx + 10} ${ry + 14} ${rx + 7} ${ry + 4} Z`}
                          fill="#BCE6FA"
                          stroke="#6BAAD6"
                          strokeWidth="1.8"
                          className="rig-tear"
                        />
                      </g>
                    );
                  }
                  if (isHappy) {
                    /* Joyful upturned happy eyes */
                    return (
                      <g>
                        <path d={`M${lx - 7} ${ly + 2} Q${lx} ${ly - 6} ${lx + 7} ${ly + 2}`} fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
                        <path d={`M${rx - 7} ${ry + 2} Q${rx} ${ry - 6} ${rx + 7} ${ry + 2}`} fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
                      </g>
                    );
                  }
                  if (blinking || isOnsen) {
                    /* Peaceful closed curved eyes (natural blink & hot-spring bliss!) */
                    return (
                      <g>
                        <path d={`M${lx - 7} ${ly} Q${lx} ${ly + 5} ${lx + 7} ${ly}`} fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
                        <path d={`M${rx - 7} ${ry} Q${rx} ${ry + 5} ${rx + 7} ${ry}`} fill="none" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
                      </g>
                    );
                  }
                  if (isStorm) {
                    /* Cute cozy wide glossy eyes inside raincoat */
                    return (
                      <g>
                        <circle cx={lx} cy={ly} r="5.5" fill={ink} />
                        <circle cx={lx - 1.8} cy={ly - 2} r="2" fill="#FFFFFF" />
                        <circle cx={rx} cy={ry} r="5.5" fill={ink} />
                        <circle cx={rx - 1.8} cy={ry - 2} r="2" fill="#FFFFFF" />
                      </g>
                    );
                  }
                  /* Iconic Chill Half-Lidded Zen Capybara Eyes (Exact Image 1!) */
                  return (
                    <g>
                      <path
                        d={`M${lx - 7} ${ly - 1} L${lx + 7} ${ly - 1} C${lx + 6} ${ly + 6}, ${lx - 6} ${ly + 6}, ${lx - 7} ${ly - 1} Z`}
                        fill={ink}
                      />
                      <path
                        d={`M${rx - 7} ${ry - 1} L${rx + 7} ${ry - 1} C${rx + 6} ${ry + 6}, ${rx - 6} ${ry + 6}, ${rx - 7} ${ry - 1} Z`}
                        fill={ink}
                      />
                    </g>
                  );
                })()}

                {/* Rosy Peach Watercolor Blush + 3 Slant Ticks (///) */}
                <g>
                  <ellipse cx={isBlanket ? 95 : 80} cy={isBlanket ? 131 : 120} rx="12" ry="7" fill={`url(#${uid}-blush)`} />
                  <path
                    d={`M${(isBlanket ? 95 : 80) - 5} ${(isBlanket ? 131 : 120) + 2} L${(isBlanket ? 95 : 80) - 3} ${(isBlanket ? 131 : 120) - 2} M${isBlanket ? 95 : 80} ${(isBlanket ? 131 : 120) + 2} L${(isBlanket ? 95 : 80) + 2} ${(isBlanket ? 131 : 120) - 2} M${(isBlanket ? 95 : 80) + 5} ${(isBlanket ? 131 : 120) + 2} L${(isBlanket ? 95 : 80) + 7} ${(isBlanket ? 131 : 120) - 2}`}
                    stroke="#DE7B6E"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <ellipse cx={isBlanket ? 165 : 154} cy={isBlanket ? 131 : 123} rx="13" ry="7.5" fill={`url(#${uid}-blush)`} />
                  <path
                    d={`M${(isBlanket ? 165 : 154) - 5} ${(isBlanket ? 131 : 123) + 2} L${(isBlanket ? 165 : 154) - 3} ${(isBlanket ? 131 : 123) - 2} M${isBlanket ? 165 : 154} ${(isBlanket ? 131 : 123) + 2} L${(isBlanket ? 165 : 154) + 2} ${(isBlanket ? 131 : 123) - 2} M${(isBlanket ? 165 : 154) + 5} ${(isBlanket ? 131 : 123) + 2} L${(isBlanket ? 165 : 154) + 7} ${(isBlanket ? 131 : 123) - 2}`}
                    stroke="#DE7B6E"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </g>

                {/* Signature Balancing Speckled Tangerine on Head */}
                <g className={wideYawn || isHappy ? 'rig-yuzu-wobble' : 'rig-yuzu-balance'}>
                  <ellipse cx="132" cy="56" rx="22" ry="18" fill={`url(#${uid}-yuzu)`} stroke={ink} strokeWidth="3.4" />
                  <ellipse cx="123" cy="50" rx="6.5" ry="3.2" transform="rotate(-22 123 50)" fill="#FFE5A3" opacity="0.88" />
                  <circle cx="140" cy="62" r="1.4" fill="#D96E18" opacity="0.72" />
                  <circle cx="145" cy="56" r="1.2" fill="#D96E18" opacity="0.72" />
                  <circle cx="122" cy="64" r="1.2" fill="#D96E18" opacity="0.65" />
                  <path
                    d="M132 38 C135 28, 148 26, 156 32 C148 39, 138 40, 132 38 Z"
                    fill="#7EB265"
                    stroke={ink}
                    strokeWidth="2.8"
                    strokeLinejoin="round"
                  />
                  <line x1="132" y1="40" x2="130" y2="31" stroke={ink} strokeWidth="3" strokeLinecap="round" />
                </g>
              </g>

              {/* ===== RIGHT ARTICULATED ARM + INTERACTIVE PROPS ===== */}
              {!isOnsen && !isBlanket && (
                <g
                  className={`rig-arm-r ${
                    wideYawn
                      ? 'rig-arm-r--yawn'
                      : isEating
                        ? 'rig-arm-r--eat'
                        : isPhone
                          ? 'rig-arm-r--phone'
                          : isWaving
                            ? 'rig-arm-r--wave'
                            : 'rig-arm-r--idle'
                  }`}
                >
                  {/* Green crispy leaf lifted to mouth when eating! */}
                  {isEating && (
                    <g>
                      <path
                        d="M138 158 C126 146, 122 132, 132 126 C140 124, 148 134, 148 148 Z"
                        fill="#78B862"
                        stroke={ink}
                        strokeWidth="2.8"
                        strokeLinejoin="round"
                      />
                      <path d="M140 156 L134 134" stroke={ink} strokeWidth="2" strokeLinecap="round" />
                      {/* Falling animated leaf crumbs */}
                      <circle cx="122" cy="150" r="2.8" fill="#78B862" stroke={ink} strokeWidth="1.4" className="rig-crumb-1" />
                      <circle cx="132" cy="162" r="2.2" fill="#78B862" stroke={ink} strokeWidth="1.4" className="rig-crumb-2" />
                    </g>
                  )}

                  {/* Glowing smartphone held when checking weather/hot! */}
                  {isPhone && (
                    <g>
                      <rect
                        x="130"
                        y="138"
                        width="24"
                        height="38"
                        rx="6"
                        transform="rotate(14 142 157)"
                        fill="#EAECEE"
                        stroke={ink}
                        strokeWidth="3"
                      />
                      <circle cx="144" cy="147" r="2.4" fill="#9AA4B2" />
                      {/* Blinking notification screen rays */}
                      <g className="rig-phone-rays" stroke="#E5A238" strokeWidth="2.6" strokeLinecap="round">
                        <line x1="164" y1="138" x2="171" y2="133" />
                        <line x1="166" y1="149" x2="174" y2="148" />
                      </g>
                    </g>
                  )}

                  {/* Pastel Blue Glass Umbrella held when rainy! */}
                  {isRain && (
                    <g className="rig-umbrella">
                      <line x1="158" y1="54" x2="136" y2="176" stroke="#C5905E" strokeWidth="4.6" strokeLinecap="round" />
                      <line x1="158" y1="54" x2="136" y2="176" stroke={ink} strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
                      <path d="M136 176 Q130 186 121 182" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
                      <path
                        d="M72 68 C94 24, 206 34, 224 94 Q202 82 182 88 Q162 74 142 80 Q122 68 102 74 Q88 64 72 68 Z"
                        fill={`url(#${uid}-umb)`}
                        stroke={ink}
                        strokeWidth="3.5"
                        strokeLinejoin="round"
                      />
                      <path d="M158 46 Q138 62 122 72 M158 46 Q168 64 182 84" fill="none" stroke="#6BAAD6" strokeWidth="2.2" />
                    </g>
                  )}

                  {/* Right Chubby Paw */}
                  <path
                    d="M154 156 C142 162, 128 168, 126 178 C124 186, 138 190, 152 184 C162 180, 168 174, 174 166"
                    fill={`url(#${uid}-paw)`}
                    stroke={ink}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path d="M132 184 L137 178 M128 179 L134 174" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
                </g>
              )}

              {/* Right Back Foot (Articulated! Alternates cute kick with left foot!) */}
              {!isOnsen && !isBlanket && (
                <g className="rig-foot-r">
                  <path
                    d="M148 214 C140 202, 126 202, 124 214 C122 226, 138 234, 152 226 C158 222, 154 218, 148 214 Z"
                    fill={`url(#${uid}-paw)`}
                    stroke={ink}
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                  />
                  <path d="M128 208 L131 215 M135 206 L136 214" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
                </g>
              )}
            </g>

            {/* Wooden Hot-Spring Tub Front Barrel (Cozy-Home) */}
            {isOnsen && (
              <g>
                <path
                  d="M44 156 C44 176, 216 176, 216 156 L206 214 C202 230, 58 230, 54 214 Z"
                  fill={`url(#${uid}-tub)`}
                  stroke={ink}
                  strokeWidth="3.8"
                  strokeLinejoin="round"
                />
                {/* Stave lines */}
                <path
                  d="M72 167 L76 220 M102 172 L104 226 M130 174 L130 227 M158 172 L156 226 M188 167 L184 220"
                  stroke={ink}
                  strokeWidth="2.4"
                  opacity="0.6"
                />
                {/* Two horizontal wooden bands */}
                <path d="M47 178 Q130 194 213 178" fill="none" stroke="#8C5932" strokeWidth="6" />
                <path d="M51 200 Q130 216 209 200" fill="none" stroke="#8C5932" strokeWidth="6" />
                <path d="M47 178 Q130 194 213 178" fill="none" stroke={ink} strokeWidth="2" />
                <path d="M51 200 Q130 216 209 200" fill="none" stroke={ink} strokeWidth="2" />
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};
