import { useAuth } from '@/hooks/use-auth';
import { apiRequest, queryClient } from '@/lib/queryClient';
import React, { createContext, useContext, useEffect, useState } from 'react';

export type Layout = 'grid' | 'list';

interface LayoutContextType {
  layout: Layout;
  setLayout: (newLayout: Layout) => void;
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'preferredLayout';
const DEFAULT_LAYOUT: Layout = 'grid';

export const LayoutProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [layout, setLayoutState] = useState<Layout>(DEFAULT_LAYOUT);

  // Get initial layout preference from localStorage
  useEffect(() => {
    const storedLayout = localStorage.getItem(LOCAL_STORAGE_KEY) as Layout;

    if (storedLayout === 'grid' || storedLayout === 'list') {
      setLayoutState(storedLayout);
    } else {
      localStorage.setItem(LOCAL_STORAGE_KEY, DEFAULT_LAYOUT);
    }
  }, []);

  // Function to update layout locally and in backend (if logged in)
  const setLayout = async (newLayout: Layout) => {
    setLayoutState(newLayout);
    localStorage.setItem(LOCAL_STORAGE_KEY, newLayout);

    if (user) {
      try {
        const response = await apiRequest('PATCH', '/api/user/preferences', {
          layout: newLayout,
        });
        const updatedPreferences = await response.json();

        // Use returned preferences instead of making an extra request
        if (
          updatedPreferences.layout === 'grid' ||
          updatedPreferences.layout === 'list'
        ) {
          setLayoutState(updatedPreferences.layout);
          localStorage.setItem(LOCAL_STORAGE_KEY, updatedPreferences.layout);
        }

        // Update React Query cache with new preferences
        queryClient.setQueryData(['/api/user/preferences'], updatedPreferences);
      } catch (error) {
        console.error('Failed to update layout:', error);
      }
    }
  };

  return (
    <LayoutContext.Provider value={{ layout, setLayout }}>
      {children}
    </LayoutContext.Provider>
  );
};

export const useLayout = () => {
  const context = useContext(LayoutContext);
  if (!context) {
    throw new Error('useLayout must be used within a LayoutProvider');
  }
  return context;
};
