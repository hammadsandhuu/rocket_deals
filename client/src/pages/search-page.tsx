import { LayoutToggle } from '@/components/layout-toggle';
import PostCard from '@/components/post-card';
import PostListCard from '@/components/post-list-card';
import { SearchFiltersComponent } from '@/components/search-filters-component';
import { SortDropdown } from '@/components/sort-dropdown';
import { Button } from '@/components/ui/button';
import { useLayout } from '@/hooks/use-layout';
import { usePosts } from '@/lib/fetch-posts';
import { SearchFilters, SortOrder } from '@/types';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearch } from 'wouter';

// Update defaultFilters to include subCategories.
const defaultFilters: SearchFilters = {
  datePosted: 'all',
  discount: '',
  priceRange: [0, 10000],
  categories: [],
  subCategories: [],
  stores: [],
  statuses: ['active'],
};

export default function SearchPage() {
  const { layout } = useLayout();
  const searchQuery = useSearch();
  const query = searchQuery ? searchQuery.split('=')[1] : '';
  const [sortOrder, setSortOrder] = useState<SortOrder>('popularity_desc');
  const [page, setPage] = useState<number>(1);

  // Draft filters state (values in the filter form)
  const [draftFilters, setDraftFilters] =
    useState<SearchFilters>(defaultFilters);
  // Applied filters state (the filters that are sent to the backend)
  const [appliedFilters, setAppliedFilters] =
    useState<SearchFilters>(defaultFilters);

  // Reset the page when the query changes
  useEffect(() => {
    setPage(1);
  }, [query]);

  // Fetch posts with applied filters
  const {
    data: posts,
    isLoading,
    isFetching,
  } = usePosts({
    page,
    searchQuery: query,
    filters: appliedFilters,
    sortOrder,
  });

  const displayedPosts = posts ? posts.posts : [];
  const totalPages =
    posts && posts.limit ? Math.ceil(posts.total / posts.limit) : 1;

  return (
    <div>
      {/* Header with search info */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold mb-1">
          Search Results for "{query}"
        </h1>
        <p className="text-sm text-muted-foreground">
          {posts ? posts.total : 0} results found
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Filters Section */}
        <SearchFiltersComponent
          filters={draftFilters as Required<SearchFilters>}
          onChange={setDraftFilters}
          onApply={(newFilters: SearchFilters) => {
            setAppliedFilters(newFilters);
            setPage(1);
          }}
        />

        {/* Results Section */}
        <div className="flex-1">
          <div className="flex items-center justify-end gap-4 mb-4">
            <LayoutToggle />
            <SortDropdown value={sortOrder} onValueChange={setSortOrder} />
          </div>

          {/* Show Loader While Fetching Data */}
          {isLoading || isFetching ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 />
            </div>
          ) : displayedPosts.length > 0 ? (
            <>
              {layout === 'grid' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {displayedPosts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {displayedPosts.map((post) => (
                    <PostListCard key={post.id} post={post} />
                  ))}
                </div>
              )}

              {/* Pagination Controls */}
              <div className="flex justify-between items-center mt-6">
                {page !== 1 && (
                  <Button
                    onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                )}
                <span className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </span>
                <Button
                  onClick={() =>
                    setPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={page === totalPages}
                >
                  Next
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No posts found matching your search
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
