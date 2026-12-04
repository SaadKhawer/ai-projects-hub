import { useEffect, useState } from 'react';
import { Play, Sparkles } from 'lucide-react';
import type { FieldSchema } from '../types/hub';
import { Button } from './ui/Button';
import { Input, Textarea } from './ui/Input';
import { SegmentedControl, Select } from './ui/Select';

interface DynamicFieldFormProps {
  fields: FieldSchema[];
  sampleData: Record<string, string | number>;
  submitLabel: string;
  loading: boolean;
  disabled?: boolean;
  onSubmit: (values: Record<string, string | number>) => void;
}

export function DynamicFieldForm({
  fields,
  sampleData,
  submitLabel,
  loading,
  disabled = false,
  onSubmit,
}: DynamicFieldFormProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const init: Record<string, string> = {};
    for (const f of fields) {
      if (f.type === 'file') continue;
      init[f.name] = f.default !== undefined && f.default !== null ? String(f.default) : '';
    }
    setValues(init);
    setErrors({});
  }, [fields]);

  const handleFillSample = () => {
    const next: Record<string, string> = { ...values };
    for (const [k, v] of Object.entries(sampleData)) {
      next[k] = String(v);
    }
    setValues(next);
    setErrors({});
  };

  const validateAndSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    const parsed: Record<string, string | number> = {};

    for (const field of fields) {
      if (field.type === 'file') continue;
      const raw = (values[field.name] ?? '').trim();

      if (field.required && !raw) {
        nextErrors[field.name] = `${field.label} is required.`;
        continue;
      }

      if (!raw) {
        parsed[field.name] = '';
        continue;
      }

      if (field.type === 'number' || field.type === 'integer') {
        const num = Number(raw);
        if (Number.isNaN(num)) {
          nextErrors[field.name] = `${field.label} must be a valid number.`;
          continue;
        }
        if (field.type === 'integer' && !Number.isInteger(num)) {
          nextErrors[field.name] = `${field.label} must be a whole integer.`;
          continue;
        }
        if (field.min !== null && field.min !== undefined && num < field.min) {
          nextErrors[field.name] = `Minimum value is ${field.min}.`;
          continue;
        }
        if (field.max !== null && field.max !== undefined && num > field.max) {
          nextErrors[field.name] = `Maximum value is ${field.max}.`;
          continue;
        }
        parsed[field.name] = num;
      } else if (field.type === 'select') {
        const match = field.options?.find((opt) => String(opt.value) === raw);
        parsed[field.name] = match ? match.value : raw;
      } else {
        parsed[field.name] = raw;
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onSubmit(parsed);
  };

  return (
    <form onSubmit={validateAndSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
          Parameters
        </span>
        {Object.keys(sampleData).length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={handleFillSample}>
            <Sparkles size={14} strokeWidth={1.75} />
            <span>Fill sample data</span>
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          if (field.type === 'file') return null;
          const fieldErr = errors[field.name];
          const isWide =
            field.type === 'textarea' ||
            field.name === 'topic' ||
            field.name === 'subtopics' ||
            field.name === 'question' ||
            field.label.length > 24;

          if (field.type === 'select' && field.options) {
            const useSegmented = field.options.length <= 3 && field.options.every((o) => o.label.length <= 10);
            return (
              <div key={field.name} className={isWide ? 'sm:col-span-2' : undefined}>
                {useSegmented ? (
                  <SegmentedControl
                    label={field.label}
                    value={values[field.name] ?? String(field.options[0]?.value ?? '')}
                    options={field.options}
                    onChange={(val) => setValues((prev) => ({ ...prev, [field.name]: val }))}
                  />
                ) : (
                  <Select
                    id={`field-${field.name}`}
                    label={field.label}
                    required={field.required}
                    value={values[field.name] ?? ''}
                    options={field.options}
                    helper={field.helper}
                    error={fieldErr}
                    onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                  />
                )}
              </div>
            );
          }

          if (field.type === 'textarea') {
            return (
              <div key={field.name} className="sm:col-span-2">
                <Textarea
                  id={`field-${field.name}`}
                  label={field.label}
                  required={field.required}
                  value={values[field.name] ?? ''}
                  placeholder={field.placeholder ?? ''}
                  helper={field.helper}
                  error={fieldErr}
                  onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                />
              </div>
            );
          }

          return (
            <div key={field.name} className={isWide ? 'sm:col-span-2' : undefined}>
              <Input
                id={`field-${field.name}`}
                label={field.label}
                required={field.required}
                type={field.type === 'date' ? 'date' : field.type === 'number' || field.type === 'integer' ? 'number' : 'text'}
                step={field.step ?? undefined}
                min={field.min ?? undefined}
                max={field.max ?? undefined}
                value={values[field.name] ?? ''}
                placeholder={field.placeholder ?? ''}
                helper={field.helper}
                error={fieldErr}
                onChange={(e) => setValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
              />
            </div>
          );
        })}
      </div>

      <div className="pt-1">
        <Button type="submit" loading={loading} disabled={disabled} className="w-full sm:w-auto">
          {!loading && <Play size={15} strokeWidth={1.75} />}
          <span>{loading ? 'Running...' : submitLabel}</span>
        </Button>
      </div>
    </form>
  );
}
