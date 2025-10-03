import { usePostsState } from '@/hooks/use-posts-state.tsx';
import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

interface UseVoteProps {
  postId: number;
  initialUserVote: number | null | undefined;
  initialVoteScore: number | undefined;
  voteAggregatedAt: string | undefined;
  userVoteUpdatedAt: string | null | undefined;
}

export function useVote({
  postId,
  initialUserVote,
  initialVoteScore,
  voteAggregatedAt,
  userVoteUpdatedAt,
}: UseVoteProps) {
  const safeInitialUserVote = initialUserVote ?? null;
  const safeInitialVoteScore = initialVoteScore ?? 0;
  const safeVoteAggregatedAt = voteAggregatedAt ?? new Date(0).toISOString();
  const safeUserVoteUpdatedAt = userVoteUpdatedAt ?? null;

  const effectiveInitialVoteScore =
    safeInitialUserVote !== null &&
    safeUserVoteUpdatedAt &&
    new Date(safeUserVoteUpdatedAt) > new Date(safeVoteAggregatedAt)
      ? safeInitialVoteScore + safeInitialUserVote
      : safeInitialVoteScore;

  const queryClient = useQueryClient();
  const { postsState, updatePostState } = usePostsState();

  // Initialize context state for this post (if not already set)
  useEffect(() => {
    // Only initialize if there is no state for this post already.
    if (postsState[postId] === undefined) {
      updatePostState(postId, {
        voteScore: effectiveInitialVoteScore,
        userVote: safeInitialUserVote,
      });
    }
  }, [postId, effectiveInitialVoteScore, safeInitialUserVote, postsState]);

  const postState = postsState[postId] || {};
  const voteScore =
    postState.voteScore !== undefined
      ? postState.voteScore
      : effectiveInitialVoteScore;
  const userVote =
    postState.userVote !== undefined ? postState.userVote : safeInitialUserVote;

  const voteMutation = useMutation({
    mutationFn: async ({ value }: { value: number }) => {
      const voteResponse = await apiRequest(
        'POST',
        `/api/posts/${postId}/votes`,
        { value },
      );
      return voteResponse;
    },
    onMutate: async ({ value }: { value: number }) => {
      await queryClient.cancelQueries({ queryKey: ['posts', postId] });
      const previousUserVote = userVote;
      const previousVoteScore = voteScore;
      let newUserVote: number | null;
      let newVoteScore: number;

      if (previousUserVote === value) {
        // Remove the vote if clicking the same vote.
        newUserVote = null;
        newVoteScore = voteScore - value;
      } else {
        newUserVote = value;
        newVoteScore = voteScore + value - (previousUserVote || 0);
      }
      // Update the shared state
      updatePostState(postId, {
        userVote: newUserVote,
        voteScore: newVoteScore,
      });
      return { previousUserVote, previousVoteScore };
    },
    onSuccess: async (res) => {
      const body = await res.json();
      updatePostState(postId, { userVote: body.vote.value });
    },
    onError: (_error: any, _variables, context: any) => {
      if (context) {
        updatePostState(postId, {
          userVote: context.previousUserVote,
          voteScore: context.previousVoteScore,
        });
      }
    },
  });

  const vote = (value: number) => voteMutation.mutate({ value });

  return { voteScore, userVote, vote, isVoting: voteMutation.isPending };
}
