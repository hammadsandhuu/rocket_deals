import { LayoutToggle } from '@/components/layout-toggle';
import PopularDealsSidebar from '@/components/popular-deals-sidebar';
import PostCard from '@/components/post-card';
import PostListCard from '@/components/post-list-card';
import { useLayout } from '@/hooks/use-layout';
import { usePosts } from '@/lib/fetch-posts';
import { Loader2 } from 'lucide-react';

export default function TrendingPage() {
  const { layout } = useLayout();

  const { data: postsData, isLoading } = usePosts({
    page: 1,
    sortOrder: 'popularity_desc',
    filters: { datePosted: '24h' },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-grow pb-8">
        {/* Main content area with two-column layout */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main deals feed */}
          <div className="flex-1 lg:max-w-[80%]">
            {/* Header with title and controls aligned horizontally */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl font-semibold truncate">Trending</h1>
                <p className="text-sm text-muted-foreground">
                  Recent deals receiving lots of attention
                </p>
              </div>
              <div className="flex items-center gap-2">
                <LayoutToggle />
              </div>
            </div>

            {/* Posts grid/list view */}
            {layout === 'grid' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {postsData?.posts?.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {postsData?.posts?.map((post) => (
                  <PostListCard key={post.id} post={post} />
                ))}
              </div>
            )}

            {/* No posts message */}
            {(!postsData?.posts || postsData.posts.length === 0) && (
              <div className="text-center py-8 text-muted-foreground">
                No trending deals found
              </div>
            )}
          </div>

          {/* Popular deals sidebar */}
          <div className="w-full lg:w-[20%]">
            <PopularDealsSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
