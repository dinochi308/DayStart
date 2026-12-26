import React from 'react';
import { DarkPalette, EffectPreview } from '../types';
import { WeatherEffects } from './WeatherEffects';

interface SkyBackdropProps {
  weatherCode: number;
  rainProb: number;
  resolvedTone: 'light' | 'dark';
  palette: DarkPalette;
  weatherEffectsEnabled: boolean;
  effectPreview: EffectPreview;
}

const LIGHT_PALETTE_SKY: Record<DarkPalette, { bg: string; orb1: string; orb2: string }> = {
  'warm-slate': {
    bg: 'linear-gradient(155deg, #fdf8ee 0%, #faf1df 56%, #f6e7ce 100%)',
    orb1: 'radial-gradient(circle, rgba(240, 186, 120, 0.34) 0%, rgba(240, 186, 120, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(245, 206, 174, 0.28) 0%, rgba(245, 206, 174, 0) 70%)',
  },
  forest: {
    bg: 'linear-gradient(155deg, #f1f5f0 0%, #e9f0e8 56%, #e2ece1 100%)',
    orb1: 'radial-gradient(circle, rgba(140, 182, 144, 0.28) 0%, rgba(140, 182, 144, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(188, 212, 184, 0.28) 0%, rgba(188, 212, 184, 0) 70%)',
  },
  'dusk-plum': {
    bg: 'linear-gradient(155deg, #fcf2f0 0%, #f9eae7 56%, #f4e1de 100%)',
    orb1: 'radial-gradient(circle, rgba(232, 164, 160, 0.3) 0%, rgba(232, 164, 160, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(244, 202, 186, 0.28) 0%, rgba(244, 202, 186, 0) 70%)',
  },
  midnight: {
    bg: 'linear-gradient(155deg, #f0f5fa 0%, #e8f0f8 56%, #e0eaf5 100%)',
    orb1: 'radial-gradient(circle, rgba(138, 178, 216, 0.3) 0%, rgba(138, 178, 216, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(186, 212, 238, 0.28) 0%, rgba(186, 212, 238, 0) 70%)',
  },
  obsidian: {
    bg: 'linear-gradient(155deg, #f4f3f1 0%, #eeede9 56%, #e8e6e1 100%)',
    orb1: 'radial-gradient(circle, rgba(196, 192, 186, 0.24) 0%, rgba(196, 192, 186, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(212, 209, 204, 0.22) 0%, rgba(212, 209, 204, 0) 70%)',
  },
};

const DARK_PALETTE_SKY: Record<DarkPalette, { bg: string; orb1: string; orb2: string }> = {
  'warm-slate': {
    bg: 'linear-gradient(160deg, #141210 0%, #191512 58%, #1e1915 100%)',
    orb1: 'radial-gradient(circle, rgba(232, 154, 84, 0.16) 0%, rgba(232, 154, 84, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(168, 140, 114, 0.12) 0%, rgba(168, 140, 114, 0) 70%)',
  },
  forest: {
    bg: 'linear-gradient(160deg, #101512 0%, #141c17 58%, #18211c 100%)',
    orb1: 'radial-gradient(circle, rgba(125, 163, 126, 0.18) 0%, rgba(125, 163, 126, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(176, 196, 168, 0.1) 0%, rgba(176, 196, 168, 0) 70%)',
  },
  'dusk-plum': {
    bg: 'linear-gradient(160deg, #151116 0%, #1c161f 58%, #221b26 100%)',
    orb1: 'radial-gradient(circle, rgba(194, 146, 176, 0.18) 0%, rgba(194, 146, 176, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(214, 160, 164, 0.11) 0%, rgba(214, 160, 164, 0) 70%)',
  },
  midnight: {
    bg: 'linear-gradient(160deg, #0f131a 0%, #141a24 58%, #18202c 100%)',
    orb1: 'radial-gradient(circle, rgba(124, 166, 209, 0.18) 0%, rgba(124, 166, 209, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(154, 184, 214, 0.1) 0%, rgba(154, 184, 214, 0) 70%)',
  },
  obsidian: {
    bg: 'linear-gradient(160deg, #0a0a0a 0%, #0f0f0f 58%, #131313 100%)',
    orb1: 'radial-gradient(circle, rgba(212, 212, 212, 0.08) 0%, rgba(212, 212, 212, 0) 70%)',
    orb2: 'radial-gradient(circle, rgba(160, 160, 160, 0.06) 0%, rgba(160, 160, 160, 0) 70%)',
  },
};

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({
  weatherCode,
  rainProb,
  resolvedTone,
  palette,
  weatherEffectsEnabled,
  effectPreview,
}) => {
  const table = resolvedTone === 'dark' ? DARK_PALETTE_SKY : LIGHT_PALETTE_SKY;
  const preset = table[palette] || table['warm-slate'];

  return (
    <div className="sky-backdrop" style={{ background: preset.bg }} aria-hidden="true">
      <div className="sky-orb sky-orb--primary" style={{ background: preset.orb1 }} />
      <div className="sky-orb sky-orb--secondary" style={{ background: preset.orb2 }} />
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
