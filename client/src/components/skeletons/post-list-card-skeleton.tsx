import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface PostListCardSkeletonProps {
  className?: string;
}

export default function PostListCardSkeleton({
  className,
}: PostListCardSkeletonProps) {
  return (
    <Card className={cn('group relative flex gap-3 p-3', className)}>
      <div className="flex-shrink-0">
        <div className="relative w-28 h-28 overflow-hidden rounded-md grid place-content-center">
          <div className="w-full h-full bg-muted/50 animate-pulse" />
        </div>
      </div>

      <div className="flex-grow flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="min-w-0 flex-1">
            <div className="h-4 w-full bg-muted/50 rounded animate-pulse mb-1" />
            <div className="h-4 w-3/4 bg-muted/50 rounded animate-pulse" />
          </div>
        </div>

        <div className="flex items-center gap-1 mb-1">
          <div className="h-3 w-24 bg-muted/50 rounded animate-pulse" />
          <div className="h-2 w-20 bg-muted/50 rounded animate-pulse" />
        </div>

        <div className="flex items-baseline gap-2 flex-wrap">
          <div className="h-5 w-16 bg-muted/50 rounded animate-pulse" />
          <div className="h-3 w-12 bg-muted/50 rounded animate-pulse" />
        </div>

        <div className="h-2 w-24 bg-muted/50 rounded animate-pulse mt-0.5" />

        <div className="h-3 w-full bg-muted/50 rounded animate-pulse mt-1 mb-1" />
        <div className="h-3 w-2/3 bg-muted/50 rounded animate-pulse mb-2" />

        <div className="flex items-center gap-2 mt-auto">
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
        </div>
      </div>
    </Card>
  );
}
