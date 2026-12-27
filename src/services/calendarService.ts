import { CalendarEvent, DayWorkStatus, ShiftCode, ShiftEntry, WorkMode } from '../types';
import { addDays, getHolidayInfo, isOfficialRedDay } from '../data/taiwanHolidays';

export const SHIFT_PRESETS: Record<
  ShiftCode,
  { label: string; short: string; isOff: boolean; defaultStart?: string; defaultEnd?: string; tone: string }
> = {
  morning: { label: '早班', short: '早', isOff: false, defaultStart: '08:30', defaultEnd: '17:30', tone: 'sky' },
  afternoon: { label: '中班', short: '中', isOff: false, defaultStart: '14:00', defaultEnd: '22:30', tone: 'amber' },
  night: { label: '晚班', short: '晚', isOff: false, defaultStart: '18:00', defaultEnd: '02:00', tone: 'indigo' },
  overnight: { label: '大夜班', short: '夜', isOff: false, defaultStart: '23:00', defaultEnd: '07:30', tone: 'violet' },
  remote: { label: '居家辦公', short: '家', isOff: false, defaultStart: '09:30', defaultEnd: '18:30', tone: 'teal' },
  off: { label: '排休', short: '休', isOff: true, tone: 'emerald' },
  leave: { label: '特休 / 請假', short: '假', isOff: true, tone: 'rose' },
};

/**
 * Resolves a day's real work/rest status by merging:
 * 1. Explicit user shift entry
 * 2. Work mode (見紅休 vs 排班制) + Taiwan red-day / makeup-workday calendar
 * 3. Personal & synced calendar events
 */
export function resolveDayWorkStatus(
  dateKey: string,
  workMode: WorkMode,
  shifts: Record<string, ShiftEntry>,
  events: CalendarEvent[]
): DayWorkStatus {
  const holiday = getHolidayInfo(dateKey);
  const redDay = isOfficialRedDay(dateKey);
  const shift = shifts[dateKey];
  const dayEvents = events
    .filter((e) => e.date === dateKey)
    .sort((a, b) => (a.startTime || '00:00').localeCompare(b.startTime || '00:00'));

  // 1. User explicitly set a shift for this date
  if (shift) {
    const preset = SHIFT_PRESETS[shift.code];
    const timeRange =
      shift.startTime && shift.endTime
        ? `${shift.startTime}–${shift.endTime < shift.startTime ? '次日 ' : ''}${shift.endTime}`
        : shift.startTime
          ? `${shift.startTime} 開始`
          : '';
    const isOff = preset.isOff;
    const label = shift.customLabel || preset.label;

    return {
      date: dateKey,
      isOffWork: isOff,
      isRedDay: redDay,
      isFreeAllDay: isOff && dayEvents.length === 0,
      reasonTitle: isOff ? (redDay && holiday ? `${label} · ${holiday.name}` : `${label}不用上班`) : `${label}${timeRange ? ` · ${timeRange}` : ''}`,
      reasonDetail: isOff
        ? dayEvents.length === 0
          ? '班表標記休假，且行事曆目前沒有行程。'
          : `班表標記休假，今天共有 ${dayEvents.length} 個行事曆安排。`
        : shift.note || (shift.code === 'remote' ? '今天在家工作，記得偶爾起來伸展一下。' : '祝你今天上班順順利利！'),
      shift,
      holiday,
      events: dayEvents,
    };
  }

  // 2. Standard holiday-off mode (weekends + national holidays off, makeup days on)
  if (workMode === 'red-day-off') {
    if (redDay) {
      const hName = holiday?.name || '假日';
      return {
        date: dateKey,
        isOffWork: true,
        isRedDay: true,
        isFreeAllDay: dayEvents.length === 0,
        reasonTitle: holiday?.category === 'national' ? `${hName} · 放假` : `${hName}放假`,
        reasonDetail:
          dayEvents.length === 0
            ? `今天是${hName}不用上班，行事曆也空空的，完全屬於你自己。`
            : `今天是${hName}不用上班，行事曆上有 ${dayEvents.length} 個安排。`,
        holiday,
        events: dayEvents,
      };
    }

    if (holiday?.isMakeupWorkday) {
      return {
        date: dateKey,
        isOffWork: false,
        isRedDay: false,
        isFreeAllDay: false,
        reasonTitle: '補行上班日',
        reasonDetail: '今天是補班日，辛苦了，忙完就可以好好休息！',
        holiday,
        events: dayEvents,
      };
    }

    return {
      date: dateKey,
      isOffWork: false,
      isRedDay: false,
      isFreeAllDay: false,
      reasonTitle: '一般上班日',
      reasonDetail:
        dayEvents.length > 0
          ? `今天有 ${dayEvents.length} 個行事曆行程，出門前可以先看一眼。`
          : '平日上班，別忘了適時補水休息。',
      holiday,
      events: dayEvents,
    };
  }

  // 3. Shift mode when no shift is filled for this date yet
  return {
    date: dateKey,
    isOffWork: redDay,
    isRedDay: redDay,
    isFreeAllDay: redDay && dayEvents.length === 0,
    reasonTitle: redDay ? `${holiday?.name || '週末'}（未排班）` : '尚未排定班別',
    reasonDetail: '可在「班表」頁面點選日期快速設定今日班別。',
    holiday,
    events: dayEvents,
  };
}

/**
 * Unfolds RFC 5545 folded lines (CRLF + single space/tab) and parses VEVENT blocks from .ics text.
 */
export function parseICS(icsText: string, source: 'ics-file' | 'ical-url', calendarName?: string): CalendarEvent[] {
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events: CalendarEvent[] = [];
  let inEvent = false;
  let cur: Record<string, string> = {};

  const parseIcsDate = (raw: string): { date: string; time?: string; allDay: boolean } | null => {
    const val = raw.trim();
    // YYYYMMDD
    if (/^\d{8}$/.test(val)) {
      return {
        date: `${val.slice(0, 4)}-${val.slice(4, 6)}-${val.slice(6, 8)}`,
        allDay: true,
      };
    }
    // YYYYMMDDTHHMMSSZ or YYYYMMDDTHHMMSS
    const match = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z)?$/);
    if (!match) return null;
    const [, y, m, d, hh, mm, ss, z] = match;
    if (z === 'Z') {
      const utcDate = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss)));
      return {
        date: `${utcDate.getFullYear()}-${String(utcDate.getMonth() + 1).padStart(2, '0')}-${String(
          utcDate.getDate()
        ).padStart(2, '0')}`,
        time: `${String(utcDate.getHours()).padStart(2, '0')}:${String(utcDate.getMinutes()).padStart(2, '0')}`,
        allDay: false,
      };
    }
    return {
      date: `${y}-${m}-${d}`,
      time: `${hh}:${mm}`,
      allDay: false,
    };
  };

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      cur = {};
      continue;
    }
    if (line === 'END:VEVENT') {
      inEvent = false;
      if (cur.SUMMARY && cur.DTSTART) {
        const start = parseIcsDate(cur.DTSTART);
        const end = cur.DTEND ? parseIcsDate(cur.DTEND) : null;
        if (start) {
          events.push({
            id: cur.UID || `ics-${start.date}-${cur.SUMMARY}-${events.length}`,
            title: cur.SUMMARY.replace(/\\,/g, ',').replace(/\\n/g, ' ').replace(/\\;/g, ';'),
            date: start.date,
            startTime: start.time,
            endTime: end?.time,
            allDay: start.allDay,
            location: cur.LOCATION?.replace(/\\,/g, ','),
            source,
            calendarName,
          });
        }
      }
      continue;
    }
    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx);
    const valuePart = line.slice(colonIdx + 1);
    const baseKey = keyPart.split(';')[0].toUpperCase();
    if (['UID', 'SUMMARY', 'DTSTART', 'DTEND', 'LOCATION'].includes(baseKey)) {
      cur[baseKey] = valuePart;
    }
  }

  return events;
}

/**
 * Generates an RFC 5545 .ics calendar file containing the user's shifts and personal events
 * so they can one-click import into Apple Calendar / Google Calendar / Outlook.
 */
export function exportScheduleToICS(shifts: Record<string, ShiftEntry>, events: CalendarEvent[]): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//DayStart//Morning Companion//ZH',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:DayStart 班表與行程',
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  for (const shift of Object.values(shifts)) {
    const preset = SHIFT_PRESETS[shift.code];
    const compactDate = shift.date.replace(/-/g, '');
    const title = shift.customLabel || preset.label;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:daystart-shift-${shift.date}@daystart.app`);
    lines.push(`DTSTAMP:${stamp}`);
    if (shift.startTime && !preset.isOff) {
      const sh = shift.startTime.replace(':', '') + '00';
      const end = shift.endTime || preset.defaultEnd || '18:00';
      const endDate = end < shift.startTime ? addDays(shift.date, 1) : shift.date;
      lines.push(`DTSTART:${compactDate}T${sh}`);
      lines.push(`DTEND:${endDate.replace(/-/g, '')}T${end.replace(':', '')}00`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
    }
    lines.push(`SUMMARY:[班表] ${title}`);
    if (shift.note) lines.push(`DESCRIPTION:${shift.note}`);
    lines.push('END:VEVENT');
  }

  for (const ev of events.filter((e) => e.source === 'manual')) {
    const compactDate = ev.date.replace(/-/g, '');
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:daystart-ev-${ev.id}@daystart.app`);
    lines.push(`DTSTAMP:${stamp}`);
    if (ev.startTime && !ev.allDay) {
      const sh = ev.startTime.replace(':', '') + '00';
      const eh = (ev.endTime || ev.startTime).replace(':', '') + '00';
      lines.push(`DTSTART:${compactDate}T${sh}`);
      lines.push(`DTEND:${compactDate}T${eh}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compactDate}`);
    }
    lines.push(`SUMMARY:${ev.title}`);
    if (ev.location) lines.push(`LOCATION:${ev.location}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export async function fetchIcalUrl(rawUrl: string, calendarName: string): Promise<{ events: CalendarEvent[]; corsBlocked?: boolean; error?: string }> {
  const normalized = rawUrl.trim().replace(/^webcal:\/\//i, 'https://');
  try {
    const res = await fetch(normalized, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) {
      return { events: [], error: `伺服器回應 HTTP ${res.status}` };
    }
    const text = await res.text();
    if (!text.includes('BEGIN:VCALENDAR')) {
      return { events: [], error: '連結內容不是標準的 .ics 行事曆格式' };
    }
    return { events: parseICS(text, 'ical-url', calendarName) };
  } catch {
    return {
      events: [],
      corsBlocked: true,
      error: '此行事曆來源限制跨網域直接讀取（如 Google / iCloud 私人連結），建議先下載成 .ics 檔案直接匯入，一樣能完整同步！',
    };
  }
}
