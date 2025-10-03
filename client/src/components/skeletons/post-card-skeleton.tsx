import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface PostCardSkeletonProps {
  className?: string;
}

export default function PostCardSkeleton({ className }: PostCardSkeletonProps) {
  return (
    <Card
      className={cn(
        'group relative h-full flex flex-col overflow-hidden',
        className,
      )}
    >
      <CardHeader className="p-2.5 pb-1">
        <div className="flex flex-col gap-1">
          <div className="h-3 w-20 bg-muted/50 rounded animate-pulse" />
          <div className="h-2 w-16 bg-muted/50 rounded animate-pulse" />
        </div>
      </CardHeader>

      <div className="aspect-square relative overflow-hidden grid w-full h-full place-content-center self-start justify-center p-0 m-0 rounded-lg">
        <div className="w-full h-full bg-muted/50 animate-pulse" />
      </div>

      <CardContent className="flex flex-col flex-grow p-2.5 min-h-0 overflow-hidden">
        <div className="h-4 w-full bg-muted/50 rounded animate-pulse mb-1" />
        <div className="h-4 w-3/4 bg-muted/50 rounded animate-pulse mb-1" />

        <div className="mt-auto min-w-0 overflow-hidden">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <div className="h-5 w-16 bg-muted/50 rounded animate-pulse" />
            <div className="h-3 w-12 bg-muted/50 rounded animate-pulse" />
          </div>
          <div className="h-2 w-24 bg-muted/50 rounded animate-pulse mt-1" />
        </div>
      </CardContent>

      <CardFooter className="p-1.5 pt-0 flex items-center justify-between text-sm min-w-0 overflow-hidden">
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
          <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
        </div>
        <div className="h-6 w-8 bg-muted/50 rounded animate-pulse" />
      </CardFooter>
    </Card>
  );
}
