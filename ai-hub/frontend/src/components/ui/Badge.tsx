import type { HTMLAttributes } from 'react';
import { CATEGORY_THEME, cn } from '../../lib/utils';
import type { ProjectCategory } from '../../types/hub';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'neutral' | 'ready' | 'warning' | 'danger';
  category?: ProjectCategory;
  dot?: boolean;
}

export function Badge({ className, variant = 'neutral', category, dot = false, children, ...props }: BadgeProps) {
  if (category) {
    const theme = CATEGORY_THEME[category];
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium',
          className,
        )}
        style={{
          backgroundColor: theme.tintVar,
          color: theme.accentVar,
        }}
        {...props}
      >
        {children ?? category}
      </span>
    );
  }

  const styles = {
    neutral: 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]',
    ready: 'border-emerald-500/20 bg-emerald-500/10 text-[var(--color-success)]',
    warning: 'border-amber-500/20 bg-amber-500/10 text-[var(--color-warning)]',
    danger: 'border-rose-500/20 bg-rose-500/10 text-[var(--color-danger)]',
  }[variant];

  const dotColor = {
    neutral: 'bg-[var(--text-muted)]',
    ready: 'bg-[var(--color-success)]',
    warning: 'bg-[var(--color-warning)]',
    danger: 'bg-[var(--color-danger)]',
  }[variant];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium',
        styles,
        className,
      )}
      {...props}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotColor)} />}
      {children}
    </span>
  );
}
