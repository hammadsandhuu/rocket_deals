import PostCard from '@/components/post-card.tsx';
import { Button } from '@/components/ui/button.tsx';
import ClientCategoryService from '@/helpers/client-category-service.ts';
import { usePosts } from '@/lib/fetch-posts.ts';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useState } from 'react';

type Props = {
  categorySlug: string;
  currentDealId: number; // Pass the current post id here
};

export const MoreCategoryDeals = (props: Props) => {
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 5;

  const { data: categoryData, isLoading } = usePosts({
    page: currentPage,
    limit,
    filters: { datePosted: '1w', categories: [props.categorySlug] },
    sortOrder: 'popularity_desc',
  });

  const categoryName = ClientCategoryService.slugMap[props.categorySlug].name;
  const totalPages = categoryData ? Math.ceil(categoryData.total / limit) : 1;

  if (isLoading) {
    return (
      <div className="mt-8 sm:mt-12 flex justify-center items-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Filter out the current deal
  const filteredPosts = categoryData?.posts.filter(
    (post) => post.id !== props.currentDealId,
  );

  return (
    <div className="mt-8 sm:mt-12">
      <div className="flex items-center justify-between mb-4 px-1 sm:px-2">
        <h2 className="text-lg font-semibold">More {categoryName} Deals</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              if (currentPage > 1) {
                setCurrentPage(currentPage - 1);
              }
            }}
            disabled={currentPage === 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => {
              if (categoryData && currentPage < totalPages) {
                setCurrentPage(currentPage + 1);
              }
            }}
            disabled={categoryData ? currentPage >= totalPages : true}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div
        className="flex overflow-x-auto gap-4 pb-4 scroll-smooth hide-scrollbar"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {filteredPosts?.map((post) => (
          <div key={post.id} className="flex-none w-[220px]">
            <PostCard post={post} />
          </div>
        ))}
      </div>
      <div className="text-center text-sm text-muted-foreground">
        Page {currentPage} of {totalPages}
      </div>
    </div>
  );
};
