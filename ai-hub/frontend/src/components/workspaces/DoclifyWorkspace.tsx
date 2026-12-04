import { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Download, FileCode, Folder, FolderOpen, Sparkles, Square, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { ApiClientError, postFormData, streamSse } from '../../lib/api';
import type { AgentProgressEvent, ProjectMeta } from '../../types/hub';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Timeline } from '../ui/Timeline';

interface TreeNode {
  name: string;
  type: 'dir' | 'file';
  path?: string;
  size?: number;
  children?: TreeNode[];
}

interface ScanResponse {
  project_name: string;
  total_files: number;
  files: Array<{ path: string; size: number; ext: string }>;
  tree: TreeNode;
}

interface DoclifyWorkspaceProps {
  project: ProjectMeta;
  onRecordHistory: (inputSummary: string, resultSummary: string, rawResult: unknown) => void;
}

function TreeBranch({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  if (node.type === 'file') {
    return (
      <div className="flex items-center justify-between gap-2 py-1 pl-4">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode size={13} strokeWidth={1.75} className="shrink-0 text-[var(--text-muted)]" />
          <span className="truncate font-mono text-[12px] text-[var(--text-primary)]">{node.name}</span>
        </div>
        {typeof node.size === 'number' && (
          <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
            {node.size} B
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="pl-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center gap-2 rounded-8 px-2 py-1 text-left transition-colors hover:bg-[var(--bg-elevated)]"
      >
        {open ? (
          <FolderOpen size={14} strokeWidth={1.75} className="shrink-0 text-[var(--accent-genai)]" />
        ) : (
          <Folder size={14} strokeWidth={1.75} className="shrink-0 text-[var(--accent-genai)]" />
        )}
        <span className="font-mono text-[12px] font-medium text-[var(--text-primary)]">{node.name}</span>
      </button>
      {open && node.children && (
        <div className="ml-3 border-l border-[var(--border-subtle)] pl-2">
          {node.children.map((child, idx) => (
            <TreeBranch key={`${child.name}_${idx}`} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function DoclifyWorkspace({ project, onRecordHistory }: DoclifyWorkspaceProps) {
  const abortRef = useRef<AbortController | null>(null);
  const [folderPath, setFolderPath] = useState(
    String(project.sample_data.folder_path ?? 'Generative-AI/CLI-for-Docs-Doclify'),
  );
  const [model, setModel] = useState('openai/gpt-oss-20b');
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanResponse | null>(null);
  const [steps, setSteps] = useState<AgentProgressEvent[]>([]);
  const [readmeMd, setReadmeMd] = useState<string | null>(null);

  const handleScan = async () => {
    setScanning(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      if (zipFile) {
        formData.append('archive', zipFile);
      } else {
        formData.append('folder_path', folderPath);
      }
      const res = await postFormData<ScanResponse>('/api/doclify/scan', formData);
      setScanResult(res);
      onRecordHistory(zipFile ? zipFile.name : folderPath, `${res.total_files} files indexed`, res);
      toast.success(`Scanned ${res.total_files} files`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Repository scan failed.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setScanning(false);
    }
  };

  const handleGenerateDocs = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setGenerating(true);
    setErrorMsg(null);
    setSteps([]);
    setReadmeMd(null);

    try {
      await streamSse(
        '/api/doclify/generate',
        { folder_path: folderPath, model },
        {
          onProgress: (data) => {
            const evt = data as unknown as AgentProgressEvent;
            setSteps((prev) => [
              ...prev
                .filter((s) => s.step !== evt.step)
                .map((s) => (s.status === 'running' ? { ...s, status: 'completed' as const } : s)),
              evt,
            ]);
          },
          onComplete: (data) => {
            const md = String(data.readme_markdown ?? '');
            setSteps((prev) => prev.map((s) => ({ ...s, status: 'completed' as const })));
            setReadmeMd(md);
            if (data.tree) {
              setScanResult({
                project_name: String(data.project_name ?? 'project'),
                total_files: Number(data.total_files ?? 0),
                files: [],
                tree: data.tree as TreeNode,
              });
            }
            onRecordHistory(folderPath, 'Generated README outline', { readme_markdown: md });
            toast.success('Documentation generated');
          },
          onError: (err) => {
            setErrorMsg(err.message);
            toast.error(err.message);
          },
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        const msg = err instanceof ApiClientError ? err.message : 'Documentation generation failed.';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } finally {
      setGenerating(false);
    }
  };

  const downloadOutline = () => {
    if (!readmeMd && !scanResult) return;
    const text =
      readmeMd ??
      `# ${scanResult?.project_name}\n\n## Indexed Files (${scanResult?.total_files})\n\n${scanResult?.files
        .map((f) => `- \`${f.path}\` (${f.size} B)`)
        .join('\n')}`;
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${scanResult?.project_name || 'project'}_README.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-5">
        <Card>
          <CardContent className="flex flex-col gap-4 p-6">
            <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
              Repository Source
            </h2>

            <Input
              id="doclify-folder"
              label="Folder Path"
              value={folderPath}
              onChange={(e) => {
                setFolderPath(e.target.value);
                setZipFile(null);
              }}
              placeholder="e.g. Generative-AI/CLI-for-Docs-Doclify"
            />

            <div className="flex flex-col gap-1.5">
              <span className="text-[12.5px] font-medium text-[var(--text-secondary)]">
                Or Upload Archive (.zip, max 20 MB)
              </span>
              <div className="flex h-11 items-center gap-2 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2">
                <label
                  htmlFor="doclify-zip"
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-8 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--brand-solid)]"
                >
                  <Upload size={13} strokeWidth={1.75} />
                  <span>Choose .zip</span>
                  <input
                    id="doclify-zip"
                    type="file"
                    accept=".zip"
                    onChange={(e) => setZipFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                </label>
                <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--text-muted)]">
                  {zipFile ? zipFile.name : 'No archive selected'}
                </span>
                {zipFile && (
                  <button
                    type="button"
                    onClick={() => setZipFile(null)}
                    aria-label="Clear selected archive"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-8 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                  >
                    <X size={14} strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>

            <Select
              id="doclify-model"
              label="Groq Model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              options={[
                { label: 'GPT OSS 20B (Fast)', value: 'openai/gpt-oss-20b' },
                { label: 'GPT OSS 120B (High Quality)', value: 'openai/gpt-oss-120b' },
                { label: 'Qwen 3.8 27B', value: 'qwen/qwen3.8-27b' },
              ]}
            />

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button type="button" variant="secondary" onClick={handleScan} loading={scanning}>
                {scanning ? 'Scanning...' : 'Scan project tree'}
              </Button>
              <Button
                type="button"
                onClick={handleGenerateDocs}
                loading={generating}
                disabled={Boolean(zipFile)}
              >
                {!generating && <Sparkles size={15} strokeWidth={1.75} />}
                <span>{generating ? 'Summarizing...' : 'Generate README'}</span>
              </Button>
              {generating && (
                <Button type="button" variant="danger" size="sm" onClick={() => abortRef.current?.abort()}>
                  <Square size={13} strokeWidth={1.75} />
                  <span>Cancel</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {steps.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-4 font-display text-[15px] font-semibold text-[var(--text-primary)]">
                Summarization Progress
              </h2>
              <Timeline steps={steps} />
            </CardContent>
          </Card>
        )}

        {scanResult && (
          <Card>
            <CardContent className="p-6">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                  File Tree ({scanResult.total_files})
                </h2>
                <Button type="button" variant="outline" size="sm" onClick={downloadOutline}>
                  <Download size={14} strokeWidth={1.75} />
                  <span>.md</span>
                </Button>
              </div>
              <div className="thin-scrollbar max-h-80 overflow-y-auto rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
                <TreeBranch node={scanResult.tree} />
              </div>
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

          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
              Generated Documentation
            </h2>
            {readmeMd && (
              <Button type="button" variant="outline" size="sm" onClick={downloadOutline}>
                <Download size={14} strokeWidth={1.75} />
                <span>Download README</span>
              </Button>
            )}
          </div>

          {readmeMd ? (
            <div className="hub-prose max-h-[65vh] overflow-y-auto pr-2 thin-scrollbar">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{readmeMd}</ReactMarkdown>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 px-6 py-16 text-center">
              <FileCode size={26} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              <p className="text-[14px] font-medium text-[var(--text-primary)]">
                {scanResult ? 'Tree indexed and ready' : 'Scan a folder or zip archive'}
              </p>
              <p className="max-w-sm text-[13px] text-[var(--text-secondary)]">
                {scanResult
                  ? 'Click Generate README to produce structured project documentation.'
                  : 'Inspect project files respecting gitignore rules or generate full Markdown documentation.'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
