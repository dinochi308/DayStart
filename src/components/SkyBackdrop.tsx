import React from 'react';
import { DarkPalette, SeasonKey, WeatherFxPreview } from '../types';
import { SEASON_BG_URLS } from '../config/seasonBackgrounds';
import { WeatherEffects } from './WeatherEffects';
import { SummerWaterCanvas } from './SummerWaterCanvas';

interface SkyBackdropProps {
  weatherCode: number;
  resolvedTone: 'light' | 'dark';
  night: boolean;
  palette: DarkPalette;
  activeSeason: SeasonKey;
  weatherEffectsEnabled: boolean;
  weatherFxPreview: WeatherFxPreview;
}

// Subtle theme-harmonizing tint veil (NEVER obscures or blurs the watercolor background artwork!)
const LIGHT_PALETTE_VEIL: Record<DarkPalette, string> = {
  'warm-slate': 'rgba(253, 248, 238, 0.08)',
  forest: 'rgba(241, 245, 240, 0.1)',
  'dusk-plum': 'rgba(252, 242, 240, 0.1)',
  midnight: 'rgba(240, 245, 250, 0.1)',
  obsidian: 'rgba(244, 243, 241, 0.1)',
};

// Dark mode translucent scrim strictly within 0.35–0.45 so background illustration stays crisp & visible
const DARK_PALETTE_SCRIM: Record<DarkPalette, string> = {
  'warm-slate': 'rgba(14, 12, 10, 0.42)',
  forest: 'rgba(10, 15, 12, 0.42)',
  'dusk-plum': 'rgba(16, 12, 18, 0.42)',
  midnight: 'rgba(11, 14, 20, 0.42)',
  obsidian: 'rgba(12, 14, 18, 0.40)',
};

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({
  weatherCode,
  resolvedTone,
  night,
  palette,
  activeSeason,
  weatherEffectsEnabled,
  weatherFxPreview,
}) => {
  const isDark = resolvedTone === 'dark';
  const bgUrl = SEASON_BG_URLS[activeSeason] || SEASON_BG_URLS.winter;
  const scrimColor = isDark
    ? DARK_PALETTE_SCRIM[palette] || DARK_PALETTE_SCRIM.obsidian
    : LIGHT_PALETTE_VEIL[palette] || LIGHT_PALETTE_VEIL['warm-slate'];

  return (
    <>
      {/* Layer -10: Crisp High-Res Seasonal Watercolor Artwork (Zero Blur!)
          Kept as static fallback; summer replaces it with the WebGL water layer below. */}
      <div
        className="season-bg-layer"
        style={{ backgroundImage: `url("${bgUrl}")` }}
        aria-hidden="true"
      >
        <div className="season-bg-scrim" style={{ background: scrimColor }} />
      </div>

      {/* Layer -9 (summer only): Single full-screen WebGL water refraction canvas.
          Renders nothing on mobile / prefers-reduced-motion, leaving the static layer above. */}
      {activeSeason === 'summer' && (
        <SummerWaterCanvas imageUrl={bgUrl} scrimColor={scrimColor} />
      )}

      {/* Layer -5: Independent Dynamic Weather Rendering Layer (Clear / Cloudy / Rain / Storm / Snow) */}
      <WeatherEffects
        enabled={weatherEffectsEnabled}
        weatherCode={weatherCode}
        resolvedTone={resolvedTone}
        night={night}
        weatherFxPreview={weatherFxPreview}
      />
    </>
  );
};
