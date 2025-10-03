import { PostsStateProvider } from '@/hooks/use-posts-state.tsx';
import { apiRequest } from '@/lib/queryClient';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useBookmark } from '../use-bookmark.ts';

// Mock the apiRequest function.
vi.mock('@/lib/queryClient', () => ({
  apiRequest: vi.fn(),
}));

describe('useBookmark hook', () => {
  let queryClient: QueryClient;

  // Create a wrapper to provide both PostsStateProvider and QueryClientProvider.
  const createWrapper = () => {
    queryClient = new QueryClient();
    return ({ children }: { children: React.ReactNode }) => (
      <PostsStateProvider>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </PostsStateProvider>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('should return initial state', () => {
    const { result } = renderHook(
      () => useBookmark({ postId: 1, initialIsBookmarked: false }),
      { wrapper: createWrapper() },
    );
    expect(result.current.isBookmarked).toBe(false);
    expect(typeof result.current.bookmark).toBe('function');
    expect(result.current.isBookmarking).toBe(false);
  });

  test('should update isBookmarked on successful mutation', async () => {
    // Simulate a successful API response.
    (apiRequest as any).mockResolvedValueOnce({
      json: async () => ({ bookmarked: true }),
    });

    const { result } = renderHook(
      () => useBookmark({ postId: 1, initialIsBookmarked: false }),
      { wrapper: createWrapper() },
    );

    // Trigger the bookmark mutation.
    act(() => {
      result.current.bookmark();
    });

    // Wait for the mutation to complete.
    await waitFor(() => {
      expect(result.current.isBookmarked).toBe(true);
      expect(result.current.isBookmarking).toBe(false);
    });
  });

  test('should handle error on mutation failure', async () => {
    // Simulate an API error.
    const errorMessage = 'Network Error';
    (apiRequest as any).mockRejectedValueOnce(new Error(errorMessage));

    // Spy on console.error.
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    const { result } = renderHook(
      () => useBookmark({ postId: 1, initialIsBookmarked: false }),
      { wrapper: createWrapper() },
    );

    // Trigger the bookmark mutation.
    act(() => {
      result.current.bookmark();
    });

    // Wait for error handling.
    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Bookmark mutation failed',
        expect.any(Error),
      );
      // The bookmark state should remain unchanged.
      expect(result.current.isBookmarked).toBe(false);
    });

    consoleErrorSpy.mockRestore();
  });
});
