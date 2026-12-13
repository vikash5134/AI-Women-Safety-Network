/**
 * Theme context with dark/light mode + animated transitions.
 */
import { createContext, useContext } from 'react';

export type ThemeMode = 'dark' | 'light';

export interface Theme {
  mode: ThemeMode;
  bg: {
    primary: string;
    secondary: string;
    card: string;
    glass: string;
  };
  text: {
    primary: string;
    secondary: string;
    tertiary: string;
  };
  border: string;
}

export const darkTheme: Theme = {
  mode: 'dark',
  bg: {
    primary:   'rgb(10 10 20)',
    secondary: 'rgb(15 15 30)',
    card:      'rgba(255,255,255,0.05)',
    glass:     'rgba(255,255,255,0.08)',
  },
  text: {
    primary:   'rgb(255 255 255)',
    secondary: 'rgb(156 163 175)',
    tertiary:  'rgb(107 114 128)',
  },
  border: 'rgba(255,255,255,0.1)',
};

export const lightTheme: Theme = {
  mode: 'light',
  bg: {
    primary:   'rgb(255 255 255)',
    secondary: 'rgb(249 250 251)',
    card:      'rgb(255 255 255)',
    glass:     'rgba(255,255,255,0.9)',
  },
  text: {
    primary:   'rgb(17 24 39)',
    secondary: 'rgb(107 114 128)',
    tertiary:  'rgb(156 163 175)',
  },
  border: 'rgba(0,0,0,0.1)',
};

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
};
