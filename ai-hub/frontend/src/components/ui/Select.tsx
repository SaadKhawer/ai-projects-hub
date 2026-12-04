import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SelectOption {
  label: string;
  value: string | number;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  helper?: string | null;
  error?: string | null;
  options: SelectOption[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, helper, error, options, id, required, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-[12.5px] font-medium text-[var(--text-secondary)]">
            {label}
            {required && <span className="ml-1 text-[var(--color-danger)]">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={id}
            required={required}
            className={cn(
              'h-11 w-full appearance-none rounded-12 border bg-[var(--bg-elevated)] pl-3.5 pr-9 text-[14px] text-[var(--text-primary)] transition-all duration-200',
              'focus:outline-none focus:border-[var(--brand-solid)] focus:ring-4 focus:ring-[rgba(124,108,246,0.16)]',
              error ? 'border-[var(--color-danger)]' : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
              className,
            )}
            {...props}
          >
            {options.map((opt) => (
              <option key={String(opt.value)} value={String(opt.value)}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
        </div>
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
Select.displayName = 'Select';

interface SegmentedControlProps {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

export function SegmentedControl({ label, value, options, onChange }: SegmentedControlProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">{label}</span>}
      <div className="inline-flex h-11 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1">
        {options.map((opt) => {
          const active = String(opt.value) === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange(String(opt.value))}
              className={cn(
                'flex-1 whitespace-nowrap rounded-8 px-3 text-[13px] font-medium transition-all duration-200',
                active
                  ? 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
