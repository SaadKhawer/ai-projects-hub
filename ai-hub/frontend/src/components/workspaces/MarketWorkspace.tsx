import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ExternalLink, Search, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ApiClientError, getJson, postJson } from '../../lib/api';
import type { ProjectMeta } from '../../types/hub';
import { Button } from '../ui/Button';
import { Card, CardContent } from '../ui/Card';
import { CountUp } from '../ui/Gauge';
import { Skeleton } from '../ui/Skeleton';
import { Tabs } from '../ui/Tabs';

interface StockHistoryPoint {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number;
}

interface StockNewsItem {
  title: string;
  publisher: string;
  published_at: string;
  link: string;
  summary: string;
}

interface StockBundle {
  ticker: string;
  period: string;
  company_name: string;
  sector: string;
  industry: string;
  currency: string;
  current_price: number | null;
  change: number;
  change_percent: number;
  fifty_two_week_high: number | null;
  fifty_two_week_low: number | null;
  history: StockHistoryPoint[];
  news: StockNewsItem[];
}

interface MarketWorkspaceProps {
  project: ProjectMeta;
  onRecordHistory: (inputSummary: string, resultSummary: string, rawResult: unknown) => void;
}

const PRESET_TICKERS = ['AAPL', 'NVDA', 'MSFT', 'GOOGL', 'TSLA'];
const PERIOD_TABS = [
  { label: '1M', value: '1mo' as const },
  { label: '3M', value: '3mo' as const },
  { label: '6M', value: '6mo' as const },
  { label: '1Y', value: '1y' as const },
];

export function MarketWorkspace({ project: _project, onRecordHistory }: MarketWorkspaceProps) {
  const [tickerInput, setTickerInput] = useState('AAPL');
  const [period, setPeriod] = useState<'1mo' | '3mo' | '6mo' | '1y'>('3mo');
  const [question, setQuestion] = useState(
    'Summarize recent price momentum, valuation context, and key news catalysts.',
  );
  const [loadingStock, setLoadingStock] = useState(false);
  const [loadingAi, setLoadingAi] = useState(false);
  const [stockError, setStockError] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [bundle, setBundle] = useState<StockBundle | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);

  const loadStock = async (symbol: string, range: string) => {
    const clean = symbol.trim().toUpperCase();
    if (!clean) {
      setStockError('Enter a valid ticker symbol such as AAPL.');
      return;
    }
    setLoadingStock(true);
    setStockError(null);
    setAiAnalysis(null);
    setAiError(null);
    try {
      const data = await getJson<StockBundle>(
        `/api/market/stock/${encodeURIComponent(clean)}?period=${range}`,
      );
      setBundle(data);
      onRecordHistory(
        `${data.ticker} (${range})`,
        `$${data.current_price ?? 'N/A'} (${data.change_percent >= 0 ? '+' : ''}${data.change_percent}%)`,
        data,
      );
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to fetch market data.';
      setStockError(msg);
      toast.error(msg);
    } finally {
      setLoadingStock(false);
    }
  };

  useEffect(() => {
    void loadStock('AAPL', '3mo');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAnalyze = async () => {
    const clean = (bundle?.ticker ?? tickerInput).trim().toUpperCase();
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await postJson<{ ticker: string; analysis: string }>('/api/market/analyze', {
        ticker: clean,
        question,
      });
      setAiAnalysis(res.analysis);
      toast.success(`Analysis ready for ${res.ticker}`);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'AI analysis failed.';
      setAiError(msg);
      toast.error(msg);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Control Bar */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void loadStock(tickerInput, period);
              }}
              className="flex w-full items-center gap-2.5 sm:w-auto sm:flex-1"
            >
              <div className="relative min-w-0 flex-1 sm:max-w-xs">
                <Search
                  size={15}
                  strokeWidth={1.75}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={tickerInput}
                  onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                  placeholder="Ticker (e.g. AAPL)"
                  aria-label="Stock ticker symbol"
                  className="h-11 w-full rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] pl-10 pr-3 font-mono text-[14px] text-[var(--text-primary)] focus:border-[var(--brand-solid)] focus:outline-none focus:ring-4 focus:ring-[rgba(124,108,246,0.16)]"
                />
              </div>
              <Button type="submit" loading={loadingStock} className="shrink-0 whitespace-nowrap">
                {loadingStock ? 'Loading...' : 'Fetch quote'}
              </Button>
            </form>

            <Tabs
              items={PERIOD_TABS}
              value={period}
              layoutId="market-period-tabs"
              onChange={(val) => {
                setPeriod(val);
                void loadStock(tickerInput, val);
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] text-[var(--text-muted)]">Quick symbols:</span>
            {PRESET_TICKERS.map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => {
                  setTickerInput(sym);
                  void loadStock(sym, period);
                }}
                className="rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[12px] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {sym}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {stockError && (
        <div role="alert" className="rounded-12 border border-rose-500/25 bg-rose-500/10 p-4 text-[13px] text-[var(--color-danger)]">
          {stockError}
        </div>
      )}

      {loadingStock && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      )}

      {!loadingStock && bundle && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="p-5">
                <span className="text-[12px] text-[var(--text-muted)]">{bundle.company_name}</span>
                <p className="mt-1 font-mono text-[28px] font-medium text-[var(--text-primary)] tabular-nums">
                  {bundle.current_price !== null ? (
                    <CountUp value={bundle.current_price} decimals={2} prefix="$" />
                  ) : (
                    'N/A'
                  )}
                </p>
                <span
                  className={`font-mono text-[13px] tabular-nums ${
                    bundle.change_percent >= 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'
                  }`}
                >
                  {bundle.change_percent >= 0 ? '+' : ''}
                  {bundle.change} ({bundle.change_percent}%)
                </span>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <span className="text-[12px] text-[var(--text-muted)]">52-Week Range</span>
                <p className="mt-2 font-mono text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
                  ${bundle.fifty_two_week_low ?? 'N/A'} — ${bundle.fifty_two_week_high ?? 'N/A'}
                </p>
                <span className="mt-1 block text-[12px] text-[var(--text-secondary)]">{bundle.currency}</span>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <span className="text-[12px] text-[var(--text-muted)]">Classification</span>
                <p className="mt-2 font-display text-[17px] font-semibold text-[var(--text-primary)]">
                  {bundle.sector}
                </p>
                <span className="mt-1 block truncate text-[12px] text-[var(--text-secondary)]">
                  {bundle.industry}
                </span>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-8">
              <CardContent className="p-6">
                <h2 className="mb-4 font-display text-[15px] font-semibold text-[var(--text-primary)]">
                  Closing Price ({bundle.period.toUpperCase()})
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bundle.history}>
                      <defs>
                        <linearGradient id="marketAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                      <XAxis dataKey="date" stroke="var(--chart-axis)" fontSize={11} minTickGap={26} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--chart-axis)" fontSize={11} domain={['auto', 'auto']} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: '12px',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                        }}
                      />
                      <Area type="monotone" dataKey="close" stroke="#38BDF8" fill="url(#marketAreaGrad)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-4">
              <CardContent className="p-6">
                <h2 className="mb-4 font-display text-[15px] font-semibold text-[var(--text-primary)]">
                  Volume
                </h2>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bundle.history.slice(-24)}>
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
                      <XAxis dataKey="date" hide />
                      <YAxis
                        stroke="var(--chart-axis)"
                        fontSize={11}
                        width={48}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(val: number) =>
                          val >= 1e9
                            ? `${(val / 1e9).toFixed(1)}B`
                            : val >= 1e6
                              ? `${Math.round(val / 1e6)}M`
                              : val >= 1e3
                                ? `${Math.round(val / 1e3)}K`
                                : String(val)
                        }
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: '12px',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="volume" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Analyst + News */}
          <div className="grid items-start gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <CardContent className="flex flex-col gap-4 p-6">
                <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
                  AI Insights & Forecast
                </h2>
                <div className="flex flex-col gap-3">
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    aria-label="Analysis question"
                    className="h-11 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-[14px] text-[var(--text-primary)] focus:border-[var(--brand-solid)] focus:outline-none"
                  />
                  <Button type="button" onClick={handleAnalyze} loading={loadingAi} className="w-fit">
                    {!loadingAi && <Sparkles size={15} strokeWidth={1.75} />}
                    <span>{loadingAi ? 'Synthesizing...' : 'Run AI analyst'}</span>
                  </Button>
                </div>

                {aiError && (
                  <p role="alert" className="text-[13px] text-[var(--color-warning)]">{aiError}</p>
                )}

                {aiAnalysis && (
                  <div className="hub-prose rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-4">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiAnalysis}</ReactMarkdown>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-6">
              <CardContent className="flex flex-col gap-3 p-6">
                <h2 className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
                  Recent News
                </h2>
                {bundle.news.length === 0 ? (
                  <p className="text-[13px] text-[var(--text-muted)]">No recent headlines available.</p>
                ) : (
                  <ul className="divide-y divide-[var(--border-subtle)]">
                    {bundle.news.map((item, idx) => (
                      <li key={idx} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-[14px] font-medium text-[var(--text-primary)]">{item.title}</p>
                          {item.link && (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Open news article"
                              className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <ExternalLink size={15} strokeWidth={1.75} />
                            </a>
                          )}
                        </div>
                        <p className="mt-1 text-[12px] text-[var(--text-muted)]">{item.publisher}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
