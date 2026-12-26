import {
  AggregatedWeather,
  CapybaraMood,
  ColdSensitivity,
  DayWorkStatus,
  HolidayInfo,
  MorningBriefing,
  OutingAdvice,
  OutfitAdvice,
  TopBannerNotification,
  UmbrellaAdvice,
} from '../types';
import { addDays, getHolidayInfo, isOfficialRedDay } from '../data/taiwanHolidays';
import { weatherCodeToZh } from './weatherAggregator';

function getTimeSegmentTemps(weather: AggregatedWeather) {
  const h = weather.hourlyToday;
  const pick = (hours: number[], fallback: number) => {
    const pts = h.filter((p) => hours.includes(p.hour));
    if (!pts.length) return fallback;
    return Math.round(pts.reduce((s, p) => s + p.temp, 0) / pts.length);
  };
  const morning = pick([7, 8, 9], Math.round(weather.today.minTemp + 1));
  const noon = pick([12, 13, 14], Math.round(weather.today.maxTemp));
  const evening = pick([19, 20, 21], Math.round((weather.today.minTemp + weather.today.maxTemp) / 2));
  return { morning, noon, evening };
}

export function buildOutfitAdvice(
  weather: AggregatedWeather,
  sensitivity: ColdSensitivity
): OutfitAdvice {
  const offset = sensitivity === 'cold' ? -2.5 : sensitivity === 'warm' ? 2.5 : 0;
  const { morning, noon, evening } = getTimeSegmentTemps(weather);
  const swing = weather.today.maxTemp - weather.today.minTemp;
  const effectiveFeel = weather.current.apparentTemp + offset;
  const effectiveMax = weather.today.maxTemp + offset;
  const effectiveMin = weather.today.minTemp + offset;
  const windy = weather.today.maxWindSpeed >= 24;
  const highUv = weather.today.maxUvIndex >= 6;
  const poorAqi = (weather.current.aqi ?? 0) >= 101;
  const wet = weather.today.maxRainProb >= 45;

  let headline = '';
  let layers: string[] = [];
  let detail = '';

  if (effectiveMax <= 14) {
    headline = '羽絨或厚大衣保暖穿搭';
    layers = ['發熱衣 / 保暖內搭', '針織毛衣或大學 T', '羽絨外套 / 厚毛呢大衣'];
    detail = '整天都偏冷，頸部和手腳容易受寒，出門建議穿得扎實溫暖一點。';
  } else if (effectiveMax <= 19) {
    headline = '保暖毛衣配防風外套';
    layers = ['長袖內搭或薄針織', '中厚度外套 / 鋪棉背心', '長褲與包鞋'];
    detail = '天氣微寒涼爽，外搭一件有厚度的外套，進室內脫掉也剛剛好。';
  } else if (effectiveMax <= 23 && effectiveMin <= 17) {
    headline = '洋蔥式輕保暖穿搭';
    layers = ['舒適薄長袖或棉質上衣', '針織開襟衫 / 輕防風外套', '長褲或休閒長裙'];
    detail = '早晚涼意明顯、白天很舒服，帶一件好穿脫的外套最剛好。';
  } else if (effectiveMax <= 26) {
    headline = '輕盈透氣，加件薄外套';
    layers = ['短袖或透氣薄長袖', swing >= 6 ? '薄襯衫 / 防風薄外套' : '單穿即可（怕冷備薄衫）', '棉質休閒下著'];
    detail = '白天體感相當宜人，不用穿太厚重，清爽俐落就好。';
  } else if (effectiveMax <= 30) {
    headline = '清爽透氣短袖穿搭';
    layers = ['吸濕排汗短袖 / 亞麻襯衫', '透氣短褲或輕薄寬褲', '室內冷氣房可備薄罩衫'];
    detail = '白天偏暖略熱，建議選淺色、透氣材質，活動起來比較不悶。';
  } else {
    headline = '極致涼感與防曬穿搭';
    layers = ['輕薄無袖 / 涼感短袖', '防曬薄外套或遮陽帽', '寬鬆透氣下著'];
    detail = '今天非常炎熱，盡量挑選寬鬆排汗衣物，出門記得多補水並避開正午烈日。';
  }

  let tempSwingNote = `清晨約 ${morning}°C → 中午 ${noon}°C → 晚上 ${evening}°C`;
  if (swing >= 8) {
    tempSwingNote += `（日夜溫差高達 ${swing}°C，一定要洋蔥式穿法！）`;
  } else if (swing >= 6) {
    tempSwingNote += `（溫差 ${swing}°C，早晚出門別忘了帶外套）`;
  } else if (effectiveFeel < weather.current.temp - 2) {
    tempSwingNote += `（風感偏涼，體感約 ${Math.round(weather.current.apparentTemp)}°C）`;
  } else {
    tempSwingNote += '（全天溫度變化平緩）';
  }

  const accessoryTips: string[] = [];
  if (windy) accessoryTips.push('風勢較強，外套選防風材質更舒服');
  if (highUv && !wet) accessoryTips.push(`紫外線偏高（UV ${weather.today.maxUvIndex}），可戴墨鏡或擦防曬`);
  if (wet) accessoryTips.push('路面可能濕滑，建議穿防潑水鞋或好走的深色鞋');
  if (poorAqi) accessoryTips.push(`空氣品質偏弱（AQI ${weather.current.aqi}），戶外建議配戴口罩`);
  if (sensitivity === 'cold') accessoryTips.push('已依你的「怕冷」偏好微調更保暖');
  if (sensitivity === 'warm') accessoryTips.push('已依你的「怕熱」偏好微調更清爽');

  return { headline, layers, detail, tempSwingNote, accessoryTips };
}

export function buildUmbrellaAdvice(weather: AggregatedWeather): UmbrellaAdvice {
  const maxProb = weather.today.maxRainProb;
  const totalMm = weather.today.totalPrecipMm;
  const windy = weather.today.maxWindSpeed >= 26;

  // Find peak rain window during active waking hours (06:00–23:00)
  const rainyHours = weather.hourlyToday.filter((p) => p.hour >= 6 && p.hour <= 23 && (p.precipProb >= 40 || p.precipMm >= 0.2));
  let peakRainWindow: string | undefined;
  if (rainyHours.length > 0) {
    const startH = rainyHours[0].hour;
    const endH = rainyHours[rainyHours.length - 1].hour;
    peakRainWindow = startH === endH ? `約 ${startH}:00 前後` : `${startH}:00 – ${Math.min(23, endH + 1)}:00`;
  }

  if (maxProb >= 70 || totalMm >= 5) {
    return {
      needed: 'must',
      label: windy ? '一定要帶防風傘' : '記得帶雨傘',
      detail: `${peakRainWindow ? `${peakRainWindow} ` : '今天'}降雨機率高達 ${maxProb}%（累積約 ${totalMm} mm）${
        windy ? '且風勢不小，建議帶穩固一點的傘或穿防風雨衣。' : '，出門千萬別忘在玄關喔！'
      }`,
      peakRainWindow,
    };
  }

  if (maxProb >= 45 || totalMm >= 1) {
    return {
      needed: 'recommended',
      label: '建議隨身帶折疊傘',
      detail: `${peakRainWindow ? `${peakRainWindow} ` : ''}有短暫陣雨機會（${maxProb}%），包包放把輕便折疊傘最安心。`,
      peakRainWindow,
    };
  }

  if (maxProb >= 25) {
    return {
      needed: 'optional',
      label: '可帶把小晴雨傘備用',
      detail: `降雨機率不算高（${maxProb}%），頂多偶爾飄點零星小雨${
        weather.today.maxUvIndex >= 6 ? '，帶把晴雨傘還能順便遮陽。' : '，看你的習慣決定就好。'
      }`,
      peakRainWindow,
    };
  }

  return {
    needed: 'none',
    label: '今天不用帶傘',
    detail: `多方氣象一致預測降雨機率僅 ${maxProb}%，可以兩手空空輕鬆出門！`,
  };
}

export function buildOutingAdvice(weather: AggregatedWeather, dayStatus: DayWorkStatus): OutingAdvice {
  let score = 88;
  const maxRain = weather.today.maxRainProb;
  const totalMm = weather.today.totalPrecipMm;
  const maxT = weather.today.maxTemp;
  const minT = weather.today.minTemp;
  const wind = weather.today.maxWindSpeed;
  const aqi = weather.current.aqi ?? 40;
  const uv = weather.today.maxUvIndex;

  // Rain penalty
  if (maxRain >= 75 || totalMm >= 8) score -= 46;
  else if (maxRain >= 55 || totalMm >= 3) score -= 28;
  else if (maxRain >= 35) score -= 12;

  // Temperature comfort penalty
  if (maxT >= 34) score -= 22;
  else if (maxT >= 31) score -= 10;
  else if (maxT <= 12) score -= 20;
  else if (minT <= 14 && maxT <= 17) score -= 10;
  else if (maxT >= 19 && maxT <= 26 && maxRain < 30) score += 8;

  // Wind & AQI penalty
  if (wind >= 32) score -= 16;
  if (aqi >= 150) score -= 28;
  else if (aqi >= 100) score -= 14;

  // Storm code hard cap
  if (weather.today.weatherCode >= 95) score = Math.min(score, 32);

  score = Math.max(12, Math.min(98, Math.round(score)));

  const applicable = dayStatus.isOffWork && dayStatus.isFreeAllDay;

  if (score >= 74) {
    return {
      applicable,
      verdict: 'go-out',
      score,
      headline: '今天超適合出門走走',
      detail:
        maxT >= 20 && maxT <= 27
          ? '氣溫剛剛好、也沒什麼雨，待在家有點可惜！出去曬點太陽、換個空氣心情會很棒。'
          : '整體天氣穩定舒服，趁著今天休息沒排行程，很適合隨興出去散散心。',
      ideas:
        uv >= 6
          ? ['找間有採光的質感咖啡廳', '傍晚微涼時去河濱或公園散步', '逛個展覽或書店']
          : ['去喜歡的公園或步道散步', '探索口袋名單的早午餐或咖啡店', '來場不趕時間的小旅行'],
    };
  }

  if (score >= 50) {
    return {
      applicable,
      verdict: 'indoor-or-morning',
      score,
      headline: '適合半天輕出門或室內行程',
      detail:
        maxRain >= 45
          ? '天氣有點陰晴不定、部分時段可能會下雨，如果想出門建議選室內景點，或是趁還沒下雨前出門買杯咖啡再回家耍廢。'
          : maxT >= 31
            ? '中午太陽太熱情了，建議挑有冷氣的室內展演或等傍晚微涼再出門。'
            : '天氣稍微帶點涼意或風勢，出門逛逛美術館、看場電影，或待在家都很不錯。',
      ideas: ['看場一直想看的電影或展覽', '出門買喜歡的手搖/咖啡回家享受', '去百貨或獨立書店慢慢晃'],
    };
  }

  return {
    applicable,
    verdict: 'stay-home',
    score,
    headline: '今天最適合安心宅在家',
    detail:
      maxRain >= 65
        ? '外面雨勢明顯又濕答答的，既然今天休假也沒事，就理直氣壯地待在被窩和沙發上，聽著雨聲放空最療癒！'
        : aqi >= 100
          ? '今天空氣品質不太理想，留在室內打開清淨機好好充電最舒服。'
          : '戶外氣溫或風雨不太友善，今天很適合把時間留給自己，在家慢慢過一天。',
    ideas: ['泡杯熱飲、配著窗外天氣追劇', '整理房間或做頓喜歡的家常料理', '午睡補眠，把這週的疲勞一次還清'],
  };
}

export function buildMorningBriefing(
  weather: AggregatedWeather,
  dayStatus: DayWorkStatus,
  sensitivity: ColdSensitivity,
  userName: string,
  mascotName = '巴拉'
): MorningBriefing {
  const mName = mascotName.trim() || '巴拉';
  const now = new Date();
  const hour = now.getHours();
  const namePart = userName.trim() ? `${userName.trim()}，` : '';
  const greeting =
    hour < 5
      ? `${namePart}夜深了`
      : hour < 11
        ? `${namePart}早安`
        : hour < 14
          ? `${namePart}午安`
          : hour < 18
            ? `${namePart}下午好`
            : `${namePart}晚安`;

  const todayKey = weather.today.date;
  const tomorrowKey = addDays(todayKey, 1);
  const tomorrowHoliday: HolidayInfo | null = getHolidayInfo(tomorrowKey);
  const tomorrowIsRedDay = isOfficialRedDay(tomorrowKey);

  const outfit = buildOutfitAdvice(weather, sensitivity);
  const umbrella = buildUmbrellaAdvice(weather);
  const outing = buildOutingAdvice(weather, dayStatus);

  const { morning, noon, evening } = getTimeSegmentTemps(weather);
  const skyDesc = weatherCodeToZh(weather.today.weatherCode).label;

  // Day-off banner text using the actual holiday/day name (no generic "紅休")
  let redDayBannerText: string | null = null;
  if (dayStatus.isOffWork && dayStatus.isRedDay) {
    const hName = dayStatus.holiday?.name || '假日';
    redDayBannerText = `今天是${hName}，不用上班！`;
  } else if (dayStatus.isOffWork) {
    redDayBannerText = `今天${dayStatus.reasonTitle}，不用上班！`;
  }

  // Tomorrow holiday highlight using the exact festival / holiday / weekend name
  let tomorrowHolidayHighlight: string | null = null;
  if (tomorrowHoliday && tomorrowHoliday.category !== 'weekend') {
    if (tomorrowHoliday.isMakeupWorkday) {
      tomorrowHolidayHighlight = `小提醒：明天是補行上班日，今晚記得早點休息、鬧鐘別忘了調回來喔。`;
    } else if (tomorrowHoliday.isRedDay) {
      tomorrowHolidayHighlight = `明天是「${tomorrowHoliday.name}」，不用上班${
        tomorrowHoliday.note ? `，${tomorrowHoliday.note}！` : '，今晚可以好好放鬆！'
      }`;
    } else {
      tomorrowHolidayHighlight = `明天是「${tomorrowHoliday.name}」${
        tomorrowHoliday.note ? `，${tomorrowHoliday.note}。` : '，別忘了這個特別的日子！'
      }`;
    }
  } else if (tomorrowIsRedDay && !dayStatus.isRedDay) {
    tomorrowHolidayHighlight = `撐過今天，明天就是${tomorrowHoliday?.name || '週末'}不用上班囉！`;
  } else if (tomorrowIsRedDay && dayStatus.isRedDay) {
    tomorrowHolidayHighlight = `明天一樣是${tomorrowHoliday?.name || '週末'}不用上班，今晚可以繼續慢慢享受假期！`;
  }

  // Compose natural, caring, humanized morning paragraph
  const parts: string[] = [];

  // 1. Work/Rest opener using exact holiday/day name
  const todayHolidayLabel = dayStatus.holiday?.name || '假日';
  if (dayStatus.isOffWork && dayStatus.isFreeAllDay) {
    parts.push(
      dayStatus.isRedDay
        ? `今天是${todayHolidayLabel}不用上班，而且行事曆一整天都空空的，可以像${mName}一樣慢慢賴床、照自己的步調過喔 🍊`
        : `今天${dayStatus.shift?.customLabel || '休假'}不用上班，行事曆也沒有特別安排，好好享受這份悠閒吧 🍊`
    );
  } else if (dayStatus.isOffWork && dayStatus.events.length > 0) {
    const firstEv = dayStatus.events[0];
    parts.push(
      `今天是${dayStatus.isRedDay ? todayHolidayLabel : '休假日'}不用上班，${mName}看到行事曆上有「${firstEv.title}」${
        firstEv.startTime ? `（${firstEv.startTime}）` : ''
      }${dayStatus.events.length > 1 ? `等 ${dayStatus.events.length} 個行程` : ''}。`
    );
  } else if (dayStatus.shift) {
    parts.push(`今天排班是${dayStatus.reasonTitle}，${mName}先幫你打打氣，加油喔！`);
  } else if (dayStatus.holiday?.isMakeupWorkday) {
    parts.push(`今天是補行上班日，${mName}遞給你一顆元氣小橘子加油打氣 🍊`);
  }

  // 2. Weather rhythm + temp swing
  const tempSentence =
    Math.abs(noon - morning) >= 6
      ? `${weather.location.name}今天${skyDesc}，早上約 ${morning}°C、中午會升到 ${noon}°C，晚上再降回 ${evening}°C，溫差比較有感。`
      : `${weather.location.name}今天${skyDesc}，氣溫大約落在 ${weather.today.minTemp}–${weather.today.maxTemp}°C，整天變化滿平穩的。`;
  parts.push(tempSentence);

  // 3. Outfit + umbrella in natural phrasing
  const umbrellaShort =
    umbrella.needed === 'must'
      ? `降雨機率有 ${weather.today.maxRainProb}%，出門一定要帶傘喔。`
      : umbrella.needed === 'recommended'
        ? `${umbrella.peakRainWindow ? `${umbrella.peakRainWindow}` : '部分時段'}有機會飄雨（${weather.today.maxRainProb}%），包包放把折疊傘比較安心。`
        : `不太會下雨，不用帶傘，輕便出門就好。`;
  parts.push(`穿搭上建議「${outfit.headline}」，${umbrellaShort}`);

  // 4. Going out vs staying home if off & free
  if (outing.applicable) {
    parts.push(
      outing.verdict === 'go-out'
        ? `既然今日休息無事、天氣又舒服，滿推薦出去走走換個心情！`
        : outing.verdict === 'stay-home'
          ? `今天休息又沒安排，外面天氣不太友善，正大光明窩在家裡充電最棒了。`
          : `今天休假沒行程，想透氣可以挑個室內咖啡廳或展覽，待在家也很愜意。`
    );
  }

  // 5. Tomorrow holiday note
  if (tomorrowHolidayHighlight) {
    parts.push(tomorrowHolidayHighlight);
  }

  const shortTitle = dayStatus.isOffWork
    ? `${greeting} · ${dayStatus.isRedDay ? todayHolidayLabel : '今日休假'} ${Math.round(weather.current.temp)}°`
    : `${greeting} · ${weather.location.name} ${Math.round(weather.current.temp)}° ${skyDesc}`;

  return {
    id: `brief-${todayKey}-${now.getHours()}${now.getMinutes()}`,
    generatedAt: now.toISOString(),
    greeting,
    shortTitle,
    humanSummary: parts.join(' '),
    tomorrowHolidayHighlight,
    redDayBannerText,
    outfit,
    umbrella,
    outing,
    dayStatus,
    tomorrowHoliday,
    tomorrowIsRedDay,
  };
}

export function briefingToTopBanner(
  briefing: MorningBriefing,
  weather: AggregatedWeather,
  isPreview = false,
  mascotName = '巴拉'
): TopBannerNotification {
  const mName = mascotName.trim() || '巴拉';
  const tags: string[] = [];
  if (briefing.dayStatus.isOffWork) {
    const dayName = briefing.dayStatus.holiday?.name || '今日休假';
    tags.push(briefing.dayStatus.isRedDay ? `${dayName}放假` : '今日休假');
  } else if (briefing.dayStatus.shift) {
    tags.push(briefing.dayStatus.reasonTitle);
  }

  tags.push(`${weather.today.minTemp}°–${weather.today.maxTemp}°C`);
  tags.push(briefing.umbrella.label);

  if (briefing.outing.applicable) {
    tags.push(
      briefing.outing.verdict === 'go-out'
        ? '適合出門'
        : briefing.outing.verdict === 'stay-home'
          ? '適合宅在家'
          : '室內輕出門'
    );
  }

  if (briefing.tomorrowHoliday && briefing.tomorrowHoliday.category !== 'weekend') {
    tags.push(`明日：${briefing.tomorrowHoliday.name}`);
  }

  let accent: TopBannerNotification['accent'] = 'sky';
  let mood: CapybaraMood = 'sunny';
  if (weather.today.weatherCode >= 95) {
    accent = 'rain';
    mood = 'storm';
  } else if ((weather.current.aqi ?? 0) >= 101) {
    accent = 'cozy';
    mood = 'air-quality';
  } else if (briefing.dayStatus.isOffWork && briefing.outing.verdict === 'stay-home') {
    accent = 'cozy';
    mood = 'cozy-home';
  } else if (briefing.umbrella.needed === 'must' || briefing.umbrella.needed === 'recommended') {
    accent = 'rain';
    mood = 'rainy';
  } else if (weather.today.maxWindSpeed >= 24) {
    accent = 'sky';
    mood = 'windy';
  } else if (weather.today.maxTemp <= 17) {
    accent = 'sky';
    mood = 'cold';
  } else if (weather.today.maxTemp >= 31) {
    accent = 'sun';
    mood = 'hot';
  } else if (briefing.tomorrowHoliday && briefing.tomorrowHoliday.category !== 'weekend') {
    accent = 'holiday';
    mood = 'party';
  } else if (briefing.dayStatus.isOffWork && briefing.outing.verdict === 'go-out') {
    accent = 'holiday';
    mood = 'holiday-outing';
  } else if (briefing.dayStatus.isRedDay) {
    accent = 'holiday';
    mood = 'bed-holiday';
  } else if (weather.today.weatherCode <= 1) {
    accent = 'sun';
    mood = 'rainbow';
  }

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');

  return {
    id: `${briefing.id}-${Date.now()}`,
    title: briefing.shortTitle,
    subtitle: isPreview ? `${mName}小精靈 · 剛剛` : `${mName}早安提醒 · ${hh}:${mm}`,
    body: briefing.humanSummary,
    tags: tags.slice(0, 4),
    timestamp: `${hh}:${mm}`,
    accent,
    mood,
    isPreview,
  };
}
