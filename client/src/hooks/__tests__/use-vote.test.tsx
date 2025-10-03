import { PostsStateProvider } from '@/hooks/use-posts-state.tsx';
import { apiRequest } from '@/lib/queryClient';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useVote } from '../use-vote';

// Mock the apiRequest function.
vi.mock('@/lib/queryClient', () => ({
  apiRequest: vi.fn(),
}));

const createWrapper = () => {
  const queryClient = new QueryClient();
  return ({ children }: { children: React.ReactNode }) => (
    <PostsStateProvider>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </PostsStateProvider>
  );
};

describe('useVote hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('returns aggregated vote score when userVoteUpdatedAt is not newer than voteAggregatedAt', () => {
    const props = {
      postId: 1,
      initialUserVote: 1,
      initialVoteScore: 10,
      voteAggregatedAt: new Date('2023-04-01T12:00:00Z').toISOString(),
      userVoteUpdatedAt: new Date('2023-04-01T11:00:00Z').toISOString(), // older
    };

    const { result } = renderHook(() => useVote(props), {
      wrapper: createWrapper(),
    });
    // Effective voteScore should be just aggregated votes (10)
    expect(result.current.voteScore).toBe(10);
    expect(result.current.userVote).toBe(1);
  });

  test('returns aggregated vote score plus userVote when userVoteUpdatedAt is newer than voteAggregatedAt', () => {
    const props = {
      postId: 1,
      initialUserVote: 1,
      initialVoteScore: 10,
      voteAggregatedAt: new Date('2023-04-01T12:00:00Z').toISOString(),
      userVoteUpdatedAt: new Date('2023-04-01T13:00:00Z').toISOString(), // newer
    };

    const { result } = renderHook(() => useVote(props), {
      wrapper: createWrapper(),
    });
    // Effective voteScore should be aggregated votes + user vote: 10 + 1 = 11.
    expect(result.current.voteScore).toBe(11);
    expect(result.current.userVote).toBe(1);
  });

  test('optimistically updates vote score on vote removal (clicking the same vote)', async () => {
    // Assume userVoteUpdatedAt is newer so that effective initial score is 11.
    const props = {
      postId: 1,
      initialUserVote: 1,
      initialVoteScore: 10,
      voteAggregatedAt: new Date('2023-04-01T12:00:00Z').toISOString(),
      userVoteUpdatedAt: new Date('2023-04-01T13:00:00Z').toISOString(),
    };

    (apiRequest as any).mockResolvedValueOnce({
      json: async () => ({ vote: { value: 0 } }),
    });

    const { result } = renderHook(() => useVote(props), {
      wrapper: createWrapper(),
    });
    expect(result.current.voteScore).toBe(11);

    act(() => {
      result.current.vote(1);
    });

    await waitFor(() => {
      // Optimistically, clicking the same vote removes it.
      expect(result.current.userVote).toBe(0);
      // voteScore becomes 11 - 1 = 10.
      expect(result.current.voteScore).toBe(10);
    });
  });

  test('optimistically updates vote score when voting new (from no vote)', async () => {
    // No initial vote: effective score is 10.
    const props = {
      postId: 1,
      initialUserVote: null,
      initialVoteScore: 10,
      voteAggregatedAt: new Date('2023-04-01T12:00:00Z').toISOString(),
      userVoteUpdatedAt: null,
    };

    (apiRequest as any).mockResolvedValueOnce({
      json: async () => ({ vote: { value: 1 } }),
    });

    const { result } = renderHook(() => useVote(props), {
      wrapper: createWrapper(),
    });
    expect(result.current.voteScore).toBe(10);

    act(() => {
      result.current.vote(1);
    });

    await waitFor(() => {
      expect(result.current.userVote).toBe(1);
      // voteScore becomes 10 + 1 = 11.
      expect(result.current.voteScore).toBe(11);
    });
  });

  test('rolls back on error', async () => {
    const props = {
      postId: 1,
      initialUserVote: 1,
      initialVoteScore: 10,
      voteAggregatedAt: new Date('2023-04-01T12:00:00Z').toISOString(),
      userVoteUpdatedAt: new Date('2023-04-01T13:00:00Z').toISOString(),
    };

    const errorMessage = 'Network Error';
    (apiRequest as any).mockRejectedValueOnce(new Error(errorMessage));

    const { result } = renderHook(() => useVote(props), {
      wrapper: createWrapper(),
    });
    act(() => {
      result.current.vote(1);
    });

    await waitFor(() => {
      // Expect the rollback to occur.
      expect(result.current.userVote).toBe(1);
      expect(result.current.voteScore).toBe(11);
    });
  });
});
