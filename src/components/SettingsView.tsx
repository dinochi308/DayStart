import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CloudSun,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  Palette,
  Plus,
  Smartphone,
  Sparkles,
  Thermometer,
  Trash2,
} from 'lucide-react';
import {
  CapybaraMood,
  ColdSensitivity,
  DarkPalette,
  SeasonPreview,
  ThemeMode,
  TopBannerNotification,
  UserSettings,
  WeatherFxPreview,
} from '../types';
import { CapybaraMascot } from './CapybaraMascot';
import {
  NotificationPermissionState,
  getNotificationPermission,
  requestSystemNotificationPermission,
} from '../services/notificationService';
import {
  buildAndroidAlarmIntentUrl,
  buildGoogleCalendarAlarmUrl,
  copyAlarmShortcutSummary,
  downloadMorningAlarmICS,
  isAndroidDevice,
} from '../services/quickLinkService';

interface SettingsViewProps {
  settings: UserSettings;
  resolvedTone: 'light' | 'dark';
  onChange: (updater: (prev: UserSettings) => UserSettings) => void;
  onOpenCityPicker: () => void;
  onTriggerLiveBanner: () => void;
  onTriggerDemoBanner: (banner: TopBannerNotification) => void;
  pwaInstalled?: boolean;
  canOneTapInstall?: boolean;
  onInstallApp?: () => void;
}

const DEMO_BANNERS: Array<{ label: string; banner: Omit<TopBannerNotification, 'id' | 'timestamp'> }> = [
  {
    label: '預覽：假日出門日',
    banner: {
      title: '週六放假 · 23°',
      subtitle: '巴拉小精靈 · 剛剛',
      body: '19–24°C 舒適晴朗，搭件薄外套、不用帶傘 🍊',
      tags: ['19°–24°C', '不用帶傘', '適合出門'],
      accent: 'holiday',
      mood: 'holiday-outing',
      weatherFx: 'sun',
      isPreview: true,
    },
  },
  {
    label: '預覽：下雨宅家日',
    banner: {
      title: '今日排休 · 16°',
      subtitle: '巴拉小精靈 · 剛剛',
      body: '14–18°C 偏冷有雨，穿厚外套、安心宅在家 🍊',
      tags: ['14°–18°C', '記得帶傘', '適合宅在家'],
      accent: 'cozy',
      mood: 'cozy-home',
      weatherFx: 'rain',
      isPreview: true,
    },
  },
  {
    label: '預覽：冬日節日預告',
    banner: {
      title: '台北市 · 11° 寒流微霧',
      subtitle: '巴拉小精靈 · 剛剛',
      body: '9–13°C 偏冷穿厚外套、不用帶傘；明天冬至 🍊',
      tags: ['9°–13°C', '不用帶傘', '明日：冬至'],
      accent: 'sky',
      mood: 'cold',
      weatherFx: 'winter',
      isPreview: true,
    },
  },
];

const CAPY_GALLERY: Array<{ mood: CapybaraMood; label: string }> = [
  { mood: 'sunny', label: '頂橘發呆' },
  { mood: 'rainbow', label: '彩虹賞花' },
  { mood: 'rainy', label: '撐荷葉傘' },
  { mood: 'storm', label: '雷雨躲紙箱' },
  { mood: 'windy', label: '強風護橘' },
  { mood: 'air-quality', label: '空污戴口罩' },
  { mood: 'puffer', label: '奶油羽絨衣' },
  { mood: 'cold', label: '圍巾熱可可' },
  { mood: 'autumn', label: '毛帽烤地瓜' },
  { mood: 'hot', label: '融化吹電扇' },
  { mood: 'summer-float', label: '泳圈漂浮' },
  { mood: 'holiday-outing', label: '墨鏡曬太陽' },
  { mood: 'bed-holiday', label: '放假賴床' },
  { mood: 'commute', label: '背書包出門' },
  { mood: 'cafe', label: '咖啡廳鬆餅' },
  { mood: 'party', label: '節日仙女棒' },
  { mood: 'notify-bell', label: '早安搖鈴鐺' },
  { mood: 'cozy-home', label: '木桶泡湯' },
  { mood: 'blanket', label: '裹奶油毯' },
  { mood: 'roll', label: '翻肚打滾' },
  { mood: 'eating', label: '嚼嚼吃菜' },
  { mood: 'yawn', label: '伸大懶腰' },
  { mood: 'phone', label: '靠枕滑手機' },
  { mood: 'thermo', label: '拿溫度計' },
  { mood: 'sleepy', label: '趴平午睡' },
];

const THEME_PALETTE_OPTIONS: Array<{
  id: DarkPalette;
  label: string;
  light: { bg: string; accent: string; border: string };
  dark: { bg: string; accent: string; border: string };
}> = [
  {
    id: 'warm-slate',
    label: '奶油杏仁',
    light: { bg: '#FDF8EE', accent: '#E0873E', border: 'rgba(138, 92, 56, 0.25)' },
    dark: { bg: '#1F1B18', accent: '#E89A54', border: 'rgba(255, 224, 190, 0.24)' },
  },
  {
    id: 'forest',
    label: '抹茶晨霧',
    light: { bg: '#F1F5F0', accent: '#5E8B61', border: 'rgba(54, 88, 59, 0.25)' },
    dark: { bg: '#18201B', accent: '#7DA37E', border: 'rgba(224, 240, 228, 0.24)' },
  },
  {
    id: 'dusk-plum',
    label: '蜜桃奶昔',
    light: { bg: '#FCF2F0', accent: '#D9847F', border: 'rgba(145, 76, 74, 0.25)' },
    dark: { bg: '#201922', accent: '#C292B0', border: 'rgba(245, 224, 240, 0.24)' },
  },
  {
    id: 'midnight',
    label: '晴空雲朵',
    light: { bg: '#F0F5FA', accent: '#5A8BB8', border: 'rgba(54, 92, 132, 0.25)' },
    dark: { bg: '#171D26', accent: '#7CA6D1', border: 'rgba(218, 232, 250, 0.24)' },
  },
  {
    id: 'obsidian',
    label: '燕麥極簡',
    light: { bg: '#F4F3F1', accent: '#66625E', border: 'rgba(40, 38, 35, 0.26)' },
    dark: { bg: '#141414', accent: '#D4D4D4', border: 'rgba(255, 255, 255, 0.3)' },
  },
];

const SEASON_PREVIEW_OPTIONS: Array<{ id: SeasonPreview; label: string }> = [
  { id: 'auto', label: '即時自動' },
  { id: 'spring', label: '春・櫻花樹陰' },
  { id: 'summer', label: '夏・沙灘水波' },
  { id: 'autumn', label: '秋・楓葉落葉' },
  { id: 'winter', label: '冬・雪松厚雪' },
];

const WEATHER_FX_PREVIEW_OPTIONS: Array<{ id: WeatherFxPreview; label: string }> = [
  { id: 'auto', label: '即時自動' },
  { id: 'clear', label: '晴天光束' },
  { id: 'cloudy', label: '多雲雲影' },
  { id: 'rain', label: '雨天雨絲' },
  { id: 'storm', label: '雷雨微閃' },
  { id: 'snow', label: '冬日飄雪' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  resolvedTone,
  onChange,
  onOpenCityPicker,
  onTriggerLiveBanner,
  onTriggerDemoBanner,
  pwaInstalled = false,
  canOneTapInstall = false,
  onInstallApp,
}) => {
  const [permission, setPermission] = useState<NotificationPermissionState>(() => getNotificationPermission());
  const [showCwaKey, setShowCwaKey] = useState(false);
  const [alarmNotice, setAlarmNotice] = useState<string | null>(null);
  // 卡比巴拉全造型圖鑑：預設收合，維持設定頁簡潔
  const [showGallery, setShowGallery] = useState(false);
  const [newDefaultPrep, setNewDefaultPrep] = useState('');
  const defaultPrepItems = settings.defaultPrepItems ?? [];

  const updateDefaultPrep = (idx: number, text: string) => {
    onChange((prev) => {
      const list = [...(prev.defaultPrepItems ?? [])];
      list[idx] = text;
      return { ...prev, defaultPrepItems: list };
    });
  };

  const removeDefaultPrep = (idx: number) => {
    onChange((prev) => ({
      ...prev,
      defaultPrepItems: (prev.defaultPrepItems ?? []).filter((_, i) => i !== idx),
    }));
  };

  const addDefaultPrep = () => {
    const text = newDefaultPrep.trim();
    if (!text) return;
    onChange((prev) => ({ ...prev, defaultPrepItems: [...(prev.defaultPrepItems ?? []), text] }));
    setNewDefaultPrep('');
  };
  const [cwaStatus, setCwaStatus] = useState<{ kind: 'idle' | 'checking' | 'ok' | 'cleared' | 'warn'; text: string }>({
    kind: 'idle',
    text: '',
  });

  const handleToggleSystemNotify = async () => {
    if (!settings.systemNotifyEnabled) {
      const result = await requestSystemNotificationPermission();
      setPermission(result);
      if (result === 'granted') {
        onChange((prev) => ({ ...prev, systemNotifyEnabled: true }));
      }
    } else {
      onChange((prev) => ({ ...prev, systemNotifyEnabled: false }));
    }
  };

  const handleSaveCwaKey = async () => {
    const key = settings.sources.cwaApiKey.trim();
    if (!key) {
      setCwaStatus({ kind: 'cleared', text: '已清除 CWA 授權碼，將由其他氣象模型自動重新分配權重。' });
      return;
    }
    setCwaStatus({ kind: 'checking', text: '已儲存，正在測試中央氣象署連線…' });
    try {
      const testUrl = `https://opendata.cwa.gov.tw/api/v1/rest/datastore/F-C0032-001?Authorization=${encodeURIComponent(
        key
      )}&limit=1`;
      const res = await fetch(testUrl, { signal: AbortSignal.timeout(5500) });
      if (res.ok) {
        setCwaStatus({ kind: 'ok', text: '✓ 已儲存並連線成功！中央氣象署資料已加入多方融合校準。' });
      } else {
        setCwaStatus({ kind: 'warn', text: `已儲存，但 CWA 回應 HTTP ${res.status}，請確認授權碼是否正確。` });
      }
    } catch {
      setCwaStatus({ kind: 'ok', text: '✓ 已儲存授權碼（將於下次更新氣象時套用）。' });
    }
  };

  const systemNotifyActive = settings.systemNotifyEnabled && permission === 'granted';
  const systemNotifyDesc =
    permission === 'granted'
      ? systemNotifyActive
        ? '已開啟系統上方橫幅推播通知'
        : '已取得系統權限（開啟即可同步推播）'
      : permission === 'denied'
        ? '瀏覽器已封鎖系統通知，請至瀏覽器網站設定開啟（App 內上方通知仍正常運作）'
        : permission === 'unsupported'
          ? '目前環境不支援系統通知（App 內玻璃上方通知可正常使用）'
          : '開啟後可同時跳出 Windows / macOS / 手機原生上方通知';

  return (
    <div className="settings-stack">
      {/* ===== 1. Morning Notification Settings ===== */}
      <div>
        <div className="settings-group-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Bell size={14} />
          定期早安上方通知
        </div>
        <div className="glass-panel settings-group">
          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">啟用每日早安提醒</span>
              <span className="settings-row__desc">
                請保持 App 開啟。關閉或被系統暫停時，可能無法準時提醒。
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.morningNotifyEnabled}
              className={`apple-switch ${settings.morningNotifyEnabled ? 'apple-switch--on' : ''}`}
              onClick={() =>
                onChange((prev) => ({ ...prev, morningNotifyEnabled: !prev.morningNotifyEnabled }))
              }
            >
              <span className="apple-switch__knob" />
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">智慧排班提醒</span>
              <span className="settings-row__desc">開啟每日提醒後，上班日改用班前提醒。依班表倒推通勤與準備時間，居家辦公免通勤。休假日沿用原設定。</span>
            </div>
            <button type="button" role="switch" aria-label="智慧排班提醒" aria-checked={!!settings.smartShifts}
              className={`apple-switch ${settings.smartShifts ? 'apple-switch--on' : ''}`}
              onClick={() => onChange(prev => ({ ...prev, smartShifts: !prev.smartShifts }))}>
              <span className="apple-switch__knob" />
            </button>
          </div>
          {(['commuteMinutes', 'prepareMinutes'] as const).map(key => (
            <label className="settings-row" key={key}>
              <span className="settings-row__label">{key === 'commuteMinutes' ? '單程通勤時間' : '出門前準備時間'}</span>
              <select className="glass-input glass-input--compact" value={settings[key] ?? (key === 'commuteMinutes' ? 30 : 60)}
                onChange={e => { const value = Number(e.target.value); onChange(prev => ({ ...prev, [key]: value })); }}>
                {[0, 5, 10, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90, 120].map(n => <option value={n} key={n}>{n} 分鐘</option>)}
              </select>
            </label>
          ))}
          {(['workStart', 'workEnd'] as const).map(key => (
            <label className="settings-row" key={key}>
              <span className="settings-row__label">見紅休 · 預設{key === 'workStart' ? '上班' : '下班'}時間</span>
              <input type="time" className="glass-input glass-input--compact" value={settings[key] || (key === 'workStart' ? '09:00' : '18:00')}
                onChange={e => { const value = e.target.value; onChange(prev => ({ ...prev, [key]: value })); }} />
            </label>
          ))}
          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">平日早安通知時間</span>
              <span className="settings-row__desc">依裝置時間提醒，個人班表優先於假日</span>
            </div>
            <input
              type="time"
              className="glass-input glass-input--compact tabular"
              value={settings.weekdayNotifyTime}
              onChange={(e) => onChange((prev) => ({ ...prev, weekdayNotifyTime: e.target.value }))}
            />
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">放假 / 休假日晚一點通知</span>
              <span className="settings-row__desc">不用上班的日子可設定較晚的早安時間，多睡一會兒</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {settings.useHolidayDelayTime && (
                <input
                  type="time"
                  className="glass-input glass-input--compact tabular"
                  value={settings.holidayNotifyTime}
                  onChange={(e) => onChange((prev) => ({ ...prev, holidayNotifyTime: e.target.value }))}
                />
              )}
              <button
                type="button"
                role="switch"
                aria-checked={settings.useHolidayDelayTime}
                className={`apple-switch ${settings.useHolidayDelayTime ? 'apple-switch--on' : ''}`}
                onClick={() =>
                  onChange((prev) => ({ ...prev, useHolidayDelayTime: !prev.useHolidayDelayTime }))
                }
              >
                <span className="apple-switch__knob" />
              </button>
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">早上開啟時補發提醒</span>
              <span className="settings-row__desc">早上 5 點至中午前，若已過早晨設定時間且尚未通知，開啟時補發一次。</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.notifyOnOpenMorning}
              className={`apple-switch ${settings.notifyOnOpenMorning ? 'apple-switch--on' : ''}`}
              onClick={() =>
                onChange((prev) => ({ ...prev, notifyOnOpenMorning: !prev.notifyOnOpenMorning }))
              }
            >
              <span className="apple-switch__knob" />
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">同步發送系統通知（手機 / 電腦橫幅）</span>
              <span className="settings-row__desc">{systemNotifyDesc}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={systemNotifyActive}
              className={`apple-switch ${systemNotifyActive ? 'apple-switch--on' : ''}`}
              onClick={handleToggleSystemNotify}
            >
              <span className="apple-switch__knob" />
            </button>
          </div>

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <BellRing size={15} style={{ color: 'var(--accent-blue)' }} />
                測試上方玻璃通知樣式
              </span>
            </div>

            <div className="notify-demo-stack">
              <button
                type="button"
                className="primary-btn"
                style={{ width: '100%' }}
                onClick={onTriggerLiveBanner}
              >
                <Sparkles size={14} />
                預覽目前提醒
              </button>

              <div className="notify-demo-grid">
                {DEMO_BANNERS.map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    className="option-chip-btn"
                    onClick={() =>
                      onTriggerDemoBanner({
                        ...demo.banner,
                        id: `demo-${Date.now()}`,
                        timestamp: '剛剛',
                      })
                    }
                  >
                    {demo.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} style={{ color: 'var(--accent-blue)' }} />
                一鍵連到系統鬧鐘與行事曆（全平台）
              </span>
              <span className="settings-row__desc">
                一次把平日 {settings.weekdayNotifyTime}
                {settings.useHolidayDelayTime ? ` ／ 假日 ${settings.holidayNotifyTime}` : ''} 排進手機或電腦的鬧鐘與行事曆，就算關閉 App 也能準時響鈴提醒。
              </span>
            </div>

            <div className="quick-connect-grid">
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  downloadMorningAlarmICS({
                    weekdayTime: settings.weekdayNotifyTime,
                    holidayTime: settings.holidayNotifyTime,
                    useHolidayDelayTime: settings.useHolidayDelayTime,
                    mascotName: settings.mascotName,
                  });
                  setAlarmNotice('已產生「DayStart-早安鬧鐘.ics」！點開檔案按「全部加入」即可全平台準時響鈴。');
                }}
              >
                <Download size={14} />
                一鍵加早安鬧鐘 (.ics)
              </button>

              <a
                href={buildGoogleCalendarAlarmUrl(settings.weekdayNotifyTime, settings.mascotName)}
                target="_blank"
                rel="noreferrer"
                className="option-chip-btn"
                style={{ textDecoration: 'none' }}
              >
                <CalendarPlus size={14} />
                Google 行事曆一鍵鬧鐘
                <ExternalLink size={11} />
              </a>

              {isAndroidDevice() ? (
                <a
                  href={buildAndroidAlarmIntentUrl(settings.weekdayNotifyTime, settings.mascotName)}
                  className="option-chip-btn"
                  style={{ textDecoration: 'none' }}
                >
                  <Clock size={14} />
                  Android 開啟系統時鐘
                </a>
              ) : (
                <button
                  type="button"
                  className="option-chip-btn"
                  onClick={async () => {
                    const ok = await copyAlarmShortcutSummary({
                      weekdayTime: settings.weekdayNotifyTime,
                      holidayTime: settings.holidayNotifyTime,
                      useHolidayDelayTime: settings.useHolidayDelayTime,
                      mascotName: settings.mascotName,
                    });
                    setAlarmNotice(
                      ok
                        ? '已複製鬧鐘時間與 App 連結！iPhone 可貼進「捷徑 → 自動化」或「時鐘」備註。'
                        : '複製失敗，請手動長按複製網址。'
                    );
                  }}
                >
                  <Copy size={14} />
                  複製捷徑 / 鬧鐘資訊
                </button>
              )}
            </div>

            {alarmNotice && (
              <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--accent-green)' }}>
                {alarmNotice}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===== 2. Capybara Soul Assistant & Personalization ===== */}
      <div>
        <div className="settings-group-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Thermometer size={14} />
          水豚精靈與個人偏好
        </div>
        <div className="glass-panel settings-group">
          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">桌面漫步小精靈（可抓起來玩）</span>
              <span className="settings-row__desc">
                卡比巴拉會依目前氣溫與天氣在畫面底部悠閒走動休息，按住可抓起晃動再放下。
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.desktopPetEnabled ?? true}
              className={`apple-switch ${(settings.desktopPetEnabled ?? true) ? 'apple-switch--on' : ''}`}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  desktopPetEnabled: !(prev.desktopPetEnabled ?? true),
                }))
              }
            >
              <span className="apple-switch__knob" />
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">水豚小精靈的名字</span>
              <span className="settings-row__desc">幫你的專屬卡比巴拉取個喜歡的名字（預設：巴拉）</span>
            </div>
            <input
              type="text"
              className="glass-input"
              style={{ width: 150 }}
              placeholder="巴拉"
              value={settings.mascotName ?? '巴拉'}
              onChange={(e) => onChange((prev) => ({ ...prev, mascotName: e.target.value }))}
            />
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">稱呼你的方式</span>
              <span className="settings-row__desc">讓水豚每天早上的問候更有溫度（留空則直接說早安）</span>
            </div>
            <input
              type="text"
              className="glass-input"
              style={{ width: 150 }}
              placeholder="例如：小明"
              value={settings.userName}
              onChange={(e) => onChange((prev) => ({ ...prev, userName: e.target.value }))}
            />
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">目前追蹤城市</span>
              <span className="settings-row__desc">
                {settings.location.name}（{settings.location.region || settings.location.country}）
              </span>
            </div>
            <button type="button" className="secondary-btn" onClick={onOpenCityPicker}>
              <MapPin size={14} />
              切換地點
            </button>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">個人怕冷 / 怕熱體質</span>
              <span className="settings-row__desc">微調每日穿搭建議的保暖厚度</span>
            </div>
            <div className="segment-control">
              {(
                [
                  { id: 'cold', label: '怕冷' },
                  { id: 'normal', label: '標準' },
                  { id: 'warm', label: '怕熱' },
                ] as Array<{ id: ColdSensitivity; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`segment-control__item ${
                    settings.coldSensitivity === item.id ? 'segment-control__item--active' : ''
                  }`}
                  onClick={() => onChange((prev) => ({ ...prev, coldSensitivity: item.id }))}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label">預設準備清單</span>
              <span className="settings-row__desc">
                每天自動出現在「明日準備清單」的固定項目（例如識別證、鑰匙、水壺）；當日卡片內仍可勾選、修改或隱藏
              </span>
            </div>
            <div className="prep-defaults">
              {defaultPrepItems.map((text, idx) => (
                <div className="prep-default-row" key={idx}>
                  <input
                    type="text"
                    className="glass-input prep-default-input"
                    value={text}
                    aria-label={`預設準備項目 ${idx + 1}`}
                    placeholder="項目內容"
                    onChange={(e) => updateDefaultPrep(idx, e.target.value)}
                  />
                  <button
                    type="button"
                    className="prep-icon-btn"
                    aria-label={`刪除預設項目 ${text || idx + 1}`}
                    title="刪除"
                    onClick={() => removeDefaultPrep(idx)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <div className="prep-default-row">
                <input
                  type="text"
                  className="glass-input prep-default-input"
                  placeholder="新增預設項目，例如：帶識別證"
                  aria-label="新增預設準備項目"
                  value={newDefaultPrep}
                  onChange={(e) => setNewDefaultPrep(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addDefaultPrep();
                    }
                  }}
                />
                <button
                  type="button"
                  className="secondary-btn prep-default-add"
                  disabled={!newDefaultPrep.trim()}
                  onClick={addDefaultPrep}
                >
                  <Plus size={14} /> 新增
                </button>
              </div>
            </div>
          </div>

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <button
                type="button"
                className="glass-pill"
                aria-expanded={showGallery}
                aria-controls="capy-gallery-grid"
                onClick={() => setShowGallery((v) => !v)}
                style={{
                  alignSelf: 'flex-start',
                  padding: '7px 13px',
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                  cursor: 'pointer',
                }}
              >
                {showGallery ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                查看卡比巴拉全造型圖鑑（{CAPY_GALLERY.length}）
              </button>
              {showGallery && (
                <span className="settings-row__desc" style={{ marginTop: 6 }}>
                  依氣溫與天氣自動登場，點點任一隻卡比巴拉都能互動喔 🍊
                </span>
              )}
            </div>
            {showGallery && (
              <div
                id="capy-gallery-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(88px, 1fr))',
                  gap: 8,
                  width: '100%',
                }}
              >
                {CAPY_GALLERY.map((item) => (
                  <div
                    key={item.mood}
                    style={{
                      padding: '9px 6px',
                      borderRadius: 18,
                      background: 'var(--glass-bg-subtle)',
                      border: '1px solid var(--glass-border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <CapybaraMascot mood={item.mood} size={68} interactive />
                    <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)', fontWeight: 500 }}>
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===== 3. Multi-Source Weather Engines ===== */}
      <div>
        <div className="settings-group-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <CloudSun size={14} />
          多方氣象資料源
        </div>
        <div className="glass-panel settings-group">
          {(
            [
              { key: 'cwa', label: 'CWA 中央氣象署（台灣地區）', desc: '鄉鎮預報＋即時測站校準＋警特報（5 源權重 30%）' },
              { key: 'ecmwf', label: 'ECMWF 歐洲中期天氣預報', desc: '全球高精準度主模型（5 源 25% / 4 源 34%）' },
              { key: 'jma', label: 'JMA 日本氣象廳數值模式', desc: '東亞與台灣周邊鋒面降雨掌握佳（5 源 20% / 4 源 30%）' },
              { key: 'gfs', label: 'NOAA GFS 美國全球預報', desc: '補足大尺度系統與溫差變化（5 源 13% / 4 源 18%）' },
              { key: 'bestMatch', label: 'Open-Meteo 區域高解析融合', desc: '自動結合多網格地面觀測校正（5 源 12% / 4 源 18%）' },
            ] as const
          ).map((src) => {
            const isChecked = src.key === 'cwa' ? (settings.sources.cwa ?? true) : settings.sources[src.key];
            return (
              <div key={src.key} className="settings-row">
                <div className="settings-row__info">
                  <span className="settings-row__label">{src.label}</span>
                  <span className="settings-row__desc">{src.desc}</span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isChecked}
                  className={`apple-switch ${isChecked ? 'apple-switch--on' : ''}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      sources: {
                        ...prev.sources,
                        [src.key]: src.key === 'cwa' ? !(prev.sources.cwa ?? true) : !prev.sources[src.key],
                      },
                    }))
                  }
                >
                  <span className="apple-switch__knob" />
                </button>
              </div>
            );
          })}

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={14} />
                中央氣象署 CWA 進階覆寫（選填）
              </span>
              <span className="settings-row__desc">
                系統預設優先讀取 GitHub Actions 每 30 分鐘安全更新的靜態資料（public/data/cwa.json，所有使用者免金鑰直接使用，資料來源：交通部中央氣象署）。若超過 3 小時未更新或位於台灣以外，會自動降級回 4 模型融合。
              </span>
            </div>

            <input
              type="url"
              className="glass-input"
              placeholder="CWA Edge Proxy 網址（選填，例如 https://your-worker.workers.dev）"
              value={settings.sources.cwaProxyUrl ?? ''}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  sources: { ...prev.sources, cwaProxyUrl: e.target.value },
                }))
              }
            />

            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <div className="password-field-wrap">
                <input
                  type={showCwaKey ? 'text' : 'password'}
                  className="glass-input"
                  style={{ paddingRight: 40 }}
                  placeholder="CWA-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
                  value={settings.sources.cwaApiKey}
                  onChange={(e) => {
                    setCwaStatus({ kind: 'idle', text: '' });
                    onChange((prev) => ({
                      ...prev,
                      sources: { ...prev.sources, cwaApiKey: e.target.value },
                    }));
                  }}
                />
                <button
                  type="button"
                  className="password-eye-btn"
                  aria-label={showCwaKey ? '隱藏授權碼' : '顯示授權碼'}
                  title={showCwaKey ? '隱藏授權碼' : '顯示授權碼'}
                  onClick={() => setShowCwaKey((v) => !v)}
                >
                  {showCwaKey ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <button
                type="button"
                className="secondary-btn"
                onClick={handleSaveCwaKey}
                disabled={cwaStatus.kind === 'checking'}
                style={{ flexShrink: 0 }}
              >
                {cwaStatus.kind === 'ok' ? <Check size={14} /> : null}
                {cwaStatus.kind === 'checking' ? '驗證中…' : '儲存'}
              </button>
            </div>

            {cwaStatus.text && (
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 500,
                  color:
                    cwaStatus.kind === 'ok'
                      ? 'var(--accent-green)'
                      : cwaStatus.kind === 'warn'
                        ? 'var(--accent-red)'
                        : 'var(--ink-secondary)',
                }}
              >
                {cwaStatus.text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===== 4. Apple Glass Appearance & Cross-Platform Install ===== */}
      <div>
        <div className="settings-group-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Palette size={14} />
          玻璃外觀與跨裝置安裝
        </div>
        <div className="glass-panel settings-group">
          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">外觀模式</span>
              <span className="settings-row__desc">
                切換淺色或深色介面；「跟隨天色」會依日夜自動切換
              </span>
            </div>
            <div className="segment-control">
              {(
                [
                  { id: 'light', label: '淺色' },
                  { id: 'dark', label: '深色' },
                  { id: 'auto', label: '跟隨天色' },
                ] as Array<{ id: ThemeMode; label: string }>
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`segment-control__item ${
                    settings.theme === item.id ? 'segment-control__item--active' : ''
                  }`}
                  onClick={() => onChange((prev) => ({ ...prev, theme: item.id }))}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label">主題色調</span>
              <span className="settings-row__desc">
                自動對應目前{resolvedTone === 'dark' ? '深色' : '淺色'}模式的低彩度質感色票
              </span>
            </div>
            <div className="palette-grid">
              {THEME_PALETTE_OPTIONS.map((opt) => {
                const active = (settings.darkPalette ?? 'warm-slate') === opt.id;
                const swatch = resolvedTone === 'dark' ? opt.dark : opt.light;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        darkPalette: opt.id,
                      }))
                    }
                    className={`option-chip-btn ${active ? 'option-chip-btn--selected' : ''}`}
                  >
                    <span
                      style={{
                        width: 15,
                        height: 15,
                        borderRadius: '50%',
                        background: `linear-gradient(135deg, ${swatch.bg} 46%, ${swatch.accent} 100%)`,
                        border: `1px solid ${swatch.border}`,
                        flexShrink: 0,
                      }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label">四季手繪背景與卡片特效</span>
              <span className="settings-row__desc">
                自動依季節套用櫻花樹陰、沙灘柔光水波、楓葉落葉堆積與雪松 30px 立體厚雪帽，也可隨時切換預覽
              </span>
            </div>
            <div className="palette-grid">
              {SEASON_PREVIEW_OPTIONS.map((opt) => {
                const currentSeasonPref: SeasonPreview =
                  settings.seasonPreview ??
                  (settings.effectPreview === 'spring' ||
                  settings.effectPreview === 'summer' ||
                  settings.effectPreview === 'autumn' ||
                  settings.effectPreview === 'winter'
                    ? settings.effectPreview
                    : 'auto');
                const active = currentSeasonPref === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        seasonPreview: opt.id,
                      }))
                    }
                    className={`option-chip-btn ${active ? 'option-chip-btn--selected' : ''}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">動態天氣特效</span>
              <span className="settings-row__desc">
                依即時天氣自動顯示晴天光束、多雲雲影、雨絲、柔和閃電或冬季飄雪（遵循減少動態設定）
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.weatherEffectsEnabled ?? true}
              className={`apple-switch ${(settings.weatherEffectsEnabled ?? true) ? 'apple-switch--on' : ''}`}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  weatherEffectsEnabled: !(prev.weatherEffectsEnabled ?? true),
                }))
              }
            >
              <span className="apple-switch__knob" />
            </button>
          </div>

          {(settings.weatherEffectsEnabled ?? true) && (
            <div className="settings-row settings-row--stacked">
              <div className="settings-row__info">
                <span className="settings-row__label">動態天氣預覽</span>
                <span className="settings-row__desc">平日保持「即時自動」即可，也可與任意季節背景疊加測試</span>
              </div>
              <div className="weather-fx-grid">
                {WEATHER_FX_PREVIEW_OPTIONS.map((opt) => {
                  const currentFx: WeatherFxPreview =
                    settings.weatherFxPreview ??
                    (settings.effectPreview === 'light-rain'
                      ? 'rain'
                      : settings.effectPreview === 'heavy-storm'
                        ? 'storm'
                        : 'auto');
                  const active = currentFx === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          weatherFxPreview: opt.id,
                        }))
                      }
                      className={`option-chip-btn ${active ? 'option-chip-btn--selected' : ''}`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="settings-row settings-row--stacked">
            <div className="settings-row__info">
              <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Smartphone size={14} />
                安裝到手機與電腦桌面（PWA）
              </span>
              <span className="settings-row__desc">
                {pwaInstalled
                  ? '你目前已經從主畫面以獨立 App 模式開啟 DayStart 囉 ✨'
                  : canOneTapInstall
                    ? '點一下下方按鈕即可一鍵加到主畫面，享有全螢幕玻璃質感與更完整的通知體驗。'
                    : '點一下下方按鈕查看你目前裝置專屬的 3 步驟加入主畫面圖解教學。'}
              </span>
            </div>

            {pwaInstalled ? (
              <div className="status-chip status-chip--green" style={{ alignSelf: 'flex-start' }}>
                <Check size={14} />
                <span>已加到主畫面</span>
              </div>
            ) : (
              <button
                type="button"
                className="primary-btn"
                style={{ width: '100%' }}
                onClick={onInstallApp}
              >
                <Download size={15} />
                <span>{canOneTapInstall ? '一鍵加到主畫面' : '加到主畫面（查看步驟）'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
