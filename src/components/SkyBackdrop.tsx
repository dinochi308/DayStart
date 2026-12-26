import React from 'react';
import { DarkPalette, EffectPreview } from '../types';
import { WeatherEffects } from './WeatherEffects';

type ActiveSeason = 'spring' | 'summer' | 'autumn' | 'winter' | 'none';

interface SkyBackdropProps {
  weatherCode: number;
  rainProb: number;
  resolvedTone: 'light' | 'dark';
  palette: DarkPalette;
  activeSeason: ActiveSeason;
  weatherEffectsEnabled: boolean;
  effectPreview: EffectPreview;
}

const LIGHT_PALETTE_SKY: Record<DarkPalette, { bg: string; orb1: string; orb2: string }> = {
  'warm-slate': {
    bg: 'linear-gradient(155deg, #fdf7eb 0%, #f8ebd4 52%, #f1dec0 100%)',
    orb1: 'radial-gradient(circle, rgba(238, 176, 108, 0.36) 0%, rgba(238, 176, 108, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(242, 198, 162, 0.3) 0%, rgba(242, 198, 162, 0) 70%)',
  },
  forest: {
    bg: 'linear-gradient(155deg, #eef4ed 0%, #e4eee3 52%, #d9e7d8 100%)',
    orb1: 'radial-gradient(circle, rgba(128, 176, 134, 0.3) 0%, rgba(128, 176, 134, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(178, 208, 176, 0.3) 0%, rgba(178, 208, 176, 0) 70%)',
  },
  'dusk-plum': {
    bg: 'linear-gradient(155deg, #fbf0ee 0%, #f6e4e1 52%, #efd8d5 100%)',
    orb1: 'radial-gradient(circle, rgba(228, 152, 148, 0.32) 0%, rgba(228, 152, 148, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(240, 194, 178, 0.3) 0%, rgba(240, 194, 178, 0) 70%)',
  },
  midnight: {
    bg: 'linear-gradient(155deg, #ebf3fb 0%, #e0ecf8 52%, #d4e4f4 100%)',
    orb1: 'radial-gradient(circle, rgba(126, 172, 214, 0.34) 0%, rgba(126, 172, 214, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(174, 206, 236, 0.3) 0%, rgba(174, 206, 236, 0) 70%)',
  },
  obsidian: {
    bg: 'linear-gradient(155deg, #f2f1ee 0%, #eae8e3 52%, #e0ded8 100%)',
    orb1: 'radial-gradient(circle, rgba(188, 184, 178, 0.28) 0%, rgba(188, 184, 178, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(206, 202, 196, 0.24) 0%, rgba(206, 202, 196, 0) 70%)',
  },
};

const DARK_PALETTE_SKY: Record<DarkPalette, { bg: string; orb1: string; orb2: string }> = {
  'warm-slate': {
    bg: 'linear-gradient(160deg, #141210 0%, #1b1613 55%, #221c17 100%)',
    orb1: 'radial-gradient(circle, rgba(232, 154, 84, 0.2) 0%, rgba(232, 154, 84, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(168, 140, 114, 0.14) 0%, rgba(168, 140, 114, 0) 70%)',
  },
  forest: {
    bg: 'linear-gradient(160deg, #101512 0%, #151f19 55%, #1a261f 100%)',
    orb1: 'radial-gradient(circle, rgba(125, 163, 126, 0.22) 0%, rgba(125, 163, 126, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(176, 196, 168, 0.12) 0%, rgba(176, 196, 168, 0) 70%)',
  },
  'dusk-plum': {
    bg: 'linear-gradient(160deg, #151116 0%, #1e1721 55%, #261d2b 100%)',
    orb1: 'radial-gradient(circle, rgba(194, 146, 176, 0.22) 0%, rgba(194, 146, 176, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(214, 160, 164, 0.13) 0%, rgba(214, 160, 164, 0) 70%)',
  },
  midnight: {
    bg: 'linear-gradient(160deg, #0f131a 0%, #151d28 55%, #1b2534 100%)',
    orb1: 'radial-gradient(circle, rgba(124, 166, 209, 0.22) 0%, rgba(124, 166, 209, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(154, 184, 214, 0.13) 0%, rgba(154, 184, 214, 0) 70%)',
  },
  obsidian: {
    bg: 'linear-gradient(160deg, #0a0a0a 0%, #101114 55%, #15171b 100%)',
    orb1: 'radial-gradient(circle, rgba(212, 212, 212, 0.1) 0%, rgba(212, 212, 212, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(160, 168, 180, 0.08) 0%, rgba(160, 168, 180, 0) 70%)',
  },
};

/**
 * Spatial 4-Season Scenery Layer (Zero repetitive particle fatigue!)
 * - Spring: Komorebi dappled tree-shade canopy + weeping sakura branches
 * - Summer: Airy blue sky & soft drifting clouds + sunlit lower water caustics
 * - Autumn: Multi-depth layered maple & ginkgo foliage silhouettes + warm golden sun
 * - Winter: Soft misty snowdrifts + gentle capybara snow footprints trail
 */
const SeasonScenery: React.FC<{ season: ActiveSeason; isDark: boolean }> = ({ season, isDark }) => {
  if (season === 'none') return null;

  if (season === 'spring') {
    const shadeColor = isDark ? 'rgba(92, 66, 86, 0.24)' : 'rgba(132, 92, 108, 0.12)';
    const branchColor = isDark ? 'rgba(128, 92, 102, 0.44)' : 'rgba(122, 82, 74, 0.34)';
    const petalA = isDark ? 'rgba(232, 174, 194, 0.34)' : 'rgba(244, 178, 198, 0.72)';
    const petalB = isDark ? 'rgba(246, 204, 218, 0.26)' : 'rgba(255, 214, 226, 0.82)';
    const leafColor = isDark ? 'rgba(132, 168, 134, 0.26)' : 'rgba(138, 178, 128, 0.45)';
    return (
      <div className="season-scene season-scene--spring" aria-hidden="true">
        {/* Soft blossom-tinted sunlight wash */}
        <div
          className="season-wash"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 85% 60% at 22% 10%, rgba(218, 152, 180, 0.14), transparent 70%), radial-gradient(ellipse 65% 55% at 86% 24%, rgba(188, 136, 162, 0.12), transparent 68%)'
              : 'radial-gradient(ellipse 85% 60% at 22% 10%, rgba(255, 218, 228, 0.52), transparent 70%), radial-gradient(ellipse 65% 55% at 86% 24%, rgba(255, 236, 214, 0.44), transparent 68%)',
          }}
        />
        {/* Komorebi dappled tree-shade shadows + sakura branches */}
        <svg className="season-svg season-svg--sway" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="springBlur" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="16" />
            </filter>
            <filter id="springSoft" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="3.5" />
            </filter>
          </defs>

          {/* Soft-focus dappled canopy tree shade */}
          <g filter="url(#springBlur)" opacity={isDark ? 0.85 : 0.9}>
            <ellipse cx="130" cy="40" rx="280" ry="150" fill={shadeColor} />
            <ellipse cx="380" cy="110" rx="190" ry="95" fill={shadeColor} />
            <ellipse cx="1290" cy="60" rx="310" ry="165" fill={shadeColor} />
            <ellipse cx="1060" cy="160" rx="180" ry="82" fill={shadeColor} />
            {/* Dappled sunlight pools */}
            <ellipse cx="260" cy="310" rx="150" ry="62" fill={isDark ? 'rgba(246, 208, 220, 0.06)' : 'rgba(255, 248, 232, 0.45)'} transform="rotate(-14 260 310)" />
            <ellipse cx="1140" cy="410" rx="185" ry="74" fill={isDark ? 'rgba(246, 208, 220, 0.05)' : 'rgba(255, 245, 230, 0.4)'} transform="rotate(11 1140 410)" />
          </g>

          {/* Top-left sakura bough */}
          <g filter="url(#springSoft)">
            <path d="M-20 40 C120 75, 235 128, 360 156 M140 88 C195 142, 238 192, 286 220 M240 128 C295 106, 355 96, 412 108" stroke={branchColor} strokeWidth="6" strokeLinecap="round" fill="none" />
            <circle cx="155" cy="96" r="24" fill={petalA} />
            <circle cx="182" cy="82" r="18" fill={petalB} />
            <circle cx="242" cy="134" r="28" fill={petalB} />
            <circle cx="272" cy="118" r="20" fill={petalA} />
            <circle cx="342" cy="154" r="24" fill={petalA} />
            <circle cx="378" cy="146" r="17" fill={petalB} />
            <circle cx="288" cy="218" r="20" fill={petalB} />
            <circle cx="408" cy="108" r="16" fill={petalA} />
            <ellipse cx="316" cy="114" rx="15" ry="6" fill={leafColor} transform="rotate(-24 316 114)" />
            <ellipse cx="212" cy="168" rx="14" ry="5.5" fill={leafColor} transform="rotate(32 212 168)" />
          </g>

          {/* Top-right weeping sakura bough */}
          <g filter="url(#springSoft)">
            <path d="M1465 30 C1310 68, 1175 112, 1045 148 M1280 78 C1225 146, 1185 212, 1140 264 M1360 110 C1310 176, 1285 245, 1272 308" stroke={branchColor} strokeWidth="5.5" strokeLinecap="round" fill="none" />
            <circle cx="1282" cy="86" r="28" fill={petalA} />
            <circle cx="1244" cy="104" r="22" fill={petalB} />
            <circle cx="1165" cy="126" r="26" fill={petalB} />
            <circle cx="1095" cy="142" r="22" fill={petalA} />
            <circle cx="1048" cy="150" r="17" fill={petalB} />
            <circle cx="1142" cy="258" r="20" fill={petalA} />
            <circle cx="1272" cy="296" r="18" fill={petalB} />
            <circle cx="1312" cy="196" r="22" fill={petalA} />
            <ellipse cx="1212" cy="176" rx="15" ry="6" fill={leafColor} transform="rotate(28 1212 176)" />
            <ellipse cx="1132" cy="112" rx="14" ry="5.5" fill={leafColor} transform="rotate(-18 1132 112)" />
          </g>
        </svg>
      </div>
    );
  }

  if (season === 'summer') {
    const cloudA = isDark ? 'rgba(182, 206, 236, 0.08)' : 'rgba(255, 255, 255, 0.72)';
    const cloudB = isDark ? 'rgba(154, 184, 222, 0.06)' : 'rgba(246, 251, 255, 0.54)';
    const waveA = isDark ? 'rgba(116, 184, 222, 0.12)' : 'rgba(104, 186, 228, 0.24)';
    const waveB = isDark ? 'rgba(156, 214, 240, 0.09)' : 'rgba(255, 255, 255, 0.42)';
    return (
      <div className="season-scene season-scene--summer" aria-hidden="true">
        {/* Crisp blue sky upper wash + sunlit aquamarine lower water bounce */}
        <div
          className="season-wash"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(32, 74, 122, 0.34) 0%, rgba(22, 54, 88, 0.16) 52%, rgba(28, 86, 114, 0.28) 100%)'
              : 'linear-gradient(180deg, rgba(138, 198, 246, 0.46) 0%, rgba(186, 226, 252, 0.28) 46%, rgba(162, 222, 238, 0.34) 100%)',
          }}
        />
        {/* Drifting soft cumulus clouds */}
        <svg className="season-svg season-svg--clouds" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="cloudBlur" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="12" />
            </filter>
          </defs>
          <g filter="url(#cloudBlur)">
            {/* Left fluffy cloud bank */}
            <g fill={cloudA}>
              <ellipse cx="210" cy="152" rx="135" ry="44" />
              <circle cx="170" cy="128" r="52" />
              <circle cx="242" cy="118" r="64" />
              <circle cx="305" cy="142" r="42" />
            </g>
            {/* Right high cloud bank */}
            <g fill={cloudA}>
              <ellipse cx="1180" cy="186" rx="165" ry="46" />
              <circle cx="1110" cy="162" r="56" />
              <circle cx="1194" cy="146" r="72" />
              <circle cx="1278" cy="170" r="48" />
            </g>
            {/* Mid-distance whisper cloud */}
            <g fill={cloudB}>
              <ellipse cx="730" cy="102" rx="130" ry="30" />
              <circle cx="705" cy="88" r="38" />
              <circle cx="764" cy="92" r="32" />
            </g>
          </g>
        </svg>

        {/* Gentle lower water ripples & sunlight caustic glints */}
        <svg className="season-svg season-svg--water" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="waterBlur" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="8" />
            </filter>
          </defs>
          <g filter="url(#waterBlur)">
            <path d="M-40 690 Q 220 645, 480 688 T 1000 676 T 1480 692 L 1480 920 L -40 920 Z" fill={waveA} />
            <path d="M-40 754 Q 260 718, 560 756 T 1140 742 T 1480 762 L 1480 920 L -40 920 Z" fill={waveA} />
            {/* Sunlit caustic shimmer arcs */}
            <path d="M120 718 Q 270 696, 420 718" stroke={waveB} strokeWidth="9" strokeLinecap="round" fill="none" />
            <path d="M620 766 Q 790 742, 960 766" stroke={waveB} strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d="M1040 712 Q 1190 690, 1340 714" stroke={waveB} strokeWidth="8" strokeLinecap="round" fill="none" />
            <path d="M280 818 Q 470 798, 650 822" stroke={waveB} strokeWidth="7" strokeLinecap="round" fill="none" />
            <path d="M840 834 Q 1040 812, 1240 836" stroke={waveB} strokeWidth="7" strokeLinecap="round" fill="none" />
          </g>
        </svg>
      </div>
    );
  }

  if (season === 'autumn') {
    const farLeaf = isDark ? 'rgba(186, 114, 62, 0.16)' : 'rgba(222, 152, 82, 0.34)';
    const midLeaf = isDark ? 'rgba(196, 98, 56, 0.24)' : 'rgba(208, 108, 62, 0.44)';
    const deepLeaf = isDark ? 'rgba(154, 72, 46, 0.28)' : 'rgba(176, 76, 46, 0.38)';
    const goldLeaf = isDark ? 'rgba(214, 164, 86, 0.2)' : 'rgba(232, 178, 86, 0.48)';
    const stem = isDark ? 'rgba(134, 84, 58, 0.34)' : 'rgba(128, 78, 48, 0.3)';
    return (
      <div className="season-scene season-scene--autumn" aria-hidden="true">
        {/* Diagonal warm amber golden-hour light */}
        <div
          className="season-wash"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 80% 62% at 84% 12%, rgba(214, 134, 68, 0.16), transparent 70%), radial-gradient(ellipse 68% 58% at 14% 88%, rgba(168, 86, 54, 0.14), transparent 70%)'
              : 'radial-gradient(ellipse 80% 62% at 84% 12%, rgba(248, 198, 128, 0.44), transparent 70%), radial-gradient(ellipse 68% 58% at 14% 88%, rgba(232, 154, 102, 0.28), transparent 70%)',
          }}
        />
        {/* Multi-depth layered autumn foliage canopy & maple silhouettes */}
        <svg className="season-svg season-svg--sway" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
          <defs>
            <filter id="autumnFar" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="14" />
            </filter>
            <filter id="autumnMid" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
            {/* Reusable maple leaf silhouette */}
            <path
              id="bgMaple"
              d="M0 -34 L9 -14 L28 -22 L18 -4 L34 6 L14 10 L18 24 L3 15 L0 32 L-3 15 L-18 24 L-14 10 L-34 6 L-18 -4 L-28 -22 L-9 -14 Z"
            />
          </defs>

          {/* Far soft-focus layered foliage clouds */}
          <g filter="url(#autumnFar)">
            <ellipse cx="120" cy="95" rx="260" ry="135" fill={farLeaf} />
            <ellipse cx="1320" cy="115" rx="280" ry="145" fill={goldLeaf} />
            <ellipse cx="1360" cy="820" rx="270" ry="140" fill={farLeaf} />
            <ellipse cx="80" cy="830" rx="230" ry="120" fill={midLeaf} />
          </g>

          {/* Mid-depth layered maple clusters */}
          <g filter="url(#autumnMid)">
            <path d="M-20 110 C110 130, 210 165, 310 198" stroke={stem} strokeWidth="5" fill="none" strokeLinecap="round" />
            <use href="#bgMaple" transform="translate(86, 98) scale(1.65) rotate(-18)" fill={deepLeaf} />
            <use href="#bgMaple" transform="translate(172, 134) scale(1.35) rotate(14)" fill={midLeaf} />
            <use href="#bgMaple" transform="translate(248, 178) scale(1.1) rotate(-26)" fill={goldLeaf} />
            <use href="#bgMaple" transform="translate(132, 194) scale(1.05) rotate(32)" fill={goldLeaf} />

            <path d="M1460 80 C1325 112, 1210 156, 1110 212" stroke={stem} strokeWidth="5" fill="none" strokeLinecap="round" />
            <use href="#bgMaple" transform="translate(1344, 108) scale(1.75) rotate(22)" fill={midLeaf} />
            <use href="#bgMaple" transform="translate(1248, 152) scale(1.4) rotate(-15)" fill={deepLeaf} />
            <use href="#bgMaple" transform="translate(1158, 198) scale(1.15) rotate(28)" fill={goldLeaf} />
            <use href="#bgMaple" transform="translate(1316, 218) scale(1.05) rotate(-32)" fill={goldLeaf} />

            {/* Lower-right layered fallen leaves resting gently */}
            <use href="#bgMaple" transform="translate(1290, 818) scale(1.45) rotate(-14)" fill={deepLeaf} />
            <use href="#bgMaple" transform="translate(1212, 846) scale(1.15) rotate(24)" fill={goldLeaf} />
            <use href="#bgMaple" transform="translate(1366, 764) scale(1.0) rotate(38)" fill={midLeaf} />
            {/* Lower-left layered accent */}
            <use href="#bgMaple" transform="translate(114, 838) scale(1.25) rotate(16)" fill={midLeaf} />
            <use href="#bgMaple" transform="translate(184, 862) scale(0.92) rotate(-22)" fill={goldLeaf} />
          </g>
        </svg>
      </div>
    );
  }

  // Winter: Misty horizon + layered snowdrifts + subtle snow footprint trail (雪印)
  const driftFar = isDark ? 'rgba(182, 202, 224, 0.1)' : 'rgba(232, 241, 250, 0.68)';
  const driftMid = isDark ? 'rgba(202, 218, 236, 0.14)' : 'rgba(244, 249, 255, 0.84)';
  const driftNear = isDark ? 'rgba(220, 232, 245, 0.18)' : 'rgba(255, 255, 255, 0.92)';
  const printColor = isDark ? 'rgba(14, 20, 30, 0.42)' : 'rgba(154, 178, 204, 0.36)';
  const printRim = isDark ? 'rgba(235, 242, 252, 0.14)' : 'rgba(255, 255, 255, 0.78)';

  const footprints: Array<{ x: number; y: number; rot: number; s: number }> = [
    { x: 168, y: 838, rot: -14, s: 1.0 },
    { x: 236, y: 812, rot: -10, s: 0.96 },
    { x: 312, y: 826, rot: -6, s: 0.92 },
    { x: 388, y: 798, rot: -4, s: 0.88 },
    { x: 468, y: 806, rot: 2, s: 0.84 },
    { x: 960, y: 812, rot: 14, s: 0.86 },
    { x: 1038, y: 794, rot: 18, s: 0.92 },
    { x: 1114, y: 816, rot: 16, s: 0.96 },
    { x: 1192, y: 798, rot: 20, s: 1.0 },
  ];

  return (
    <div className="season-scene season-scene--winter" aria-hidden="true">
      {/* Crisp misty winter atmospheric glow */}
      <div
        className="season-wash"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 85% 58% at 50% 8%, rgba(176, 202, 232, 0.14), transparent 72%), linear-gradient(180deg, rgba(16, 24, 36, 0.18) 0%, transparent 55%, rgba(160, 186, 214, 0.08) 100%)'
            : 'radial-gradient(ellipse 85% 58% at 50% 6%, rgba(255, 255, 255, 0.65), transparent 72%), linear-gradient(180deg, rgba(212, 228, 245, 0.36) 0%, rgba(235, 243, 252, 0.16) 55%, rgba(226, 238, 250, 0.44) 100%)',
        }}
      />
      {/* Layered snowdrifts + gentle snow footprints */}
      <svg className="season-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id="snowDriftBlur" x="-5%" y="-10%" width="110%" height="120%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        <g filter="url(#snowDriftBlur)">
          <path d="M-40 726 Q 320 658, 720 718 T 1480 688 L 1480 920 L -40 920 Z" fill={driftFar} />
          <path d="M-40 772 Q 420 716, 860 768 T 1480 742 L 1480 920 L -40 920 Z" fill={driftMid} />
        </g>
        <path d="M-40 818 Q 360 762, 760 804 T 1480 784 L 1480 920 L -40 920 Z" fill={driftNear} />

        {/* Subtle indented snow footprints (雪印) across the lower drifts */}
        <g>
          {footprints.map((fp, i) => (
            <g key={i} transform={`translate(${fp.x}, ${fp.y}) rotate(${fp.rot}) scale(${fp.s})`}>
              {/* Soft outer snow rim highlight */}
              <ellipse cx="1.5" cy="2" rx="13" ry="8.5" fill={printRim} />
              {/* Main soft paw indentation */}
              <ellipse cx="0" cy="0" rx="11.5" ry="7.2" fill={printColor} />
              {/* Three tiny toe indentations */}
              <circle cx="11" cy="-5" r="3" fill={printColor} />
              <circle cx="14.5" cy="0" r="3.2" fill={printColor} />
              <circle cx="11" cy="5" r="3" fill={printColor} />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
};

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({
  weatherCode,
  rainProb,
  resolvedTone,
  palette,
  activeSeason,
  weatherEffectsEnabled,
  effectPreview,
}) => {
  const isDark = resolvedTone === 'dark';
  const table = isDark ? DARK_PALETTE_SKY : LIGHT_PALETTE_SKY;
  const preset = table[palette] || table['warm-slate'];

  return (
    <div className="sky-backdrop" style={{ background: preset.bg }} aria-hidden="true">
      <div className="sky-orb sky-orb--primary" style={{ background: preset.orb1 }} />
      <div className="sky-orb sky-orb--secondary" style={{ background: preset.orb2 }} />
      <SeasonScenery season={activeSeason} isDark={isDark} />
      <WeatherEffects
        enabled={weatherEffectsEnabled}
        weatherCode={weatherCode}
        rainProb={rainProb}
        resolvedTone={resolvedTone}
        effectPreview={effectPreview}
      />
      <div className="sky-grain" />
    </div>
  );
};
