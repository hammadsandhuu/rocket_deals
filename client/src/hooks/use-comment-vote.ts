import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

interface UseCommentVoteProps {
  commentId: number;
  postId: number;
  initialUserVote: number | null | undefined;
  initialVoteScore: number | undefined;
  voteAggregatedAt: string | undefined;
  userVoteUpdatedAt: string | null | undefined;
}

export function useCommentVote({
  commentId,
  postId,
  initialUserVote,
  initialVoteScore,
  voteAggregatedAt,
  userVoteUpdatedAt,
}: UseCommentVoteProps) {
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

  // Use local state instead of context
  const [voteScore, setVoteScore] = useState(effectiveInitialVoteScore);
  const [userVote, setUserVote] = useState<number | null>(safeInitialUserVote);

  // Initialize state when props change
  useEffect(() => {
    setVoteScore(effectiveInitialVoteScore);
    setUserVote(safeInitialUserVote);
  }, [effectiveInitialVoteScore, safeInitialUserVote]);

  const voteMutation = useMutation({
    mutationFn: async ({ value }: { value: number }) => {
      const voteResponse = await apiRequest(
        'POST',
        `/api/comments/${commentId}/votes`,
        { value },
      );
      return voteResponse;
    },
    onMutate: async ({ value }: { value: number }) => {
      await queryClient.cancelQueries({
        queryKey: [`/api/posts/${postId}/comments`],
      });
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

      // Update local state
      setUserVote(newUserVote);
      setVoteScore(newVoteScore);

      return { previousUserVote, previousVoteScore };
    },
    onSuccess: async (res) => {
      const body = await res.json();
      setUserVote(body.vote.value);
    },
    onError: (_error: any, _variables, context: any) => {
      if (context) {
        setUserVote(context.previousUserVote);
        setVoteScore(context.previousVoteScore);
      }
    },
  });

  const vote = (value: number) => voteMutation.mutate({ value });

  return { voteScore, userVote, vote, isVoting: voteMutation.isPending };
}
