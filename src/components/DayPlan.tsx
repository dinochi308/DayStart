import { useState } from 'react';
import { CalendarCheck, Footprints, ArrowUpRight, ArrowDownLeft, Droplets } from 'lucide-react';
import type { AggregatedWeather, DayWorkStatus, UserSettings } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { addDays, formatDateKey, parseDateKey } from '../data/taiwanHolidays';
import { clock, isNightAt, nextHours, pointAt, preparation, workPlan } from '../services/dayPlan';
import { HourlyChart, renderWeatherIcon } from './HourlyChart';
import { weatherCodeToZh } from '../services/weatherAggregator';

export interface PlanProps {
  settings: UserSettings;
  now: Date;
  weather: AggregatedWeather | null;
  yesterday: DayWorkStatus;
  today: DayWorkStatus;
  tomorrow: DayWorkStatus;
}

export function Commute({ plan, onSchedule }: { plan: PlanProps; onSchedule: () => void }) {
  const { settings, yesterday, today, tomorrow, weather, now } = plan;
  const shifts = [yesterday, today, tomorrow].map(day => workPlan(day, settings));
  const current = shifts.find(s => s && s.finish >= now);
  const day = (d: Date) => formatDateKey(d) === today.date ? '今天' :
    formatDateKey(d) === tomorrow.date ? '明天' : formatDateKey(d) === yesterday.date ? '昨天' : '後天';
  const legs = shifts.flatMap(s => !s || s.remote ? [] : [
    { time: s.leave, outbound: true, shift: s }, { time: s.finish, outbound: false, shift: s },
  ]).filter(l => l.time >= now || (l.outbound && l.shift.begin >= now))
    .sort((a,b) => +a.time - +b.time).slice(0, 2);
  return <>
    <div className="card-kicker">
      <span className="card-kicker__left"><Footprints size={16} /> 通勤天氣</span>
      <button className="layer-pill layer-pill--link" onClick={onSchedule}>查看班表 ›</button>
    </div>
    {current && <p className="plan-summary">{day(current.begin)} · {current.label} {clock(current.begin)}–{current.date !== formatDateKey(current.finish) && '次日 '}{clock(current.finish)}
      {settings.smartShifts && settings.morningNotifyEnabled && current.remind > now && <> · {day(current.remind)} {clock(current.remind)} 提醒</>}</p>}
    {legs.length ? <div className="travel-legs">{legs.map(({ time, outbound }) => {
      const point = weather && pointAt(weather, time);
      const Icon = outbound ? ArrowUpRight : ArrowDownLeft;
      return <div key={+time + String(outbound)} className="trip">
        <span className="trip-label"><Icon size={15} />{day(time)}{outbound ? '出門' : '下班'} · {clock(time)}</span>
        {point ? <><strong>{renderWeatherIcon(point.weatherCode, 19, point.precipProb, weather && isNightAt(weather, formatDateKey(time) + 'T' + clock(time)) || false)} {Math.round(point.temp)}°C</strong>
          <span><Droplets size={13} />降雨 {point.precipProb}%{point.precipProb > 40 && ' · 帶傘'}</span></> :
          <span>暫無此時段預報</span>}
      </div>;
    })}</div> : <p className="card-body">{current?.remote ? '居家辦公，該班免通勤。' : '今明兩天暫無待出發的通勤行程。'}</p>}
    <div className="subtle-note plan-foot">{settings.location.name} · 依出發時段預報，單程 {settings.commuteMinutes ?? 30} 分鐘，可在設定調整。</div>
  </>;
}

export function TomorrowList({ plan }: { plan: PlanProps }) {
  const { tomorrow, settings, weather } = plan;
  const items = preparation(tomorrow, settings, weather);
  const [saved, save] = useLocalStorage<{ date: string; ids: string[] }>('daystart_prep_v1', { date: '', ids: [] });
  const checked = saved.date === tomorrow.date ? saved.ids : [];
  const count = items.filter(i => checked.includes(i.id)).length;
  return <div className="prep">
    <div className="card-kicker">
      <span className="card-kicker__left"><CalendarCheck size={16} /> 明日準備清單</span>
      <span className="layer-pill tabular">{count === items.length ? '準備好了！' : count + ' / ' + items.length}</span>
    </div>
    <p className="plan-summary">{tomorrow.date.slice(5).replace('-', '/')} · {tomorrow.reasonTitle}</p>
    {items.map(item => <label key={item.id}>
      <input type="checkbox" checked={checked.includes(item.id)} onChange={() => save({
        date: tomorrow.date, ids: checked.includes(item.id) ? checked.filter(id => id !== item.id) : [...checked, item.id],
      })} /><span>{item.text}</span>
    </label>)}
    {!weather && <div className="subtle-note">天氣恢復後會補上雨具與穿搭提醒。</div>}
  </div>;
}

export function Forecast({ weather, now }: { weather: AggregatedWeather; now: Date }) {
  const [weekly, setWeekly] = useState(false);
  const hours = nextHours(weather, now).filter(p => p !== undefined);
  const low = Math.min(...weather.week.map(d => d.minTemp));
  const high = Math.max(...weather.week.map(d => d.maxTemp));
  const pct = (delta: number) => 100 * delta / Math.max(1, high - low) + '%';
  return <>
    <div className="card-kicker">
      <span className="card-kicker__left"><Droplets size={15}/> 天氣預報</span>
      <div className="glass-pill forecast-toggle">
        {['24 小時', '一週'].map((title, i) => <button key={title} className="segmented-nav__btn"
          aria-pressed={weekly === Boolean(i)} onClick={() => setWeekly(Boolean(i))}>{title}</button>)}
      </div>
    </div>
    {weekly ? <>
      {Array.from({ length: 7 }, (_, i) => {
        const date = addDays(weather.today.date, i);
        const d = weather.week.find(v => v.date === date);
        return <div className="week-row tabular" key={date}>
          <span>{i === 0 ? '今天' : i === 1 ? '明天' : '週' + '日一二三四五六'[parseDateKey(date).getDay()]}</span>
          {d ? <><span title={weatherCodeToZh(d.weatherCode).label} aria-label={weatherCodeToZh(d.weatherCode).label}>{renderWeatherIcon(d.weatherCode, 18)}</span>
            <span className="week-rain">{d.maxRainProb == null ? '—' : d.maxRainProb + '%'}</span>
            <span>{d.minTemp}°</span><span className="week-track"><i style={{ left: pct(d.minTemp - low), width: pct(d.maxTemp - d.minTemp) }} /></span>
            <strong>{d.maxTemp}°</strong></> : <span style={{gridColumn:'2/-1'}}>暫無預報</span>}
        </div>;
      })}
      <p className="subtle-note plan-foot">各日降雨機率與高低溫 · 依曆日統計，與氣象署滾動 24 小時區間不同。</p>
    </> : <>
      <HourlyChart points={hours} weather={weather} now={formatDateKey(now) + 'T' + clock(now)} />
      {hours.length < 24 && <p className="subtle-note">部分時段暫無預報</p>}
    </>}
  </>;
}
