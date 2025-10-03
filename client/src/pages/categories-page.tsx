import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'wouter';

import categories from '../../../shared-data/categories.json';

export default function CategoriesPage() {
  const [searchQuery, setSearchQuery] = useState('');

  // Filter categories based on the search query (case-insensitive)
  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div className="container max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col items-start gap-6">
        {/* Header: Title & Search Input */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Browse Categories
            </h1>
            <p className="text-muted-foreground mt-2">
              Explore deals across all categories to find the best savings
            </p>
          </div>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="mt-4 sm:mt-0 sm:ml-auto max-w-xs w-full"
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                placeholder="Search categories..."
                className="w-full pl-9 pr-4"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </form>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {filteredCategories.map((category) => (
            <Link key={category.slug} href={`/category/${category.slug}`}>
              <Card className="p-6 h-full cursor-pointer hover:bg-accent transition-colors group">
                <div className="flex flex-col h-full">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold group-hover:text-primary transition-colors">
                        {category.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {category.description}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
