import React from 'react';
import { DarkPalette, EffectPreview } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';
import { WeatherEffects, getCurrentSeason } from './WeatherEffects';

interface SkyBackdropProps {
  weatherCode: number;
  resolvedTone: 'light' | 'dark';
  darkPalette: DarkPalette;
  weatherEffectsEnabled: boolean;
  effectPreview: EffectPreview;
}

const DARK_PALETTE_SKY: Record<DarkPalette, { bg: string; orb1: string; orb2: string }> = {
  'warm-slate': {
    bg: 'linear-gradient(155deg, #1b1a18 0%, #262421 55%, #2f2c27 100%)',
    orb1: 'radial-gradient(circle, rgba(214, 185, 140, 0.42) 0%, rgba(214, 185, 140, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(168, 154, 138, 0.30) 0%, rgba(168, 154, 138, 0) 70%)',
  },
  forest: {
    bg: 'linear-gradient(155deg, #0d1714 0%, #15241f 55%, #1c3029 100%)',
    orb1: 'radial-gradient(circle, rgba(114, 184, 152, 0.36) 0%, rgba(114, 184, 152, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(196, 178, 130, 0.22) 0%, rgba(196, 178, 130, 0) 70%)',
  },
  'dusk-plum': {
    bg: 'linear-gradient(155deg, #17131e 0%, #241c30 55%, #302238 100%)',
    orb1: 'radial-gradient(circle, rgba(194, 148, 224, 0.38) 0%, rgba(194, 148, 224, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(232, 160, 154, 0.26) 0%, rgba(232, 160, 154, 0) 70%)',
  },
  obsidian: {
    bg: 'linear-gradient(155deg, #0b0b0c 0%, #141416 55%, #1d1d20 100%)',
    orb1: 'radial-gradient(circle, rgba(220, 224, 232, 0.22) 0%, rgba(220, 224, 232, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(140, 144, 154, 0.18) 0%, rgba(140, 144, 154, 0) 70%)',
  },
  midnight: {
    bg: 'linear-gradient(160deg, #0e1624 0%, #182538 55%, #1d2b40 100%)',
    orb1: 'radial-gradient(circle, rgba(114, 152, 206, 0.34) 0%, rgba(114, 152, 206, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(90, 120, 162, 0.28) 0%, rgba(90, 120, 162, 0) 70%)',
  },
};

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({
  weatherCode,
  resolvedTone,
  darkPalette,
  weatherEffectsEnabled,
  effectPreview,
}) => {
  const { group } = weatherCodeToZh(weatherCode);
  const season =
    effectPreview === 'spring' ||
    effectPreview === 'summer' ||
    effectPreview === 'autumn' ||
    effectPreview === 'winter'
      ? effectPreview
      : getCurrentSeason();

  let bg = 'linear-gradient(155deg, #d7e8f8 0%, #edf4fb 52%, #f6f2eb 100%)';
  let orb1 = 'radial-gradient(circle, rgba(255, 224, 158, 0.72) 0%, rgba(255, 224, 158, 0) 70%)';
  let orb2 = 'radial-gradient(circle, rgba(132, 186, 245, 0.58) 0%, rgba(132, 186, 245, 0) 70%)';

  if (resolvedTone === 'dark') {
    const preset = DARK_PALETTE_SKY[darkPalette] || DARK_PALETTE_SKY['warm-slate'];
    bg = preset.bg;
    orb1 = preset.orb1;
    orb2 = preset.orb2;

    if (effectPreview === 'heavy-storm' || (effectPreview === 'auto' && group === 'storm')) {
      bg = 'linear-gradient(160deg, #0b1019 0%, #161f2e 55%, #1d2636 100%)';
      orb1 = 'radial-gradient(circle, rgba(110, 146, 200, 0.34) 0%, rgba(110, 146, 200, 0) 70%)';
    }
  } else {
    if (effectPreview === 'heavy-storm' || (effectPreview === 'auto' && group === 'storm')) {
      bg = 'linear-gradient(155deg, #98a9be 0%, #b7c5d6 52%, #a8b7c9 100%)';
      orb1 = 'radial-gradient(circle, rgba(124, 150, 186, 0.55) 0%, rgba(124, 150, 186, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(100, 124, 158, 0.45) 0%, rgba(100, 124, 158, 0) 70%)';
    } else if (effectPreview === 'light-rain' || (effectPreview === 'auto' && (group === 'rain' || group === 'drizzle'))) {
      bg = 'linear-gradient(155deg, #c2d2e4 0%, #d8e2ee 52%, #cbd8e6 100%)';
      orb1 = 'radial-gradient(circle, rgba(126, 164, 212, 0.56) 0%, rgba(126, 164, 212, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(164, 188, 214, 0.52) 0%, rgba(164, 188, 214, 0) 70%)';
    } else if (season === 'spring') {
      bg = 'linear-gradient(155deg, #e7e9f5 0%, #f6edf2 52%, #f4efe8 100%)';
      orb1 = 'radial-gradient(circle, rgba(248, 198, 214, 0.68) 0%, rgba(248, 198, 214, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(176, 206, 240, 0.52) 0%, rgba(176, 206, 240, 0) 70%)';
    } else if (season === 'summer') {
      bg = 'linear-gradient(155deg, #cde5fa 0%, #ebf4fc 52%, #f9f3e3 100%)';
      orb1 = 'radial-gradient(circle, rgba(255, 224, 138, 0.72) 0%, rgba(255, 224, 138, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(118, 190, 248, 0.56) 0%, rgba(118, 190, 248, 0) 70%)';
    } else if (season === 'autumn') {
      bg = 'linear-gradient(155deg, #e8dfd4 0%, #f3ece4 52%, #efe5d8 100%)';
      orb1 = 'radial-gradient(circle, rgba(232, 182, 134, 0.62) 0%, rgba(232, 182, 134, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(188, 196, 208, 0.45) 0%, rgba(188, 196, 208, 0) 70%)';
    } else if (effectPreview === 'auto' && (group === 'cloudy' || group === 'fog')) {
      bg = 'linear-gradient(155deg, #d8e2ec 0%, #eaeff4 54%, #e2e8ef 100%)';
      orb1 = 'radial-gradient(circle, rgba(176, 198, 224, 0.52) 0%, rgba(176, 198, 224, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(238, 226, 208, 0.54) 0%, rgba(238, 226, 208, 0) 70%)';
    }
  }

  return (
    <div className="sky-backdrop" style={{ background: bg }} aria-hidden="true">
      <div className="sky-orb sky-orb--primary" style={{ background: orb1 }} />
      <div className="sky-orb sky-orb--secondary" style={{ background: orb2 }} />
      <WeatherEffects
        enabled={weatherEffectsEnabled}
        weatherCode={weatherCode}
        resolvedTone={resolvedTone}
        effectPreview={effectPreview}
      />
      <div className="sky-grain" />
    </div>
  );
};
