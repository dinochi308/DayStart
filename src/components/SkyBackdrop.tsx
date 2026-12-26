import React from 'react';
import { weatherCodeToZh } from '../services/weatherAggregator';

interface SkyBackdropProps {
  weatherCode: number;
  resolvedTone: 'light' | 'dark';
}

export const SkyBackdrop: React.FC<SkyBackdropProps> = ({ weatherCode, resolvedTone }) => {
  const { group } = weatherCodeToZh(weatherCode);

  let bg = 'linear-gradient(155deg, #d7e8f8 0%, #edf4fb 52%, #f6f2eb 100%)';
  let orb1 = 'radial-gradient(circle, rgba(255, 224, 158, 0.72) 0%, rgba(255, 224, 158, 0) 70%)';
  let orb2 = 'radial-gradient(circle, rgba(132, 186, 245, 0.58) 0%, rgba(132, 186, 245, 0) 70%)';

  if (resolvedTone === 'dark') {
    if (group === 'rain' || group === 'storm' || group === 'drizzle') {
      bg = 'linear-gradient(160deg, #0b1320 0%, #152132 52%, #1a2739 100%)';
      orb1 = 'radial-gradient(circle, rgba(84, 134, 198, 0.42) 0%, rgba(84, 134, 198, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(64, 96, 138, 0.35) 0%, rgba(64, 96, 138, 0) 70%)';
    } else if (group === 'clear') {
      bg = 'linear-gradient(160deg, #0a1426 0%, #12243f 54%, #1a3052 100%)';
      orb1 = 'radial-gradient(circle, rgba(96, 165, 250, 0.38) 0%, rgba(96, 165, 250, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(244, 188, 122, 0.22) 0%, rgba(244, 188, 122, 0) 70%)';
    } else {
      bg = 'linear-gradient(160deg, #0e1624 0%, #182538 55%, #1d2b40 100%)';
      orb1 = 'radial-gradient(circle, rgba(114, 152, 206, 0.34) 0%, rgba(114, 152, 206, 0) 70%)';
      orb2 = 'radial-gradient(circle, rgba(90, 120, 162, 0.28) 0%, rgba(90, 120, 162, 0) 70%)';
    }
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
