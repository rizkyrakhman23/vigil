import React from 'react';

interface HeartbeatRingProps {
  status: string;
  pct: number;
  subtitle: string;
  size?: number;
}

const STATUS_COLORS: Record<string, { stroke: string; glow: string; badge: string }> = {
  ACTIVE: {
    stroke: '#10B981',
    glow: 'rgba(16, 185, 129, 0.35)',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  SILENT: {
    stroke: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.4)',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  GRACE: {
    stroke: '#EF4444',
    glow: 'rgba(239, 68, 68, 0.45)',
    badge: 'bg-red-500/15 text-red-300 border-red-500/40',
  },
  EXECUTABLE: {
    stroke: '#A855F7',
    glow: 'rgba(168, 85, 247, 0.45)',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
  },
  SETTLED: {
    stroke: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.35)',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  CANCELED: {
    stroke: '#64748B',
    glow: 'rgba(100, 116, 139, 0.25)',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/40',
  },
};

export const HeartbeatRing: React.FC<HeartbeatRingProps> = ({
  status,
  pct,
  subtitle,
  size = 148,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const theme = STATUS_COLORS[status] || STATUS_COLORS.CANCELED;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="rgba(15, 23, 42, 0.85)"
            stroke="#1E293B"
            strokeWidth="10"
          />
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke={theme.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 220ms ease, stroke 220ms ease',
              filter: `drop-shadow(0 0 8px ${theme.glow})`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="font-mono text-2xl font-bold text-slate-50">{clamped}%</span>
          <span className={`mt-1 px-2 py-0.5 text-[10px] font-mono font-semibold tracking-wider rounded-full border ${theme.badge}`}>
            {status}
          </span>
        </div>
      </div>
      <div className="font-mono text-xs text-slate-300 text-center">{subtitle}</div>
    </div>
  );
};
