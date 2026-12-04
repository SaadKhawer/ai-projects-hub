import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Image as ImageIcon, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { ApiClientError, postFormData } from '../../lib/api';
import type { ProjectMeta } from '../../types/hub';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Gauge } from '../ui/Gauge';
import { Skeleton } from '../ui/Skeleton';

interface ChestWorkspaceProps {
  project: ProjectMeta;
  onRecordHistory: (inputSummary: string, resultSummary: string, rawResult: unknown) => void;
}

interface ChestResponse {
  predicted_class: string;
  probabilities: Array<{ label: string; probability: number }>;
  disclaimer: string;
}

export function ChestWorkspace({ project, onRecordHistory }: ChestWorkspaceProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<ChestResponse | null>(null);

  const handleSelectFile = (selected: File | null) => {
    setFileError(null);
    setApiError(null);
    setResult(null);
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(selected.type.toLowerCase())) {
      setFileError('Unsupported file format. Upload a PNG, JPG, JPEG, or WEBP scan image.');
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    if (selected.size > 10 * 1024 * 1024) {
      setFileError('Upload failed. The image exceeds the 10 MB size limit.');
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handlePredict = async () => {
    if (!file) {
      setFileError('Select a chest CT or X-ray image before running classification.');
      return;
    }
    setLoading(true);
    setApiError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await postFormData<ChestResponse>('/api/chest/predict', formData);
      setResult(res);
      onRecordHistory(file.name, res.predicted_class, res);
      toast.success(`Classification complete: ${res.predicted_class}`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Chest scan inference failed.';
      setApiError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const topProb = result
    ? Math.max(...result.probabilities.map((p) => p.probability)) * 100
    : 0;
  const isNormal = result?.predicted_class.toLowerCase().includes('normal');

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-6">
        <CardContent className="flex flex-col gap-5 p-6">
          <div>
            <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
              Chest CT / X-Ray Upload
            </h2>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Images are normalized to 224 × 224 RGB for the VGG16 classifier.
            </p>
          </div>

          <label
            htmlFor="chest-file-input"
            className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-16 border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 p-8 text-center transition-colors hover:border-[var(--brand-solid)] hover:bg-[var(--bg-elevated)]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-12 bg-[var(--accent-medical-tint)] text-[var(--accent-medical)]">
              <UploadCloud size={22} strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-[14px] font-medium text-[var(--text-primary)]">
                {file ? file.name : 'Drop or select a chest scan image'}
              </p>
              <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                PNG, JPG, JPEG, or WEBP up to 10 MB
              </p>
            </div>
            <input
              id="chest-file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleSelectFile(e.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </label>

          {previewUrl && (
            <div className="overflow-hidden rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2">
              <img
                src={previewUrl}
                alt="Selected chest scan preview"
                className="mx-auto max-h-60 rounded-8 object-contain"
              />
            </div>
          )}

          {fileError && (
            <p role="alert" className="flex items-center gap-2 text-[13px] text-[var(--color-danger)]">
              <AlertCircle size={15} strokeWidth={1.75} />
              <span>{fileError}</span>
            </p>
          )}

          {apiError && (
            <div role="alert" className="rounded-12 border border-rose-500/25 bg-rose-500/10 p-3.5">
              <p className="text-[13px] text-[var(--color-danger)]">{apiError}</p>
              <Button type="button" variant="outline" size="sm" onClick={handlePredict} className="mt-2.5">
                Retry
              </Button>
            </div>
          )}

          <Button
            type="button"
            onClick={handlePredict}
            loading={loading}
            disabled={project.status === 'missing_model'}
            className="w-full sm:w-auto"
          >
            {loading ? 'Analyzing scan...' : 'Run classification'}
          </Button>
        </CardContent>
      </Card>

      <Card className="lg:sticky lg:top-6 lg:col-span-6">
        <CardContent className="flex flex-col gap-5 p-6">
          <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
            Classification Output
          </h2>

          {loading ? (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : !result ? (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-6 py-12 text-center">
              <ImageIcon size={26} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              <p className="text-[14px] font-medium text-[var(--text-primary)]">No scan analyzed yet</p>
              <p className="max-w-xs text-[13px] text-[var(--text-secondary)]">
                Upload a chest scan on the left and run classification to inspect confidence scores.
              </p>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col gap-6"
            >
              <Gauge
                percent={topProb}
                label={result.predicted_class}
                tone={isNormal ? 'success' : 'warning'}
              />

              <div className="flex flex-col gap-3.5">
                {result.probabilities.map((item) => {
                  const pct = Math.round(item.probability * 100);
                  const barIsNormal = item.label.toLowerCase().includes('normal');
                  return (
                    <div key={item.label} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                        <span className="font-mono text-[var(--text-secondary)] tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.45 }}
                          className="h-full rounded-full"
                          style={{
                            backgroundColor: barIsNormal ? 'var(--color-success)' : 'var(--color-warning)',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
