import { useEffect, useState } from 'react';

interface CountUpProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}

export function CountUp({ value, decimals = 0, prefix = '', suffix = '' }: CountUpProps) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = 0;
    const duration = 450;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(start + (value - start) * eased);
      if (elapsed < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const formatted = display.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className="font-mono tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

interface GaugeProps {
  percent: number;
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'brand';
}

export function Gauge({ percent, label, tone = 'brand' }: GaugeProps) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = 46;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  const strokeColor = {
    success: 'var(--color-success)',
    warning: 'var(--color-warning)',
    danger: 'var(--color-danger)',
    brand: 'var(--brand-solid)',
  }[tone];

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90">
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="8"
          />
          <circle
            cx="56"
            cy="56"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-[20px] font-medium text-[var(--text-primary)] tabular-nums">
            <CountUp value={Math.round(clamped)} suffix="%" />
          </span>
        </div>
      </div>
      <div>
        <p className="text-[12px] uppercase tracking-wider text-[var(--text-muted)]">Confidence</p>
        <p className="mt-1 font-display text-[16px] font-semibold text-[var(--text-primary)]">{label}</p>
      </div>
    </div>
  );
}
