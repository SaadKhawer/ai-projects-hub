import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helper?: string | null;
  error?: string | null;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, helper, error, id, required, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-[12.5px] font-medium text-[var(--text-secondary)]">
            {label}
            {required && <span className="ml-1 text-[var(--color-danger)]">*</span>}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          required={required}
          className={cn(
            'h-11 w-full rounded-12 border bg-[var(--bg-elevated)] px-3.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200',
            'focus:outline-none focus:border-[var(--brand-solid)] focus:ring-4 focus:ring-[rgba(124,108,246,0.16)]',
            error ? 'border-[var(--color-danger)]' : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
            className,
          )}
          {...props}
        />
        {error ? (
          <span role="alert" className="text-[12px] text-[var(--color-danger)]">
            {error}
          </span>
        ) : helper ? (
          <span className="text-[12px] text-[var(--text-muted)]">{helper}</span>
        ) : null}
      </div>
    );
  },
);
Input.displayName = 'Input';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  helper?: string | null;
  error?: string | null;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, helper, error, id, required, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-[12.5px] font-medium text-[var(--text-secondary)]">
            {label}
            {required && <span className="ml-1 text-[var(--color-danger)]">*</span>}
          </label>
        )}
        <textarea
          ref={ref}
          id={id}
          required={required}
          className={cn(
            'min-h-[96px] w-full rounded-12 border bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-all duration-200',
            'focus:outline-none focus:border-[var(--brand-solid)] focus:ring-4 focus:ring-[rgba(124,108,246,0.16)]',
            error ? 'border-[var(--color-danger)]' : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
            className,
          )}
          {...props}
        />
        {error ? (
          <span role="alert" className="text-[12px] text-[var(--color-danger)]">
            {error}
          </span>
        ) : helper ? (
          <span className="text-[12px] text-[var(--text-muted)]">{helper}</span>
        ) : null}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
