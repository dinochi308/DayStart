import { useState } from 'react';
import { CalendarCheck, Footprints, ArrowUpRight, ArrowDownLeft, Droplets, Plus, Check, X, Pencil } from 'lucide-react';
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

interface PrepItem {
  id: string;
  text: string;
}

interface PrepStore {
  date: string;
  checked: string[];
  custom: PrepItem[];
  hidden: string[];
  edits: Record<string, string>;
}

const EMPTY_PREP: PrepStore = { date: '', checked: [], custom: [], hidden: [], edits: {} };

/** 讀取準備清單儲存（相容舊版 daystart_prep_v1 的勾選紀錄） */
function loadPrepStore(): PrepStore {
  try {
    const raw = window.localStorage.getItem('daystart_prep_v2');
    if (raw) {
      const p = JSON.parse(raw) as Partial<PrepStore>;
      return {
        date: typeof p.date === 'string' ? p.date : '',
        checked: Array.isArray(p.checked) ? p.checked : [],
        custom: Array.isArray(p.custom)
          ? p.custom.filter((c): c is PrepItem => Boolean(c && typeof c.id === 'string' && typeof c.text === 'string'))
          : [],
        hidden: Array.isArray(p.hidden) ? p.hidden : [],
        edits: p.edits && typeof p.edits === 'object' ? p.edits : {},
      };
    }
    const legacy = window.localStorage.getItem('daystart_prep_v1');
    if (legacy) {
      const p = JSON.parse(legacy) as { date?: string; ids?: string[] };
      return {
        ...EMPTY_PREP,
        date: typeof p.date === 'string' ? p.date : '',
        checked: Array.isArray(p.ids) ? p.ids : [],
      };
    }
  } catch {
    // ignore malformed storage
  }
  return EMPTY_PREP;
}

export function TomorrowList({ plan }: { plan: PlanProps }) {
  const { tomorrow, settings, weather } = plan;
  const [initialStore] = useState(loadPrepStore);
  const [store, setStore] = useLocalStorage<PrepStore>('daystart_prep_v2', initialStore);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const current: PrepStore = store.date === tomorrow.date ? store : { ...EMPTY_PREP, date: tomorrow.date };
  const update = (fn: (s: PrepStore) => PrepStore) => {
    setStore({ ...fn(current), date: tomorrow.date });
  };

  const autoItems = preparation(tomorrow, settings, weather);
  const defaultTexts = Array.from(
    new Set((settings.defaultPrepItems ?? []).map((t) => t.trim()).filter(Boolean))
  );
  const items: PrepItem[] = [
    ...autoItems,
    ...defaultTexts
      .filter((text) => !autoItems.some((a) => a.text === text))
      .map((text) => ({ id: `default:${text}`, text })),
    ...current.custom,
  ]
    .filter((item) => !current.hidden.includes(item.id))
    .map((item) => ({ ...item, text: current.edits[item.id] ?? item.text }));

  const count = items.filter((i) => current.checked.includes(i.id)).length;
  const isCustom = (id: string) => id.startsWith('custom-');

  const toggle = (id: string) => {
    update((s) => ({
      ...s,
      checked: s.checked.includes(id) ? s.checked.filter((x) => x !== id) : [...s.checked, id],
    }));
  };

  const submitAdd = () => {
    const text = draft.trim();
    if (!text) return;
    const id = `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    update((s) => ({ ...s, custom: [...s.custom, { id, text }] }));
    setDraft('');
    setAdding(false);
  };

  const removeItem = (item: PrepItem) => {
    if (editingId === item.id) setEditingId(null);
    update((s) => ({
      ...s,
      custom: s.custom.filter((c) => c.id !== item.id),
      hidden: isCustom(item.id) ? s.hidden : Array.from(new Set([...s.hidden, item.id])),
      checked: s.checked.filter((id) => id !== item.id),
    }));
  };

  const startEdit = (item: PrepItem) => {
    setAdding(false);
    setEditingId(item.id);
    setEditDraft(item.text);
  };

  const commitEdit = (item: PrepItem) => {
    const text = editDraft.trim();
    if (!text) {
      setEditingId(null);
      return;
    }
    update((s) => {
      if (isCustom(item.id)) {
        return { ...s, custom: s.custom.map((c) => (c.id === item.id ? { ...c, text } : c)) };
      }
      return { ...s, edits: { ...s.edits, [item.id]: text } };
    });
    setEditingId(null);
  };

  const handleEditKey = (e: React.KeyboardEvent<HTMLInputElement>, item: PrepItem) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEdit(item);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setEditingId(null);
    }
  };

  return <div className="prep">
    <div className="card-kicker">
      <span className="card-kicker__left"><CalendarCheck size={16} /> 明日準備清單</span>
      <div className="prep-kicker-actions">
        <span className="layer-pill tabular">{items.length > 0 && count === items.length ? '準備好了！' : count + ' / ' + items.length}</span>
        <button
          type="button"
          className="layer-pill layer-pill--link prep-add-toggle"
          aria-expanded={adding}
          onClick={() => { setAdding((v) => !v); setDraft(''); setEditingId(null); }}
        >
          <Plus size={13} /> 新增
        </button>
      </div>
    </div>
    <p className="plan-summary">{tomorrow.date.slice(5).replace('-', '/')} · {tomorrow.reasonTitle}</p>
    {items.map((item) => {
      const isChecked = current.checked.includes(item.id);
      const isEditing = editingId === item.id;
      return (
        <div className={`prep-row${isEditing ? ' prep-row--editing' : ''}`} key={item.id}>
          <input
            type="checkbox"
            className="prep-checkbox"
            checked={isChecked}
            aria-label={`勾選 ${item.text}`}
            onChange={() => toggle(item.id)}
          />
          {isEditing ? (
            <>
              <input
                type="text"
                className="prep-text-input"
                autoFocus
                value={editDraft}
                aria-label="編輯準備事項"
                onChange={(e) => setEditDraft(e.target.value)}
                onKeyDown={(e) => handleEditKey(e, item)}
              />
              <div className="prep-actions">
                <button type="button" className="prep-icon-btn" aria-label="確認修改" title="確認" onClick={() => commitEdit(item)}>
                  <Check size={14} />
                </button>
                <button type="button" className="prep-icon-btn" aria-label="取消修改" title="取消" onClick={() => setEditingId(null)}>
                  <X size={14} />
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                className={`prep-text${isChecked ? ' prep-text--done' : ''}`}
                title="點擊編輯"
                onClick={() => startEdit(item)}
              >
                {item.text}
              </button>
              <div className="prep-actions">
                <button type="button" className="prep-icon-btn" aria-label={`編輯 ${item.text}`} title="編輯" onClick={() => startEdit(item)}>
                  <Pencil size={13} />
                </button>
                <button type="button" className="prep-icon-btn" aria-label={`刪除 ${item.text}`} title="刪除" onClick={() => removeItem(item)}>
                  <X size={14} />
                </button>
              </div>
            </>
          )}
        </div>
      );
    })}
    {adding && (
      <div className="prep-row prep-row--editing prep-row--adding">
        <span className="prep-plus-mark" aria-hidden="true"><Plus size={14} /></span>
        <input
          type="text"
          className="prep-text-input"
          autoFocus
          placeholder="新增準備事項，按 Enter 確認"
          aria-label="新增準備事項"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submitAdd();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setAdding(false);
              setDraft('');
            }
          }}
        />
        <div className="prep-actions">
          <button type="button" className="prep-icon-btn" aria-label="確認新增" title="確認" disabled={!draft.trim()} onClick={submitAdd}>
            <Check size={14} />
          </button>
          <button type="button" className="prep-icon-btn" aria-label="取消新增" title="取消" onClick={() => { setAdding(false); setDraft(''); }}>
            <X size={14} />
          </button>
        </div>
      </div>
    )}
    {!adding && items.length === 0 && (
      <div className="subtle-note">清單目前是空的，點「＋ 新增」加入明天要準備的事項。</div>
    )}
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
