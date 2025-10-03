import { LayoutToggle } from '@/components/layout-toggle';
import PopularDealsSidebar from '@/components/popular-deals-sidebar';
import PostCard from '@/components/post-card';
import PostListCard from '@/components/post-list-card';
import { SortDropdown } from '@/components/sort-dropdown';
import { InlineTypeaheadSelect } from '@/components/ui/inline-typeahead-select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import WeeklyLeaderboard from '@/components/weekly-leaderboard';
import clientCategoryService from '@/helpers/client-category-service';
import { useLayout } from '@/hooks/use-layout';
import { usePosts } from '@/lib/fetch-posts';
import { SortOrder } from '@/types';
import { Loader2, X } from 'lucide-react';
import { useState } from 'react';

// Number of posts per page
const POSTS_PER_PAGE = 50;

type CategoryPageProps = {
  categorySlug: string;
};

export default function CategoryPage({ categorySlug }: CategoryPageProps) {
  const { layout } = useLayout();
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<SortOrder>('popularity_desc');
  const [selectedSubCategories, setSelectedSubCategories] = useState<string[]>(
    [],
  );

  // Grab category info from your local service
  const category = clientCategoryService.slugMap[categorySlug];

  // Filter out any subcategories that don't exist in the category's subCategories
  const validSubCategories = selectedSubCategories.filter(
    (subCat) =>
      category.subCategories && category.subCategories.includes(subCat),
  );

  // Update usePosts filters to include subCategories
  const { data: paginatedData, isLoading } = usePosts({
    page: currentPage,
    filters: {
      categories: [categorySlug],
      ...(validSubCategories.length > 0
        ? { subCategories: validSubCategories }
        : {}),
    },
    sortOrder: sortOrder,
  });

  // Extract posts and pagination details
  const posts = paginatedData?.posts ?? [];
  const totalPosts = paginatedData?.total ?? 0;
  const totalPages = Math.ceil(totalPosts / POSTS_PER_PAGE);

  // Handle adding a subcategory
  const handleAddSubCategory = (subCategory: string) => {
    if (!selectedSubCategories.includes(subCategory)) {
      setSelectedSubCategories([...selectedSubCategories, subCategory]);
    }
  };

  // Handle removing a subcategory
  const handleRemoveSubCategory = (subCategoryToRemove: string) => {
    setSelectedSubCategories(
      selectedSubCategories.filter((subCat) => subCat !== subCategoryToRemove),
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Category header */}

      {/* Main content: Left deals section & Right sidebar */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Deal Section */}
        <div className="flex-1 lg:max-w-[80%]">
          {/* Deal section header: Filter (left) & Sort/Layout (right) */}
          <div className="space-y-3 mb-6">
            <div className="mb-6 px-2">
              <h1 className="text-2xl font-bold">{category.name}</h1>
              {category.description && (
                <p className="text-muted-foreground mt-1">
                  {category.description}
                </p>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-between">
              <div className="w-full sm:w-64 mb-2 sm:mb-0">
                <InlineTypeaheadSelect
                  placeholder="Filter By Subcategory"
                  options={
                    category.subCategories
                      ? category.subCategories
                          .filter(
                            (subCat) => !selectedSubCategories.includes(subCat),
                          )
                          .map((subCat) => ({
                            label: subCat,
                            value: subCat,
                          }))
                      : []
                  }
                  value=""
                  onChange={handleAddSubCategory}
                />
              </div>
              <div className="flex items-center gap-4">
                <LayoutToggle />
                <SortDropdown value={sortOrder} onValueChange={setSortOrder} />
              </div>
            </div>

            {/* Selected subcategories row */}
            {selectedSubCategories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedSubCategories.map((subCat) => (
                  <div
                    key={subCat}
                    className="flex items-center bg-primary/10 text-primary rounded-md px-2 py-1 text-sm"
                  >
                    <span>{subCat}</span>
                    <button
                      onClick={() => handleRemoveSubCategory(subCat)}
                      className="ml-1 text-primary hover:text-primary/80"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Deals grid/list with loader */}
          {isLoading ? (
            <div className="flex items-center justify-center min-h-[200px]">
              <Loader2 className="h-8 w-8 animate-spin text-border" />
            </div>
          ) : layout === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {posts.map((post) => (
                <PostListCard key={post.id} post={post} />
              ))}
            </div>
          )}

          {/* No posts message */}
          {!isLoading && (!posts || posts.length === 0) && (
            <div className="text-center py-8 text-muted-foreground">
              No deals found in this category
            </div>
          )}
        </div>

        {/* Right: Sidebar */}
        <div className="w-full lg:w-[20%] space-y-4">
          <PopularDealsSidebar />
          <WeeklyLeaderboard />
        </div>
      </div>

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
    </div>
  );
}
