import { usePostsState } from '@/hooks/use-posts-state.tsx';
import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQueryClient } from '@tanstack/react-query';

interface UseBookmarkProps {
  postId: number;
  initialIsBookmarked: boolean;
}

export function useBookmark({ postId, initialIsBookmarked }: UseBookmarkProps) {
  const { postsState, updatePostState } = usePostsState();
  // If no state is set yet, fall back to the initial value.
  const isBookmarked =
    postsState[postId]?.bookmarked !== undefined
      ? postsState[postId].bookmarked
      : initialIsBookmarked;

  const queryClient = useQueryClient();

  const bookmarkMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('POST', '/api/bookmarks', { postId });
    },
    onSuccess: async (response) => {
      const body = await response.json();
      updatePostState(postId, { bookmarked: body.bookmarked });
      queryClient.invalidateQueries({ queryKey: ['/api/bookmarks'] });
    },
    onError: (error) => {
      console.error('Bookmark mutation failed', error);
    },
  });

  const bookmark = () => bookmarkMutation.mutate();

  return { isBookmarked, bookmark, isBookmarking: bookmarkMutation.isPending };
}
