import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/use-debounce';
import { useStores } from '@/lib/fetch-stores';
import { ArrowLeft, ArrowRight, Loader2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'wouter';

export default function StoresPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 12;

  // Fetch stores from the database with pagination and search
  const { data, isPending, error } = useStores({
    page: currentPage,
    limit: PAGE_SIZE,
    search: debouncedSearch,
  });

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  if (isPending) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error) {
    return <div className="container mx-auto p-4">Error loading stores</div>;
  }

  const { stores, total } = data || { stores: [], total: 0 };
  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="container max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col items-start gap-6">
        {/* Header: Title & Search Input */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Browse Stores</h1>
            <p className="text-muted-foreground mt-2">
              Find the best deals from your favorite retailers
            </p>
          </div>
          <div className="mt-4 sm:mt-0 sm:ml-auto max-w-xs w-full">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                placeholder="Search stores..."
                className="w-full pl-9 pr-4"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Stores Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {stores.map((store) => (
            <Link key={store.slug} href={`/store/${store.slug}`}>
              <Card className="p-6 h-full cursor-pointer hover:bg-accent transition-colors group">
                <div className="flex flex-col h-full">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {store.iconUrl && (
                        <img
                          src={store.iconUrl}
                          alt={`${store.name} Logo`}
                          className="w-8 h-8 object-contain"
                        />
                      )}
                      <div>
                        <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">
                          {store.name}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {store.description}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="w-full flex items-center justify-center gap-2 mt-8">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>
            <div className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
