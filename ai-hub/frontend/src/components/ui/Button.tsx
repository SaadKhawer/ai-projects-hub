import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-solid)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary:
          'brand-gradient-bg text-white shadow-glow hover:brightness-105 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-4px_rgba(217,70,239,0.42)] border border-white/20',
        secondary:
          'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-soft hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:-translate-y-0.5',
        outline:
          'bg-[var(--bg-surface)]/70 text-[var(--text-primary)] border border-[var(--border-strong)] hover:bg-[var(--bg-surface)] hover:-translate-y-0.5',
        ghost:
          'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]',
        danger:
          'bg-rose-500/10 text-[var(--color-danger)] border border-rose-500/25 hover:bg-rose-500/20',
      },
      size: {
        sm: 'h-9 px-3.5 text-[13px] rounded-12',
        md: 'h-11 px-5 text-[14px] rounded-[16px]',
        lg: 'h-12 px-6 text-[15px] rounded-[18px]',
        icon: 'h-9 w-9 rounded-12',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading = false, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';
