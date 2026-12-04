import { Clock, Trash2 } from 'lucide-react';
import type { HistoryItem } from '../types/hub';
import { Button } from './ui/Button';

interface PredictionHistoryPanelProps {
  items: HistoryItem[];
  onClear: () => void;
}

export function PredictionHistoryPanel({ items, onClear }: PredictionHistoryPanelProps) {
  return (
    <section
      aria-label="Prediction history"
      className="rounded-16 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock size={16} strokeWidth={1.75} className="text-[var(--text-muted)]" />
          <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
            Recent runs
          </h2>
        </div>
        {items.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <Trash2 size={14} strokeWidth={1.75} />
            <span>Clear</span>
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="text-[13px] text-[var(--text-muted)]">
          Runs will appear here after you execute your first request.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {items.slice(0, 6).map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div className="min-w-0">
                <p className="font-mono text-[13px] font-medium text-[var(--text-primary)] tabular-nums">
                  {item.resultSummary}
                </p>
                <p className="truncate text-[12px] text-[var(--text-secondary)]">{item.inputSummary}</p>
              </div>
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                {new Date(item.timestamp).toLocaleTimeString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
