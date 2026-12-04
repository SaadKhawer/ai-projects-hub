import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import type { ProjectMeta } from '../types/hub';

interface AboutModelPanelProps {
  project: ProjectMeta;
}

export function AboutModelPanel({ project }: AboutModelPanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-16 border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-6 py-4 text-left"
      >
        <div>
          <h2 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
            Model architecture & specification
          </h2>
          <p className="text-[13px] text-[var(--text-muted)]">
            Inspect pipeline details and original repository source
          </p>
        </div>
        <ChevronDown
          size={18}
          strokeWidth={1.75}
          className={`text-[var(--text-secondary)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="border-t border-[var(--border-subtle)] px-6 py-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            {project.about.architecture && (
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Architecture</dt>
                <dd className="mt-1 text-[14px] text-[var(--text-primary)]">{project.about.architecture}</dd>
              </div>
            )}
            {project.about.input_spec && (
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Inputs</dt>
                <dd className="mt-1 text-[14px] text-[var(--text-primary)]">{project.about.input_spec}</dd>
              </div>
            )}
            {project.about.output_spec && (
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Output</dt>
                <dd className="mt-1 text-[14px] text-[var(--text-primary)]">{project.about.output_spec}</dd>
              </div>
            )}
            {project.about.artifacts && (
              <div>
                <dt className="text-[12px] font-medium uppercase tracking-wider text-[var(--text-muted)]">Artifacts</dt>
                <dd className="mt-1 font-mono text-[12px] text-[var(--text-secondary)]">{project.about.artifacts}</dd>
              </div>
            )}
          </dl>

          <div className="mt-4 pt-4 border-t border-[var(--border-subtle)]">
            <a
              href={project.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--brand-solid)] hover:underline"
            >
              <span>View original repository on GitHub</span>
              <ExternalLink size={14} strokeWidth={1.75} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
