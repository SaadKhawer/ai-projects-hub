import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import type { AgentProgressEvent } from '../../types/hub';

interface TimelineProps {
  steps: AgentProgressEvent[];
}

export function Timeline({ steps }: TimelineProps) {
  return (
    <ol className="relative flex flex-col gap-4 pl-2">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <li key={step.step} className="relative flex gap-3.5 pl-6">
            {!isLast && (
              <span
                aria-hidden="true"
                className="absolute left-[9px] top-6 h-[calc(100%-6px)] w-px bg-[var(--border-subtle)]"
              />
            )}
            <span className="absolute left-0 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--bg-surface)]">
              {step.status === 'completed' ? (
                <CheckCircle2 size={18} strokeWidth={1.75} className="text-[var(--color-success)]" />
              ) : step.status === 'running' ? (
                <Loader2 size={18} strokeWidth={1.75} className="animate-spin text-[var(--brand-solid)]" />
              ) : step.status === 'error' ? (
                <XCircle size={18} strokeWidth={1.75} className="text-[var(--color-danger)]" />
              ) : (
                <Circle size={16} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              )}
            </span>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-[14px] font-medium text-[var(--text-primary)]">{step.label}</p>
              <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">{step.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
