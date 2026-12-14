import { useId } from 'react';

interface Props {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
  color?: string;
  compact?: boolean;
}

export function ProgressRing({
  percent,
  size = 160,
  stroke = 12,
  label = 'Complete',
  color,
  compact = false,
}: Props) {
  const uid = useId().replace(/:/g, '');
  const gradientId = `ringGrad-${uid}`;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = c - (clamped / 100) * c;
  const start = color ?? '#5fbf4a';
  const end = color ?? '#3d8f2e';

  return (
    <div className={`progress-wrap ${compact ? 'compact' : ''}`}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="rgba(21, 37, 31, 0.08)"
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.6s ease' }}
          />
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={start} />
              <stop offset="100%" stopColor={end} />
            </linearGradient>
          </defs>
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div className="progress-pct">{Math.round(clamped)}%</div>
          {!compact && label ? (
            <div style={{ color: 'var(--text-dim)', fontSize: '0.8rem' }}>{label}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
