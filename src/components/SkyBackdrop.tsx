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

  // Warm Butter-Cream Capybara Signature Backdrop
  let bg = 'linear-gradient(155deg, #fff9e6 0%, #fdf0d2 52%, #fbe0b7 100%)';
  let orb1 = 'radial-gradient(circle, rgba(255, 214, 134, 0.72) 0%, rgba(255, 214, 134, 0) 70%)';
  let orb2 = 'radial-gradient(circle, rgba(252, 198, 172, 0.56) 0%, rgba(252, 198, 172, 0) 70%)';

  if (resolvedTone === 'dark') {
    const preset = DARK_PALETTE_SKY[darkPalette] || DARK_PALETTE_SKY['warm-slate'];
    bg = preset.bg;
    orb1 = preset.orb1;
    orb2 = preset.orb2;

    if (effectPreview === 'heavy-storm' || (effectPreview === 'auto' && group === 'storm')) {
      bg = 'linear-gradient(160deg, #12151f 0%, #1c2230 55%, #242936 100%)';
      orb1 = 'radial-gradient(circle, rgba(180, 165, 140, 0.28) 0%, rgba(180, 165, 140, 0) 70%)';
    }
  } else {
    if (effectPreview === 'heavy-storm' || (effectPreview === 'auto' && group === 'storm')) {
      bg = 'linear-gradient(155deg, #dcd9d0 0%, #e7e2d6 52%, #d5d8de 100%)';
      orb1 = 'radial-gradient(circle, rgba(168, 184, 206, 0.58) 0%, rgba(168, 184, 206, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(230, 202, 160, 0.45) 0%, rgba(230, 202, 160, 0) 70%)';
    } else if (effectPreview === 'light-rain' || (effectPreview === 'auto' && (group === 'rain' || group === 'drizzle'))) {
      bg = 'linear-gradient(155deg, #f3efe4 0%, #e8eef4 54%, #f7ebd9 100%)';
      orb1 = 'radial-gradient(circle, rgba(154, 198, 236, 0.55) 0%, rgba(154, 198, 236, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(248, 212, 166, 0.52) 0%, rgba(248, 212, 166, 0) 70%)';
    } else if (season === 'spring') {
      bg = 'linear-gradient(155deg, #fff6eb 0%, #fdefec 52%, #fce6cf 100%)';
      orb1 = 'radial-gradient(circle, rgba(252, 196, 208, 0.65) 0%, rgba(252, 196, 208, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(255, 224, 162, 0.58) 0%, rgba(255, 224, 162, 0) 70%)';
    } else if (season === 'summer') {
      bg = 'linear-gradient(155deg, #fff9e3 0%, #fef3d4 52%, #e6f2fb 100%)';
      orb1 = 'radial-gradient(circle, rgba(255, 214, 120, 0.72) 0%, rgba(255, 214, 120, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(154, 208, 248, 0.46) 0%, rgba(154, 208, 248, 0) 70%)';
    } else if (season === 'autumn') {
      bg = 'linear-gradient(155deg, #fcf3e3 0%, #f9e8ce 52%, #f4d8b8 100%)';
      orb1 = 'radial-gradient(circle, rgba(242, 184, 122, 0.65) 0%, rgba(242, 184, 122, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(244, 208, 164, 0.52) 0%, rgba(244, 208, 164, 0) 70%)';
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
