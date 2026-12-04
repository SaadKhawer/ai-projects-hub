import { useState, type ReactNode } from 'react';

interface TooltipProps {
  label: string;
  enabled?: boolean;
  children: ReactNode;
}

export function Tooltip({ label, enabled = true, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  if (!enabled) return <>{children}</>;

  return (
    <div
      className="relative inline-flex w-full"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <div
          role="tooltip"
          className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-8 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[12px] font-medium text-[var(--text-primary)] shadow-card"
        >
          {label}
        </div>
      )}
    </div>
  );
}
