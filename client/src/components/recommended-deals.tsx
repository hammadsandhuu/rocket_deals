import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCurrency } from '@/hooks/use-currency.tsx';
import { cn } from '@/lib/utils';
import { PaginatedPost } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useState } from 'react';

import PostCard from './post-card';

interface RecommendedDealsProps {
  className?: string;
}

export default function RecommendedDeals({ className }: RecommendedDealsProps) {
  const [page, setPage] = useState(1);
  const { currency } = useCurrency();

  const { data, error, isLoading } = useQuery<PaginatedPost>({
    queryKey: ['recommendedPosts', page, currency],
    queryFn: async () => {
      const res = await fetch(
        `/api/posts/recommended?page=${page}&currency=${currency}`,
      );
      if (!res.ok) {
        throw new Error('Error fetching recommended posts');
      }
      return res.json();
    },
  });

  // Destructure posts and pagination info from the returned data.
  const posts = data?.posts || [];
  const total = data?.total || 0;
  const limit = data?.limit || 1;
  const totalPages = Math.ceil(total / limit);

  return (
    <Card
      className={cn(
        'bg-primary/5 border-primary/10 overflow-hidden',
        className,
      )}
    >
      <div className="p-4 pb-3">
        <h2 className="text-base font-semibold">Recommended For You</h2>
        <p className="text-xs text-muted-foreground">
          Personalized deals based on your interests
        </p>
      </div>
      <div className="relative px-4 pb-4">
        {totalPages > 1 && (
          <>
            <div className="absolute left-1.5 top-1/2 -translate-y-1/2 z-10">
              <Button
                variant="secondary"
                size="icon"
                className="h-7 w-7 rounded-full shadow-lg"
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 z-10">
              <Button
                variant="secondary"
                size="icon"
                className="h-7 w-7 rounded-full shadow-lg"
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, totalPages))
                }
                disabled={page === totalPages}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </>
        )}
        <div className="flex overflow-x-auto hide-scrollbar gap-1.5 min-h-[200px]">
          {isLoading ? (
            <div className="flex w-full items-center justify-center">
              <Loader2 className="animate-spin" />
            </div>
          ) : error ? (
            <span>Error loading recommended posts.</span>
          ) : (
            posts.map((post) => (
              <div key={post.id} style={{ flex: '0 0 calc(20% - 5px)' }}>
                <PostCard post={post} />
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}
