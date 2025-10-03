import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

import PostCardSkeleton from './post-card-skeleton';

interface RecommendedDealsSkeletonProps {
  className?: string;
}

export default function RecommendedDealsSkeleton({
  className,
}: RecommendedDealsSkeletonProps) {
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
        <div className="flex overflow-x-auto hide-scrollbar gap-1.5 min-h-[200px]">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`skeleton-${index}`}
              style={{ flex: '0 0 calc(20% - 5px)' }}
            >
              <PostCardSkeleton />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
