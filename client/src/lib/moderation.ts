import { Post } from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

export interface ModeratedPosts {
  posts: Post[];
  total: number;
  page: number;
  limit: number;
}

export interface CommentReport {
  postId: number;
  reportId: number;
  commentId: number;
  postTitle: string;
  content: string;
  reason: string;
  reporterUsername: string;
  createdAt: string;
}

interface CommentReports {
  reports: CommentReport[];
  currentPage: number;
  totalPages: number;
  total: number;
}

export interface PostReport {
  reportId: number;
  postId: number;
  postTitle: string;
  reason: string;
  reporterUsername: string;
  createdAt: string;
}

interface PostReports {
  reports: PostReport[];
  currentPage: number;
  totalPages: number;
  total: number;
}

export const useModeratedPosts = (
  status: string,
  page: number,
  limit: number,
  sortBy?: string,
  sortOrder?: 'asc' | 'desc',
) => {
  return useQuery({
    queryKey: ['moderated-posts', status, page, limit, sortBy, sortOrder],
    queryFn: async () => {
      const { data } = await axios.get('/api/moderation/posts', {
        params: {
          page,
          limit,
          status: status === 'all' ? undefined : status,
          sortBy,
          sortOrder,
        },
      });
      return data;
    },
  });
};

export const useUpdatePostStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      status,
      feedback,
    }: {
      postId: number;
      status: string;
      feedback?: string;
    }) => {
      const { data } = await axios.patch(
        `/api/moderation/posts/${postId}/status`,
        {
          status,
          feedback,
        },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['moderated-posts'] });
    },
  });
};

export const useModerateComment = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId }: { commentId: number }) => {
      const response = await fetch(
        `/api/moderation/comments/${commentId}/moderate`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
      if (!response.ok) {
        throw new Error('Failed to moderate comment');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comment-reports'] });
    },
  });
};

export function usePostReports(page: number = 1, limit: number = 10) {
  return useQuery<PostReports>({
    queryKey: ['post-reports', { page, limit }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      const response = await fetch(`/api/reports/posts?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch posts with reports');
      }
      return response.json();
    },
    staleTime: 5000,
    refetchOnWindowFocus: false,
  });
}

export function useCommentReports(page: number = 1, limit: number = 10) {
  return useQuery<CommentReports>({
    queryKey: ['comment-reports', { page, limit }],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      const response = await fetch(`/api/reports/comments?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch comments with reports');
      }
      return response.json();
    },
    staleTime: 5000,
    refetchOnWindowFocus: false,
  });
}

export const useDeleteReport = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      reportId,
      type,
    }: {
      reportId: number;
      type: 'post' | 'comment';
    }) => {
      const response = await fetch(`/api/reports/${type}/${reportId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error(`Failed to delete ${type} report`);
      }
      return response.json();
    },
    onSuccess: (_data, variables) => {
      // Invalidate the appropriate query based on the report type
      if (variables.type === 'post') {
        queryClient.invalidateQueries({ queryKey: ['post-reports'] });
      } else {
        queryClient.invalidateQueries({ queryKey: ['comment-reports'] });
      }
    },
  });
};
