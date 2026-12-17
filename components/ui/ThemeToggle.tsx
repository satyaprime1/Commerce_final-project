/**
 * @file components/ui/ThemeToggle.tsx
 *
 * Light/dark mode toggle. Persists to localStorage as `hexo-elite-theme`.
 * Default theme is light.
 *
 * @module Components
 */

'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

const STORAGE_KEY = 'hexo-elite-theme';

function readTheme(): 'dark' | 'light' {
  if (typeof document === 'undefined') {
    return 'light';
  }
  const current = document.documentElement.getAttribute('data-theme');
  return current === 'dark' ? 'dark' : 'light';
}

function applyTheme(next: 'dark' | 'light'): void {
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Theme still applies for this session if storage is unavailable.
  }
}

/**
 * Clean icon button that toggles `data-theme` on `<html>`.
 */
export function ThemeToggle(): JSX.Element {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');

  useEffect(() => {
    const stored = (() => {
      try {
        return localStorage.getItem(STORAGE_KEY);
      } catch {
        return null;
      }
    })();
    const initial: 'dark' | 'light' = stored === 'dark' ? 'dark' : 'light';
    applyTheme(initial);
    setTheme(initial);
  }, []);

  function handleToggle(): void {
    const next = readTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
  }

  const isDark = theme === 'dark';
  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--r-md)] border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-2)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-0)]"
    >
      {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
}

export default ThemeToggle;
