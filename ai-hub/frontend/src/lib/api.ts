import type { HistoryItem, ProjectMeta, ProjectSummary, StructuredErrorPayload } from '../types/hub';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;

  constructor(status: number, payload: StructuredErrorPayload) {
    super(payload.message);
    this.status = status;
    this.code = payload.error;
    this.details = payload.details ?? {};
  }
}

async function parseResponse<T>(resp: Response): Promise<T> {
  const text = await resp.text();
  let json: unknown = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    throw new ApiClientError(resp.status, {
      error: 'INVALID_RESPONSE',
      message: 'Server returned a non JSON response.',
      details: { raw: text.slice(0, 200) },
    });
  }

  if (!resp.ok) {
    const errObj = json as Partial<StructuredErrorPayload>;
    throw new ApiClientError(resp.status, {
      error: errObj.error ?? `HTTP_${resp.status}`,
      message: errObj.message ?? `Request failed with status ${resp.status}.`,
      details: errObj.details ?? {},
    });
  }
  return json as T;
}

export async function fetchHealth(): Promise<{ status: string; projects_ready: number; projects_total: number; ml_service: { reachable: boolean } }> {
  const resp = await fetch('/api/health');
  return parseResponse(resp);
}

export async function fetchProjects(): Promise<{ projects: ProjectSummary[]; categories: string[] }> {
  const resp = await fetch('/api/projects');
  return parseResponse(resp);
}

export async function fetchProjectMeta(apiPrefix: string): Promise<ProjectMeta> {
  const resp = await fetch(`/api/${apiPrefix}/meta`);
  return parseResponse(resp);
}

export async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  return parseResponse<T>(resp);
}

export async function postFormData<T>(url: string, formData: FormData, signal?: AbortSignal): Promise<T> {
  const resp = await fetch(url, {
    method: 'POST',
    body: formData,
    signal,
  });
  return parseResponse<T>(resp);
}

export async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const resp = await fetch(url, { signal });
  return parseResponse<T>(resp);
}

export async function streamSse(
  url: string,
  body: unknown,
  handlers: {
    onProgress?: (data: Record<string, unknown>) => void;
    onComplete?: (data: Record<string, unknown>) => void;
    onError?: (err: StructuredErrorPayload) => void;
  },
  signal?: AbortSignal,
): Promise<void> {
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    await parseResponse(resp);
    return;
  }

  const reader = resp.body?.getReader();
  if (!reader) {
    throw new ApiClientError(500, { error: 'NO_STREAM', message: 'Streaming response body unavailable.' });
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const frames = buffer.split('\n\n');
    buffer = frames.pop() ?? '';

    for (const frame of frames) {
      const lines = frame.split('\n');
      let eventName = 'message';
      let dataRaw = '';
      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataRaw += line.slice(5).trim();
        }
      }
      if (!dataRaw) continue;
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(dataRaw);
      } catch {
        continue;
      }
      if (eventName === 'progress') {
        handlers.onProgress?.(parsed);
      } else if (eventName === 'complete') {
        handlers.onComplete?.(parsed);
      } else if (eventName === 'error') {
        handlers.onError?.({
          error: String(parsed.error ?? 'STREAM_ERROR'),
          message: String(parsed.message ?? 'Streaming task failed.'),
          details: (parsed.details as Record<string, unknown>) ?? {},
        });
      }
    }
  }
}

const HISTORY_PREFIX = 'ai_hub_history_';

export function loadProjectHistory(slug: string): HistoryItem[] {
  try {
    const raw = localStorage.getItem(`${HISTORY_PREFIX}${slug}`);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveProjectHistory(slug: string, item: HistoryItem): HistoryItem[] {
  const current = loadProjectHistory(slug);
  const next = [item, ...current].slice(0, 12);
  try {
    localStorage.setItem(`${HISTORY_PREFIX}${slug}`, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearProjectHistory(slug: string): void {
  try {
    localStorage.removeItem(`${HISTORY_PREFIX}${slug}`);
  } catch {
    // Ignore storage errors
  }
}

export function slugToApiPrefix(slug: string): string {
  const map: Record<string, string> = {
    'chest-disease-detection': 'chest',
    'diabetes-prediction': 'diabetes',
    'heart-disease-prediction': 'heart',
    'diamond-price-prediction': 'diamond',
    'flight-fare-prediction': 'flight',
    'multi-agent-blog-generation': 'blog',
    doclify: 'doclify',
    'travel-planning-agent': 'travel',
    'market-insight': 'market',
  };
  return map[slug] ?? slug;
}
