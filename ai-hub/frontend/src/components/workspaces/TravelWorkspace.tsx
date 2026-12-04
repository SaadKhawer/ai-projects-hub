import { useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Calendar, CloudSun, Compass, Hotel, Plane, Square } from 'lucide-react';
import { toast } from 'sonner';
import { ApiClientError, streamSse } from '../../lib/api';
import type { AgentProgressEvent, ProjectMeta } from '../../types/hub';
import { DynamicFieldForm } from '../DynamicFieldForm';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { Timeline } from '../ui/Timeline';

interface TravelWorkspaceProps {
  project: ProjectMeta;
  onRecordHistory: (inputSummary: string, resultSummary: string, rawResult: unknown) => void;
}

interface TravelResult {
  answer?: string;
  flight_results?: string;
  hotel_results?: string;
  weather_results?: string;
  itinerary?: string;
}

export function TravelWorkspace({ project, onRecordHistory }: TravelWorkspaceProps) {
  const abortRef = useRef<AbortController | null>(null);
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<AgentProgressEvent[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TravelResult | null>(null);

  const handlePlan = async (payload: Record<string, string | number>) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    setSteps([]);
    setResult(null);

    try {
      await streamSse(
        '/api/travel/plan',
        payload,
        {
          onProgress: (data) => {
            const evt = data as unknown as AgentProgressEvent;
            setSteps((prev) => [...prev.filter((s) => s.step !== evt.step), evt]);
          },
          onComplete: (data) => {
            const tr = data as unknown as TravelResult;
            setResult(tr);
            onRecordHistory(
              `${payload.origin} to ${payload.destination} (${payload.days}d)`,
              'Itinerary ready',
              tr,
            );
            toast.success('Travel itinerary ready');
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
        const msg = err instanceof ApiClientError ? err.message : 'Travel planning failed.';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-5">
        <Card>
          <CardContent className="p-6">
            <DynamicFieldForm
              fields={project.fields}
              sampleData={project.sample_data}
              submitLabel="Plan trip itinerary"
              loading={loading}
              onSubmit={handlePlan}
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
                <span>Cancel planner</span>
              </Button>
            )}
          </CardContent>
        </Card>

        {steps.length > 0 && (
          <Card>
            <CardContent className="p-6">
              <h2 className="mb-4 font-display text-[15px] font-semibold text-[var(--text-primary)]">
                Agent Activity
              </h2>
              <Timeline steps={steps} />
            </CardContent>
          </Card>
        )}
      </div>

      <div className="flex flex-col gap-5 lg:sticky lg:top-6 lg:col-span-7">
        {errorMsg && (
          <div role="alert" className="rounded-12 border border-rose-500/25 bg-rose-500/10 p-4 text-[13px] text-[var(--color-danger)]">
            {errorMsg}
          </div>
        )}

        {!result ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-2.5 px-6 py-16 text-center">
              <Compass size={26} strokeWidth={1.75} className="text-[var(--text-muted)]" />
              <p className="text-[14px] font-medium text-[var(--text-primary)]">No itinerary built yet</p>
              <p className="max-w-sm text-[13px] text-[var(--text-secondary)]">
                Enter your destination, dates, and budget to coordinate flight, hotel, weather, and itinerary agents.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {result.flight_results && (
                <Card className="min-w-0">
                  <CardContent className="p-5">
                    <div className="mb-2 flex items-center gap-2 text-[var(--accent-agentic)]">
                      <Plane size={16} strokeWidth={1.75} />
                      <h3 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">Flights</h3>
                    </div>
                    <div className="hub-prose text-[13px]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {result.flight_results.replace(/<br\s*\/?>/gi, ' · ')}
                      </ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              )}

              {result.weather_results && (
                <Card className="min-w-0">
                  <CardContent className="p-5">
                    <div className="mb-2 flex items-center gap-2 text-[var(--accent-agentic)]">
                      <CloudSun size={16} strokeWidth={1.75} />
                      <h3 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">Weather</h3>
                    </div>
                    <div className="hub-prose text-[13px]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {result.weather_results.replace(/<br\s*\/?>/gi, ' · ')}
                      </ReactMarkdown>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {result.hotel_results && (
              <Card className="min-w-0">
                <CardContent className="p-5">
                  <div className="mb-2 flex items-center gap-2 text-[var(--accent-agentic)]">
                    <Hotel size={16} strokeWidth={1.75} />
                    <h3 className="font-display text-[14px] font-semibold text-[var(--text-primary)]">Stays</h3>
                  </div>
                  <div className="hub-prose text-[13px]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {result.hotel_results.replace(/<br\s*\/?>/gi, ' · ')}
                    </ReactMarkdown>
                  </div>
                </CardContent>
              </Card>
            )}

            {(result.itinerary || result.answer) && (
              <Card className="min-w-0">
                <CardContent className="p-6">
                  <div className="mb-3 flex items-center gap-2 text-[var(--brand-solid)]">
                    <Calendar size={16} strokeWidth={1.75} />
                    <h3 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
                      Day-by-Day Itinerary
                    </h3>
                  </div>
                  <div className="hub-prose">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {(result.itinerary || result.answer || '').replace(/<br\s*\/?>/gi, '\n')}
                    </ReactMarkdown>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
