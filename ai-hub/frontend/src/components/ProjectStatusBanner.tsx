import { AlertCircle, KeyRound, ShieldAlert } from 'lucide-react';
import type { ProjectMeta } from '../types/hub';

interface ProjectStatusBannerProps {
  project: ProjectMeta;
}

export function ProjectStatusBanner({ project }: ProjectStatusBannerProps) {
  const showSetup = project.status === 'missing_model' || project.status === 'missing_api_key';
  if (!project.medical_disclaimer && !showSetup) return null;

  return (
    <div className="flex flex-col gap-3">
      {project.medical_disclaimer && (
        <div
          role="note"
          className="flex items-center gap-3 rounded-12 border border-amber-500/20 bg-amber-500/[0.06] px-4 py-2.5 text-[13px] text-[var(--text-secondary)]"
        >
          <ShieldAlert size={16} strokeWidth={1.75} className="shrink-0 text-[var(--color-warning)]" />
          <span>
            <strong className="font-medium text-[var(--text-primary)]">Educational use only:</strong>{' '}
            For educational purposes only, not a medical diagnosis.
          </span>
        </div>
      )}

      {project.status === 'missing_model' && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-12 border border-amber-500/25 bg-amber-500/[0.06] p-4"
        >
          <AlertCircle size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[var(--color-warning)]" />
          <div className="flex flex-col gap-1 text-[13px]">
            <p className="font-medium text-[var(--text-primary)]">Model artifact missing on disk</p>
            <p className="text-[var(--text-secondary)]">{project.status_reason}</p>
            {project.setup_instructions && (
              <p className="text-[var(--text-muted)]">{project.setup_instructions}</p>
            )}
          </div>
        </div>
      )}

      {project.status === 'missing_api_key' && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-12 border border-amber-500/25 bg-amber-500/[0.06] p-4"
        >
          <KeyRound size={18} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[var(--color-warning)]" />
          <div className="flex flex-col gap-1 text-[13px]">
            <p className="font-medium text-[var(--text-primary)]">API key required</p>
            <p className="text-[var(--text-secondary)]">{project.status_reason}</p>
          </div>
        </div>
      )}
    </div>
  );
}
