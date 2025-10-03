import PostCard from '@/components/post-card';
import PostListCard from '@/components/post-list-card';
import PopularDealsSidebarSkeleton from '@/components/skeletons/popular-deals-sidebar-skeleton';
import PostCardSkeleton from '@/components/skeletons/post-card-skeleton';
import PostListCardSkeleton from '@/components/skeletons/post-list-card-skeleton';
import RecommendedDealsSkeleton from '@/components/skeletons/recommended-deals-skeleton';
import { SortDropdown } from '@/components/sort-dropdown';
import { Button } from '@/components/ui/button';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useLayout } from '@/hooks/use-layout';
import { usePosts } from '@/lib/fetch-posts';
import { SortOrder } from '@/types';
import { LayoutGrid, List } from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';

const POSTS_PER_PAGE = 50;

// Lazy load components that are not immediately visible
const LazyPopularDealsSidebar = lazy(
  () => import('@/components/popular-deals-sidebar'),
);
const LazyWeeklyLeaderboard = lazy(
  () => import('@/components/weekly-leaderboard'),
);
const LazyRecommendedDeals = lazy(
  () => import('@/components/recommended-deals'),
);

// Skeleton for posts
const PostsSkeleton = ({ layout }: { layout: 'grid' | 'list' }) => {
  if (layout === 'grid') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
        {Array.from({ length: 15 }).map((_, index) => (
          <PostCardSkeleton key={`skeleton-${index}`} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {Array.from({ length: 10 }).map((_, index) => (
        <PostListCardSkeleton key={`skeleton-${index}`} />
      ))}
    </div>
  );
};

export default function HomePage() {
  const { layout, setLayout } = useLayout();
  const [sortOrder, setSortOrder] = useState<SortOrder>('popularity_desc');
  const [currentPage, setCurrentPage] = useState(1);

  const { data: paginatedData, isLoading } = usePosts({
    page: currentPage,
    limit: POSTS_PER_PAGE,
    sortOrder: sortOrder,
  });

  const posts = paginatedData?.posts ?? [];
  const totalPosts = paginatedData?.total ?? 0;
  const totalPages = Math.ceil(totalPosts / POSTS_PER_PAGE);

  // Memoize the layout toggle buttons to prevent unnecessary re-renders
  const layoutToggleButtons = useMemo(
    () => (
      <div className="flex items-center border rounded-md">
        <Button
          variant={layout === 'grid' ? 'secondary' : 'ghost'}
          size="sm"
          className="rounded-none rounded-l-md h-8"
          onClick={() => setLayout('grid')}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="sr-only">Grid view</span>
        </Button>
        <Button
          variant={layout === 'list' ? 'secondary' : 'ghost'}
          size="sm"
          className="rounded-none rounded-r-md h-8"
          onClick={() => setLayout('list')}
        >
          <List className="h-3.5 w-3.5" />
          <span className="sr-only">List view</span>
        </Button>
      </div>
    ),
    [layout, setLayout],
  );

  // Memoize the sort dropdown to prevent unnecessary re-renders
  const sortDropdown = useMemo(
    () => <SortDropdown value={sortOrder} onValueChange={setSortOrder} />,
    [sortOrder, setSortOrder],
  );

  // Memoize the pagination component to prevent unnecessary re-renders
  const paginationComponent = useMemo(() => {
    if (totalPages <= 1) return null;

    return (
      <div className="container max-w-7xl mx-auto px-4 pb-8">
        <div className="flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage > 1) setCurrentPage(currentPage - 1);
                  }}
                  className={
                    currentPage === 1 ? 'pointer-events-none opacity-50' : ''
                  }
                />
              </PaginationItem>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (page) => (
                  <PaginationItem key={page}>
                    <PaginationLink
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setCurrentPage(page);
                      }}
                      isActive={currentPage === page}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    if (currentPage < totalPages)
                      setCurrentPage(currentPage + 1);
                  }}
                  className={
                    currentPage === totalPages
                      ? 'pointer-events-none opacity-50'
                      : ''
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    );
  }, [currentPage, totalPages, setCurrentPage]);

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-grow pb-8">
        {/* Main content area with two-column layout */}
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main deals feed - adjust width for 80/20 split on large screens only */}
          <div className="flex-1 lg:max-w-[80%]">
            {/* Recommended deals section - now matches grid layout */}
            <Suspense fallback={<RecommendedDealsSkeleton className="mb-4" />}>
              <LazyRecommendedDeals className="mb-4" />
            </Suspense>

            {/* Header with title and controls */}
            <div className="flex flex-wrap items-start justify-between gap-y-3 mb-3 px-2">
              <div>
                <h1 className="text-lg font-semibold truncate">Browse</h1>
                <p className="text-sm text-muted-foreground">
                  Deals curated by our community
                </p>
              </div>
              <div className="flex items-center gap-1.5 ml-auto">
                {layoutToggleButtons}
                {sortDropdown}
              </div>
            </div>

            {/* Show skeleton loader while loading */}
            {isLoading ? (
              <PostsSkeleton layout={layout} />
            ) : (
              <>
                {layout === 'grid' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
                    {posts.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {posts.map((post) => (
                      <PostListCard key={post.id} post={post} />
                    ))}
                  </div>
                )}

                {/* No posts message */}
                {(!posts || posts.length === 0) && (
                  <div className="text-center py-8 text-muted-foreground">
                    No deals found
                  </div>
                )}
              </>
            )}
          </div>

          {/* Sidebar with popular deals and leaderboard */}
          <Suspense fallback={<PopularDealsSidebarSkeleton />}>
            <div className="w-full lg:w-[20%] space-y-4">
              <LazyPopularDealsSidebar />
              <LazyWeeklyLeaderboard />
            </div>
          </Suspense>
        </div>
      </div>

      {/* Pagination */}
      {paginationComponent}
    </div>
  );
}
