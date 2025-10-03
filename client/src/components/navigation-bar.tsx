import clientCategoryService from '@/helpers/client-category-service';
import { cn } from '@/lib/utils';
import React from 'react';
import { Link, useLocation } from 'wouter';

const NAVIGATION_CATEGORY_NUMBER_OF_LINKS = 8;

function NavigationBar() {
  const [location] = useLocation();

  // Fixed links that should always appear first
  const fixedLinks = [
    { name: 'Home', href: '/' },
    { name: 'For You', href: '/for-you' },
    { name: 'Popular', href: '/popular' },
    { name: 'Trending', href: '/trending' },
  ];

  // Dynamic links from your category service
  const dynamicLinks = clientCategoryService.categories.map((category) => ({
    name: category.name,
    href: `/category/${category.slug}`,
    key: category.slug,
  }));

  // Combine fixed links with dynamic category links.
  // Fixed links come first.
  const links = [
    ...fixedLinks,
    ...dynamicLinks.slice(0, NAVIGATION_CATEGORY_NUMBER_OF_LINKS),
  ];

  // Helper to ensure the path starts with a slash.
  const normalizePath = (path: string) =>
    path.startsWith('/') ? path : `/${path}`;

  // Returns true if the current location matches the given href.
  const isActive = (href: string) => {
    return location === normalizePath(href);
  };

  return (
    <nav className="sticky top-16 z-30 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="relative w-full">
        {/* Scrollable container */}
        <div className="overflow-x-auto hide-scrollbar flex items-center">
          {/* Inner container for links */}
          <div className="inline-flex whitespace-nowrap pl-4 pr-4 py-2 mx-auto min-w-full lg:min-w-fit">
            {links.map((link, i) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'flex items-center px-4 py-1.5 text-sm transition-colors',
                  'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  'rounded-md hover:bg-accent hover:text-accent-foreground',
                  isActive(link.href)
                    ? 'font-semibold text-primary'
                    : 'font-medium',
                  i === 0 && '-ml-4',
                )}
              >
                {link.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default React.memo(NavigationBar);
