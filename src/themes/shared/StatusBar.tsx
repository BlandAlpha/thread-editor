import type { ThemeConfig } from '../../model/types'

interface Props {
  config: ThemeConfig
  /** Text/icon colour — dark on light skins, light on dark skins. */
  color?: string
}

// iOS-style status bar: clock left, signal/wifi/battery right. Purely visual;
// values come from themeConfig so users can fake any time/battery.
export function StatusBar({ config, color = '#000' }: Props) {
  return (
    <div
      style={{
        height: 44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 22px 0 28px',
        color,
        fontSize: 15,
        fontWeight: 600,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span>{config.statusTime}</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {/* signal dots */}
        <svg width="18" height="12" viewBox="0 0 18 12" fill={color}>
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5" width="3" height="7" rx="1" />
          <rect x="10" y="2.5" width="3" height="9.5" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        {/* wifi */}
        <svg width="16" height="12" viewBox="0 0 16 12" fill={color}>
          <path d="M8 2.2c2.5 0 4.8 1 6.5 2.6l-1.3 1.3C11.9 4.9 10 4 8 4s-3.9.9-5.2 2.1L1.5 4.8C3.2 3.2 5.5 2.2 8 2.2Z" />
          <path d="M8 6c1.4 0 2.7.5 3.6 1.5l-1.3 1.3C9.8 8.3 8.9 8 8 8s-1.8.3-2.3.8L4.4 7.5C5.3 6.5 6.6 6 8 6Z" />
          <circle cx="8" cy="10.4" r="1.3" />
        </svg>
        {/* battery */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <div
            style={{
              width: 24,
              height: 12,
              border: `1px solid ${color}`,
              borderRadius: 3,
              opacity: 0.5,
              padding: 1,
            }}
          >
            <div
              style={{
                width: `${Math.max(0, Math.min(100, config.battery))}%`,
                height: '100%',
                background: color,
                borderRadius: 1,
              }}
            />
          </div>
          <div
            style={{
              width: 1.5,
              height: 4,
              background: color,
              opacity: 0.5,
              borderRadius: 1,
            }}
          />
        </div>
      </div>
    </div>
  )
}
