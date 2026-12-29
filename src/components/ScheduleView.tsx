import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CalendarEvent,
  CalendarSubscription,
  ShiftCode,
  ShiftEntry,
  WorkMode,
} from '../types';
import { formatDateKey, getHolidayInfo, isOfficialRedDay, parseDateKey } from '../data/taiwanHolidays';
import {
  SHIFT_PRESETS,
  exportScheduleToICS,
  fetchIcalUrl,
  parseICS,
  resolveDayWorkStatus,
} from '../services/calendarService';
import { CapybaraMascot } from './CapybaraMascot';
import {
  buildAndroidAlarmIntentUrl,
  buildGoogleCalendarAlarmUrl,
  buildGoogleCalendarDayEventUrl,
  downloadMorningAlarmICS,
  exportCombinedScheduleAndAlarmICS,
  isAndroidDevice,
} from '../services/quickLinkService';

interface ScheduleViewProps {
  workMode: WorkMode;
  onChangeWorkMode: (mode: WorkMode) => void;
  shifts: Record<string, ShiftEntry>;
  onSetShift: (dateKey: string, shift: ShiftEntry | null) => void;
  events: CalendarEvent[];
  onAddEvents: (newEvents: CalendarEvent[]) => void;
  onDeleteEvent: (id: string) => void;
  subscriptions: CalendarSubscription[];
  onUpdateSubscriptions: (subs: CalendarSubscription[]) => void;
  weekdayNotifyTime?: string;
  holidayNotifyTime?: string;
  useHolidayDelayTime?: boolean;
  mascotName?: string;
}

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const SHIFT_CODES: ShiftCode[] = ['morning', 'afternoon', 'night', 'overnight', 'remote', 'off', 'leave'];

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  workMode,
  onChangeWorkMode,
  shifts,
  onSetShift,
  events,
  onAddEvents,
  onDeleteEvent,
  subscriptions,
  onUpdateSubscriptions,
  weekdayNotifyTime = '07:30',
  holidayNotifyTime = '09:00',
  useHolidayDelayTime = true,
  mascotName = '巴拉',
}) => {
  const todayKey = formatDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // New event form state
  const [eventTitle, setEventTitle] = useState('');
  const [eventTime, setEventTime] = useState('');
  const [eventLocation, setEventLocation] = useState('');

  // Calendar linking state
  const [icalName, setIcalName] = useState('');
  const [icalUrl, setIcalUrl] = useState('');
  const [syncingUrl, setSyncingUrl] = useState(false);
  const [syncNotice, setSyncNotice] = useState<{ type: 'ok' | 'info' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();

    const cells: Array<{ dateKey: string; day: number; inMonth: boolean }> = [];

    // Leading days from previous month
    const prevMonthLast = new Date(viewMonth.year, viewMonth.month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      const d = new Date(viewMonth.year, viewMonth.month - 1, prevMonthLast - i);
      cells.push({ dateKey: formatDateKey(d), day: d.getDate(), inMonth: false });
    }

    // Current month
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(viewMonth.year, viewMonth.month, day);
      cells.push({ dateKey: formatDateKey(d), day, inMonth: true });
    }

    // Trailing days to complete weeks
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const need = 7 - remainder;
      for (let i = 1; i <= need; i++) {
        const d = new Date(viewMonth.year, viewMonth.month + 1, i);
        cells.push({ dateKey: formatDateKey(d), day: d.getDate(), inMonth: false });
      }
    }

    return cells;
  }, [viewMonth]);

  const selectedStatus = resolveDayWorkStatus(selectedDate, workMode, shifts, events);

  const selectedDateObj = parseDateKey(selectedDate);
  const selectedLabel = `${selectedDateObj.getMonth() + 1} 月 ${selectedDateObj.getDate()} 日（週${
    WEEKDAYS[selectedDateObj.getDay()]
  }）`;

  const changeMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const handleAssignShift = (code: ShiftCode) => {
    const current = shifts[selectedDate];
    if (current?.code === code) {
      onSetShift(selectedDate, null);
      return;
    }
    const preset = SHIFT_PRESETS[code];
    onSetShift(selectedDate, {
      date: selectedDate,
      code,
      startTime: preset.defaultStart,
      endTime: preset.defaultEnd,
    });
  };

  const handleAddManualEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = eventTitle.trim();
    if (!trimmed) return;
    const newEv: CalendarEvent = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      date: selectedDate,
      startTime: eventTime || undefined,
      allDay: !eventTime,
      location: eventLocation.trim() || undefined,
      source: 'manual',
    };
    onAddEvents([newEv]);
    setEventTitle('');
    setEventTime('');
    setEventLocation('');
  };

  const handleImportIcsFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseICS(text, 'ics-file', file.name.replace(/\.ics$/i, ''));
      if (parsed.length === 0) {
        setSyncNotice({ type: 'err', text: '這個檔案裡沒有找到可匯入的行程項目。' });
      } else {
        onAddEvents(parsed);
        setSyncNotice({ type: 'ok', text: `已成功從「${file.name}」匯入 ${parsed.length} 筆行事曆行程！` });
      }
    } catch {
      setSyncNotice({ type: 'err', text: '讀取 .ics 檔案失敗，請確認格式是否正確。' });
    }
    e.target.value = '';
  };

  const handleSubscribeUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = icalUrl.trim();
    if (!url) return;
    const name = icalName.trim() || '外部行事曆';
    setSyncingUrl(true);
    setSyncNotice(null);

    const res = await fetchIcalUrl(url, name);
    setSyncingUrl(false);

    const newSub: CalendarSubscription = {
      id: `sub-${Date.now()}`,
      name,
      url,
      lastSyncedAt: new Date().toISOString(),
      eventCount: res.events.length,
      status: res.events.length > 0 ? 'ok' : res.corsBlocked ? 'cors-blocked' : 'error',
      errorMessage: res.error,
    };

    onUpdateSubscriptions([newSub, ...subscriptions.filter((s) => s.url !== url)]);

    if (res.events.length > 0) {
      onAddEvents(res.events);
      setSyncNotice({ type: 'ok', text: `已連結「${name}」，同步 ${res.events.length} 筆行程。` });
      setIcalName('');
      setIcalUrl('');
    } else {
      setSyncNotice({ type: 'info', text: res.error || '目前無法直接讀取此連結。' });
    }
  };

  const handleRefreshSub = async (sub: CalendarSubscription) => {
    setSyncingUrl(true);
    const res = await fetchIcalUrl(sub.url, sub.name);
    setSyncingUrl(false);
    const updated: CalendarSubscription = {
      ...sub,
      lastSyncedAt: new Date().toISOString(),
      eventCount: res.events.length || sub.eventCount,
      status: res.events.length > 0 ? 'ok' : res.corsBlocked ? 'cors-blocked' : 'error',
      errorMessage: res.error,
    };
    onUpdateSubscriptions(subscriptions.map((s) => (s.id === sub.id ? updated : s)));
    if (res.events.length > 0) {
      onAddEvents(res.events);
      setSyncNotice({ type: 'ok', text: `已重新同步「${sub.name}」（${res.events.length} 筆行程）。` });
    } else if (res.error) {
      setSyncNotice({ type: 'info', text: res.error });
    }
  };

  const handleExportCombined = () => {
    const baseIcs = exportScheduleToICS(shifts, events);
    exportCombinedScheduleAndAlarmICS({
      baseScheduleIcs: baseIcs,
      weekdayTime: weekdayNotifyTime,
      holidayTime: holidayNotifyTime,
      useHolidayDelayTime,
      mascotName,
      dateTag: todayKey,
    });
    setSyncNotice({
      type: 'ok',
      text: '已一鍵打包「班表＋行程＋每日早安鬧鐘」為 .ics！點開即可同時匯入 Apple / Google / Outlook 行事曆。',
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Top Mode Switcher Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>班表與行事曆</div>
          <div className="subtle-note">
            早安通知會自動整合你的紅休、排班與行程，沒事休假時再幫你判斷該出門或宅家。
          </div>
        </div>

        <div className="segment-control" role="tablist" aria-label="工作休假模式">
          <button
            type="button"
            className={`segment-control__item ${workMode === 'red-day-off' ? 'segment-control__item--active' : ''}`}
            onClick={() => onChangeWorkMode('red-day-off')}
          >
            見紅休（週休＋國定假）
          </button>
          <button
            type="button"
            className={`segment-control__item ${workMode === 'shift' ? 'segment-control__item--active' : ''}`}
            onClick={() => onChangeWorkMode('shift')}
          >
            輪班 / 自訂班表
          </button>
        </div>
      </div>

      {/* Main Grid: Calendar + Selected Date Editor */}
      <div className="schedule-grid">
        {/* Monthly Glass Calendar */}
        <section className="glass-panel glass-card">
          <div className="cal-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Calendar size={17} style={{ color: 'var(--accent-blue)' }} />
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }} className="tabular">
                {viewMonth.year} 年 {viewMonth.month + 1} 月
              </h2>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="secondary-btn"
                style={{ padding: '6px 11px', fontSize: 12 }}
                onClick={() => {
                  const now = new Date();
                  setViewMonth({ year: now.getFullYear(), month: now.getMonth() });
                  setSelectedDate(todayKey);
                }}
              >
                今天
              </button>
              <button
                type="button"
                className="secondary-btn"
                style={{ padding: 7 }}
                aria-label="上個月"
                onClick={() => changeMonth(-1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="secondary-btn"
                style={{ padding: 7 }}
                aria-label="下個月"
                onClick={() => changeMonth(1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="cal-weekdays">
            {WEEKDAYS.map((w, idx) => (
              <span key={w} style={{ color: idx === 0 || idx === 6 ? 'var(--accent-red)' : undefined }}>
                {w}
              </span>
            ))}
          </div>

          <div className="cal-days">
            {calendarCells.map((cell) => {
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDate;
              const holiday = getHolidayInfo(cell.dateKey);
              const redDay = isOfficialRedDay(cell.dateKey);
              const shift = shifts[cell.dateKey];
              const dayEventCount = events.filter((e) => e.date === cell.dateKey).length;
              const notableHoliday = holiday && holiday.category !== 'weekend' ? holiday : null;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  className={`cal-cell ${isSelected ? 'cal-cell--selected' : ''} ${
                    cell.inMonth ? '' : 'cal-cell--outside'
                  }`}
                  onClick={() => setSelectedDate(cell.dateKey)}
                >
                  <span
                    className={`cal-day-num tabular ${
                      isToday ? 'cal-day-num--today' : redDay ? 'cal-day-num--red' : ''
                    }`}
                  >
                    {cell.day}
                  </span>

                  {shift ? (
                    <span
                      className="cal-tag-mini"
                      style={{
                        background: SHIFT_PRESETS[shift.code].isOff
                          ? 'var(--accent-green-soft)'
                          : 'var(--accent-blue-soft)',
                        color: SHIFT_PRESETS[shift.code].isOff ? 'var(--accent-green)' : 'var(--accent-blue)',
                      }}
                    >
                      {SHIFT_PRESETS[shift.code].short}
                    </span>
                  ) : notableHoliday ? (
                    <span
                      className="cal-tag-mini"
                      style={{
                        background: notableHoliday.isRedDay
                          ? 'var(--accent-red-soft)'
                          : 'var(--accent-amber-soft)',
                        color: notableHoliday.isRedDay ? 'var(--accent-red)' : 'var(--accent-amber)',
                      }}
                    >
                      {notableHoliday.name.slice(0, 3)}
                    </span>
                  ) : null}

                  {dayEventCount > 0 && <span className="cal-event-dot" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right Panel: Selected Day Shift & Events */}
        <section className="glass-panel glass-card">
          <div className="card-kicker">
            <span style={{ fontWeight: 600, color: 'var(--ink-primary)', fontSize: 15 }}>{selectedLabel}</span>
            <span
              className={`status-chip ${
                selectedStatus.isOffWork ? 'status-chip--red' : 'status-chip--work'
              }`}
            >
              {selectedStatus.isOffWork ? '休假' : '上班'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: 15, fontWeight: 600 }}>{selectedStatus.reasonTitle}</div>
            <div className="subtle-note">{selectedStatus.reasonDetail}</div>
            {selectedStatus.holiday && selectedStatus.holiday.category !== 'weekend' && (
              <div
                style={{
                  marginTop: 4,
                  fontSize: 12.5,
                  color: selectedStatus.holiday.isRedDay ? 'var(--accent-red)' : 'var(--accent-amber)',
                  fontWeight: 500,
                }}
              >
                節日：{selectedStatus.holiday.name}
                  {!selectedStatus.shift && selectedStatus.holiday.note ? ` — ${selectedStatus.holiday.note}` : ''}
              </div>
            )}
          </div>

          <div className="divider-line" />

          {/* Shift Assignment */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>設定當日班別</span>
              {shifts[selectedDate] && (
                <button
                  type="button"
                  style={{ fontSize: 12, color: 'var(--accent-blue)' }}
                  onClick={() => onSetShift(selectedDate, null)}
                >
                  恢復預設
                </button>
              )}
            </div>
            <div className="shift-grid">
              {SHIFT_CODES.map((code) => {
                const preset = SHIFT_PRESETS[code];
                const active = shifts[selectedDate]?.code === code;
                return (
                  <button
                    key={code}
                    type="button"
                    className={`shift-btn ${active ? 'shift-btn--active' : ''}`}
                    onClick={() => handleAssignShift(code)}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="divider-line" />

          {/* Events for Selected Date */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink-secondary)' }}>
              當日行程（{selectedStatus.events.length}）
            </span>

            {selectedStatus.events.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 12px',
                  borderRadius: 16,
                  background: 'var(--glass-bg-subtle)',
                  border: '1px solid var(--glass-border-subtle)',
                }}
              >
                <CapybaraMascot mood={selectedStatus.isOffWork ? 'cozy-home' : 'phone'} size={58} interactive />
                <div className="subtle-note">
                  這天目前空空的喔～若休假，水豚小精靈會自動幫你判斷適合出門散步還是宅家耍廢！
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {selectedStatus.events.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 14,
                      background: 'var(--glass-bg-subtle)',
                      border: '1px solid var(--glass-border-subtle)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>{ev.title}</div>
                      <div className="subtle-note tabular">
                        {ev.startTime ? ev.startTime : '全天'}
                        {ev.location ? ` · ${ev.location}` : ''}
                        {ev.calendarName ? ` · ${ev.calendarName}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="top-banner__close"
                      aria-label={`刪除 ${ev.title}`}
                      onClick={() => onDeleteEvent(ev.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddManualEvent} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <input
                type="text"
                className="glass-input"
                placeholder="新增行程，例如：看牙醫、和朋友喝咖啡…"
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="time"
                  className="glass-input"
                  style={{ width: 130 }}
                  value={eventTime}
                  onChange={(e) => setEventTime(e.target.value)}
                  aria-label="行程時間"
                />
                <input
                  type="text"
                  className="glass-input"
                  placeholder="地點（選填）"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                />
                <button type="submit" className="primary-btn" style={{ flexShrink: 0 }}>
                  <Plus size={15} />
                  加入
                </button>
              </div>
            </form>

            <a
              href={buildGoogleCalendarDayEventUrl({
                dateKey: selectedDate,
                shift: selectedStatus.shift,
                events: selectedStatus.events,
              })}
              target="_blank"
              rel="noreferrer"
              className="secondary-btn"
              style={{ width: '100%', textDecoration: 'none', marginTop: 2 }}
            >
              <CalendarPlus size={14} />
              一鍵把這天加入 Google 行事曆
              <ExternalLink size={11} />
            </a>
          </div>
        </section>
      </div>

      {/* ===== One-Tap Lazy Calendar & Alarm Hub (All Platforms) ===== */}
      <section className="glass-panel glass-card">
        <div className="card-kicker">
          <span className="card-kicker__left">
            <Link2 size={16} style={{ color: 'var(--accent-blue)' }} />
            一鍵連接行事曆與鬧鐘（全平台懶人包）
          </span>
        </div>

        <p className="card-body">
          不用繁瑣設定，一鍵把「班表＋行程＋每日早安響鈴鬧鐘」同步到 iPhone / iPad / Android / Mac / Windows 的 Apple、Google 或 Outlook 行事曆。
        </p>

        <div className="quick-connect-grid">
          <button type="button" className="primary-btn" onClick={handleExportCombined}>
            <Download size={15} />
            一鍵匯出班表＋早安鬧鐘
          </button>

          <button
            type="button"
            className="secondary-btn"
            onClick={() => {
              downloadMorningAlarmICS({
                weekdayTime: weekdayNotifyTime,
                holidayTime: holidayNotifyTime,
                useHolidayDelayTime,
                mascotName,
              });
              setSyncNotice({
                type: 'ok',
                text: `已產生每日早安鬧鐘（平日 ${weekdayNotifyTime}${
                  useHolidayDelayTime ? ` / 假日 ${holidayNotifyTime}` : ''
                }），點開即可加入系統行事曆響鈴。`,
              });
            }}
          >
            <Clock size={14} />
            單獨加早安鬧鐘 (.ics)
          </button>

          <a
            href={buildGoogleCalendarAlarmUrl(weekdayNotifyTime, mascotName)}
            target="_blank"
            rel="noreferrer"
            className="secondary-btn"
            style={{ textDecoration: 'none' }}
          >
            <CalendarPlus size={14} />
            Google 行事曆一鍵鬧鐘
            <ExternalLink size={11} />
          </a>

          {isAndroidDevice() && (
            <a
              href={buildAndroidAlarmIntentUrl(weekdayNotifyTime, mascotName)}
              className="secondary-btn"
              style={{ textDecoration: 'none' }}
            >
              <Clock size={14} />
              Android 開啟系統時鐘
            </a>
          )}
        </div>

        <div className="divider-line" />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".ics,text/calendar"
            style={{ display: 'none' }}
            onChange={handleImportIcsFile}
          />
          <button
            type="button"
            className="secondary-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} />
            匯入外部 .ics 行事曆檔
          </button>

          <a
            href="https://calendar.google.com/calendar/u/0/r/settings/export"
            target="_blank"
            rel="noreferrer"
            className="secondary-btn"
            style={{ textDecoration: 'none' }}
          >
            <CalendarPlus size={15} />
            從 Google 匯出 .ics
            <ExternalLink size={12} />
          </a>
        </div>

        <form
          onSubmit={handleSubscribeUrl}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 4 }}
        >
          <input
            type="text"
            className="glass-input"
            style={{ flex: '0 1 160px' }}
            placeholder="行事曆名稱"
            value={icalName}
            onChange={(e) => setIcalName(e.target.value)}
          />
          <input
            type="url"
            className="glass-input"
            style={{ flex: '1 1 240px' }}
            placeholder="貼上 iCal (.ics / webcal://) 訂閱網址…"
            value={icalUrl}
            onChange={(e) => setIcalUrl(e.target.value)}
          />
          <button type="submit" className="secondary-btn" disabled={syncingUrl}>
            <RefreshCw size={14} className={syncingUrl ? 'spin' : ''} />
            連結同步
          </button>
        </form>

        {syncNotice && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 14,
              fontSize: 13,
              lineHeight: 1.5,
              background:
                syncNotice.type === 'ok'
                  ? 'var(--accent-green-soft)'
                  : syncNotice.type === 'err'
                    ? 'var(--accent-red-soft)'
                    : 'var(--accent-amber-soft)',
              color:
                syncNotice.type === 'ok'
                  ? 'var(--accent-green)'
                  : syncNotice.type === 'err'
                    ? 'var(--accent-red)'
                    : 'var(--accent-amber)',
            }}
          >
            {syncNotice.text}
          </div>
        )}

        {subscriptions.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '10px 14px',
                  borderRadius: 14,
                  background: 'var(--glass-bg-subtle)',
                  border: '1px solid var(--glass-border-subtle)',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{sub.name}</div>
                  <div className="subtle-note" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {sub.status === 'ok' ? `已同步 ${sub.eventCount} 筆` : sub.errorMessage || '等待同步'}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ padding: '6px 10px' }}
                    onClick={() => handleRefreshSub(sub)}
                  >
                    <RefreshCw size={13} />
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    style={{ padding: '6px 10px' }}
                    onClick={() => onUpdateSubscriptions(subscriptions.filter((s) => s.id !== sub.id))}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
