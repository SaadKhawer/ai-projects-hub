import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Toaster } from 'sonner';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ShellLayout } from './components/ShellLayout';
import { fetchHealth, fetchProjects } from './lib/api';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ProjectPage } from './pages/ProjectPage';
import { SettingsPage } from './pages/SettingsPage';
import type { ProjectSummary } from './types/hub';

export function AppContent() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(true);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('ai_hub_theme');
      return saved ? saved === 'dark' : false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('ai_hub_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    try {
      const [health, list] = await Promise.all([fetchHealth(), fetchProjects()]);
      setBackendOnline(health.status === 'ok');
      setProjects(list.projects);
    } catch {
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const toggleTheme = useCallback(() => setDarkMode((prev) => !prev), []);

  return (
    <>
      <Toaster
        position="bottom-right"
        theme={darkMode ? 'dark' : 'light'}
        toastOptions={{
          style: {
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-strong)',
            color: 'var(--text-primary)',
            borderRadius: '12px',
          },
        }}
      />
      <ShellLayout
        projects={projects}
        backendOnline={backendOnline}
        onRetryHealth={() => void loadWorkspace()}
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
      >
        <Routes>
          <Route path="/" element={<HomePage projects={projects} loading={loading} />} />
          <Route path="/project/:slug" element={<ProjectPage />} />
          <Route path="/history" element={<HistoryPage projects={projects} />} />
          <Route
            path="/settings"
            element={
              <SettingsPage
                darkMode={darkMode}
                onToggleTheme={toggleTheme}
                backendOnline={backendOnline}
                onRetryHealth={() => void loadWorkspace()}
                projects={projects}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ShellLayout>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </ErrorBoundary>
    </MotionConfig>
  );
}
