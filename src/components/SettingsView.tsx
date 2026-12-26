import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  CloudSun,
  KeyRound,
  MapPin,
  Palette,
  Smartphone,
  Sparkles,
  Thermometer,
} from 'lucide-react';
import {
  CapybaraMood,
  ColdSensitivity,
  DarkPalette,
  EffectPreview,
  ThemeMode,
  TopBannerNotification,
  UserSettings,
} from '../types';
import { CapybaraMascot } from './CapybaraMascot';
import {
  NotificationPermissionState,
  getNotificationPermission,
  requestSystemNotificationPermission,
} from '../services/notificationService';

interface SettingsViewProps {
  settings: UserSettings;
  onChange: (updater: (prev: UserSettings) => UserSettings) => void;
  onOpenCityPicker: () => void;
  onTriggerLiveBanner: () => void;
  onTriggerDemoBanner: (banner: TopBannerNotification) => void;
}

const DEMO_BANNERS: Array<{ label: string; banner: Omit<TopBannerNotification, 'id' | 'timestamp'> }> = [
  {
    label: '紅休出門日',
    banner: {
      title: '早安 · 今日紅休 23°',
      subtitle: '巴拉小精靈 · 剛剛',
      body: '今天是週末紅休不用上班，而且行事曆一整天都空空的！早上微涼 19°C、中午回暖到 24°C，不太會下雨，不用帶傘。穿件薄長袖搭輕外套剛剛好，巴拉都戴好草帽了，今天超適合出門曬曬太陽喔！另外提醒你，明天是元旦（紅休不用上班）。',
      tags: ['紅休不用上班', '19°–24°C', '不用帶傘', '適合出門'],
      accent: 'holiday',
      mood: 'holiday-outing',
      isPreview: true,
    },
  },
  {
    label: '下雨宅家日',
    banner: {
      title: '早安 · 今日排休 18°',
      subtitle: '巴拉小精靈 · 剛剛',
      body: '今天排休不用上班，行事曆也沒有特別安排。多方氣象一致預測上午到傍晚降雨機率高達 85%，而且氣溫偏濕冷（16–19°C）。既然休假沒事，就跟巴拉一起泡溫泉追劇宅在家吧；如果真的要出門，記得穿保暖外套並帶防風傘喔！',
      tags: ['今日休假', '16°–19°C', '一定要帶防風傘', '適合宅在家'],
      accent: 'cozy',
      mood: 'cozy-home',
      isPreview: true,
    },
  },
  {
    label: '明日節日預告',
    banner: {
      title: '早安 · 台北市 21° 多雲時晴',
      subtitle: '巴拉小精靈 · 剛剛',
      body: '今天一般上班日，溫差有 7°C，建議洋蔥式輕保暖穿搭，午後降雨機率 50% 記得包包放把折疊傘。巴拉小提醒：明天是「端午節」（紅休不用上班），今晚忙完就能好好開啟連假模式，也別忘了吃顆粽子喔 🍊',
      tags: ['平日上班', '17°–24°C', '建議帶折疊傘', '明日：端午節'],
      accent: 'sky',
      mood: 'rainy',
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
  { mood: 'cold', label: '圍巾熱可可' },
  { mood: 'autumn', label: '毛帽烤地瓜' },
  { mood: 'hot', label: '融化吹電扇' },
  { mood: 'summer-float', label: '泳圈漂浮' },
  { mood: 'holiday-outing', label: '墨鏡曬太陽' },
  { mood: 'cozy-home', label: '木桶泡湯' },
  { mood: 'blanket', label: '裹奶油毯' },
  { mood: 'roll', label: '翻肚打滾' },
  { mood: 'eating', label: '嚼嚼吃菜' },
  { mood: 'yawn', label: '伸大懶腰' },
  { mood: 'phone', label: '靠枕滑手機' },
  { mood: 'thermo', label: '拿溫度計' },
  { mood: 'sleepy', label: '趴平午睡' },
];

const DARK_PALETTE_OPTIONS: Array<{ id: DarkPalette; label: string; bg: string; accent: string }> = [
  { id: 'warm-slate', label: '暖岩灰霧', bg: '#262421', accent: '#E3C08D' },
  { id: 'forest', label: '深邃墨綠', bg: '#15241F', accent: '#7CD4AC' },
  { id: 'dusk-plum', label: '暮色莓紫', bg: '#241C30', accent: '#D8B4F8' },
  { id: 'obsidian', label: '純粹曜石黑', bg: '#141416', accent: '#F0F1F4' },
  { id: 'midnight', label: '靜夜深藍', bg: '#152236', accent: '#5AC8FA' },
];

const EFFECT_PREVIEW_OPTIONS: Array<{ id: EffectPreview; label: string }> = [
  { id: 'auto', label: '即時自動' },
  { id: 'spring', label: '春櫻飄落' },
  { id: 'summer', label: '夏陽微光' },
  { id: 'autumn', label: '秋楓緩降' },
  { id: 'winter', label: '冬雪靜霧' },
  { id: 'light-rain', label: '細雨特效' },
  { id: 'heavy-storm', label: '大雨打雷' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onChange,
  onOpenCityPicker,
  onTriggerLiveBanner,
  onTriggerDemoBanner,
}) => {
  const [permission, setPermission] = useState<NotificationPermissionState>(() => getNotificationPermission());
  const [cwaSaved, setCwaSaved] = useState(false);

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
                以人性化語氣從上方跳出通知，彙整天氣溫差、穿搭、雨傘、紅休與明日節日。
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
              <span className="settings-row__label">平日早安通知時間</span>
              <span className="settings-row__desc">每天早上固定時間跳出上方提醒</span>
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
              <span className="settings-row__label">紅休 / 休假日晚一點通知</span>
              <span className="settings-row__desc">放假不用那麼早醒，可設定較晚的早安時間</span>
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
              <span className="settings-row__label">每日首次開啟自動跳出上方提醒</span>
              <span className="settings-row__desc">早上打開 App 時立即以玻璃上方通知條向你問好</span>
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
              <span className="settings-row__desc">
                {permission === 'granted'
                  ? '已授權瀏覽器 / 裝置系統上方橫幅通知'
                  : permission === 'denied'
                    ? '瀏覽器已封鎖系統通知，請至瀏覽器網站設定開啟（App 內上方通知仍正常運作）'
                    : permission === 'unsupported'
                      ? '目前環境不支援系統通知（App 內玻璃上方通知可正常使用）'
                      : '開啟後可同時跳出 Windows / macOS / 手機原生上方通知'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.systemNotifyEnabled && permission === 'granted'}
              className={`apple-switch ${
                settings.systemNotifyEnabled && permission === 'granted' ? 'apple-switch--on' : ''
              }`}
              onClick={handleToggleSystemNotify}
            >
              <span className="apple-switch__knob" />
            </button>
          </div>

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <BellRing size={15} style={{ color: 'var(--accent-blue)' }} />
              測試上方玻璃通知樣式
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="primary-btn" onClick={onTriggerLiveBanner}>
                <Sparkles size={14} />
                跳出今日真實早安
              </button>
              {DEMO_BANNERS.map((demo) => (
                <button
                  key={demo.label}
                  type="button"
                  className="secondary-btn"
                  onClick={() =>
                    onTriggerDemoBanner({
                      ...demo.banner,
                      id: `demo-${Date.now()}`,
                      timestamp: '剛剛',
                    })
                  }
                >
                  預覽：{demo.label}
                </button>
              ))}
            </div>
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
                讓卡比巴拉在畫面底部自由走來走去、吃菜打盹，按住還能把牠抓起來晃來晃去再放下！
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

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <div className="settings-row__info">
              <span className="settings-row__label">卡比巴拉造型圖鑑（依即時天氣與休假自動換裝）</span>
              <span className="settings-row__desc">每種天氣與放假狀態都會換上不同可愛配件，點點看可以互動喔 🍊</span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))',
                gap: 8,
                width: '100%',
              }}
            >
              {CAPY_GALLERY.map((item) => (
                <div
                  key={item.mood}
                  style={{
                    padding: '10px 6px',
                    borderRadius: 18,
                    background: 'var(--glass-bg-subtle)',
                    border: '1px solid var(--glass-border-subtle)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <CapybaraMascot mood={item.mood} size={74} interactive />
                  <span style={{ fontSize: 11.5, color: 'var(--ink-secondary)', fontWeight: 500 }}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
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
              { key: 'ecmwf', label: 'ECMWF 歐洲中期天氣預報', desc: '全球公認高精準度主模型（權重 34%）' },
              { key: 'jma', label: 'JMA 日本氣象廳數值模式', desc: '東亞與台灣周邊鋒面降雨掌握極佳（權重 30%）' },
              { key: 'gfs', label: 'NOAA GFS 美國全球預報', desc: '補足大尺度系統與溫差變化（權重 18%）' },
              { key: 'bestMatch', label: 'Open-Meteo 區域高解析融合', desc: '自動結合多網格地面觀測校正（權重 18%）' },
            ] as const
          ).map((src) => (
            <div key={src.key} className="settings-row">
              <div className="settings-row__info">
                <span className="settings-row__label">{src.label}</span>
                <span className="settings-row__desc">{src.desc}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.sources[src.key]}
                className={`apple-switch ${settings.sources[src.key] ? 'apple-switch--on' : ''}`}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    sources: { ...prev.sources, [src.key]: !prev.sources[src.key] },
                  }))
                }
              >
                <span className="apple-switch__knob" />
              </button>
            </div>
          ))}

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
            <div className="settings-row__info">
              <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <KeyRound size={14} />
                中央氣象署 CWA 授權碼（選填加強台灣在地準確度）
              </span>
              <span className="settings-row__desc">
                若你有台灣中央氣象署開放資料免費 Authorization Key，貼上後會自動加入多方融合校準。
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                type="password"
                className="glass-input"
                placeholder="CWA-XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"
                value={settings.sources.cwaApiKey}
                onChange={(e) => {
                  setCwaSaved(false);
                  onChange((prev) => ({
                    ...prev,
                    sources: { ...prev.sources, cwaApiKey: e.target.value },
                  }));
                }}
              />
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setCwaSaved(true)}
                style={{ flexShrink: 0 }}
              >
                {cwaSaved ? <Check size={14} /> : null}
                {cwaSaved ? '已套用' : '儲存'}
              </button>
            </div>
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
              <span className="settings-row__label">玻璃氛圍色調</span>
              <span className="settings-row__desc">「跟隨天色」會依目前日夜與晴雨自動調整玻璃光感</span>
            </div>
            <div className="segment-control">
              {(
                [
                  { id: 'light', label: '奶油淺色' },
                  { id: 'dark', label: '暖夜深色' },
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

          <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
            <div className="settings-row__info">
              <span className="settings-row__label">暗色玻璃色調</span>
              <span className="settings-row__desc">點選即可即時套用深色模式專屬配色</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {DARK_PALETTE_OPTIONS.map((opt) => {
                const active = (settings.darkPalette ?? 'warm-slate') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        darkPalette: opt.id,
                        theme: prev.theme === 'light' ? 'dark' : prev.theme,
                      }))
                    }
                    className="secondary-btn"
                    style={{
                      padding: '8px 13px',
                      borderColor: active ? opt.accent : undefined,
                      boxShadow: active ? `0 0 0 1.5px ${opt.accent}` : undefined,
                    }}
                  >
                    <span
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: `linear-gradient(135deg, ${opt.bg} 45%, ${opt.accent} 100%)`,
                        border: '1px solid rgba(255,255,255,0.28)',
                        flexShrink: 0,
                      }}
                    />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="settings-row">
            <div className="settings-row__info">
              <span className="settings-row__label">季節與天氣動態背景</span>
              <span className="settings-row__desc">
                依春夏秋冬與即時天氣自動顯示櫻花、暖光、楓葉、細雪、雨滴與雷電閃光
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
            <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}>
              <div className="settings-row__info">
                <span className="settings-row__label">背景特效模式 / 預覽</span>
                <span className="settings-row__desc">平日選「即時自動」即可，也能隨時點選預覽其他季節或雷雨</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {EFFECT_PREVIEW_OPTIONS.map((opt) => {
                  const active = (settings.effectPreview ?? 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange((prev) => ({ ...prev, effectPreview: opt.id }))}
                      className="secondary-btn"
                      style={{
                        padding: '7px 12px',
                        borderColor: active ? 'var(--accent-blue)' : undefined,
                        background: active ? 'var(--accent-blue-soft)' : undefined,
                        color: active ? 'var(--accent-blue)' : undefined,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="settings-row" style={{ alignItems: 'flex-start' }}>
            <div className="settings-row__info">
              <span className="settings-row__label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Smartphone size={14} />
                安裝到手機與電腦桌面（PWA）
              </span>
              <span className="settings-row__desc">
                · iPhone / iPad：用 Safari 開啟後點「分享 → 加入主畫面」，即可擁有全螢幕玻璃 App 與推播支援。
                <br />
                · Android / Windows / macOS：在 Chrome 或 Edge 網址列點「安裝 DayStart」，獨立視窗開啟更順手。
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
