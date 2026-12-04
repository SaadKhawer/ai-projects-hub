import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Github,
  Grid2x2,
  History,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { CATEGORY_THEME, cn } from '../lib/utils';
import type { ProjectCategory, ProjectSummary } from '../types/hub';
import { HubIcon } from './HubIcon';
import { Tooltip } from './ui/Tooltip';

interface SidebarProps {
  projects: ProjectSummary[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenCommand: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  backendOnline: boolean;
  isMobileDrawer?: boolean;
  onNavigate?: () => void;
}

const CATEGORIES: ProjectCategory[] = ['Medical', 'Regression', 'Generative AI', 'Agentic AI'];

export function Sidebar({
  projects,
  collapsed,
  onToggleCollapse,
  onOpenCommand,
  darkMode,
  onToggleTheme,
  backendOnline,
  isMobileDrawer = false,
  onNavigate,
}: SidebarProps) {
  const location = useLocation();
  const isCompact = !isMobileDrawer && collapsed;

  const topItems = [
    { label: 'Dashboard', to: '/', icon: LayoutDashboard, active: location.pathname === '/' && location.hash !== '#projects' },
    { label: 'All Projects', to: '/#projects', icon: Grid2x2, active: location.pathname === '/' && location.hash === '#projects' },
    { label: 'History', to: '/history', icon: History, active: location.pathname === '/history' },
    { label: 'Settings', to: '/settings', icon: Settings, active: location.pathname === '/settings' },
  ];

  const renderNavLink = (
    key: string,
    to: string,
    label: string,
    isActive: boolean,
    iconNode: React.ReactNode,
    trailing?: React.ReactNode,
  ) => (
    <Tooltip key={key} label={label} enabled={isCompact}>
      <Link
        to={to}
        onClick={onNavigate}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'group relative flex w-full items-center gap-3 rounded-12 px-2.5 py-2 text-[13px] font-medium transition-all duration-200',
          isCompact ? 'justify-center px-2' : 'hover:translate-x-[2px]',
          isActive
            ? 'text-[var(--text-primary)]'
            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/70 hover:text-[var(--text-primary)]',
        )}
      >
        {isActive && (
          <motion.span
            layoutId={isMobileDrawer ? 'mobile-sidebar-active' : 'sidebar-active-pill'}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="absolute inset-0 rounded-12 border border-[var(--border-strong)] bg-gradient-to-r from-[rgba(139,92,246,0.16)] via-[rgba(99,102,241,0.1)] to-transparent"
          />
        )}
        {isActive && (
          <motion.span
            layoutId={isMobileDrawer ? 'mobile-sidebar-bar' : 'sidebar-active-bar'}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[var(--brand-solid)] shadow-glow"
          />
        )}

        <span className="relative z-10 flex shrink-0 items-center justify-center transition-transform duration-200 group-hover:scale-105">
          {iconNode}
        </span>
        {!isCompact && (
          <>
            <span className="relative z-10 flex-1 truncate">{label}</span>
            {trailing && <span className="relative z-10 shrink-0">{trailing}</span>}
          </>
        )}
      </Link>
    </Tooltip>
  );

  return (
    <motion.aside
      aria-label="Primary workspace sidebar"
      initial={false}
      animate={{ width: isMobileDrawer ? 280 : isCompact ? 76 : 280 }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="flex h-full flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 backdrop-blur-xl"
    >
      {/* Logo & Collapse Header */}
      <div className={cn('flex items-center justify-between px-4 pt-5 pb-4', isCompact && 'flex-col gap-3 px-2')}>
        <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5">
          <span className="brand-gradient-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-12 text-white shadow-glow">
            <Sparkles size={18} strokeWidth={1.75} />
          </span>
          {!isCompact && (
            <div className="flex flex-col">
              <span className="font-display text-[16px] font-bold tracking-tight text-[var(--text-primary)]">
                AI Hub
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">9 live workspaces</span>
            </div>
          )}
        </Link>

        {!isMobileDrawer && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 items-center justify-center rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {isCompact ? <PanelLeftOpen size={16} strokeWidth={1.75} /> : <PanelLeftClose size={16} strokeWidth={1.75} />}
          </button>
        )}
      </div>

      {/* Ctrl+K Search Button */}
      <div className={cn('px-3 pb-4', isCompact && 'px-2')}>
        <Tooltip label="Quick search (Ctrl K)" enabled={isCompact}>
          <button
            type="button"
            onClick={onOpenCommand}
            className={cn(
              'flex h-10 w-full items-center gap-2.5 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 text-[13px] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)]',
              isCompact && 'justify-center px-0',
            )}
          >
            <Search size={15} strokeWidth={1.75} />
            {!isCompact && (
              <>
                <span className="flex-1 text-left">Search projects...</span>
                <kbd className="rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  Ctrl K
                </kbd>
              </>
            )}
          </button>
        </Tooltip>
      </div>

      {/* Scrollable Nav */}
      <div className="thin-scrollbar flex-1 overflow-y-auto px-3 pb-4">
        <div className="flex flex-col gap-0.5">
          {topItems.map((item) => {
            const Icon = item.icon;
            return renderNavLink(
              item.label,
              item.to,
              item.label,
              item.active,
              <Icon size={17} strokeWidth={1.75} />,
            );
          })}
        </div>

        <div className="my-4 h-px bg-[var(--border-subtle)]" />

        <div className="flex flex-col gap-5">
          {CATEGORIES.map((category) => {
            const items = projects.filter((p) => p.category === category);
            if (items.length === 0) return null;
            const catTheme = CATEGORY_THEME[category];

            return (
              <div key={category} className="flex flex-col gap-1">
                {!isCompact && (
                  <span className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    {catTheme.label}
                  </span>
                )}
                {items.map((proj) => {
                  const isActive = location.pathname === `/project/${proj.slug}`;
                  const ready = proj.status === 'ready';
                  return renderNavLink(
                    proj.slug,
                    `/project/${proj.slug}`,
                    proj.title,
                    isActive,
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-8"
                      style={{ backgroundColor: catTheme.tintVar, color: catTheme.accentVar }}
                    >
                      <HubIcon name={proj.icon} size={15} />
                    </span>,
                    <span
                      title={proj.status_label}
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        ready ? 'bg-[var(--color-success)]' : 'bg-[var(--color-warning)]',
                      )}
                    />,
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Compact Status & Theme Card */}
      <div className={cn('p-3 pt-2', isCompact && 'px-2')}>
        <div
          className={cn(
            'flex items-center justify-between gap-2 rounded-12 border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-2',
            isCompact && 'flex-col py-2.5',
          )}
        >
          <div className="flex items-center gap-2 px-1">
            <span className="relative flex h-2 w-2">
              {backendOnline && (
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-success)] opacity-60" />
              )}
              <span
                className={cn(
                  'relative inline-flex h-2 w-2 rounded-full',
                  backendOnline ? 'bg-[var(--color-success)]' : 'bg-[var(--color-danger)]',
                )}
              />
            </span>
            {!isCompact && (
              <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                {backendOnline ? 'API Connected' : 'API Offline'}
              </span>
            )}
          </div>

          <div className={cn('flex items-center gap-1', isCompact && 'flex-col')}>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-8 w-8 items-center justify-center rounded-8 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <motion.span
                key={darkMode ? 'moon' : 'sun'}
                initial={{ rotate: -25, opacity: 0, scale: 0.85 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
              >
                {darkMode ? <Sun size={15} strokeWidth={1.75} /> : <Moon size={15} strokeWidth={1.75} />}
              </motion.span>
            </button>

            <a
              href="https://github.com/KalyanM45"
              target="_blank"
              rel="noreferrer"
              aria-label="Original GitHub repositories"
              className="flex h-8 w-8 items-center justify-center rounded-8 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <Github size={15} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </div>
    </motion.aside>
  );
}
