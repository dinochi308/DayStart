import { CalendarEvent, ShiftEntry } from '../types';
import { SHIFT_PRESETS } from './calendarService';

const APP_URL = 'https://dinochi308.github.io/DayStart/';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseTime(hhmm: string, fallbackH = 7, fallbackM = 30): { h: number; m: number } {
  const [hStr, mStr] = (hhmm || '').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  return {
    h: Number.isFinite(h) && h >= 0 && h <= 23 ? h : fallbackH,
    m: Number.isFinite(m) && m >= 0 && m <= 59 ? m : fallbackM,
  };
}

function toCompactDate(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

function toCompactDateTime(date: Date, h: number, m: number): string {
  return `${toCompactDate(date)}T${pad2(h)}${pad2(m)}00`;
}

function addMinutes(h: number, m: number, delta: number): { h: number; m: number } {
  const total = (h * 60 + m + delta + 1440) % 1440;
  return { h: Math.floor(total / 60), m: total % 60 };
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function triggerDownload(filename: string, content: string, mime = 'text/calendar;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates an RFC 5545 .ics file containing recurring weekday & weekend morning alarms
 * with dual VALARM triggers (at time + 10 min early reminder) — works on iOS, iPadOS,
 * Android, macOS, and Windows calendar apps with one tap.
 */
export function downloadMorningAlarmICS(options: {
  weekdayTime: string;
  holidayTime: string;
  useHolidayDelayTime: boolean;
  mascotName?: string;
}): void {
  const name = (options.mascotName || '巴拉').trim() || '巴拉';
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  const wd = parseTime(options.weekdayTime, 7, 30);
  const wdEnd = addMinutes(wd.h, wd.m, 10);
  const hd = parseTime(options.holidayTime, 9, 0);
  const hdEnd = addMinutes(hd.h, hd.m, 10);

  // Start tomorrow so it won't buzz retroactively today
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const desc = escapeIcsText(`早安！點開查看今日溫差、穿搭、雨傘與行程：\n${APP_URL}`);

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DayStart//Morning Alarm//ZH',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:DayStart 早安鬧鐘',
  ];

  // Weekday (Mon–Fri) or daily alarm
  lines.push('BEGIN:VEVENT');
  lines.push(`UID:daystart-alarm-weekday@daystart.app`);
  lines.push(`DTSTAMP:${stamp}`);
  lines.push(`DTSTART:${toCompactDateTime(startDay, wd.h, wd.m)}`);
  lines.push(`DTEND:${toCompactDateTime(startDay, wdEnd.h, wdEnd.m)}`);
  lines.push(options.useHolidayDelayTime ? 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' : 'RRULE:FREQ=DAILY');
  lines.push(`SUMMARY:${escapeIcsText(`${name}早安提醒｜看今天天氣與穿搭`)}`);
  lines.push(`DESCRIPTION:${desc}`);
  lines.push(`URL:${APP_URL}`);
  lines.push('BEGIN:VALARM');
  lines.push('ACTION:DISPLAY');
  lines.push(`DESCRIPTION:${escapeIcsText(`${name}叫你起床囉！看今天要不要帶傘`)}`);
  lines.push('TRIGGER:PT0M');
  lines.push('END:VALARM');
  lines.push('BEGIN:VALARM');
  lines.push('ACTION:DISPLAY');
  lines.push(`DESCRIPTION:${escapeIcsText(`10 分鐘後 ${options.weekdayTime} 早安提醒`)}`);
  lines.push('TRIGGER:-PT10M');
  lines.push('END:VALARM');
  lines.push('END:VEVENT');

  // Weekend delayed sleep-in alarm
  if (options.useHolidayDelayTime) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:daystart-alarm-weekend@daystart.app`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${toCompactDateTime(startDay, hd.h, hd.m)}`);
    lines.push(`DTEND:${toCompactDateTime(startDay, hdEnd.h, hdEnd.m)}`);
    lines.push('RRULE:FREQ=WEEKLY;BYDAY=SA,SU');
    lines.push(`SUMMARY:${escapeIcsText(`${name}假日早安｜看看今天適合出門還是宅家`)}`);
    lines.push(`DESCRIPTION:${desc}`);
    lines.push(`URL:${APP_URL}`);
    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeIcsText(`放假早安！${name}幫你看天氣了`)}`);
    lines.push('TRIGGER:PT0M');
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  triggerDownload('DayStart-早安鬧鐘.ics', lines.join('\r\n'));
}

/**
 * One-tap Google Calendar recurring morning alarm template URL (works on ALL browsers & OSes).
 */
export function buildGoogleCalendarAlarmUrl(timeStr: string, mascotName = '巴拉'): string {
  const name = mascotName.trim() || '巴拉';
  const now = new Date();
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const { h, m } = parseTime(timeStr, 7, 30);
  const end = addMinutes(h, m, 15);
  const dates = `${toCompactDateTime(startDay, h, m)}/${toCompactDateTime(startDay, end.h, end.m)}`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${name}早安提醒｜看今天天氣與穿搭`,
    dates,
    details: `早安！點開查看今日溫差、穿搭、雨傘與行程：\n${APP_URL}`,
    recur: 'RRULE:FREQ=DAILY',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * One-tap Google Calendar event URL for a selected date (shift + day events).
 */
export function buildGoogleCalendarDayEventUrl(params: {
  dateKey: string;
  shift?: ShiftEntry;
  events?: CalendarEvent[];
  location?: string;
}): string {
  const compact = params.dateKey.replace(/-/g, '');
  let title = 'DayStart 行程提醒';
  let dates = '';
  const detailLines: string[] = [];

  if (params.shift) {
    const preset = SHIFT_PRESETS[params.shift.code];
    title = `[班表] ${params.shift.customLabel || preset.label}`;
    if (params.shift.startTime && !preset.isOff) {
      const sh = params.shift.startTime.replace(':', '') + '00';
      const end = (params.shift.endTime || preset.defaultEnd || '18:00').replace(':', '') + '00';
      const endDate =
        params.shift.endTime && params.shift.endTime < params.shift.startTime
          ? (() => {
              const d = new Date(
                Number(params.dateKey.slice(0, 4)),
                Number(params.dateKey.slice(5, 7)) - 1,
                Number(params.dateKey.slice(8, 10)) + 1
              );
              return toCompactDate(d);
            })()
          : compact;
      dates = `${compact}T${sh}/${endDate}T${end}`;
    } else {
      const nextD = new Date(
        Number(params.dateKey.slice(0, 4)),
        Number(params.dateKey.slice(5, 7)) - 1,
        Number(params.dateKey.slice(8, 10)) + 1
      );
      dates = `${compact}/${toCompactDate(nextD)}`;
    }
    if (params.shift.note) detailLines.push(params.shift.note);
  } else {
    const nextD = new Date(
      Number(params.dateKey.slice(0, 4)),
      Number(params.dateKey.slice(5, 7)) - 1,
      Number(params.dateKey.slice(8, 10)) + 1
    );
    dates = `${compact}/${toCompactDate(nextD)}`;
    if (params.events && params.events.length > 0) {
      title = params.events[0].title;
    }
  }

  if (params.events && params.events.length > 0) {
    detailLines.push(
      '當日行程：',
      ...params.events.map((ev) => `· ${ev.startTime ? `${ev.startTime} ` : ''}${ev.title}`)
    );
  }
  detailLines.push(`\n開啟 DayStart 查看即時天氣：${APP_URL}`);

  const qs = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates,
    details: detailLines.join('\n'),
  });
  if (params.location) qs.set('location', params.location);
  return `https://calendar.google.com/calendar/render?${qs.toString()}`;
}

/**
 * Android Chrome native Clock app Intent URL (one tap jumps right into system alarm editor).
 */
export function buildAndroidAlarmIntentUrl(timeStr: string, mascotName = '巴拉'): string {
  const { h, m } = parseTime(timeStr, 7, 30);
  const label = encodeURIComponent(`${(mascotName || '巴拉').trim()}早安｜看天氣`);
  return `intent:#Intent;action=android.intent.action.SET_ALARM;i.android.intent.extra.alarm.HOUR=${h};i.android.intent.extra.alarm.MINUTES=${m};S.android.intent.extra.alarm.MESSAGE=${label};B.android.intent.extra.alarm.SKIP_UI=false;end`;
}

export function isAndroidDevice(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/**
 * Lazy-person combined export: shifts + events + recurring morning alarms in one single .ics file.
 */
export function exportCombinedScheduleAndAlarmICS(options: {
  baseScheduleIcs: string;
  weekdayTime: string;
  holidayTime: string;
  useHolidayDelayTime: boolean;
  mascotName?: string;
  dateTag: string;
}): void {
  const name = (options.mascotName || '巴拉').trim() || '巴拉';
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const wd = parseTime(options.weekdayTime, 7, 30);
  const wdEnd = addMinutes(wd.h, wd.m, 10);
  const hd = parseTime(options.holidayTime, 9, 0);
  const hdEnd = addMinutes(hd.h, hd.m, 10);
  const desc = escapeIcsText(`早安！點開查看今日溫差、穿搭、雨傘與行程：\n${APP_URL}`);

  const alarmBlocks: string[] = [
    'BEGIN:VEVENT',
    'UID:daystart-combined-alarm-wd@daystart.app',
    `DTSTAMP:${stamp}`,
    `DTSTART:${toCompactDateTime(startDay, wd.h, wd.m)}`,
    `DTEND:${toCompactDateTime(startDay, wdEnd.h, wdEnd.m)}`,
    options.useHolidayDelayTime ? 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' : 'RRULE:FREQ=DAILY',
    `SUMMARY:${escapeIcsText(`${name}早安提醒｜看今天天氣與穿搭`)}`,
    `DESCRIPTION:${desc}`,
    `URL:${APP_URL}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`${name}叫你起床囉！`)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ];

  if (options.useHolidayDelayTime) {
    alarmBlocks.push(
      'BEGIN:VEVENT',
      'UID:daystart-combined-alarm-hd@daystart.app',
      `DTSTAMP:${stamp}`,
      `DTSTART:${toCompactDateTime(startDay, hd.h, hd.m)}`,
      `DTEND:${toCompactDateTime(startDay, hdEnd.h, hdEnd.m)}`,
      'RRULE:FREQ=WEEKLY;BYDAY=SA,SU',
      `SUMMARY:${escapeIcsText(`${name}假日早安｜適合出門還是宅家`)}`,
      `DESCRIPTION:${desc}`,
      `URL:${APP_URL}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeIcsText(`放假早安！${name}幫你看天氣了`)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }

  const merged = options.baseScheduleIcs.replace(
    /END:VCALENDAR\s*$/,
    `${alarmBlocks.join('\r\n')}\r\nEND:VCALENDAR`
  );
  triggerDownload(`DayStart-班表與早安鬧鐘-${options.dateTag}.ics`, merged);
}

export async function copyAlarmShortcutSummary(options: {
  weekdayTime: string;
  holidayTime: string;
  useHolidayDelayTime: boolean;
  mascotName?: string;
}): Promise<boolean> {
  const name = (options.mascotName || '巴拉').trim() || '巴拉';
  const text = [
    `DayStart（${name}）早安自動提醒`,
    `平日：每天 ${options.weekdayTime}`,
    options.useHolidayDelayTime ? `假日：六日 ${options.holidayTime}` : '',
    `開啟連結：${APP_URL}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
