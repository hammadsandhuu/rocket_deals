import { useQuery } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import React from 'react';

import { AuthProvider, useAuth } from '../use-auth';

// Partially mock @tanstack/react-query, overriding only useQuery
vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query');
  return {
    ...actual,
    useQuery: vi.fn(),
  };
});

// A fake user to use in tests
const fakeUser = {
  id: 1,
  email: 'test@example.com',
  givenName: 'Test',
  familyName: 'User',
  createdAt: new Date('2020-01-01'),
  username: 'testuser',
  usernameChangeDate: new Date('2020-01-02'),
  profilePhotoUrl: 'http://example.com/photo.jpg',
  isSuperUser: false,
  isModerator: false,
  isOwner: false,
};

// Test component that uses the useAuth hook
function TestComponent() {
  const { user, isLoading, error } = useAuth();

  if (isLoading) return <p>Loading...</p>;
  if (error) return <p>Error</p>;
  if (user) return <p>User: {user.email}</p>;
  return <p>No user</p>;
}

describe('AuthContext', () => {
  // Reset mocks between tests
  beforeEach(() => {
    (useQuery as any).mockReset();
  });

  it('should throw an error when useAuth is used outside AuthProvider', () => {
    // Suppress error logging in the test output
    const originalConsoleError = console.error;
    console.error = vi.fn();

    expect(() => render(<TestComponent />)).toThrow(
      'useAuth must be used within an AuthProvider',
    );

    console.error = originalConsoleError;
  });

  it('should provide context values with a user', () => {
    // Mock useQuery to simulate a successful user fetch
    (useQuery as any).mockReturnValue({
      data: fakeUser,
      error: null,
      isLoading: false,
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    );
    expect(screen.getByText(`User: ${fakeUser.email}`)).toBeDefined();
  });

  it('should show loading state when data is loading', () => {
    // Mock useQuery to simulate loading state
    (useQuery as any).mockReturnValue({
      data: null,
      error: null,
      isLoading: true,
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    );
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('should show error state when there is an error', () => {
    // Mock useQuery to simulate an error state
    (useQuery as any).mockReturnValue({
      data: null,
      error: new Error('Test error'),
      isLoading: false,
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>,
    );
    expect(screen.getByText('Error')).toBeDefined();
  });
});
