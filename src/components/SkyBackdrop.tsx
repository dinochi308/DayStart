import React from 'react';
import { DarkPalette } from '../types';
import { weatherCodeToZh } from '../services/weatherAggregator';

interface SkyBackdropProps {
  weatherCode: number;
  resolvedTone: 'light' | 'dark';
  darkPalette: DarkPalette;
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
}) => {
  const { group } = weatherCodeToZh(weatherCode);

  let bg = 'linear-gradient(155deg, #d7e8f8 0%, #edf4fb 52%, #f6f2eb 100%)';
  let orb1 = 'radial-gradient(circle, rgba(255, 224, 158, 0.72) 0%, rgba(255, 224, 158, 0) 70%)';
  let orb2 = 'radial-gradient(circle, rgba(132, 186, 245, 0.58) 0%, rgba(132, 186, 245, 0) 70%)';

  if (resolvedTone === 'dark') {
    const preset = DARK_PALETTE_SKY[darkPalette] || DARK_PALETTE_SKY['warm-slate'];
    bg = preset.bg;
    orb1 = preset.orb1;
    orb2 = preset.orb2;
  } else {
    if (group === 'rain' || group === 'storm' || group === 'drizzle') {
      bg = 'linear-gradient(155deg, #c6d5e6 0%, #dbe4ee 52%, #cfdbe8 100%)';
      orb1 = 'radial-gradient(circle, rgba(126, 164, 212, 0.56) 0%, rgba(126, 164, 212, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(164, 188, 214, 0.52) 0%, rgba(164, 188, 214, 0) 70%)';
    } else if (group === 'cloudy' || group === 'fog') {
      bg = 'linear-gradient(155deg, #d8e2ec 0%, #eaeff4 54%, #e2e8ef 100%)';
      orb1 = 'radial-gradient(circle, rgba(176, 198, 224, 0.52) 0%, rgba(176, 198, 224, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(238, 226, 208, 0.54) 0%, rgba(238, 226, 208, 0) 70%)';
    }
  }

  return (
    <div className="sky-backdrop" style={{ background: bg }} aria-hidden="true">
      <div className="sky-orb sky-orb--primary" style={{ background: orb1 }} />
      <div className="sky-orb sky-orb--secondary" style={{ background: orb2 }} />
      <div className="sky-grain" />
    </div>
  );
};
