import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ApiClientError, postJson, slugToApiPrefix } from '../../lib/api';
import type { ProjectMeta } from '../../types/hub';
import { DynamicFieldForm } from '../DynamicFieldForm';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { CountUp, Gauge } from '../ui/Gauge';
import { Skeleton } from '../ui/Skeleton';

interface TabularWorkspaceProps {
  project: ProjectMeta;
  onRecordHistory: (inputSummary: string, resultSummary: string, rawResult: unknown) => void;
}

export function TabularWorkspace({ project, onRecordHistory }: TabularWorkspaceProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPayload, setLastPayload] = useState<Record<string, string | number> | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  const apiPrefix = slugToApiPrefix(project.slug);

  const runPrediction = async (payload: Record<string, string | number>) => {
    setLoading(true);
    setErrorMsg(null);
    setLastPayload(payload);
    try {
      const res = await postJson<Record<string, unknown>>(`/api/${apiPrefix}/predict`, payload);
      setResult(res);

      let summary = 'Prediction complete';
      if (typeof res.predicted_price === 'number') {
        summary = `$${res.predicted_price.toLocaleString()} USD`;
      } else if (typeof res.predicted_fare === 'number') {
        summary = `${res.predicted_fare.toLocaleString()} ${String(res.currency ?? '')}`;
      } else if (typeof res.label === 'string') {
        summary = res.label;
      }

      const inputText = Object.entries(payload)
        .slice(0, 4)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');

      onRecordHistory(inputText, summary, res);
      toast.success(`Prediction ready: ${summary}`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Prediction request failed.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const renderResult = () => {
    if (loading) {
      return (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      );
    }

    if (errorMsg) {
      return (
        <div role="alert" className="rounded-12 border border-rose-500/25 bg-rose-500/10 p-4">
          <div className="flex items-start gap-2.5 text-[var(--color-danger)]">
            <AlertCircle size={17} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            <p className="text-[13px]">{errorMsg}</p>
          </div>
          {lastPayload && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => runPrediction(lastPayload)}
              className="mt-3"
            >
              Retry
            </Button>
          )}
        </div>
      );
    }

    if (!result) {
      return (
        <div className="flex flex-col items-center justify-center gap-2.5 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-6 py-14 text-center">
          <BarChart3 size={26} strokeWidth={1.75} className="text-[var(--text-muted)]" />
          <p className="text-[14px] font-medium text-[var(--text-primary)]">Ready for inference</p>
          <p className="max-w-xs text-[13px] text-[var(--text-secondary)]">
            Adjust input values or fill sample data on the left, then run prediction.
          </p>
        </div>
      );
    }

    // Regression outputs (Diamond USD or Flight INR)
    if (typeof result.predicted_price === 'number' || typeof result.predicted_fare === 'number') {
      const val =
        typeof result.predicted_price === 'number'
          ? result.predicted_price
          : Number(result.predicted_fare);
      const isUsd = typeof result.predicted_price === 'number';
      const prefix = isUsd ? '$' : '₹';
      const bandData = [
        { name: 'Low (-8%)', value: Math.round(val * 0.92) },
        { name: 'Estimate', value: Math.round(val) },
        { name: 'High (+8%)', value: Math.round(val * 1.08) },
      ];

      return (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-5"
        >
          <div className="rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-5">
            <span className="text-[12px] uppercase tracking-wider text-[var(--text-muted)]">
              {isUsd ? 'Estimated Valuation' : 'Predicted Airfare'}
            </span>
            <p className="mt-2 font-mono text-[36px] font-medium text-[var(--text-primary)] tabular-nums">
              <CountUp value={val} decimals={2} prefix={prefix} />
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[12px] text-[var(--text-secondary)]">
                {String(result.currency ?? (isUsd ? 'USD' : 'INR'))}
              </span>
              <span className="rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[12px] text-[var(--text-secondary)]">
                {String(result.model_type ?? 'Regressor')}
              </span>
            </div>
          </div>

          <div className="rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4">
            <p className="mb-3 text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Confidence Range
            </p>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bandData}>
                  <defs>
                    <linearGradient id="hubBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="#22D3EE" stopOpacity={0.65} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                  <XAxis dataKey="name" stroke="var(--chart-axis)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--chart-axis)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(124,108,246,0.08)' }}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '12px',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="value" fill="url(#hubBarGrad)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>
      );
    }

    // Classification outputs (Diabetes, Heart)
    const probs = Array.isArray(result.probabilities) ? (result.probabilities as number[]) : null;
    const positivePct = probs && probs.length > 1 ? probs[1] * 100 : result.prediction === 1 ? 100 : 10;
    const isPositive = Number(result.prediction) === 1;

    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-col gap-5"
      >
        <div className="rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-5">
          <Gauge
            percent={positivePct}
            label={String(result.label ?? 'Prediction')}
            tone={isPositive ? 'warning' : 'success'}
          />
        </div>

        {probs && probs.length >= 2 && (
          <div className="flex flex-col gap-3">
            {[
              { name: 'Negative Class', val: Math.round(probs[0] * 100), color: 'var(--color-success)' },
              { name: 'Positive Risk Class', val: Math.round(probs[1] * 100), color: 'var(--color-warning)' },
            ].map((row) => (
              <div key={row.name} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[var(--text-secondary)]">{row.name}</span>
                  <span className="font-mono text-[var(--text-primary)] tabular-nums">{row.val}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${row.val}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardContent className="p-6">
          <DynamicFieldForm
            fields={project.fields}
            sampleData={project.sample_data}
            submitLabel="Run prediction"
            loading={loading}
            disabled={project.status === 'missing_model'}
            onSubmit={runPrediction}
          />
        </CardContent>
      </Card>

      <Card className="lg:sticky lg:top-6 lg:col-span-5">
        <CardContent className="flex flex-col gap-4 p-6">
          <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
            Result
          </h2>
          {renderResult()}
        </CardContent>
      </Card>
    </div>
  );
}
