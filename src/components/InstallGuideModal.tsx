import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Monitor,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { InstallBrowser, InstallPlatform } from '../hooks/usePwaInstall';

interface InstallGuideModalProps {
  open: boolean;
  platform: InstallPlatform;
  browser: InstallBrowser;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  platform,
  browser,
  onClose,
}) => {
  if (!open) return null;

  const isInApp = browser === 'in-app';

  const steps: Array<{ icon: React.ReactNode; title: string; desc: string }> = isInApp
    ? [
        {
          icon: <ExternalLink size={16} />,
          title: '先用系統瀏覽器開啟',
          desc:
            platform === 'ios'
              ? '點右上角或右下角「…」→ 選擇「用 Safari 開啟」。'
              : '點右上角「⋮」→ 選擇「在 Chrome / 瀏覽器中開啟」。',
        },
        {
          icon: platform === 'ios' ? <Share size={16} /> : <MoreVertical size={16} />,
          title: platform === 'ios' ? '點底部的「分享」按鈕' : '點右上角的「⋮」選單',
          desc:
            platform === 'ios'
              ? '在 Safari 畫面下方中間找到方框加向上箭頭的圖示。'
              : '在瀏覽器選單中找到「加到主畫面」或「安裝應用程式」。',
        },
        {
          icon: <PlusSquare size={16} />,
          title: '選擇「加入主畫面」',
          desc: '按下右上角「新增」後，桌面就會出現巴拉圖示，像原生 App 一樣開啟！',
        },
      ]
    : platform === 'ios'
      ? [
          {
            icon: <Share size={16} />,
            title: '點 Safari 底部的「分享」',
            desc: '方框加向上箭頭圖示位於畫面正下方（iPad 在右上角）。',
          },
          {
            icon: <PlusSquare size={16} />,
            title: '往下滑點「加入主畫面」',
            desc: '在選單中找到「＋ 加入主畫面」並點下去。',
          },
          {
            icon: <CheckCircle2 size={16} />,
            title: '按「新增」就完成了',
            desc: '從主畫面開啟可享有全螢幕玻璃質感與更完整的通知體驗。',
          },
        ]
      : platform === 'android'
        ? [
            {
              icon: <MoreVertical size={16} />,
              title: '點瀏覽器右上角「⋮」選單',
              desc: '建議使用 Chrome 或 Edge 開啟本頁面。',
            },
            {
              icon: <PlusSquare size={16} />,
              title: '選擇「安裝應用程式」',
              desc: '部分手機顯示為「加到主畫面」，點下並確認安裝。',
            },
            {
              icon: <CheckCircle2 size={16} />,
              title: '從桌面一鍵開啟 DayStart',
              desc: '安裝後會以獨立 App 視窗執行，不再顯示瀏覽器網址列。',
            },
          ]
        : [
            {
              icon: <Monitor size={16} />,
              title: '看網址列最右側的安裝圖示',
              desc: '在 Chrome 或 Edge 網址列右側會出現「電腦加向下箭頭」安裝圖示。',
            },
            {
              icon: <PlusSquare size={16} />,
              title: '點擊「安裝 DayStart」',
              desc: '若使用 macOS Safari，請點上方選單「檔案 → 加入 Dock」。',
            },
            {
              icon: <CheckCircle2 size={16} />,
              title: '釘選到桌面或工作列',
              desc: '之後每天都能像桌面小工具一樣直接開啟巴拉！',
            },
          ];

  const subtitle = isInApp
    ? '目前位於 App 內建瀏覽器，先切換到系統瀏覽器即可加入主畫面。'
    : platform === 'ios'
      ? '只需 3 個小步驟，就能把巴拉放到 iPhone / iPad 主畫面。'
      : platform === 'android'
        ? '照著以下 3 步就能把 DayStart 安裝到手機桌面。'
        : '把 DayStart 釘選到電腦桌面或 Dock，每天打開更順手。';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="glass-panel glass-panel--strong modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="加到主畫面教學"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="./capy/icon.webp"
              alt="DayStart"
              style={{ width: 34, height: 34, borderRadius: 10, objectFit: 'cover' }}
            />
            <div>
              <h2 style={{ margin: 0, fontSize: 17.5, fontWeight: 600 }}>加到主畫面</h2>
              <div style={{ fontSize: 12, color: 'var(--ink-tertiary)' }}>
                {platform === 'desktop' ? '電腦桌面 / Dock' : platform === 'ios' ? 'iPhone / iPad' : 'Android 手機'}
              </div>
            </div>
          </div>
          <button type="button" className="top-banner__close" onClick={onClose} aria-label="關閉">
            <X size={17} />
          </button>
        </div>

        <p className="card-body" style={{ margin: '0 0 14px', fontSize: 13.5 }}>
          {subtitle}
        </p>

        <div className="install-steps">
          {steps.map((step, idx) => (
            <div key={step.title} className="install-step-row">
              <div className="install-step-badge">{step.icon}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="install-step-title tabular">
                  {idx + 1}. {step.title}
                </div>
                <div className="install-step-desc">{step.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
          <button type="button" className="primary-btn" style={{ width: '100%' }} onClick={onClose}>
            <Smartphone size={15} />
            我知道了
          </button>
        </div>
      </div>
    </div>
  );
};
