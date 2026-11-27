/**
 * Theme Provider Component
 * Handles dark/light theme switching with localStorage persistence
 */

import React, { createContext, useContext, useEffect } from 'react';

interface ThemeProviderProps {
  theme: 'dark' | 'light';
  onThemeChange: (theme: 'dark' | 'light') => void;
  children: React.ReactNode;
}

const ThemeContext = createContext<{
  theme: 'dark' | 'light';
  toggleTheme: () => void;
} | null>(null);

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  theme,
  onThemeChange,
  children,
}) => {
  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    onThemeChange(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  useEffect(() => {
    document.documentElement.className = theme;
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};