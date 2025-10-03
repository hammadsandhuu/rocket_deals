import { useCurrency } from '@/hooks/use-currency.tsx';
import { Currency, PaginatedStore } from '@/types';
import { useQuery, UseQueryOptions } from '@tanstack/react-query';

export type Store = {
  slug: string;
  name: string;
  iconUrl: string;
  description: string;
};

export const fetchStore = async (storeSlug: string): Promise<Store> => {
  const response = await fetch(`/api/stores/${storeSlug}`);
  if (!response.ok) throw new Error('Store not found');
  return response.json();
};

export const useStore = (
  storeSlug: string,
  options?: Omit<UseQueryOptions<Store, Error>, 'queryKey' | 'queryFn'>,
) => {
  return useQuery<Store, Error>({
    queryKey: ['store', storeSlug],
    queryFn: () => fetchStore(storeSlug),
    ...options,
  });
};

export const fetchStores = async ({
  queryKey,
}: {
  queryKey: readonly [
    string,
    { page: number; limit: number; currency: Currency; search: string },
  ];
}): Promise<PaginatedStore> => {
  const [, params] = queryKey;
  const urlParams = new URLSearchParams();
  urlParams.set('page', params.page.toString());
  urlParams.set('limit', params.limit.toString());
  urlParams.set('currency', params.currency.toString());
  urlParams.set('search', params.search.toString());
  const response = await fetch(`/api/stores?${urlParams.toString()}`);
  if (!response.ok) throw new Error('Failed to fetch stores');
  return response.json();
};

export const useStores = ({
  page,
  limit,
  search = '',
}: {
  page: number;
  limit: number;
  search?: string;
}) => {
  const { currency } = useCurrency();
  return useQuery({
    queryKey: ['stores', { page, limit, currency, search }],
    queryFn: fetchStores,
  });
};
