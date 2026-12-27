import React, { useEffect, useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { CityLocation } from '../types';
import { PRESET_CITIES, findNearestPresetCity, searchCitiesOnline } from '../data/cities';

interface CityPickerModalProps {
  open: boolean;
  currentCity: CityLocation;
  onSelect: (city: CityLocation) => void;
  onClose: () => void;
}

export const CityPickerModal: React.FC<CityPickerModalProps> = ({
  open,
  currentCity,
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>(PRESET_CITIES);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const list = await searchCitiesOnline(query);
      if (active) setResults(list);
    }, 240);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const handleUseGps = () => {
    if (!('geolocation' in navigator)) {
      setGeoError('此裝置瀏覽器不支援定位功能');
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestPresetCity(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
        onSelect(nearest);
        onClose();
      },
      () => {
        setLocating(false);
        setGeoError('無法取得定位權限，請手動選擇城市');
      },
      { timeout: 8000 }
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="glass-panel glass-panel--strong modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="選擇城市"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>切換地點</h2>
          <button type="button" className="top-banner__close" onClick={onClose} aria-label="關閉">
            <X size={17} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 13,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-tertiary)',
              }}
            />
            <input
              type="text"
              className="glass-input"
              style={{ paddingLeft: 36 }}
              placeholder="搜尋台灣縣市或全球城市…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoFocus
            />
          </div>
          <button type="button" className="secondary-btn" onClick={handleUseGps} disabled={locating}>
            <LocateFixed size={15} className={locating ? 'spin' : ''} />
            定位
          </button>
        </div>

        {geoError && (
          <div style={{ fontSize: 12.5, color: 'var(--accent-red)', marginBottom: 10 }}>{geoError}</div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 8 }}>
          {results.map((city) => {
            const active = city.id === currentCity.id;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() => {
                  onSelect(city);
                  onClose();
                }}
                style={{
                  textAlign: 'left',
                  padding: '11px 13px',
                  borderRadius: 15,
                  background: active ? 'var(--accent-blue)' : 'var(--glass-bg-subtle)',
                  color: active ? 'var(--accent-ink)' : 'var(--ink-primary)',
                  border: active ? '1px solid transparent' : '1px solid var(--glass-border-subtle)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  transition: 'transform 0.16s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 14, fontWeight: 600 }}>
                  <MapPin size={13} />
                  <span>{city.name}</span>
                </div>
                <span style={{ fontSize: 11.5, opacity: active ? 0.85 : 0.6 }}>
                  {city.region ? `${city.region} · ` : ''}
                  {city.country}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
