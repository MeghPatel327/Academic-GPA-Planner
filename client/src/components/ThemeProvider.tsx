import React, { createContext, useContext, useEffect } from 'react';

type ThemeMode = 'Dark' | 'Light' | 'System';

interface ThemeContextValue {
  mode: ThemeMode;
}

const ThemeContext = createContext<ThemeContextValue>({ mode: 'Dark' });

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({
  mode = 'Dark',
  children,
}: {
  mode?: ThemeMode;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const root = document.documentElement;
    const apply = (isDark: boolean) => {
      if (isDark) root.classList.add('dark');
      else root.classList.remove('dark');
    };

    if (mode === 'System') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      apply(mq.matches);
      const handler = (e: MediaQueryListEvent) => apply(e.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }

    apply(mode === 'Dark');
  }, [mode]);

  return <ThemeContext.Provider value={{ mode }}>{children}</ThemeContext.Provider>;
}
