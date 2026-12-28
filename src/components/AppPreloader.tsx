import React, { useEffect, useRef, useState } from 'react';
import { preloadCapybaraPoses } from './CapybaraMascot';

interface AppPreloaderProps {
  /** 淡出結束、預載層從 DOM 移除時回呼 */
  onDone: () => void;
}

/** 最短顯示時間：即使圖片全在快取，也讓進度條完整跑一下，避免一閃而過 */
const MIN_VISIBLE_MS = 700;
/** 超時保護：網路極慢時最多等 3.6s 就放行 */
const TIMEOUT_MS = 3600;
/** 淡出時長，需與 glass.css 的 .app-preloader transition 一致 */
const FADE_OUT_MS = 450;

const STATUS_STEPS: Array<{ from: number; text: string }> = [
  { from: 0, text: '巴拉正在準備今天的天氣…' },
  { from: 40, text: '正在幫巴拉暖暖身、換好衣服…' },
  { from: 80, text: '快好了，先把毛玻璃擦亮…' },
  { from: 100, text: '今天也請多指教 🍊' },
];

function statusFor(progress: number): string {
  let text = STATUS_STEPS[0].text;
  for (const step of STATUS_STEPS) {
    if (progress >= step.from) text = step.text;
  }
  return text;
}

/**
 * App 啟動預載層：毛玻璃暖橘進度條。
 * 期間並行預載並 decode 所有卡比巴拉動作圖，完成（或超時）後柔和淡出並移除。
 */
export const AppPreloader: React.FC<AppPreloaderProps> = ({ onDone }) => {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    let cancelled = false;
    let finished = false;
    let finishTimer = 0;
    let fadeTimer = 0;
    let timeoutTimer = 0;
    const startedAt = performance.now();

    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      window.clearTimeout(timeoutTimer);
      setProgress(100);
      const wait = Math.max(0, MIN_VISIBLE_MS - (performance.now() - startedAt));
      finishTimer = window.setTimeout(() => {
        if (cancelled) return;
        setLeaving(true);
        fadeTimer = window.setTimeout(() => {
          if (!cancelled) onDoneRef.current();
        }, FADE_OUT_MS);
      }, wait);
    };

    timeoutTimer = window.setTimeout(finish, TIMEOUT_MS);

    preloadCapybaraPoses((done, total) => {
      if (cancelled || finished) return;
      setProgress(Math.min(99, Math.round((done / total) * 100)));
    }).finally(finish);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutTimer);
      window.clearTimeout(finishTimer);
      window.clearTimeout(fadeTimer);
    };
  }, []);

  const pct = Math.round(progress);

  return (
    <div
      className={`app-preloader ${leaving ? 'app-preloader--leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="DayStart 正在準備中"
    >
      <div className="app-preloader__inner">
        <div className="app-preloader__brand">
          <span className="app-preloader__brand-dot" aria-hidden="true" />
          DayStart
        </div>

        <p className="app-preloader__status">{statusFor(pct)}</p>

        <div
          className="app-preloader__track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          style={{ ['--preloader-p' as string]: pct }}
        >
          <div className="app-preloader__fill" />
          <span
            className="app-preloader__dot"
            style={{ opacity: pct > 0 ? 1 : 0 }}
            aria-hidden="true"
          />
        </div>

        <div className="app-preloader__pct">{pct}%</div>
      </div>
    </div>
  );
};

export default AppPreloader;
