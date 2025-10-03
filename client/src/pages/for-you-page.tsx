import { LayoutToggle } from '@/components/layout-toggle';
import PopularDealsSidebar from '@/components/popular-deals-sidebar';
import PostCard from '@/components/post-card';
import PostListCard from '@/components/post-list-card';
import { SortDropdown } from '@/components/sort-dropdown';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { useAuth } from '@/hooks/use-auth';
import { useLayout } from '@/hooks/use-layout';
import { usePosts } from '@/lib/fetch-posts';
import { SortOrder } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

const POSTS_PER_PAGE = 50;

export default function ForYouPage() {
  const { user } = useAuth();

  // Fetch user preferences
  const { data: userPreferences, isLoading: isLoadingPreferences } = useQuery<{
    pinnedCategories: string[];
    pinnedStores: string[];
  }>({
    queryKey: ['/api/user/preferences'],
    enabled: !!user,
  });

  const { layout } = useLayout();
  const pinnedCategories = userPreferences?.pinnedCategories || [];
  const pinnedStores = userPreferences?.pinnedStores || [];

  // Check if user has preferences
  const hasPreferences = pinnedCategories.length > 0 || pinnedStores.length > 0;

  // State for sorting & pagination
  const [sortOrder, setSortOrder] = useState<SortOrder>('popularity_desc');
  const [currentPage, setCurrentPage] = useState(1);

  const { data: paginatedData, isLoading: isLoadingPosts } = usePosts({
    page: currentPage,
    limit: POSTS_PER_PAGE,
    filters: hasPreferences
      ? {
          categories: pinnedCategories,
          datePosted: '1w',
        }
      : {}, // Only filter if preferences exist
    sortOrder,
  });

  const posts = paginatedData?.posts ?? [];
  const totalPosts = paginatedData?.total ?? 0;
  const totalPages = Math.ceil(totalPosts / POSTS_PER_PAGE);

  // Render loading state while fetching preferences
  if (isLoadingPreferences) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  // Show no preferences message if user has no preferences
  if (user && !hasPreferences) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">
          No preferences set. Please update your preferences to see posts.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-grow pb-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Main Deals Section */}
          <div className="flex-1 lg:max-w-[80%]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-xl font-semibold truncate">For You</h1>
                <p className="text-sm text-muted-foreground">
                  Deals filtered for your interests
                </p>
              </div>
              <div className="flex items-center gap-2">
                <LayoutToggle />
                <SortDropdown value={sortOrder} onValueChange={setSortOrder} />
              </div>
            </div>

            {/* Show loader only in deals section */}
            {isLoadingPosts ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-border" />
              </div>
            ) : (
              <>
                {/* Posts grid/list view */}
                {layout === 'grid' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {posts.map((post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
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

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="container max-w-7xl mx-auto px-4 pb-8">
                <div className="flex justify-center">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          onClick={(e) => {
                            e.preventDefault();
                            if (currentPage > 1)
                              setCurrentPage(currentPage - 1);
                          }}
                          className={
                            currentPage === 1
                              ? 'pointer-events-none opacity-50'
                              : ''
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
            )}
          </div>

          {/* Popular deals sidebar */}
          <div className="w-full lg:w-[20%] space-y-4">
            <PopularDealsSidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
