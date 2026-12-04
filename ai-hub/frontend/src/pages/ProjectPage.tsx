import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight, ExternalLink } from 'lucide-react';
import {
  ApiClientError,
  clearProjectHistory,
  fetchProjectMeta,
  loadProjectHistory,
  saveProjectHistory,
  slugToApiPrefix,
} from '../lib/api';
import { CATEGORY_THEME, recordLastUsedProject } from '../lib/utils';
import { HubIcon } from '../components/HubIcon';
import { ProjectStatusBanner } from '../components/ProjectStatusBanner';
import { AboutModelPanel } from '../components/AboutModelPanel';
import { PredictionHistoryPanel } from '../components/PredictionHistoryPanel';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { ChestWorkspace } from '../components/workspaces/ChestWorkspace';
import { TabularWorkspace } from '../components/workspaces/TabularWorkspace';
import { BlogWorkspace } from '../components/workspaces/BlogWorkspace';
import { DoclifyWorkspace } from '../components/workspaces/DoclifyWorkspace';
import { TravelWorkspace } from '../components/workspaces/TravelWorkspace';
import { MarketWorkspace } from '../components/workspaces/MarketWorkspace';
import { NotFoundPage } from './NotFoundPage';
import type { HistoryItem, ProjectMeta } from '../types/hub';

export function ProjectPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const [project, setProject] = useState<ProjectMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const loadMeta = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setLoadError(null);
    const prefix = slugToApiPrefix(slug);
    const knownSlugs = new Set([
      'chest-disease-detection',
      'diabetes-prediction',
      'heart-disease-prediction',
      'diamond-price-prediction',
      'flight-fare-prediction',
      'multi-agent-blog-generation',
      'doclify',
      'travel-planning-agent',
      'market-insight',
    ]);
    if (!knownSlugs.has(slug)) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    try {
      const meta = await fetchProjectMeta(prefix);
      setProject(meta);
      setHistory(loadProjectHistory(slug));
      recordLastUsedProject(meta.title, meta.slug);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Could not load project metadata.';
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  const handleRecordHistory = useCallback(
    (inputSummary: string, resultSummary: string, rawResult: unknown) => {
      const item: HistoryItem = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        inputSummary,
        resultSummary,
        rawResult,
      };
      setHistory(saveProjectHistory(slug, item));
      if (project) {
        recordLastUsedProject(project.title, project.slug);
      }
    },
    [slug, project],
  );

  const handleClearHistory = () => {
    clearProjectHistory(slug);
    setHistory([]);
  };

  if (notFound) {
    return <NotFoundPage />;
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-80 lg:col-span-7" />
          <Skeleton className="h-80 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <div className="rounded-16 border border-rose-500/30 bg-[var(--bg-surface)] p-6">
        <p className="text-[14px] text-[var(--color-danger)]">{loadError ?? 'Project metadata unavailable'}</p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void loadMeta()} className="mt-4">
          Retry
        </Button>
      </div>
    );
  }

  const catTheme = CATEGORY_THEME[project.category];

  const renderWorkspace = () => {
    switch (project.slug) {
      case 'chest-disease-detection':
        return <ChestWorkspace project={project} onRecordHistory={handleRecordHistory} />;
      case 'multi-agent-blog-generation':
        return <BlogWorkspace project={project} onRecordHistory={handleRecordHistory} />;
      case 'doclify':
        return <DoclifyWorkspace project={project} onRecordHistory={handleRecordHistory} />;
      case 'travel-planning-agent':
        return <TravelWorkspace project={project} onRecordHistory={handleRecordHistory} />;
      case 'market-insight':
        return <MarketWorkspace project={project} onRecordHistory={handleRecordHistory} />;
      default:
        return <TabularWorkspace project={project} onRecordHistory={handleRecordHistory} />;
    }
  };

  return (
    <motion.div
      key={project.slug}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-7"
    >
      {/* Minimal Page Header */}
      <header className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[12px] text-[var(--text-muted)]">
          <Link to="/" className="hover:text-[var(--text-primary)]">
            Dashboard
          </Link>
          <ChevronRight size={13} strokeWidth={1.75} />
          <span>{project.category}</span>
          <ChevronRight size={13} strokeWidth={1.75} />
          <span className="text-[var(--text-secondary)]">{project.title}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-12"
              style={{ backgroundColor: catTheme.tintVar, color: catTheme.accentVar }}
            >
              <HubIcon name={project.icon} size={22} />
            </span>
            <div>
              <h1 className="font-display text-[28px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                {project.title}
              </h1>
              <p className="mt-1 text-[14px] text-[var(--text-secondary)]">{project.description}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Badge category={project.category} />
            <Badge variant={project.status === 'ready' ? 'ready' : 'warning'} dot>
              {project.status_label}
            </Badge>
            <a
              href={project.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
            >
              <span>GitHub</span>
              <ExternalLink size={13} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </header>

      <ProjectStatusBanner project={project} />

      {renderWorkspace()}

      <AboutModelPanel project={project} />

      <PredictionHistoryPanel items={history} onClear={handleClearHistory} />
    </motion.div>
  );
}
