import { useAuth } from '@/hooks/use-auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Theme } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useState } from 'react';

interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: Theme;
}

type ThemeProviderState = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeProviderContext = createContext<ThemeProviderState | null>(null);

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  ...props
}: ThemeProviderProps) {
  const { user } = useAuth();
  // Always default to 'system' if no theme is provided
  const [theme, setTheme] = useState<Theme>(defaultTheme || 'system');

  // Fetch user preferences if logged in
  const { data: preferences } = useQuery({
    queryKey: ['/api/user/preferences'],
    queryFn: async () => {
      if (!user) return null;
      const response = await apiRequest('GET', '/api/user/preferences');
      return response.json();
    },
    enabled: !!user,
  });

  // Update theme when preferences change
  useEffect(() => {
    if (preferences?.theme) {
      setTheme(preferences.theme);
      localStorage.setItem('theme', preferences.theme);
    }
  }, [preferences?.theme]);

  // Apply theme to document
  useEffect(() => {
    const root = window.document.documentElement;

    // Remove all theme classes
    root.classList.remove(
      'light',
      'dark',
      'latte',
      'frappe',
      'macchiato',
      'mocha',
      'rose-pine',
      'rose-pine-moon',
      'rose-pine-dawn',
      'solarized-dark',
    );

    // Apply the selected theme
    if (theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
        .matches
        ? 'dark'
        : 'light';
      root.classList.add(systemTheme);
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  const value = {
    theme,
    setTheme: async (newTheme: Theme) => {
      setTheme(newTheme);
      // Store the theme preference in localStorage for persistence
      localStorage.setItem('theme', newTheme);

      // If user is logged in, update preferences in the backend
      if (user) {
        try {
          const response = await apiRequest('PATCH', '/api/user/preferences', {
            theme: newTheme,
          });
          const updatedPreferences = await response.json();

          // Update React Query cache with new preferences
          queryClient.setQueryData(
            ['/api/user/preferences'],
            updatedPreferences,
          );
        } catch (error) {
          console.error('Failed to update theme:', error);
        }
      }
    },
  };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);

  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
};
