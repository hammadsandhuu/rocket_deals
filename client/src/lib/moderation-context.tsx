import React, { createContext, ReactNode, useContext, useState } from 'react';

interface ModerationContextType {
  selectedStatus: string;
  setSelectedStatus: (status: string) => void;
}

const ModerationContext = createContext<ModerationContextType | undefined>(
  undefined,
);

export function ModerationProvider({ children }: { children: ReactNode }) {
  const [selectedStatus, setSelectedStatus] = useState<string>('staff-review');

  return (
    <ModerationContext.Provider value={{ selectedStatus, setSelectedStatus }}>
      {children}
    </ModerationContext.Provider>
  );
}

export function useModerationContext() {
  const context = useContext(ModerationContext);
  if (context === undefined) {
    throw new Error(
      'useModerationContext must be used within a ModerationProvider',
    );
  }
  return context;
}
