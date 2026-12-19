import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface TabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  className?: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  layoutId = 'hub-tabs-pill',
  className,
}: TabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-soft backdrop-blur-xl',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'relative rounded-12 px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200',
              active ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                className="absolute inset-0 rounded-12 border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
