import { motion } from 'framer-motion';
import { CheckCircle2, Moon, RefreshCw, Sun, XCircle } from 'lucide-react';
import type { ProjectSummary } from '../types/hub';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';

interface SettingsPageProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  backendOnline: boolean;
  onRetryHealth: () => void;
  projects: ProjectSummary[];
}

export function SettingsPage({
  darkMode,
  onToggleTheme,
  backendOnline,
  onRetryHealth,
  projects,
}: SettingsPageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-8"
    >
      <div>
        <h1 className="font-display text-[28px] font-bold text-[var(--text-primary)]">
          Workspace Settings
        </h1>
        <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
          Configure appearance and inspect backend service readiness.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Toggle between dark and light surface themes.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="secondary" onClick={onToggleTheme}>
              {darkMode ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}
              <span>Switch to {darkMode ? 'Light' : 'Dark'} mode</span>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>API Runtime Status</CardTitle>
            <CardDescription>Live connectivity to FastAPI and isolated inference runners.</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {backendOnline ? (
                <CheckCircle2 size={18} strokeWidth={1.75} className="text-[var(--color-success)]" />
              ) : (
                <XCircle size={18} strokeWidth={1.75} className="text-[var(--color-danger)]" />
              )}
              <span className="text-[14px] font-medium text-[var(--text-primary)]">
                {backendOnline ? 'All API endpoints reachable' : 'Backend unreachable'}
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={onRetryHealth}>
              <RefreshCw size={14} strokeWidth={1.75} />
              <span>Recheck</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registered Pipelines ({projects.length})</CardTitle>
          <CardDescription>Status reported dynamically by the backend registry API.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-[var(--border-subtle)]">
            {projects.map((p) => (
              <div key={p.slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-[14px] font-medium text-[var(--text-primary)]">{p.title}</p>
                  <p className="font-mono text-[12px] text-[var(--text-muted)]">{p.repo_path}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge category={p.category} />
                  <Badge variant={p.status === 'ready' ? 'ready' : 'warning'} dot>
                    {p.status_label}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
