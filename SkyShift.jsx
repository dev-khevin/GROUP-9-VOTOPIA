import { useEffect, useRef, useState } from 'react';
import '../styles/components/SkyShift.css';
import { SKYSHIFT_THEMES } from './skyShiftThemes';

function getThemeIndex(themeId) {
  return SKYSHIFT_THEMES.findIndex((theme) => theme.id === themeId);
}

export default function SkyShift({ theme, onThemeChange }) {
  const [backgrounds, setBackgrounds] = useState([theme, theme]);
  const [visibleLayer, setVisibleLayer] = useState(0);
  const visibleLayerRef = useRef(0);
  const previousThemeRef = useRef(theme);

  useEffect(() => {
    if (previousThemeRef.current === theme) return undefined;
    previousThemeRef.current = theme;

    const nextLayer = 1 - visibleLayerRef.current;
    setBackgrounds((current) => {
      const next = [...current];
      next[nextLayer] = theme;
      return next;
    });

    const frame = window.requestAnimationFrame(() => {
      visibleLayerRef.current = nextLayer;
      setVisibleLayer(nextLayer);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [theme]);

  const selectedTheme = SKYSHIFT_THEMES[getThemeIndex(theme)] || SKYSHIFT_THEMES[1];
  const selectedIndex = getThemeIndex(selectedTheme.id);
  const nextTheme = SKYSHIFT_THEMES[(selectedIndex + 1) % SKYSHIFT_THEMES.length];

  return (
    <>
      <div className="skyshift-backdrop" aria-hidden="true">
        {backgrounds.map((backgroundTheme, index) => {
          const item = SKYSHIFT_THEMES[getThemeIndex(backgroundTheme)];
          return (
            <div
              className="skyshift-backdrop__layer"
              key={index}
              style={{
                backgroundImage: `url("${item.background}")`,
                opacity: visibleLayer === index ? 1 : 0,
              }}
            />
          );
        })}
      </div>

      <button
        className="skyshift"
        data-theme={selectedTheme.id}
        type="button"
        aria-label={`Switch background theme from ${selectedTheme.label} to ${nextTheme.label}`}
        title={`Switch to ${nextTheme.label}`}
        onClick={() => onThemeChange(nextTheme.id)}
      >
        <svg
          className="skyshift__icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={selectedTheme.icon} />
        </svg>
        <span className="skyshift__label">{selectedTheme.label}</span>
        <svg
          className="skyshift__cycle-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 7v5h-5M4 17v-5h5" />
          <path d="M5.5 9A7 7 0 0 1 17 6.5L20 12M4 12l3 5.5A7 7 0 0 0 18.5 15" />
        </svg>
      </button>
    </>
  );
}
