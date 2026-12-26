import type { QueryCategory } from '../types';

export const CATEGORY_COLORS: Record<QueryCategory, string> = {
  Certificate: '#2563eb',
  Registration: '#0891b2',
  Payment: '#16a34a',
  Venue: '#d97706',
  Schedule: '#dc2626',
  'Technical Support': '#9333ea',
  Unclassified: '#94a3b8',
};

interface HorizontalBarChartProps {
  data: { label: string; count: number }[];
  colorMap?: Record<string, string>;
  singleColor?: string;
  valueFormatter?: (n: number) => string;
}

export function HorizontalBarChart({
  data,
  colorMap,
  singleColor = '#2563eb',
  valueFormatter = (n) => String(n),
}: HorizontalBarChartProps) {
  const max = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="space-y-3">
      {data.map((d) => {
        const pct = (d.count / max) * 100;
        const color = colorMap?.[d.label] ?? singleColor;
        return (
          <div key={d.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">{d.label}</span>
              <span className="font-semibold text-slate-500">{valueFormatter(d.count)}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface DonutChartProps {
  segments: { label: string; value: number; color: string }[];
  centerLabel: string;
  centerValue: string;
}

export function DonutChart({ segments, centerLabel, centerValue }: DonutChartProps) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = segments.map((s) => {
    const fraction = total > 0 ? s.value / total : 0;
    const length = fraction * circumference;
    const arc = { ...s, length, offset };
    offset += length;
    return arc;
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
      <div className="relative h-44 w-44 shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle cx="90" cy="90" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="22" />
          {arcs.map((a) =>
            a.value > 0 ? (
              <circle
                key={a.label}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={a.color}
                strokeWidth="22"
                strokeDasharray={`${a.length} ${circumference - a.length}`}
                strokeDashoffset={-a.offset}
                strokeLinecap="butt"
                className="transition-all duration-700 ease-out"
              />
            ) : null,
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold text-slate-900">{centerValue}</span>
          <span className="text-xs text-slate-500">{centerLabel}</span>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2 text-sm">
            <span
              className="h-3 w-3 shrink-0 rounded-sm"
              style={{ backgroundColor: s.color }}
            />
            <span className="flex-1 text-slate-600">{s.label}</span>
            <span className="font-semibold text-slate-900">{s.value}</span>
            <span className="w-12 text-right text-xs text-slate-400">
              {total > 0 ? `${Math.round((s.value / total) * 100)}%` : '0%'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
