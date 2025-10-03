// Component for rendering posts (with pagination, layout toggle, etc.)
import { LayoutToggle } from '@/components/layout-toggle.tsx';
import PostCard from '@/components/post-card.tsx';
import PostListCard from '@/components/post-list-card.tsx';
import { SortDropdown } from '@/components/sort-dropdown.tsx';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination.tsx';
import { useLayout } from '@/hooks/use-layout.tsx';
import { usePosts } from '@/lib/fetch-posts.ts';
import { SortOrder } from '@/types';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

const POSTS_PER_PAGE = 50;

function PostsLoading() {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <Loader2 className="h-8 w-8 animate-spin text-border" />
    </div>
  );
}

export function PostsSection({ storeSlug }: { storeSlug: string }) {
  // Local state for pagination and sort order within posts section
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<SortOrder>('popularity_desc');
  const { layout } = useLayout();

  const { data: paginatedData, isLoading: postsLoading } = usePosts({
    page: currentPage,
    filters: { stores: [storeSlug] },
    sortOrder: sortOrder,
    enabled: Boolean(storeSlug),
  });

  const posts = paginatedData?.posts ?? [];
  const totalPosts = paginatedData?.total ?? 0;
  const totalPages = Math.ceil(totalPosts / POSTS_PER_PAGE);

  if (postsLoading) return <PostsLoading />;

  return (
    <>
      {/* Controls: layout toggle and sort dropdown */}
      <div className="flex flex-wrap items-center justify-end gap-2 mb-4">
        <LayoutToggle />
        <SortDropdown value={sortOrder} onValueChange={setSortOrder} />
      </div>

      {/* Render posts based on selected layout */}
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
      {posts.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No deals found from this store.
        </div>
      )}

      {/* Pagination */}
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
      )}
    </>
  );
}
