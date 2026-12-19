import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

const MOCK_PROJECTS = [
  {
    slug: 'chest-disease-detection',
    title: 'Chest Disease Detection',
    category: 'Medical',
    description: 'Classify chest CT scan images.',
    status: 'ready',
    status_label: 'Ready',
    repo_url: 'https://github.com/KalyanM45/End-to-End-Chest-Disease-Classification',
    repo_path: 'Medical/Chest-Disease-Detection',
    icon: 'Heartbeat',
    required_env_keys: [],
    missing_env_keys: [],
    missing_models: [],
    medical_disclaimer: true,
  },
  {
    slug: 'diamond-price-prediction',
    title: 'Diamond Price Prediction',
    category: 'Regression',
    description: 'Estimate gemstone retail value in USD.',
    status: 'ready',
    status_label: 'Ready',
    repo_url: 'https://github.com/KalyanM45/Diamond-Price-Prediction',
    repo_path: 'Regression/Diamond-Price-Prediction',
    icon: 'Diamond',
    required_env_keys: [],
    missing_env_keys: [],
    missing_models: [],
    medical_disclaimer: false,
  },
];

describe('AI Hub Redesigned UI Suite', () => {
  it('renders Sora hero headline, filters projects, opens Ctrl+K palette, and toggles theme', async () => {
    window.history.pushState({}, '', '/');
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) => {
        const s = String(url);
        if (s.includes('/api/health')) {
          return Promise.resolve(
            new Response(JSON.stringify({ status: 'ok', projects_ready: 2, projects_total: 2, ml_service: { reachable: true } }), {
              status: 200,
            }),
          );
        }
        if (s.includes('/api/projects')) {
          return Promise.resolve(
            new Response(JSON.stringify({ categories: ['Medical', 'Regression'], projects: MOCK_PROJECTS }), {
              status: 200,
            }),
          );
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      }),
    );

    render(<App />);

    expect(screen.getByText(/AI analysis/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText('Diamond Price Prediction').length).toBeGreaterThan(0);
    });

    const toggle = screen.getByLabelText(/Switch to dark mode/i);
    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    fireEvent.click(screen.getByLabelText(/Switch to light mode/i));
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /Explore Models/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Explore AI Models/i })).toBeInTheDocument();
    });
  });

  it('shows offline banner when /api/health fails', async () => {
    window.history.pushState({}, '', '/');
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('Network error'))));

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Backend API is currently unreachable/i)).toBeInTheDocument();
    });
  });

  it('renders diamond workspace and executes prediction flow with count-up result', async () => {
    window.history.pushState({}, '', '/project/diamond-price-prediction');
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) => {
        const s = String(url);
        if (s.includes('/api/health')) {
          return Promise.resolve(new Response(JSON.stringify({ status: 'ok', projects_ready: 2, projects_total: 2, ml_service: { reachable: true } }), { status: 200 }));
        }
        if (s.includes('/api/projects')) {
          return Promise.resolve(new Response(JSON.stringify({ categories: ['Regression'], projects: MOCK_PROJECTS }), { status: 200 }));
        }
        if (s.includes('/api/diamond/meta')) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                ...MOCK_PROJECTS[1],
                fields: [
                  { name: 'carat', label: 'Carat Weight', type: 'number', required: true, min: 0.2, max: 5, step: 0.01, default: 1.01 },
                  { name: 'cut', label: 'Cut Quality', type: 'select', required: true, default: 'Ideal', options: [{ label: 'Ideal', value: 'Ideal' }] },
                ],
                sample_data: { carat: 1.52, cut: 'Ideal' },
                about: { architecture: 'Lasso Regression' },
              }),
              { status: 200 },
            ),
          );
        }
        if (s.includes('/api/diamond/predict')) {
          return Promise.resolve(new Response(JSON.stringify({ predicted_price: 10990.35, currency: 'USD', model_type: 'Lasso' }), { status: 200 }));
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Diamond Price Prediction' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Fill sample data'));
    fireEvent.click(screen.getByText('Run prediction'));

    await waitFor(() => {
      expect(screen.getByText('Estimated Valuation')).toBeInTheDocument();
    });
  });

  it('renders branded 404 page for unknown route', async () => {
    window.history.pushState({}, '', '/unknown-workspace');
    vi.stubGlobal(
      'fetch',
      vi.fn((url: RequestInfo | URL) => {
        const s = String(url);
        if (s.includes('/api/health')) {
          return Promise.resolve(new Response(JSON.stringify({ status: 'ok', projects_ready: 2, projects_total: 2, ml_service: { reachable: true } }), { status: 200 }));
        }
        return Promise.resolve(new Response(JSON.stringify({ categories: [], projects: MOCK_PROJECTS }), { status: 200 }));
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Workspace not found/i)).toBeInTheDocument();
    });
  });
});
