import { useId } from 'react';

export function SnowCap({ dark, mirror = false, thin = false }: {
  dark: boolean; mirror?: boolean; thin?: boolean;
}) {
  const id = useId();
  const ridge = 'M2 37 Q2 16 23 13 Q38 3 60 9 C81 -2 107 0 126 8 Q143 14 163 9 Q183 4 200 10 C224 17 240 5 265 7 Q284 -3 308 5 Q320 11 339 9 Q366 2 386 12 Q401 13 409 20 Q418 28 418 38';
  return (
    <svg className={(thin ? 'banner-winter-cap' : 'winter-snow-cap') +
      (mirror ? ' season-ornament--mirror' : '')}
      viewBox="0 0 420 44" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".43" stopColor={dark ? '#eaf3ff' : '#f7fcff'} />
          <stop offset=".78" stopColor={dark ? '#bccfe5' : '#d4e5f5'} />
          <stop offset="1" stopColor={dark ? '#95adc9' : '#b8ccdf'} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id})`} d={ridge + `
        C418 45 409 45 405 38 Q398 28 383 30
        C360 36 356 22 330 28 Q307 37 288 30
        C263 21 249 34 225 29 Q210 25 195 31
        C169 41 164 24 138 29 Q124 33 106 28
        C85 23 82 34 60 31 Q43 26 29 31
        Q17 32 13 40 C9 46 1 44 2 37Z`} />
      <path d={ridge} transform="translate(5 3) scale(.976 .88)" stroke="white"
        strokeOpacity={dark ? .64 : .95} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M20 30 Q37 23 56 28 Q69 32 81 27 M164 29 Q178 35 193 28 M280 25 Q309 36 326 26 M382 27 Q399 24 407 34"
        stroke="#91b0d1" strokeOpacity=".2" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
