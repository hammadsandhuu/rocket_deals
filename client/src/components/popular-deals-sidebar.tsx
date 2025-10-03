import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePosts } from '@/lib/fetch-posts';
import { cn } from '@/lib/utils';
import { ArrowUp, Clock, Flame, Loader2 } from 'lucide-react';
import { Link } from 'wouter';

const getRankStyles = (index: number) => {
  const baseStyles =
    'absolute -left-1 -top-1 w-5 h-5 flex items-center justify-center text-[10px] font-bold rounded-full shadow-md';

  switch (index) {
    case 0:
      return cn(
        baseStyles,
        'bg-yellow-500 text-yellow-950 ring-2 ring-yellow-300 shadow-yellow-500/20',
      );
    case 1:
      return cn(
        baseStyles,
        'bg-slate-300 text-slate-950 ring-2 ring-slate-200 shadow-slate-400/20',
      );
    case 2:
      return cn(
        baseStyles,
        'bg-orange-400 text-orange-950 ring-2 ring-orange-300 shadow-orange-500/20',
      );
    default:
      return cn(baseStyles, 'bg-muted text-muted-foreground shadow-muted/20');
  }
};

// A simple helper to format relative time (e.g., "2 hours ago")
const getRelativeTime = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return 'just now';
  return `${hours} hours ago`;
};

export default function PopularDealsSidebar() {
  // Fetch top 5 popular posts in the past week
  const { data: popularData, isLoading: isLoadingPopular } = usePosts({
    page: 1,
    limit: 5,
    filters: { datePosted: '1w' },
    sortOrder: 'popularity_desc',
  });

  // Fetch latest 5 posts in the past week
  const { data: recentData, isLoading: isLoadingRecent } = usePosts({
    page: 1,
    limit: 5,
    filters: { datePosted: '1w' },
    sortOrder: 'newest',
  });

  const popularPosts = popularData?.posts || [];
  const recentPosts = recentData?.posts || [];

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
          {isLoadingPopular ? (
            <div className="flex items-center justify-center h-16 w-full">
              <Loader2 className="animate-spin h-6 w-6" />
            </div>
          ) : (
            <div className="space-y-2">
              {popularPosts.map((post, index) => (
                <Link key={post.id} href={`/post/${post.id}`} className="block">
                  <div className="group flex items-start gap-2 py-1.5 px-1.5 rounded-md hover:bg-muted/50 hover:shadow-sm transition-all">
                    {/* Thumbnail with Rank */}
                    <div className="relative flex-shrink-0">
                      <div className={getRankStyles(index)}>{index + 1}</div>
                      <div className="w-10 h-10 rounded overflow-hidden shadow-sm ring-1 ring-black/5">
                        <img
                          src={post.imageUrl}
                          alt={post.title}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Title */}
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="text-xs font-medium leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                          {post.title}
                        </h3>
                        <Badge
                          variant="secondary"
                          className="flex items-center gap-0.5 text-[10px] py-0 px-1 h-4 whitespace-nowrap"
                        >
                          <ArrowUp className="h-2.5 w-2.5" />
                          {post.votes}
                        </Badge>
                      </div>
                      {/* Price and Store */}
                      <div className="flex items-baseline justify-between mt-0.5">
                        <div className="flex items-baseline gap-1">
                          <span className="text-[11px] font-medium">
                            ${post.price}
                          </span>
                          <span className="text-[10px] line-through text-muted-foreground">
                            ${post.originalPrice}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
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
          {isLoadingRecent ? (
            <div className="flex items-center justify-center h-16 w-full">
              <Loader2 className="animate-spin h-6 w-6" />
            </div>
          ) : (
            <div className="space-y-2">
              {recentPosts.map((post) => (
                <Link key={post.id} href={`/post/${post.id}`} className="block">
                  <div className="group flex items-start gap-2 py-1.5 px-1.5 rounded-md hover:bg-muted/50 hover:shadow-sm transition-all">
                    {/* Thumbnail */}
                    <div className="relative flex-shrink-0 w-10 h-10 rounded overflow-hidden shadow-sm ring-1 ring-black/5">
                      <img
                        src={post.imageUrl}
                        alt={post.title}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Title and Timestamp */}
                      <div className="flex flex-col gap-0.5">
                        <h3 className="text-xs font-medium leading-tight line-clamp-2 group-hover:text-primary transition-colors">
                          {post.title}
                        </h3>
                        <span className="text-[10px] text-muted-foreground">
                          {getRelativeTime(post.createdAt)}
                        </span>
                      </div>
                      {/* Price and Store */}
                      <div className="flex items-baseline justify-between mt-0.5">
                        <div className="flex items-baseline gap-1">
                          <span className="text-[11px] font-medium">
                            ${post.price}
                          </span>
                          <span className="text-[10px] line-through text-muted-foreground">
                            ${post.originalPrice}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
