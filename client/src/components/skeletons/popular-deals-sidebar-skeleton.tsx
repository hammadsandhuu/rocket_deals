import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, Flame } from 'lucide-react';
import { Link } from 'wouter';

export default function PopularDealsSidebarSkeleton() {
  return (
    <div className="space-y-4">
      {/* Popular Deals Section */}
      <Card className="shadow-md shadow-primary/5 hover:shadow-lg hover:shadow-primary/10 transition-shadow">
        <CardHeader className="pb-2 pt-3 px-3">
          <CardTitle className="flex items-center gap-1.5 text-sm">
            <Link
              href="/popular"
              className="flex items-center gap-1.5 hover:text-primary transition-colors"
            >
              <Flame className="h-3.5 w-3.5 text-primary" />
              Popular Deals
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pt-1 pb-3">
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={`popular-skeleton-${index}`}
                className="group flex items-start gap-2 py-1.5 px-1.5 rounded-md"
              >
                {/* Thumbnail with Rank */}
                <div className="relative flex-shrink-0">
                  <div className="absolute -left-1 -top-1 w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded-full bg-muted/50 animate-pulse" />
                  <div className="w-10 h-10 rounded overflow-hidden shadow-sm ring-1 ring-black/5 bg-muted/50 animate-pulse" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="h-3 w-full bg-muted/50 rounded animate-pulse mb-1" />
                  <div className="h-2 w-16 bg-muted/50 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Posts Section */}
      <Card className="shadow-md shadow-primary/5 hover:shadow-lg hover:shadow-primary/10 transition-shadow">
        <CardHeader className="pb-2 pt-3 px-3">
          <CardTitle className="flex items-center gap-1.5 text-sm">
            <Link
              href="/trending"
              className="flex items-center gap-1.5 hover:text-primary transition-colors"
            >
              <Clock className="h-3.5 w-3.5 text-primary" />
              Recent Posts
            </Link>
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pt-1 pb-3">
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={`recent-skeleton-${index}`}
                className="group flex items-start gap-2 py-1.5 px-1.5 rounded-md"
              >
                {/* Thumbnail */}
                <div className="relative flex-shrink-0 w-10 h-10 rounded overflow-hidden shadow-sm ring-1 ring-black/5 bg-muted/50 animate-pulse" />
                <div className="flex-1 min-w-0">
                  <div className="h-3 w-full bg-muted/50 rounded animate-pulse mb-1" />
                  <div className="h-2 w-16 bg-muted/50 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AdSense Placeholder */}
      <Card className="min-h-[250px] flex items-center justify-center bg-muted/30 shadow-md shadow-primary/5">
        <CardContent className="w-full h-full p-4">
          <div className="w-full h-full bg-muted/50 rounded animate-pulse" />
        </CardContent>
      </Card>
    </div>
  );
}
