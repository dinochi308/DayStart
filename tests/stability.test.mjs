import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false, server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true }, appType: 'custom',
});
after(() => vite.close());
const load = path => vite.ssrLoadModule('/src/' + path);
const { notificationTime, isReminderDue } = await load('hooks/useMorningScheduler.ts');
const { resolveDayWorkStatus, exportScheduleToICS } = await load('services/calendarService.ts');
const { buildMorningBriefing, briefingToTopBanner } = await load('services/adviceEngine.ts');
const { fetchAggregatedWeather, ForecastUnavailable } = await load('services/weatherAggregator.ts');
const { readForecast, storeForecast } = await load('hooks/useWeather.ts');
const { resolveDynamicWeatherMode } = await load('components/WeatherEffects.tsx');
const { formatDateKey, addDays } = await load('data/taiwanHolidays.ts');
const { DEFAULT_CITY } = await load('data/cities.ts');

const config = { weekdayNotifyTime: '07:30', holidayNotifyTime: '09:00', useHolidayDelayTime: true };
const at = time => new Date('2026-12-11T' + time);
const status = (date, shift) => resolveDayWorkStatus(date, 'shift', shift ? { [date]: shift } : {}, []);

test('整點、午夜及休假日時間保留 00', () => {
  assert.equal(notificationTime(config, false), '07:30');
  assert.equal(notificationTime(config, true), '09:00');
  assert.equal(notificationTime({ ...config, weekdayNotifyTime: '' }, false), '07:30');
  assert.ok(isReminderDue(at('09:00'), '09:00', false));
  assert.ok(isReminderDue(at('00:00'), '00:00', false));
  assert.ok(!isReminderDue(at('09:30'), '09:00', false));
});

test('提早開啟、凌晨或下午不補發早安通知', () => {
  for (const time of ['00:10', '07:29', '12:00', '16:00', '23:59']) {
    assert.equal(isReminderDue(at(time), '07:30', true), false, time);
  }
  assert.ok(isReminderDue(at('07:45'), '07:30', false));
  assert.ok(isReminderDue(at('11:59'), '07:30', true));
  assert.ok(!isReminderDue(at('08:00'), '09:00', true));
});

test('晚班及跨年大夜班匯出至隔日，早班仍為當日', () => {
  for (const [code, startTime, endTime, endDate] of [
    ['night', '18:00', '02:00', '20270101'],
    ['overnight', '23:00', '07:30', '20270101'],
    ['morning', '08:30', '17:30', '20261231'],
  ]) {
    const shift = { date: '2026-12-31', code, startTime, endTime };
    const ics = exportScheduleToICS({ [shift.date]: shift }, []);
    assert.ok(ics.includes('DTEND:' + endDate + 'T' + endTime.replace(':', '') + '00'));
    assert.equal(status(shift.date, shift).reasonTitle.includes('次日'), code !== 'morning');
  }
});

const today = formatDateKey(new Date());
const tomorrow = addDays(today, 1);
const model = {
  hourly: { time: [today + 'T08:00', tomorrow + 'T08:00'], temperature_2m: [22, 19] },
  daily: { time: [today, tomorrow], precipitation_probability_max: [80, 5] },
  current: { temperature_2m: 24, weather_code: 0, is_day: 1 },
};
const sources = { cwa: false, bestMatch: true };
async function forecast(t, data = model) {
  t.mock.method(globalThis, 'fetch', async url => Response.json(
    url.includes('air-quality') ? { current: { us_aqi: null, pm2_5: null } } : data
  ));
  return fetchAggregatedWeather(DEFAULT_CITY, sources);
}

test('週六與國定假日有早班時，日夜摘要及通知均尊重排班', async t => {
  const weather = await forecast(t);
  for (const date of ['2026-12-12', '2026-12-25']) {
    const work = status(date, { code: 'morning', startTime: '08:30', endTime: '17:30' });
    assert.equal(work.isOffWork, false);
    assert.equal(work.isRedDay, true);
    for (const time of ['08:00', '21:00']) {
      const b = buildMorningBriefing(weather, status(addDays(date, -1)), 'normal', '', '巴拉', work, at(time));
      const banner = briefingToTopBanner(b, weather);
      assert.match(b.humanSummary, /早班/);
      assert.match(b.tomorrowHolidayHighlight, /08:30/);
      assert.doesNotMatch([b.humanSummary, banner.body, ...banner.tags].join(' '), /不用上班|睡晚/);
    }
  }
});

test('補班日個人請假優先，午夜後顯示當日', async t => {
  const weather = await forecast(t);
  const off = status('2025-02-08', { code: 'leave' });
  assert.equal(off.isOffWork, true);
  const brief = hour => buildMorningBriefing(weather, status('2025-02-07'), 'normal', '', '巴拉', off, at(hour));
  assert.match(brief('21:30').humanSummary, /排休|請假/);
  assert.equal(brief('00:01').isNightMode, false);
  assert.equal(brief('20:59').isNightMode, false);
});

test('全天高降雨機率不改寫當下晴天，缺少 AQI 不顯示零', async t => {
  const weather = await forecast(t);
  assert.equal(weather.current.aqi, null);
  assert.equal(weather.current.pm25, null);
  assert.equal(weather.today.maxRainProb, 80);
  assert.equal(resolveDynamicWeatherMode(weather.current.weatherCode, 'auto'), 'clear');
  assert.equal(resolveDynamicWeatherMode(95, 'auto'), 'storm');
  assert.equal(resolveDynamicWeatherMode(0, 'rain'), 'rain');
});

test('缺少有效氣溫或連線失敗時不產生模擬預報', async t => {
  await assert.rejects(forecast(t, { hourly: { ...model.hourly, temperature_2m: [null, null] } }), ForecastUnavailable);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  await assert.rejects(fetchAggregatedWeather(DEFAULT_CITY, sources), ForecastUnavailable);
});

test('快取限同地點、當天、三小時內，保留時間並排除過期警報', async t => {
  const weather = await forecast(t);
  const storage = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    setItem: (key, value) => storage.set(key, value), getItem: key => storage.get(key),
  }});
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  storeForecast({ ...weather, alerts: [{ phenomena: '豪雨' }] });
  const now = Date.parse(weather.fetchedAt);
  const saved = readForecast(DEFAULT_CITY, today, now + 1000);
  assert.equal(saved.isFallback, true);
  assert.equal(saved.fetchedAt, weather.fetchedAt);
  assert.deepEqual(saved.alerts, []);
  assert.equal(readForecast(DEFAULT_CITY, tomorrow, now), null);
  assert.equal(readForecast({ ...DEFAULT_CITY, lat: 20 }, today, now), null);
  assert.equal(readForecast(DEFAULT_CITY, today, now + 3 * 3600000), null);
});
