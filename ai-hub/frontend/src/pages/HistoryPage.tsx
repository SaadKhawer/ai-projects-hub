import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { clearProjectHistory, loadProjectHistory } from '../lib/api';
import type { HistoryItem, ProjectSummary } from '../types/hub';
import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { HubIcon } from '../components/HubIcon';

interface HistoryPageProps {
  projects: ProjectSummary[];
}

export function HistoryPage({ projects }: HistoryPageProps) {
  const [, setTick] = useState(0);

  const entries: Array<{ project: ProjectSummary; items: HistoryItem[] }> = projects
    .map((project) => ({
      project,
      items: loadProjectHistory(project.slug),
    }))
    .filter((entry) => entry.items.length > 0);

  const handleClearAll = () => {
    for (const proj of projects) {
      clearProjectHistory(proj.slug);
    }
    setTick((t) => t + 1);
    toast.success('Prediction history cleared');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] font-bold text-[var(--text-primary)]">
            Prediction History
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Recent runs stored locally in your browser across all workspaces.
          </p>
        </div>

        {entries.length > 0 && (
          <Button variant="outline" size="sm" onClick={handleClearAll}>
            <Trash2 size={14} strokeWidth={1.75} />
            <span>Clear all</span>
          </Button>
        )}
      </div>

      {entries.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-12 bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            <Clock size={22} strokeWidth={1.75} />
          </div>
          <h2 className="font-display text-[18px] font-semibold text-[var(--text-primary)]">
            No prediction runs yet
          </h2>
          <p className="mt-1 max-w-sm text-[14px] text-[var(--text-secondary)]">
            Open any model or agent workspace and run a sample input to see your history here.
          </p>
          <Link to="/" className="mt-5">
            <Button size="sm">Browse projects</Button>
          </Link>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {entries.map(({ project, items }) => (
            <Card key={project.slug}>
              <CardContent className="p-6">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <HubIcon name={project.icon} size={18} className="text-[var(--text-secondary)]" />
                    <span className="font-display text-[16px] font-semibold text-[var(--text-primary)]">
                      {project.title}
                    </span>
                    <Badge category={project.category} />
                  </div>
                  <Link
                    to={`/project/${project.slug}`}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--brand-solid)] hover:underline"
                  >
                    <span>Open</span>
                    <ArrowRight size={14} strokeWidth={1.75} />
                  </Link>
                </div>

                <div className="divide-y divide-[var(--border-subtle)]">
                  {items.map((item) => (
                    <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[14px] font-medium text-[var(--text-primary)] tabular-nums">
                          {item.resultSummary}
                        </p>
                        <p className="truncate text-[13px] text-[var(--text-secondary)]">{item.inputSummary}</p>
                      </div>
                      <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </motion.div>
  );
}
