import { useQuery } from '@tanstack/react-query';
import { createContext, ReactNode, useContext } from 'react';

import { getQueryFn } from '../lib/queryClient';

export type User = {
  id: number;
  email: string;
  givenName: string;
  familyName: string;
  createdAt: Date;
  username: string | undefined;
  usernameChangeDate: Date | undefined;
  profilePhotoUrl: string | undefined;
  isSuperUser: boolean;
  isModerator: boolean;
  isStaff: boolean;
  isOwner: boolean;
};

type AuthContextType = {
  user: User | null;
  isLoading: boolean;
  error: Error | null;
};

export const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    data: user,
    error,
    isLoading,
  } = useQuery<User | null, Error>({
    queryKey: ['/api/user'],
    queryFn: getQueryFn({ on401: 'returnNull' }),
  });

  return (
    <AuthContext.Provider
      value={{
        user: user ?? null,
        isLoading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
