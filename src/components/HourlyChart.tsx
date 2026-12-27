import React from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSun, CloudMoon, Moon, Snowflake, Sun } from 'lucide-react';
import { AggregatedWeather, HourlyPoint } from '../types';
import { isNightAt } from '../services/dayPlan';
import { resolveWeatherDisplay, weatherCodeToZh } from '../services/weatherAggregator';

interface HourlyChartProps {
  points: HourlyPoint[];
  weather: AggregatedWeather;
  now: string;
}

export function renderWeatherIcon(code: number, size = 18, rainProb?: number, night = false) {
  const { group } =
    rainProb !== undefined ? resolveWeatherDisplay(code, rainProb) : weatherCodeToZh(code);
  switch (group) {
    case 'clear':
      if (night) return <Moon size={size} strokeWidth={1.8} style={{ color: 'var(--accent-blue)' }} />;
      return <Sun size={size} strokeWidth={1.8} style={{ color: 'var(--accent-amber)' }} />;
    case 'partly':
      if (night) return <CloudMoon size={size} strokeWidth={1.8} style={{ color: 'var(--accent-blue)' }} />;
      return <CloudSun size={size} strokeWidth={1.8} style={{ color: 'var(--accent-amber)' }} />;
    case 'cloudy':
      return <Cloud size={size} strokeWidth={1.8} style={{ color: 'var(--ink-secondary)' }} />;
    case 'fog':
      return <CloudFog size={size} strokeWidth={1.8} style={{ color: 'var(--ink-secondary)' }} />;
    case 'drizzle':
      return <CloudDrizzle size={size} strokeWidth={1.8} style={{ color: 'var(--accent-blue)' }} />;
    case 'rain':
      return <CloudRain size={size} strokeWidth={1.8} style={{ color: 'var(--accent-blue)' }} />;
    case 'storm':
      return <CloudLightning size={size} strokeWidth={1.8} style={{ color: 'var(--accent-amber)' }} />;
    case 'snow':
      return <Snowflake size={size} strokeWidth={1.8} style={{ color: 'var(--accent-blue)' }} />;
  }
}

export const HourlyChart: React.FC<HourlyChartProps> = ({ points, weather, now }) => {
  const nowHour = Number(now.slice(11, 13));
  const items = points;

  if (!items.length) return null;

  const temps = items.map((p) => p.temp);
  const minT = Math.min(...temps);
  const maxT = Math.max(...temps);
  const span = Math.max(2, maxT - minT);

  const svgW = items.length * 68 - 6;
  const svgH = 68;
  const padX = 31;
  const padY = 14;

  const coords = items.map((p, idx) => {
    const x = padX + (idx / Math.max(1, items.length - 1)) * (svgW - padX * 2);
    const y = padY + ((maxT - p.temp) / span) * (svgH - padY * 2);
    return { x, y, point: p };
  });

  // Smooth cubic path
  const pathD = coords
    .map((c, i) => {
      if (i === 0) return `M ${c.x} ${c.y}`;
      const prev = coords[i - 1];
      const cx = (prev.x + c.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${c.y}, ${c.x} ${c.y}`;
    })
    .join(' ');

  const areaD = `${pathD} L ${coords[coords.length - 1].x} ${svgH} L ${coords[0].x} ${svgH} Z`;

  return (
    <div className="forecast-scroll" tabIndex={0} aria-label="未來 24 小時逐時預報">
    <div style={{ width: svgW }}>
      {/* Delicate Apple Temperature Ribbon SVG */}
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        style={{ width: '100%', height: 68, overflow: 'visible', display: 'block' }}
        aria-label="未來 24 小時氣溫曲線"
      >
        <defs>
          <linearGradient id="tempRibbonFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-blue)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--accent-blue)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaD} fill="url(#tempRibbonFill)" />
        <path
          d={pathD}
          fill="none"
          stroke="var(--accent-blue)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {coords.map(({ x, y, point }) =>
          point.hour === nowHour ? (
            <g key={point.time}>
              <circle cx={x} cy={y} r="7" fill="var(--accent-blue)" opacity="0.22" />
              <circle cx={x} cy={y} r="3.8" fill="var(--accent-blue)" />
            </g>
          ) : null
        )}
      </svg>

      {/* Scrollable hourly pills */}
      <div className="hourly-scroll">
        {items.map((p) => {
          const isNow = p.hour === nowHour;
          return (
            <div key={p.time} className={`hour-col ${isNow ? 'hour-col--now' : ''}`}>
              <span className="hour-col__time tabular">
                {isNow ? '現在' : p.hour === 0 ? '明日 0時' : `${String(p.hour).padStart(2, '0')}:00`}
              </span>
              {renderWeatherIcon(p.weatherCode, 18, p.precipProb, isNow ? isNightAt(weather, now, true) : isNightAt(weather, p.time))}
              <span className="hour-col__rain tabular">
                {p.precipProb >= 15 ? `${p.precipProb}%` : ''}
              </span>
              <span className="hour-col__temp tabular">{Math.round(p.temp)}°</span>
            </div>
          );
        })}
      </div>
    </div>
    </div>
  );
};
