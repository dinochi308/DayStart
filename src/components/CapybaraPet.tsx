import React, { useEffect, useRef, useState } from 'react';
import { CapybaraMood } from '../types';
import { CapyAction, CapybaraMascot } from './CapybaraMascot';

interface CapybaraPetProps {
  enabled: boolean;
  mascotName: string;
  weatherMood: CapybaraMood;
}

type PetState =
  | 'walk'
  | 'sit'
  | 'eat'
  | 'sleep'
  | 'phone'
  | 'onsen'
  | 'blanket'
  | 'yawn'
  | 'roll'
  | 'autumn'
  | 'sunbathe'
  | 'grabbed'
  | 'falling'
  | 'landed';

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
  '軟綿綿安全著陸～',
  '呼～差點翻滾一圈 ✨',
];

const PET_LINES = [
  '摸摸頭好舒服 💛',
  '嘻嘻～再陪我走一圈 🍊',
  '我在幫你巡邏畫面喔 ✨',
  '今天也要像我一樣慢慢來～',
];

export const CapybaraPet: React.FC<CapybaraPetProps> = ({
  enabled,
  mascotName,
  weatherMood,
}) => {
  const petSize = typeof window !== 'undefined' && window.innerWidth < 768 ? 86 : 98;
  const getFloorY = () => {
    const h = window.innerHeight;
    const isMobile = window.innerWidth < 768;
    return h - petSize - (isMobile ? 80 : 12);
  };

  const [renderPos, setRenderPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.max(24, window.innerWidth * 0.72) : 200,
    y: typeof window !== 'undefined' ? getFloorY() : 500,
    facing: -1 as -1 | 1, // -1 = facing left (original chill orientation), 1 = facing right
    swingDeg: 0,
    squashX: 1,
    squashY: 1,
  }));

  const [petState, setPetState] = useState<PetState>('walk');
  const [speech, setSpeech] = useState<string | null>(null);
  const [dusts, setDusts] = useState<DustPuff[]>([]);
  const [tapNonce, setTapNonce] = useState(0);

  // Mutable physics state for butter-smooth 60fps loop
  const physRef = useRef({
    x: renderPos.x,
    y: renderPos.y,
    vx: -46,
    vy: 0,
    facing: -1 as -1 | 1,
    swingDeg: 0,
    swingVel: 0,
    squashX: 1,
    squashY: 1,
    state: 'walk' as PetState,
    stateEndAt: performance.now() + 5500,
    lastStepDustAt: 0,
  });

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
    setDusts((prev) => [...prev.slice(-5), { id, x, y, dir }]);
    window.setTimeout(() => {
      setDusts((prev) => prev.filter((d) => d.id !== id));
    }, 620);
  };

  // Main 60fps Shimeji Roaming + Gravity + Pendulum Physics Loop
  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    let prevNow = performance.now();

    const pickNextIdleOrWalk = (now: number) => {
      const p = physRef.current;
      if (p.state === 'walk') {
        // Choose an adorable stop-and-rest activity using the user's full original collection!
        const pool: PetState[] =
          weatherMood === 'cold' || weatherMood === 'rainy' || weatherMood === 'storm'
            ? ['sit', 'blanket', 'autumn', 'eat', 'phone', 'roll', 'onsen']
            : ['sit', 'roll', 'eat', 'yawn', 'sunbathe', 'phone', 'onsen', 'sleep'];
        const next = pool[Math.floor(Math.random() * pool.length)];
        p.state = next;
        p.vx = 0;
        p.stateEndAt = now + (next === 'sleep' ? 5400 : 3800 + Math.random() * 2400);
        setPetState(next);
      } else {
        // Start walking again in a natural direction
        const vw = window.innerWidth;
        let dir: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
        if (p.x < 70) dir = 1;
        else if (p.x > vw - petSize - 70) dir = -1;

        p.facing = dir;
        p.vx = dir * (44 + Math.random() * 24);
        p.state = 'walk';
        p.stateEndAt = now + 4500 + Math.random() * 4800;
        setPetState('walk');
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - prevNow) / 1000);
      prevNow = now;

      const p = physRef.current;
      const vw = window.innerWidth;
      const floorY = getFloorY();
      const maxX = Math.max(12, vw - petSize - 12);

      // Spring-recover landing/tap squash back to (1, 1)
      p.squashX += (1 - p.squashX) * Math.min(1, dt * 11);
      p.squashY += (1 - p.squashY) * Math.min(1, dt * 11);

      if (p.state === 'grabbed') {
        // Spring-damped pendulum swing while dangling in hand!
        const targetDeg = Math.max(-36, Math.min(36, -p.vx * 0.055));
        const springAcc = (targetDeg - p.swingDeg) * 95 - p.swingVel * 8.5;
        p.swingVel += springAcc * dt;
        p.swingDeg += p.swingVel * dt;
        p.vx *= 0.84; // decay velocity when finger holds still
      } else if (p.state === 'falling') {
        // Real gravity fall + soft wall bounce!
        p.vy += 1550 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.992;
        p.swingDeg += (0 - p.swingDeg) * Math.min(1, dt * 8);

        if (p.x < 10) {
          p.x = 10;
          p.vx = Math.abs(p.vx) * 0.55;
        } else if (p.x > maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx) * 0.55;
        }

        // Hit the floor!
        if (p.y >= floorY) {
          p.y = floorY;
          const impact = Math.min(1, Math.abs(p.vy) / 900);
          p.vy = 0;
          p.vx = 0;
          p.swingDeg = 0;
          p.squashX = 1 + 0.24 * Math.max(0.45, impact);
          p.squashY = 1 - 0.22 * Math.max(0.45, impact);
          p.state = 'landed';
          p.stateEndAt = now + 1100;
          setPetState('landed');
          spawnDust(p.x + petSize * 0.25, floorY + petSize * 0.86, -1);
          spawnDust(p.x + petSize * 0.75, floorY + petSize * 0.86, 1);
          if (impact > 0.35) {
            say(LAND_LINES[Math.floor(Math.random() * LAND_LINES.length)], 2000);
          }
        }
      } else {
        // Grounded states: smoothly track floorY on resize
        p.y += (floorY - p.y) * Math.min(1, dt * 12);
        p.swingDeg += (0 - p.swingDeg) * Math.min(1, dt * 10);

        if (p.state === 'walk') {
          p.x += p.vx * dt;
          // Turn cleanly at screen edges
          if (p.x <= 12) {
            p.x = 12;
            p.facing = 1;
            p.vx = Math.abs(p.vx) || 48;
          } else if (p.x >= maxX) {
            p.x = maxX;
            p.facing = -1;
            p.vx = -(Math.abs(p.vx) || 48);
          }
          // Cute periodic footstep dust puff behind heels!
          if (now - p.lastStepDustAt > 560) {
            p.lastStepDustAt = now;
            const heelX = p.facing === 1 ? p.x + petSize * 0.24 : p.x + petSize * 0.76;
            spawnDust(heelX, p.y + petSize * 0.86, -p.facing);
          }
        } else {
          // Keep inside viewport on window resize
          p.x = Math.max(12, Math.min(maxX, p.x));
        }

        if (now >= p.stateEndAt) {
          pickNextIdleOrWalk(now);
        }
      }

      setRenderPos({
        x: p.x,
        y: p.y,
        facing: p.facing,
        swingDeg: p.swingDeg,
        squashX: p.squashX,
        squashY: p.squashY,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [enabled, petSize, weatherMood]);

  if (!enabled) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);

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
      // Dropped from air -> fall with gravity & toss velocity!
      if (p.y < floorY - 8) {
        p.state = 'falling';
        p.vx *= 0.42;
        p.vy = Math.min(260, p.vy * 0.35);
        setPetState('falling');
      } else {
        p.y = floorY;
        p.vx = 0;
        p.vy = 0;
        p.squashX = 1.18;
        p.squashY = 0.84;
        p.state = 'landed';
        p.stateEndAt = performance.now() + 900;
        setPetState('landed');
      }
    } else {
      // Quick tap -> joyful pet hop!
      p.squashX = 1.15;
      p.squashY = 0.86;
      setTapNonce((n) => n + 1);
      say(`${mName}：${PET_LINES[Math.floor(Math.random() * PET_LINES.length)]}`, 2200);
    }
  };

  // Map Shimeji state to CapybaraMascot mood + action
  let mascotMood: CapybaraMood = 'sunny';
  let mascotAction: CapyAction = 'idle';

  switch (petState) {
    case 'walk':
      mascotMood = 'sunny';
      mascotAction = 'walk';
      break;
    case 'grabbed':
    case 'falling':
      mascotMood = 'holiday-outing';
      mascotAction = 'grabbed';
      break;
    case 'eat':
      mascotMood = 'eating';
      break;
    case 'sleep':
      mascotMood = 'sleepy';
      break;
    case 'phone':
      mascotMood = 'phone';
      break;
    case 'onsen':
      mascotMood = 'cozy-home';
      break;
    case 'blanket':
      mascotMood = 'blanket';
      break;
    case 'yawn':
      mascotMood = 'yawn';
      break;
    case 'roll':
    case 'landed':
      mascotMood = 'roll';
      break;
    case 'autumn':
      mascotMood = 'autumn';
      break;
    case 'sunbathe':
      mascotMood = 'holiday-outing';
      break;
    default:
      mascotMood = 'sunny';
      mascotAction = tapNonce > 0 ? 'happy' : 'idle';
      break;
  }

  // User's exact capy-walk.png naturally faces RIGHT (+1). Flip horizontally when walking LEFT (-1)!
  const shouldFlip = petState === 'walk' && renderPos.facing === -1;

  return (
    <div className="shimeji-layer" aria-label="畫面漫步卡比巴拉小精靈">
      {/* Tiny walking & landing dust clouds */}
      {dusts.map((dust) => (
        <span
          key={dust.id}
          className="shimeji-dust"
          style={{
            left: dust.x,
            top: dust.y,
            ['--dust-dx' as string]: `${dust.dir * 16}px`,
          }}
          aria-hidden="true"
        />
      ))}

      {/* Draggable / Roaming Shimeji Capybara */}
      <div
        className={`shimeji-pet ${petState === 'grabbed' ? 'shimeji-pet--grabbed' : ''}`}
        style={{
          width: petSize,
          height: petSize,
          transform: `translate3d(${renderPos.x}px, ${renderPos.y}px, 0) rotate(${renderPos.swingDeg.toFixed(
            1
          )}deg) scale(${(renderPos.squashX * (shouldFlip ? -1 : 1)).toFixed(3)}, ${renderPos.squashY.toFixed(
            3
          )})`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        title={`按住可抓起 ${mName}，輕點可摸摸頭 🍊`}
      >
        {speech && (
          <div
            className="shimeji-speech"
            style={{
              transform: `translateX(-50%) scaleX(${shouldFlip ? -1 : 1})`,
            }}
          >
            {speech}
          </div>
        )}

        <CapybaraMascot
          mood={mascotMood}
          size={petSize}
          action={mascotAction}
          actionNonce={petState === 'sit' || petState === 'landed' ? tapNonce : 0}
        />
      </div>
    </div>
  );
};
