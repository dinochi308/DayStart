import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AggregatedWeather, CapybaraMood } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';
import { CapyAction, CapybaraMascot } from './CapybaraMascot';

interface CapybaraPetProps {
  enabled: boolean;
  mascotName: string;
  weather: AggregatedWeather | null;
  isOffWork: boolean;
  hasTomorrowFestival: boolean;
}

type PetState = 'walk' | 'rest' | 'grabbed' | 'falling' | 'landed';

interface DustPuff {
  id: number;
  x: number;
  y: number;
  dir: number;
}

const GRAB_LINES = [
  '哇啊啊～抓太高啦！',
  '頭上的橘子要滾下來了 🍊',
  '欸欸欸～輕輕放我下來嘛！',
  '懸空腳腳踩不到地啦～',
];

const LAND_LINES = [
  '噗通！還好肚子夠軟 🍊',
  '翻肚肚安全著陸～',
  '呼～滾了一圈剛剛好 ✨',
];

const PET_LINES = [
  '摸摸頭好舒服 💛',
  '今天慢慢來就好 🍊',
  '我在幫你注意氣溫變化喔 ✨',
  '不急不急，像水豚一樣穩穩的～',
];

/**
 * Picks chill resting animations strictly matching the current temperature, weather, AQI, and day-off state!
 */
function pickWeatherMatchedRestMood(
  weather: AggregatedWeather | null,
  isOffWork: boolean,
  hasTomorrowFestival: boolean
): CapybaraMood {
  const hour = new Date().getHours();
  if (!weather) return 'sunny';

  const temp = weather.current.temp;
  const { group } = weatherCodeToZh(weather.current.weatherCode);
  const wind = weather.current.windSpeed;
  const aqi = weather.current.aqi ?? 40;

  const pool: CapybaraMood[] = [];

  // 1. Severe / dominant atmospheric cues first
  if (group === 'storm') {
    pool.push('storm', 'storm', 'blanket', 'cozy-home', 'sleepy');
  } else if (group === 'rain' || group === 'drizzle') {
    pool.push('rainy', 'rainy', 'cafe', 'blanket', 'cozy-home', 'commute');
  } else if (aqi >= 101) {
    pool.push('air-quality', 'air-quality', 'cafe', 'phone', 'sleepy');
  } else if (wind >= 20 || weather.today.maxWindSpeed >= 24) {
    pool.push('windy', 'windy', 'puffer', 'autumn', 'cafe');
  }

  // 2. Temperature-strict matching (no summer poses in winter, no heavy coats in summer!)
  if (temp <= 15.5) {
    pool.push('puffer', 'puffer', 'cold', 'cold', 'blanket', 'cozy-home', 'sleepy');
  } else if (temp <= 20.5) {
    pool.push('autumn', 'autumn', 'puffer', 'cafe', 'blanket', 'cozy-home', 'eating');
  } else if (temp >= 29.5) {
    pool.push('hot', 'hot', 'summer-float', 'holiday-outing', 'phone', 'sleepy');
  } else {
    // Pleasant 21–29°C
    pool.push('sunny', 'cafe', 'rainbow', 'holiday-outing', 'eating', 'phone', 'roll');
  }

  // 3. Time-of-day & holiday touches
  if (hour >= 22 || hour < 6) {
    pool.push('sleepy', 'sleepy', 'blanket');
  } else if (hour >= 6 && hour <= 9) {
    pool.push('yawn', 'cafe');
  }

  if (isOffWork) {
    pool.push('bed-holiday', 'cozy-home', 'cafe');
  }
  if (hasTomorrowFestival) {
    pool.push('party');
  }

  return pool[Math.floor(Math.random() * pool.length)] ?? 'sunny';
}

const MOBILE_SIZE = 86;
const DESKTOP_SIZE = 98;
const EDGE = 12;

// Normalized bottom of the opaque artwork. Walking and most poses share the same baseline.
const poseBaseline: Partial<Record<CapybaraMood, number>> = {
  hot: .683, sleepy: .738, 'summer-float': .836, 'air-quality': .881, thermo: .881,
  'bed-holiday': .89, commute: .895, 'cozy-home': .895, puffer: .898,
  windy: .919, 'holiday-outing': .929, phone: .94,
};

export const CapybaraPet: React.FC<CapybaraPetProps> = ({
  enabled,
  mascotName,
  weather,
  isOffWork,
  hasTomorrowFestival,
}) => {
  const [petSize, setPetSize] = useState(() => window.innerWidth < 768 ? MOBILE_SIZE : DESKTOP_SIZE);
  const bounds = useRef({ left: EDGE, right: window.innerWidth - petSize - EDGE, floor: window.innerHeight - petSize - EDGE });
  const getFloorY = () => bounds.current.floor;

  const petRef = useRef<HTMLDivElement>(null);
  const speechRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);

  // Start calmly resting in a weather-appropriate pose (chill low-energy capybara!)
  const [petState, setPetState] = useState<PetState>('rest');
  const [restMood, setRestMood] = useState<CapybaraMood>(() =>
    pickWeatherMatchedRestMood(weather, isOffWork, hasTomorrowFestival)
  );
  const [speech, setSpeech] = useState<string | null>(null);
  const [dusts, setDusts] = useState<DustPuff[]>([]);
  const [tapNonce, setTapNonce] = useState(0);

  const weatherRef = useRef({ weather, isOffWork, hasTomorrowFestival });
  weatherRef.current = { weather, isOffWork, hasTomorrowFestival };

  // Refresh resting mood once real weather loads
  useEffect(() => {
    if (!weather) return;
    setRestMood(pickWeatherMatchedRestMood(weather, isOffWork, hasTomorrowFestival));
  }, [weather?.fetchedAt, isOffWork, hasTomorrowFestival]);

  const physRef = useRef({
    x: Math.max(24, window.innerWidth * 0.74),
    y: getFloorY(),
    vx: 0,
    vy: 0,
    facing: -1 as -1 | 1,
    swingDeg: 0,
    swingVel: 0,
    squashX: 1,
    squashY: 1,
    state: 'rest' as PetState,
    stateEndAt: performance.now() + 7500,
    lastStepDustAt: 0,
  });

  const paintPosition = useCallback(() => {
    const element = petRef.current;
    if (!element) return;
    const { x, y, state, facing, swingDeg, squashX, squashY } = physRef.current;
    const direction = state === 'walk' ? facing : 1;
    element.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${swingDeg}deg) scale(${squashX * direction}, ${squashY})`;

    const bubble = speechRef.current;
    if (bubble) {
      const center = x + petSize / 2;
      const clampedCenter = Math.min(window.innerWidth - 110, Math.max(110, center));
      bubble.style.left = `${petSize / 2 + direction * (clampedCenter - center)}px`;
      bubble.style.transform = `translateX(-50%) scaleX(${direction})`;
    }

    // 靜態橢圓地面陰影：固定落在地板高度，角色被抓起離地時縮小、變淡
    const shadow = shadowRef.current;
    if (shadow) {
      const feetY = bounds.current.floor + petSize * 0.94;
      const lift = Math.max(0, feetY - (y + petSize * 0.94));
      const t = Math.min(1, lift / 150);
      const scale = 1 - 0.24 * t;
      shadow.style.transform = `translate3d(${x + petSize * 0.5}px, ${feetY}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      shadow.style.opacity = (0.9 - 0.5 * t).toFixed(3);
    }
  }, [petSize]);
  useLayoutEffect(paintPosition, [paintPosition, speech, petState]);

  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    offsetX: 0,
    offsetY: 0,
    lastX: 0,
    lastY: 0,
    lastTime: 0,
    moved: false,
  });

  const speechTimerRef = useRef(0);
  const mName = mascotName.trim() || '巴拉';

  const say = (text: string, ms = 2400) => {
    setSpeech(text);
    window.clearTimeout(speechTimerRef.current);
    speechTimerRef.current = window.setTimeout(() => setSpeech(null), ms);
  };

  const spawnDust = (x: number, y: number, dir: number) => {
    const id = Date.now() + Math.random();
    setDusts((prev) => [...prev.slice(-4), { id, x, y, dir }]);
    window.setTimeout(() => {
      setDusts((prev) => prev.filter((d) => d.id !== id));
    }, 620);
  };

  // The dock's measured top already accounts for its height and the safe-area inset.
  useLayoutEffect(() => {
    if (!enabled) return;
    const dock = document.querySelector('.mobile-dock');
    const measure = () => {
      const rect = dock?.getBoundingClientRect();
      const mobile = rect && rect.height > 0;
      const size = mobile ? MOBILE_SIZE : DESKTOP_SIZE;
      setPetSize(size);
      bounds.current = {
        left: EDGE,
        right: Math.max(EDGE, document.documentElement.clientWidth - size - EDGE),
        floor: (mobile ? rect.top : window.innerHeight - EDGE) - size,
      };
      const p = physRef.current;
      if (dragRef.current.active) return;
      p.x = Math.max(bounds.current.left, Math.min(bounds.current.right, p.x));
      p.y = getFloorY();
      paintPosition();
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (dock) observer.observe(dock);
    observer.observe(document.documentElement);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [enabled, paintPosition]);

  // Calm, low-energy Shimeji Roaming + Gravity + Pendulum Loop
  useEffect(() => {
    if (!enabled) return;

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let prevNow = performance.now();

    const pickNextActivity = (now: number) => {
      const p = physRef.current;
      const { weather: w, isOffWork: off, hasTomorrowFestival: fest } = weatherRef.current;

      if (p.state === 'walk') {
        // Rest peacefully for 9–15 seconds in a weather-appropriate pose
        const nextMood = pickWeatherMatchedRestMood(w, off, fest);
        setRestMood(nextMood);
        p.state = 'rest';
        p.vx = 0;
        p.stateEndAt = now + 9000 + Math.random() * 6000;
        setPetState('rest');
      } else {
        // 65% chance to take a gentle short stroll, 35% chance to just change chill resting pose
        const { left, right } = bounds.current;
        if (right - left >= 24 && Math.random() < 0.65) {
          let dir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
          if (p.x < left + 12) dir = 1;
          else if (p.x > right - 12) dir = -1;

          p.facing = dir;
          p.vx = dir * (24 + Math.random() * 12); // Calm zen Capybara stroll!
          p.state = 'walk';
          p.stateEndAt = now + 3200 + Math.random() * 2600; // Short cozy stroll
          setPetState('walk');
        } else {
          const nextMood = pickWeatherMatchedRestMood(w, off, fest);
          setRestMood(nextMood);
          p.state = 'rest';
          p.vx = 0;
          p.stateEndAt = now + 9500 + Math.random() * 5500;
          setPetState('rest');
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - prevNow) / 1000);
      prevNow = now;

      const p = physRef.current;
      const { left: minX, right: maxX, floor: floorY } = bounds.current;

      const wasSquashed = p.squashX !== 1 || p.squashY !== 1;
      p.squashX += (1 - p.squashX) * Math.min(1, dt * 11);
      p.squashY += (1 - p.squashY) * Math.min(1, dt * 11);
      if (Math.abs(p.squashX - 1) < 0.001) p.squashX = 1;
      if (Math.abs(p.squashY - 1) < 0.001) p.squashY = 1;

      if (p.state === 'grabbed') {
        const targetDeg = Math.max(-34, Math.min(34, -p.vx * 0.05));
        const springAcc = (targetDeg - p.swingDeg) * 90 - p.swingVel * 8.5;
        p.swingVel += springAcc * dt;
        p.swingDeg += p.swingVel * dt;
        p.vx *= 0.84;
      } else if (p.state === 'falling') {
        p.vy += 1500 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.992;
        p.swingDeg += (0 - p.swingDeg) * Math.min(1, dt * 8);

        if (p.x < minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx) * 0.52;
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx) * 0.52;
        }

        if (p.y >= floorY) {
          p.y = floorY;
          p.x = Math.max(minX, Math.min(maxX, p.x));
          const impact = Math.min(1, Math.abs(p.vy) / 900);
          p.vy = 0;
          p.vx = 0;
          p.swingDeg = 0;
          p.squashX = 1 + 0.22 * Math.max(0.45, impact);
          p.squashY = 1 - 0.2 * Math.max(0.45, impact);
          p.state = 'landed';
          p.stateEndAt = now + 2200;
          setPetState('landed');
          spawnDust(p.x + petSize * 0.25, floorY + petSize, -1);
          spawnDust(p.x + petSize * 0.75, floorY + petSize, 1);
          if (impact > 0.35) {
            say(LAND_LINES[Math.floor(Math.random() * LAND_LINES.length)], 2200);
          }
        }
      } else {
        p.y += (floorY - p.y) * Math.min(1, dt * 12);
        p.swingDeg += (0 - p.swingDeg) * Math.min(1, dt * 10);

        if (p.state === 'walk') {
          p.x += p.vx * dt;
          if (p.x <= minX) {
            p.x = minX;
            p.facing = 1;
            p.vx = Math.abs(p.vx) || 28;
          } else if (p.x >= maxX) {
            p.x = maxX;
            p.facing = -1;
            p.vx = -(Math.abs(p.vx) || 28);
          }
          if (now - p.lastStepDustAt > 860) {
            p.lastStepDustAt = now;
            const heelX = p.facing === 1 ? p.x + petSize * 0.24 : p.x + petSize * 0.76;
            spawnDust(heelX, p.y + petSize, -p.facing);
          }
        } else {
          const home = Math.max(minX, Math.min(maxX, p.x));
          p.x += (home - p.x) * Math.min(1, dt * 16);
        }

        if (now >= p.stateEndAt) {
          pickNextActivity(now);
        }
      }

      if (p.state !== 'rest' || wasSquashed) paintPosition();

      rafId = requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        prevNow = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    if (!document.hidden) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled, petSize, paintPosition]);

  if (!enabled) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const p = physRef.current;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - p.x,
      offsetY: e.clientY - p.y,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;

    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    const p = physRef.current;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!d.moved && dist > 7) {
      d.moved = true;
      p.state = 'grabbed';
      p.vy = 0;
      setPetState('grabbed');
      say(GRAB_LINES[Math.floor(Math.random() * GRAB_LINES.length)], 2600);
    }

    if (d.moved) {
      const now = performance.now();
      const dt = Math.max(0.008, (now - d.lastTime) / 1000);
      const nx = e.clientX - d.offsetX;
      const ny = e.clientY - d.offsetY;

      p.vx = Math.max(-950, Math.min(950, (e.clientX - d.lastX) / dt));
      p.vy = Math.max(-700, Math.min(700, (e.clientY - d.lastY) / dt));
      p.x = Math.max(-10, Math.min(window.innerWidth - petSize + 10, nx));
      p.y = Math.max(8, Math.min(window.innerHeight - petSize - 6, ny));

      if (Math.abs(e.clientX - d.lastX) > 2) {
        p.facing = e.clientX > d.lastX ? 1 : -1;
      }

      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastTime = now;
      paintPosition();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d.active || e.pointerId !== d.pointerId) return;
    d.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const p = physRef.current;
    const floorY = getFloorY();

    if (d.moved) {
      // Keep the landing clear of navigation buttons.
      if (p.x < bounds.current.left || p.x > bounds.current.right) {
        p.vx = 0;
        p.x = Math.max(bounds.current.left, Math.min(bounds.current.right, p.x));
      }
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && p.y < floorY - 8) {
        p.state = 'falling';
        p.vx *= 0.4;
        p.vy = Math.min(240, p.vy * 0.35);
        setPetState('falling');
      } else {
        p.y = floorY;
        p.vx = 0;
        p.vy = 0;
        p.squashX = 1;
        p.squashY = 1;
        p.state = 'landed';
        p.stateEndAt = performance.now() + 1800;
        setPetState('landed');
      }
    } else {
      // Quick tap -> happy pet squish!
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        p.squashX = 1.14;
        p.squashY = 0.88;
      }
      setTapNonce((n) => n + 1);
      say(`${mName}：${PET_LINES[Math.floor(Math.random() * PET_LINES.length)]}`, 2200);
    }
    paintPosition();
  };

  let mascotMood: CapybaraMood = restMood;
  let mascotAction: CapyAction = 'idle';

  if (petState === 'walk') {
    mascotMood = 'sunny';
    mascotAction = 'walk';
  } else if (petState === 'grabbed' || petState === 'falling') {
    mascotMood = 'yawn';
    mascotAction = 'grabbed';
  } else if (petState === 'landed') {
    mascotMood = 'roll';
  } else if (tapNonce > 0) {
    mascotAction = 'happy';
  }

  // CapybaraMascot pads the canvas by 3.5% per side. Move only the drawing,
  // keeping the hit area above the dock even for poses with transparent margins.
  const baseline = petState === 'rest' || petState === 'landed' ? poseBaseline[mascotMood] : undefined;
  const footInset = petSize * (0.035 + 0.93 * (1 - (baseline ?? 0.948)));

  return createPortal(
    <div className="shimeji-layer" aria-label="畫面漫步卡比巴拉小精靈">
      <span
        ref={shadowRef}
        className="shimeji-pet-shadow"
        style={{ width: petSize * 0.66, height: petSize * 0.2 }}
        aria-hidden="true"
      />

      {dusts.map((dust) => (
        <span
          key={dust.id}
          className="shimeji-dust"
          style={{
            left: dust.x,
            top: dust.y,
            ['--dust-dx' as string]: `${dust.dir * 14}px`,
          }}
          aria-hidden="true"
        />
      ))}

      <div
        ref={petRef}
        className={`shimeji-pet ${petState === 'grabbed' ? 'shimeji-pet--grabbed' : ''}`}
        style={{
          width: petSize,
          height: petSize,
          transformOrigin: petState === 'grabbed' ? 'center 22%' : 'center bottom',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={`按住可抓起 ${mName}，輕點可摸摸頭 🍊`}
      >
        {speech && (
          <div
            ref={speechRef}
            className="shimeji-speech"
          >
            {speech}
          </div>
        )}

        <div style={{ transform: `translateY(${footInset}px)`, pointerEvents: 'none' }}>
          <CapybaraMascot
            mood={mascotMood}
            size={petSize}
            action={mascotAction}
            actionNonce={petState === 'rest' ? tapNonce : 0}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
