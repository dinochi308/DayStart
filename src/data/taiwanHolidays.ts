import { HolidayInfo } from '../types';

/**
 * Built-in Taiwan public holidays (國定假日 / 紅休), makeup workdays (補班日),
 * and cultural/traditional festivals for 2025–2028.
 * Also supports optional live enrichment from TaiwanCalendar open JSON when online.
 */
const BUILTIN_HOLIDAYS: Record<string, Omit<HolidayInfo, 'date'>> = {
  // ===== 2025 =====
  '2025-01-01': { name: '中華民國開國紀念日（元旦）', isRedDay: true, category: 'national', note: '新年第一天，好好迎接新氣象' },
  '2025-01-27': { name: '小年夜', isRedDay: true, category: 'national', note: '春節連假開始' },
  '2025-01-28': { name: '農曆除夕', isRedDay: true, category: 'national', note: '圍爐團圓夜' },
  '2025-01-29': { name: '農曆春節初一', isRedDay: true, category: 'national', note: '新年快樂！適合走春拜年' },
  '2025-01-30': { name: '農曆春節初二', isRedDay: true, category: 'national', note: '回娘家的日子' },
  '2025-01-31': { name: '農曆春節初三', isRedDay: true, category: 'national', note: '春節連假' },
  '2025-02-08': { name: '補行上班日', isRedDay: false, isMakeupWorkday: true, category: 'makeup', note: '調整春節連假補班' },
  '2025-02-12': { name: '元宵節', isRedDay: false, category: 'festival', note: '吃湯圓、賞花燈' },
  '2025-02-28': { name: '和平紀念日', isRedDay: true, category: 'national' },
  '2025-04-03': { name: '兒童節補假', isRedDay: true, category: 'national' },
  '2025-04-04': { name: '兒童節與清明節', isRedDay: true, category: 'national', note: '連假掃墓或踏青' },
  '2025-05-01': { name: '勞動節', isRedDay: true, category: 'national', note: '辛苦了，好好休息一天' },
  '2025-05-30': { name: '端午節補假', isRedDay: true, category: 'national' },
  '2025-05-31': { name: '端午節', isRedDay: true, category: 'national', note: '記得吃顆粽子喔' },
  '2025-08-29': { name: '七夕情人節', isRedDay: false, category: 'festival', note: '農曆七月初七，浪漫一下' },
  '2025-09-06': { name: '中元節', isRedDay: false, category: 'festival' },
  '2025-09-28': { name: '教師節（孔子誕辰紀念日）', isRedDay: true, category: 'national', note: '國定假日放假一天' },
  '2025-09-29': { name: '教師節補假', isRedDay: true, category: 'national' },
  '2025-10-06': { name: '中秋節', isRedDay: true, category: 'national', note: '賞月烤肉、吃月餅' },
  '2025-10-10': { name: '國慶日', isRedDay: true, category: 'national' },
  '2025-10-24': { name: '光復節補假', isRedDay: true, category: 'national' },
  '2025-10-25': { name: '臺灣光復暨金門古寧頭大捷紀念日', isRedDay: true, category: 'national' },
  '2025-12-21': { name: '冬至', isRedDay: false, category: 'solar-term', note: '天冷記得吃碗暖呼呼的湯圓' },
  '2025-12-25': { name: '行憲紀念日 · 聖誕節', isRedDay: true, category: 'national', note: '國定假日放假一天，祝你聖誕快樂！' },

  // ===== 2026 =====
  '2026-01-01': { name: '中華民國開國紀念日（元旦）', isRedDay: true, category: 'national', note: '新年第一天，好好放鬆迎接新氣象' },
  '2026-02-15': { name: '小年夜', isRedDay: true, category: 'national', note: '農曆春節連假開跑' },
  '2026-02-16': { name: '農曆除夕', isRedDay: true, category: 'national', note: '闔家圍爐吃年夜飯' },
  '2026-02-17': { name: '農曆春節初一', isRedDay: true, category: 'national', note: '新年快樂！馬年行大運' },
  '2026-02-18': { name: '農曆春節初二', isRedDay: true, category: 'national', note: '回娘家的溫馨日子' },
  '2026-02-19': { name: '農曆春節初三', isRedDay: true, category: 'national' },
  '2026-02-20': { name: '春節補假', isRedDay: true, category: 'national' },
  '2026-02-27': { name: '和平紀念日補假', isRedDay: true, category: 'national' },
  '2026-02-28': { name: '和平紀念日', isRedDay: true, category: 'national' },
  '2026-03-03': { name: '元宵節', isRedDay: false, category: 'festival', note: '記得吃元宵、看花燈' },
  '2026-04-03': { name: '兒童節補假', isRedDay: true, category: 'national' },
  '2026-04-04': { name: '兒童節', isRedDay: true, category: 'national' },
  '2026-04-05': { name: '清明節', isRedDay: true, category: 'national', note: '慎終追遠、春日踏青' },
  '2026-04-06': { name: '清明節補假', isRedDay: true, category: 'national' },
  '2026-05-01': { name: '勞動節', isRedDay: true, category: 'national', note: '全國放假一天，犒賞辛苦的自己' },
  '2026-06-19': { name: '端午節', isRedDay: true, category: 'national', note: '三天連假，記得吃粽子' },
  '2026-08-19': { name: '七夕情人節', isRedDay: false, category: 'festival', note: '農曆七月初七，別忘了心意' },
  '2026-08-27': { name: '中元節', isRedDay: false, category: 'festival' },
  '2026-09-25': { name: '中秋節', isRedDay: true, category: 'national', note: '月圓人團圓，烤肉賞月去' },
  '2026-09-28': { name: '教師節（孔子誕辰紀念日）', isRedDay: true, category: 'national', note: '國定假日放假一天，週一不用上班！' },
  '2026-10-09': { name: '國慶日補假', isRedDay: true, category: 'national' },
  '2026-10-10': { name: '國慶日', isRedDay: true, category: 'national' },
  '2026-10-25': { name: '臺灣光復暨金門古寧頭大捷紀念日', isRedDay: true, category: 'national' },
  '2026-10-26': { name: '光復節補假', isRedDay: true, category: 'national', note: '週一補假不用上班' },
  '2026-12-22': { name: '冬至', isRedDay: false, category: 'solar-term', note: '黑夜最長的一天，來碗熱湯圓暖暖身' },
  '2026-12-25': { name: '行憲紀念日 · 聖誕節', isRedDay: true, category: 'national', note: '國定假日放假一天，享受溫馨聖誕節' },

  // ===== 2027 =====
  '2027-01-01': { name: '中華民國開國紀念日（元旦）', isRedDay: true, category: 'national', note: '2027 新年快樂！連假第一天' },
  '2027-02-04': { name: '小年夜', isRedDay: true, category: 'national', note: '春節連假開始' },
  '2027-02-05': { name: '農曆除夕', isRedDay: true, category: 'national', note: '圍爐團圓夜' },
  '2027-02-06': { name: '農曆春節初一', isRedDay: true, category: 'national', note: '新年快樂！' },
  '2027-02-07': { name: '農曆春節初二', isRedDay: true, category: 'national' },
  '2027-02-08': { name: '農曆春節初三', isRedDay: true, category: 'national' },
  '2027-02-09': { name: '春節補假', isRedDay: true, category: 'national' },
  '2027-02-10': { name: '春節補假', isRedDay: true, category: 'national' },
  '2027-02-20': { name: '元宵節', isRedDay: false, category: 'festival', note: '吃湯圓、賞花燈' },
  '2027-02-28': { name: '和平紀念日', isRedDay: true, category: 'national' },
  '2027-03-01': { name: '和平紀念日補假', isRedDay: true, category: 'national' },
  '2027-04-04': { name: '兒童節', isRedDay: true, category: 'national' },
  '2027-04-05': { name: '清明節', isRedDay: true, category: 'national' },
  '2027-04-06': { name: '兒童節補假', isRedDay: true, category: 'national' },
  '2027-04-30': { name: '勞動節補假', isRedDay: true, category: 'national' },
  '2027-05-01': { name: '勞動節', isRedDay: true, category: 'national' },
  '2027-06-09': { name: '端午節', isRedDay: true, category: 'national', note: '記得吃粽子喔' },
  '2027-08-08': { name: '父親節 · 七夕情人節', isRedDay: false, category: 'festival', note: '記得祝福爸爸，也祝情人節快樂' },
  '2027-08-16': { name: '中元節', isRedDay: false, category: 'festival' },
  '2027-09-15': { name: '中秋節', isRedDay: true, category: 'national', note: '賞月吃月餅' },
  '2027-09-28': { name: '教師節', isRedDay: true, category: 'national' },
  '2027-10-10': { name: '國慶日', isRedDay: true, category: 'national' },
  '2027-10-11': { name: '國慶日補假', isRedDay: true, category: 'national' },
  '2027-10-25': { name: '臺灣光復暨金門古寧頭大捷紀念日', isRedDay: true, category: 'national' },
  '2027-12-22': { name: '冬至', isRedDay: false, category: 'solar-term', note: '來碗熱呼呼的湯圓吧' },
  '2027-12-24': { name: '行憲紀念日補假 · 平安夜', isRedDay: true, category: 'national', note: '週五補假連休三天，平安夜快樂' },
  '2027-12-25': { name: '行憲紀念日 · 聖誕節', isRedDay: true, category: 'national' },

  // ===== 2028 =====
  '2028-01-01': { name: '中華民國開國紀念日（元旦）', isRedDay: true, category: 'national' },
  '2028-01-25': { name: '農曆除夕', isRedDay: true, category: 'national' },
  '2028-01-26': { name: '農曆春節初一', isRedDay: true, category: 'national' },
  '2028-02-28': { name: '和平紀念日', isRedDay: true, category: 'national' },
  '2028-04-04': { name: '兒童節與清明節', isRedDay: true, category: 'national' },
  '2028-05-01': { name: '勞動節', isRedDay: true, category: 'national' },
  '2028-05-28': { name: '端午節', isRedDay: true, category: 'national' },
  '2028-09-28': { name: '教師節', isRedDay: true, category: 'national' },
  '2028-10-03': { name: '中秋節', isRedDay: true, category: 'national' },
  '2028-10-10': { name: '國慶日', isRedDay: true, category: 'national' },
  '2028-10-25': { name: '臺灣光復紀念日', isRedDay: true, category: 'national' },
  '2028-12-25': { name: '行憲紀念日 · 聖誕節', isRedDay: true, category: 'national' },
};

// Annual fixed cultural / memorial dates (month-day)
const ANNUAL_FESTIVALS: Record<string, Omit<HolidayInfo, 'date'>> = {
  '02-14': { name: '西洋情人節', isRedDay: false, category: 'festival', note: '記得向在意的人表達心意' },
  '03-08': { name: '國際婦女節', isRedDay: false, category: 'festival' },
  '03-14': { name: '白色情人節', isRedDay: false, category: 'festival', note: '溫柔回禮的日子' },
  '04-01': { name: '愚人節', isRedDay: false, category: 'festival', note: '今天聽到的消息先笑一笑再確認喔' },
  '08-08': { name: '父親節', isRedDay: false, category: 'festival', note: '打通電話或傳訊息跟爸爸說聲辛苦了' },
  '10-31': { name: '萬聖節', isRedDay: false, category: 'festival', note: '今晚街上會有濃濃的節慶氣氛' },
  '11-11': { name: '雙十一購物節', isRedDay: false, category: 'festival', note: '若有想補貨的生活用品可以留意一下' },
  '12-24': { name: '平安夜', isRedDay: false, category: 'festival', note: '今晚很適合吃頓溫暖的晚餐' },
  '12-31': { name: '跨年夜', isRedDay: false, category: 'festival', note: '今年最後一天，準備迎接新的一年！' },
};

const liveHolidayCache: Record<string, HolidayInfo> = {};
const fetchedYears = new Set<number>();

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, days: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + days);
  return formatDateKey(d);
}

function isMothersDay(date: Date): boolean {
  // Second Sunday of May
  if (date.getMonth() !== 4 || date.getDay() !== 0) return false;
  const day = date.getDate();
  return day >= 8 && day <= 14;
}

/**
 * Optionally enriches holiday data from TaiwanCalendar open-source mirror (official DGPA dataset).
 * Fails silently offline and preserves built-in dataset.
 */
const pendingYears = new Map<number, Promise<void>>();

export function syncOfficialTaiwanCalendar(year: number): Promise<void> {
  if (fetchedYears.has(year)) return Promise.resolve();
  const pending = pendingYears.get(year);
  if (pending) return pending;
  const sync = loadCalendar(year).finally(() => pendingYears.delete(year));
  pendingYears.set(year, sync);
  return sync;
}

async function loadCalendar(year: number): Promise<void> {
  try {
    const res = await fetch(
      `https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/${year}.json`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return;
    const rows: Array<{ date: string; isHoliday: boolean; description: string }> = await res.json();
    for (const row of rows) {
      if (!row.date || row.date.length !== 8) continue;
      const key = `${row.date.slice(0, 4)}-${row.date.slice(4, 6)}-${row.date.slice(6, 8)}`;
      const desc = (row.description || '').trim();
      const d = parseDateKey(key);
      const isWeekend = d.getDay() === 0 || d.getDay() === 6;

      if (desc) {
        liveHolidayCache[key] = {
          date: key,
          name: desc,
          isRedDay: row.isHoliday,
          isMakeupWorkday: !row.isHoliday && isWeekend,
          category: !row.isHoliday && isWeekend ? 'makeup' : 'national',
        };
      } else if (!row.isHoliday && isWeekend) {
        liveHolidayCache[key] = {
          date: key,
          name: '補行上班日',
          isRedDay: false,
          isMakeupWorkday: true,
          category: 'makeup',
        };
      }
    }
    fetchedYears.add(year);
  } catch {
    // Built-in 2025–2028 calendar seamlessly handles offline / blocked network
  }
}

export function getHolidayInfo(dateKey: string): HolidayInfo | null {
  const date = parseDateKey(dateKey);
  const mmdd = dateKey.slice(5);
  const dayOfWeek = date.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  // 1. Live official Taiwan calendar entry if synced
  const live = liveHolidayCache[dateKey];
  if (live) {
    // Preserve extra friendly note from built-in if same date exists
    const builtin = BUILTIN_HOLIDAYS[dateKey];
    return {
      ...live,
      note: live.note ?? builtin?.note,
    };
  }

  // 2. Built-in specific year holiday / festival / makeup workday
  const specific = BUILTIN_HOLIDAYS[dateKey];
  if (specific) {
    return { date: dateKey, ...specific };
  }

  // 3. Mother's Day (dynamic second Sunday of May)
  if (isMothersDay(date)) {
    return {
      date: dateKey,
      name: '母親節',
      isRedDay: true,
      category: 'festival',
      note: '記得跟媽媽說聲母親節快樂，或帶她吃頓好料',
    };
  }

  // 4. Annual fixed cultural festival
  const annual = ANNUAL_FESTIVALS[mmdd];
  if (annual) {
    return {
      date: dateKey,
      ...annual,
      isRedDay: isWeekend || annual.isRedDay,
    };
  }

  // 5. Regular weekend holiday
  if (isWeekend) {
    return {
      date: dateKey,
      name: dayOfWeek === 6 ? '週六' : '週日',
      isRedDay: true,
      category: 'weekend',
    };
  }

  return null;
}

export function isOfficialRedDay(dateKey: string): boolean {
  const info = getHolidayInfo(dateKey);
  if (info?.isMakeupWorkday) return false;
  return Boolean(info?.isRedDay);
}

/**
 * Returns upcoming notable holidays/festivals within the next N days (excluding plain weekends).
 */
export function getUpcomingNotableHolidays(fromDateKey: string, daysAhead = 14): HolidayInfo[] {
  const list: HolidayInfo[] = [];
  for (let i = 1; i <= daysAhead; i++) {
    const key = addDays(fromDateKey, i);
    const info = getHolidayInfo(key);
    if (info && info.category !== 'weekend') {
      list.push(info);
    }
  }
  return list;
}
