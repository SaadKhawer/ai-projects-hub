import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, RefreshCw, Search, Sparkles, WifiOff, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { ProjectSummary } from '../types/hub';
import { CommandMenu } from './CommandMenu';
import { Sidebar } from './Sidebar';
import { Button } from './ui/Button';

interface ShellLayoutProps {
  projects: ProjectSummary[];
  backendOnline: boolean;
  onRetryHealth: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  children: ReactNode;
}

export function ShellLayout({
  projects,
  backendOnline,
  onRetryHealth,
  darkMode,
  onToggleTheme,
  children,
}: ShellLayoutProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ai_hub_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    scrollAreaRef.current?.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  useEffect(() => {
    try {
      localStorage.setItem('ai_hub_sidebar_collapsed', String(collapsed));
    } catch {
      // Ignore storage error
    }
  }, [collapsed]);

  return (
    <div className="relative flex h-screen overflow-hidden text-[var(--text-primary)]">
      <div className="ambient-backdrop" aria-hidden="true" />
      <div className="noise-overlay" aria-hidden="true" />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-12 focus:bg-[var(--bg-surface)] focus:px-4 focus:py-2 focus:text-[13px] focus:font-medium focus:shadow-card"
      >
        Skip to content
      </a>

      {/* Desktop Fixed Sidebar */}
      <div className="z-30 hidden h-full shrink-0 lg:block">
        <Sidebar
          projects={projects}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onOpenCommand={() => setCommandOpen(true)}
          darkMode={darkMode}
          onToggleTheme={onToggleTheme}
          backendOnline={backendOnline}
        />
      </div>

      {/* Scrollable Workspace Area (keeps sidebar fixed while models/pages scroll) */}
      <div ref={scrollAreaRef} className="relative z-10 flex min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-4 backdrop-blur-xl lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation drawer"
              className="flex h-9 w-9 items-center justify-center rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            >
              <Menu size={18} strokeWidth={1.75} />
            </button>
            <Link to="/" className="flex items-center gap-2">
              <span className="brand-gradient-bg flex h-7 w-7 items-center justify-center rounded-8 text-white">
                <Sparkles size={14} strokeWidth={1.75} />
              </span>
              <span className="font-display text-[15px] font-bold">AI Hub</span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            aria-label="Open command search"
            className="flex h-9 items-center gap-2 rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[12px] text-[var(--text-secondary)]"
          >
            <Search size={14} strokeWidth={1.75} />
            <span>Search</span>
          </button>
        </header>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
            >
              <motion.div
                initial={{ x: -290 }}
                animate={{ x: 0 }}
                exit={{ x: -290 }}
                transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                className="relative h-full w-[280px]"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation drawer"
                  className="absolute right-3 top-5 z-20 flex h-8 w-8 items-center justify-center rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                >
                  <X size={16} strokeWidth={1.75} />
                </button>
                <Sidebar
                  projects={projects}
                  collapsed={false}
                  onToggleCollapse={() => {}}
                  onOpenCommand={() => {
                    setMobileOpen(false);
                    setCommandOpen(true);
                  }}
                  darkMode={darkMode}
                  onToggleTheme={onToggleTheme}
                  backendOnline={backendOnline}
                  isMobileDrawer
                  onNavigate={() => setMobileOpen(false)}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Offline Banner */}
        {!backendOnline && (
          <div className="mx-auto mt-4 w-full max-w-6xl px-4 sm:px-8">
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-12 border border-rose-500/30 bg-rose-500/10 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <WifiOff size={18} strokeWidth={1.75} className="text-[var(--color-danger)]" />
                <div>
                  <p className="text-[14px] font-medium text-[var(--text-primary)]">
                    Backend API is currently unreachable
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    Start FastAPI via scripts/run.bat and retry.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={onRetryHealth}>
                <RefreshCw size={14} strokeWidth={1.75} />
                <span>Retry</span>
              </Button>
            </div>
          </div>
        )}

        <main id="main-content" className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-8 sm:px-8 lg:py-10">
          {children}
        </main>
      </div>

      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        projects={projects}
        darkMode={darkMode}
        onToggleTheme={onToggleTheme}
      />
    </div>
  );
}
