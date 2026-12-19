import { useMemo, useState, type MouseEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Layers, Search } from 'lucide-react';
import { CATEGORY_THEME, getLastUsedProject } from '../lib/utils';
import type { ProjectCategory, ProjectSummary } from '../types/hub';
import { HeroAnalysisVisual } from '../components/HeroAnalysisVisual';
import { HubIcon } from '../components/HubIcon';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { Tabs } from '../components/ui/Tabs';

interface HomePageProps {
  projects: ProjectSummary[];
  loading: boolean;
}

type CategoryFilter = 'All' | ProjectCategory;

const TRUST_POINTS = ['31-day free trial', 'No credit card required', 'Cancel anytime'];

function ProjectCard({ project, index }: { project: ProjectSummary; index: number }) {
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });
  const catTheme = CATEGORY_THEME[project.category];
  const isReady = project.status === 'ready';

  const handleMouseMove = (e: MouseEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.28) }}
    >
      <Link
        to={`/project/${project.slug}`}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setSpot((s) => ({ ...s, active: false }))}
        className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-soft backdrop-blur-xl transition-all duration-200 hover:-translate-y-1 hover:shadow-card"
        style={{
          borderColor: spot.active ? `${catTheme.hex}55` : undefined,
        }}
      >
        {/* Mouse-tracking radial spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, ${catTheme.tintVar}, transparent 70%)`,
          }}
        />

        <div className="relative z-10 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <span
              className="flex h-11 w-11 items-center justify-center rounded-12 transition-transform duration-200 group-hover:scale-105"
              style={{ backgroundColor: catTheme.tintVar, color: catTheme.accentVar }}
            >
              <HubIcon name={project.icon} size={20} />
            </span>

            <Badge variant={isReady ? 'ready' : 'warning'} dot>
              {project.status_label}
            </Badge>
          </div>

          <div>
            <h2 className="font-display text-[17px] font-semibold text-[var(--text-primary)]">
              {project.title}
            </h2>
            <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-[var(--text-secondary)]">
              {project.description}
            </p>
          </div>
        </div>

        <div className="relative z-10 mt-6 flex items-center justify-between pt-2">
          <Badge category={project.category} />

          <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--text-secondary)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]">
            <span>Open</span>
            <ArrowRight size={15} strokeWidth={1.75} className="transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}

export function HomePage({ projects, loading }: HomePageProps) {
  const shouldReduceMotion = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');

  const showModels = location.hash === '#projects';
  const lastUsed = getLastUsedProject();
  const readyCount = projects.filter((p) => p.status === 'ready').length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const textOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [projects, query, category]);

  const tabItems = [
    { value: 'All' as const, label: 'All', count: projects.length },
    { value: 'Medical' as const, label: 'Medical', count: projects.filter((p) => p.category === 'Medical').length },
    { value: 'Regression' as const, label: 'Regression', count: projects.filter((p) => p.category === 'Regression').length },
    { value: 'Generative AI' as const, label: 'Generative AI', count: projects.filter((p) => p.category === 'Generative AI').length },
    { value: 'Agentic AI' as const, label: 'Agentic AI', count: projects.filter((p) => p.category === 'Agentic AI').length },
  ];

  return (
    <AnimatePresence mode="wait">
      {!showModels ? (
        <motion.section
          key="hero-view"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="grid items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-6"
        >
          {/* Left Hero Column */}
          <div className="flex flex-col items-start lg:col-span-5">
            <h1 className="font-sans text-[42px] font-bold leading-[1.03] tracking-[-0.035em] text-[var(--text-primary)] sm:text-[54px] xl:text-[62px]">
              <motion.span
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.04 }}
                className="brand-gradient-text block pb-1"
              >
                AI analysis
              </motion.span>
              <motion.span
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.12 }}
                className="block"
              >
                for real-time
              </motion.span>
              <motion.span
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.2 }}
                className="block"
              >
                discussions
              </motion.span>
            </h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.28 }}
              className="mt-6 max-w-md text-[15px] leading-[1.6] text-[var(--text-secondary)]"
            >
              Livo AI records your meetings, recognizes who&apos;s speaking, and provides real-time
              insights and live recommendations — all without taking manual notes.
            </motion.p>

            {/* Single Explore Models Primary CTA */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.35 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <div className="rounded-[22px] border border-[rgba(139,92,246,0.28)] bg-white/40 p-[3px] shadow-[0_12px_34px_-6px_rgba(217,70,239,0.34)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-6px_rgba(217,70,239,0.48)] active:scale-[0.98] dark:bg-white/5">
                <button
                  type="button"
                  onClick={() => navigate('/#projects')}
                  className="brand-gradient-bg group inline-flex h-12 items-center gap-3 rounded-[18px] px-7 text-[14.5px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-solid)]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/60 transition-transform duration-200 group-hover:translate-x-0.5">
                    <ArrowRight size={13} strokeWidth={2} />
                  </span>
                  <span>Explore Models</span>
                </button>
              </div>
            </motion.div>

            {/* Trust Points */}
            <motion.ul
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.42 }}
              className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-[var(--text-secondary)]"
            >
              {TRUST_POINTS.map((point) => (
                <li key={point} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full border border-[var(--text-muted)]"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </motion.ul>
          </div>

          {/* Right Interactive Hero Visual */}
          <div className="lg:col-span-7">
            <HeroAnalysisVisual />
          </div>
        </motion.section>
      ) : (
        <motion.section
          key="models-view"
          id="projects"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="flex flex-col gap-6 pt-1"
        >
          {/* Catalog Header with Back Button */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-[28px] font-bold text-[var(--text-primary)]">
                Explore AI Models
              </h1>
              <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
                Launch any of the 9 integrated ML, deep learning, generative, and agentic workspaces.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex h-10 items-center gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-[13px] font-medium text-[var(--text-primary)] shadow-soft backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
            >
              <ArrowLeft size={15} strokeWidth={1.75} />
              <span>Back to overview</span>
            </button>
          </div>

          {/* Search + Stat Chips */}
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full max-w-md">
              <Search
                size={16}
                strokeWidth={1.75}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter models, agents, or categories..."
                aria-label="Search projects"
                className="h-11 w-full rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-soft backdrop-blur-xl transition-all duration-200 focus:border-[var(--brand-solid)] focus:outline-none focus:ring-4 focus:ring-[rgba(139,92,246,0.16)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-soft backdrop-blur-xl">
                <span className="whitespace-nowrap text-[12px] text-[var(--text-secondary)]">Total</span>
                <span className="font-mono text-[14px] font-medium text-[var(--text-primary)] tabular-nums">
                  {projects.length || 9}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-soft backdrop-blur-xl">
                <span className="whitespace-nowrap text-[12px] text-[var(--text-secondary)]">Categories</span>
                <span className="font-mono text-[14px] font-medium text-[var(--text-primary)] tabular-nums">4</span>
              </div>
              <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-soft backdrop-blur-xl">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-success)]" />
                <span className="whitespace-nowrap text-[12px] text-[var(--text-secondary)]">Ready</span>
                <span className="font-mono text-[14px] font-medium text-[var(--text-primary)] tabular-nums">
                  {readyCount}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 shadow-soft backdrop-blur-xl">
                <span className="whitespace-nowrap text-[12px] text-[var(--text-secondary)]">Last used</span>
                <span className="min-w-0 max-w-[120px] truncate text-[13px] font-medium text-[var(--text-primary)]">
                  {lastUsed ? lastUsed.title : 'None yet'}
                </span>
              </div>
            </div>
          </div>

          <Tabs items={tabItems} value={category} onChange={setCategory} layoutId="home-cat-tabs" />

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex h-52 flex-col justify-between rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-11 w-11" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                  <Skeleton className="h-5 w-24" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-16 text-center shadow-soft backdrop-blur-xl">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-12 bg-[var(--bg-elevated)] text-[var(--text-muted)]">
                <Layers size={22} strokeWidth={1.75} />
              </div>
              <h2 className="font-display text-[18px] font-semibold text-[var(--text-primary)]">
                No projects match your filter
              </h2>
              <p className="mt-1 max-w-sm text-[14px] text-[var(--text-secondary)]">
                Try a different keyword or switch back to all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="mt-4 rounded-12 border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((proj, idx) => (
                <ProjectCard key={proj.slug} project={proj} index={idx} />
              ))}
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  );
}
