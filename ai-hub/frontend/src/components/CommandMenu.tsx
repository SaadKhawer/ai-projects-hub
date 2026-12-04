import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { History, LayoutDashboard, Moon, Search, Settings, Sun } from 'lucide-react';
import { CATEGORY_THEME } from '../lib/utils';
import type { ProjectSummary } from '../types/hub';
import { HubIcon } from './HubIcon';

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: ProjectSummary[];
  darkMode: boolean;
  onToggleTheme: () => void;
}

export function CommandMenu({
  open,
  onOpenChange,
  projects,
  darkMode,
  onToggleTheme,
}: CommandMenuProps) {
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const go = (to: string) => {
    onOpenChange(false);
    navigate(to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-16 border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-card"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Global Command Menu" className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4">
            <Search size={17} strokeWidth={1.75} className="shrink-0 text-[var(--text-muted)]" />
            <Command.Input
              autoFocus
              placeholder="Jump to a project, view history, or switch theme..."
              className="h-12 w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <kbd className="rounded-8 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              ESC
            </kbd>
          </div>

          <Command.List className="thin-scrollbar max-h-80 overflow-y-auto p-2">
            <Command.Empty className="py-8 text-center text-[13px] text-[var(--text-muted)]">
              No matching workspaces or commands.
            </Command.Empty>

            <Command.Group heading="Navigation" className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              <Command.Item
                value="Dashboard Home"
                onSelect={() => go('/')}
                className="flex cursor-pointer items-center gap-3 rounded-12 px-3 py-2 text-[14px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
              >
                <LayoutDashboard size={16} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                <span>Dashboard</span>
              </Command.Item>
              <Command.Item
                value="Prediction History"
                onSelect={() => go('/history')}
                className="flex cursor-pointer items-center gap-3 rounded-12 px-3 py-2 text-[14px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
              >
                <History size={16} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                <span>Prediction History</span>
              </Command.Item>
              <Command.Item
                value="Settings Environment"
                onSelect={() => go('/settings')}
                className="flex cursor-pointer items-center gap-3 rounded-12 px-3 py-2 text-[14px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
              >
                <Settings size={16} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                <span>Settings</span>
              </Command.Item>
              <Command.Item
                value="Toggle dark light theme"
                onSelect={() => {
                  onToggleTheme();
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-12 px-3 py-2 text-[14px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
              >
                {darkMode ? (
                  <Sun size={16} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                ) : (
                  <Moon size={16} strokeWidth={1.75} className="text-[var(--text-secondary)]" />
                )}
                <span>Switch to {darkMode ? 'Light' : 'Dark'} mode</span>
              </Command.Item>
            </Command.Group>

            <Command.Group heading="AI Projects" className="mt-2 px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {projects.map((proj) => {
                const catTheme = CATEGORY_THEME[proj.category];
                return (
                  <Command.Item
                    key={proj.slug}
                    value={`${proj.title} ${proj.category} ${proj.description}`}
                    onSelect={() => go(`/project/${proj.slug}`)}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-12 px-3 py-2 text-[14px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-elevated)]"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-8"
                        style={{ backgroundColor: catTheme.tintVar, color: catTheme.accentVar }}
                      >
                        <HubIcon name={proj.icon} size={15} />
                      </span>
                      <span>{proj.title}</span>
                    </div>
                    <span className="text-[12px] text-[var(--text-muted)]">{proj.category}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
