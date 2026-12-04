import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ProjectCategory } from '../types/hub';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface CategoryTheme {
  accentVar: string;
  tintVar: string;
  hex: string;
  label: string;
}

export const CATEGORY_THEME: Record<ProjectCategory, CategoryTheme> = {
  Medical: {
    accentVar: 'var(--accent-medical)',
    tintVar: 'var(--accent-medical-tint)',
    hex: '#2DD4BF',
    label: 'MEDICAL',
  },
  Regression: {
    accentVar: 'var(--accent-regression)',
    tintVar: 'var(--accent-regression-tint)',
    hex: '#F59E0B',
    label: 'REGRESSION',
  },
  'Generative AI': {
    accentVar: 'var(--accent-genai)',
    tintVar: 'var(--accent-genai-tint)',
    hex: '#A78BFA',
    label: 'GENERATIVE AI',
  },
  'Agentic AI': {
    accentVar: 'var(--accent-agentic)',
    tintVar: 'var(--accent-agentic-tint)',
    hex: '#38BDF8',
    label: 'AGENTIC AI',
  },
};

const LAST_USED_KEY = 'ai_hub_last_used';

export function recordLastUsedProject(title: string, slug: string): void {
  try {
    localStorage.setItem(LAST_USED_KEY, JSON.stringify({ title, slug, at: new Date().toISOString() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function getLastUsedProject(): { title: string; slug: string; at: string } | null {
  try {
    const raw = localStorage.getItem(LAST_USED_KEY);
    return raw ? (JSON.parse(raw) as { title: string; slug: string; at: string }) : null;
  } catch {
    return null;
  }
}
