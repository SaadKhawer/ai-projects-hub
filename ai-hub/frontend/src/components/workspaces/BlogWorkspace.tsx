import { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy, Download, FileText, Square } from 'lucide-react';
import { toast } from 'sonner';
import { ApiClientError, streamSse } from '../../lib/api';
import type { AgentProgressEvent, ProjectMeta } from '../../types/hub';
import { DynamicFieldForm } from '../DynamicFieldForm';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Timeline } from '../ui/Timeline';

interface BlogWorkspaceProps {
  project: ProjectMeta;
  onRecordHistory: (inputSummary: string, resultSummary: string, rawResult: unknown) => void;
}

interface BlogResult {
  title: string;
  description: string;
  slug: string;
  domain: string;
  read_time: string;
  validator_feedback: string;
  markdown: string;
}

export function BlogWorkspace({ project, onRecordHistory }: BlogWorkspaceProps) {
  const abortRef = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<AgentProgressEvent[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<BlogResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async (payload: Record<string, string | number>) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setSteps([]);
    setResult(null);

    try {
      await streamSse(
        '/api/blog/generate',
        payload,
        {
          onProgress: (data) => {
            const evt = data as unknown as AgentProgressEvent;
            setSteps((prev) => {
              const idx = prev.findIndex((s) => s.step === evt.step);
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = evt;
                return copy;
              }
              return [...prev, evt];
            });
          },
          onComplete: (data) => {
            const blog = data as unknown as BlogResult;
            setResult(blog);
            onRecordHistory(String(payload.topic), blog.title, blog);
            toast.success('Article generated and validated');
          },
          onError: (err) => {
            setErrorMsg(err.message);
            toast.error(err.message);
          },
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        toast.info('Generation cancelled');
      } else {
        const msg = err instanceof ApiClientError ? err.message : 'Blog generation failed.';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await navigator.clipboard.writeText(result.markdown);
    setCopied(true);
    toast.success('Markdown copied');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!result) return;
    const blob = new Blob([result.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.slug || 'article'}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-5">
        <Card>
          <CardContent className="p-6">
            <DynamicFieldForm
              fields={project.fields}
              sampleData={project.sample_data}
              submitLabel="Generate article"
              loading={loading}
              onSubmit={handleGenerate}
            />
            {loading && (
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={() => abortRef.current?.abort()}
                className="mt-3"
              >
                <Square size={13} strokeWidth={1.75} />
                <span>Stop generation</span>
              </Button>
            )}
          </CardContent>
        </Card>

        {steps.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-4 font-display text-[15px] font-semibold text-[var(--text-primary)]">
                Agent Timeline
              </h2>
              <Timeline steps={steps} />
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="lg:sticky lg:top-6 lg:col-span-7">
        <CardContent className="p-6">
          {errorMsg && (
            <div role="alert" className="mb-4 rounded-12 border border-rose-500/25 bg-rose-500/10 p-4 text-[13px] text-[var(--color-danger)]">
              {errorMsg}
            </div>
          )}

          {!result ? (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-6 py-16 text-center">
              <FileText size={26} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              <p className="text-[14px] font-medium text-[var(--text-primary)]">No article generated yet</p>
              <p className="max-w-sm text-[13px] text-[var(--text-secondary)]">
                Enter a topic on the left to watch the Writer and Validator agents craft a technical Markdown post.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                <div>
                  <span className="font-mono text-[12px] text-[var(--text-muted)]">
                    {result.domain.toUpperCase()} · {result.read_time}
                  </span>
                  <h2 className="mt-1 font-display text-[20px] font-bold text-[var(--text-primary)]">
                    {result.title}
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{result.description}</p>
                </div>

                <div className="flex items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
                    {copied ? <Check size={14} strokeWidth={1.75} /> : <Copy size={14} strokeWidth={1.75} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
                    <Download size={14} strokeWidth={1.75} />
                    <span>.md</span>
                  </Button>
                </div>
              </div>

              <div className="hub-prose max-h-[65vh] overflow-y-auto pr-2 thin-scrollbar">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.markdown}</ReactMarkdown>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
