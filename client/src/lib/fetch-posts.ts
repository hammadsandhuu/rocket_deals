import clientCategoryService from '@/helpers/client-category-service.ts';
import { useCurrency } from '@/hooks/use-currency';
import { Currency, PaginatedPost, SearchFilters, SortOrder } from '@/types';
import { useQuery } from '@tanstack/react-query';

interface QueryParams {
  page: number;
  limit: number;
  currency: Currency;
  q?: string; // Optional search query
  filters?: SearchFilters; // Optional filters
  sortOrder?: SortOrder; // Sorting for search results
}

export const fetchPosts = async ({
  queryKey,
}: {
  queryKey: readonly [string, QueryParams];
}): Promise<PaginatedPost> => {
  const [, params] = queryKey;

  const urlParams = new URLSearchParams();
  urlParams.set('page', params.page.toString());
  urlParams.set('limit', params.limit.toString());
  urlParams.set('currency', params.currency);

  if (params.q) urlParams.set('q', params.q);
  if (params.sortOrder) urlParams.set('sortOrder', params.sortOrder);

  // Handle filters dynamically
  if (params.filters) {
    Object.entries(params.filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        urlParams.set(key, value.join(','));
      } else if (value) {
        urlParams.set(key, value.toString());
      }
    });
  }

  const response = await fetch(`/api/posts?${urlParams.toString()}`);
  if (!response.ok) throw new Error('Network response was not ok');

  return response.json();
};

export const usePosts = ({
  page,
  limit = 50,
  searchQuery,
  filters = {},
  sortOrder,
  enabled = true,
}: {
  page: number;
  limit?: number;
  searchQuery?: string;
  filters?: SearchFilters;
  sortOrder?: SortOrder;
  enabled?: boolean;
}) => {
  const { currency } = useCurrency();

  const adjustedFilters: SearchFilters = {
    ...filters,
    categories:
      searchQuery && filters.categories?.length === 0
        ? clientCategoryService.categories.map((category) => category.slug)
        : filters.categories,
    statuses: filters.statuses ?? ['active'],
  };

  return useQuery({
    queryKey: [
      '/api/posts',
      {
        page,
        limit,
        currency,
        q: searchQuery,
        filters: adjustedFilters,
        sortOrder,
      },
    ] as const,
    queryFn: fetchPosts,
    enabled: enabled || !searchQuery || searchQuery.length > 0,
  });
};
