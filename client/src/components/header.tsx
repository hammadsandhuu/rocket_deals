import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import clientCategoryService from '@/helpers/client-category-service';
import {
  canViewModerationDashboard,
  canViewStaffDashboard,
} from '@/helpers/permissions';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import {
  BellRing,
  Bookmark,
  ChevronRight,
  FilePenIcon,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Rocket,
  Search,
  Settings,
  ShieldCheck,
  UserCircle,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';

import {
  LoginRedirect,
  LogoutRedirect,
  RegisterRedirect,
} from './navigation/login-navigation';
import { NotificationMenu } from './notification-menu';

// Fixed pages that always appear at the top.
const fixedPages = [
  { name: 'Home', href: '/' },
  { name: 'For You', href: '/for-you' },
  { name: 'Popular', href: '/popular' },
  { name: 'Trending', href: '/trending' },
];

// Dynamic category links from your service.
const dynamicCategories = clientCategoryService.categories.map((category) => ({
  name: category.name,
  href: `/category/${category.slug}`,
  key: category.slug,
}));

export default function Header() {
  const { user } = useAuth();
  const [location] = useLocation();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleNavigation = (href: string) => {
    setIsSidebarOpen(false); // Close sidebar after navigation
    setLocation(href);
  };

  // Check if a link is active based on the current location.
  const isActive = (href: string) => location === href;

  // For the normal (non-search) view, limit categories to the first 15.
  const limitedDynamicCategories = dynamicCategories.slice(0, 15);

  // Sidebar filtering for categories and stores.
  // Use the new searchCategories method to get both categories and subcategories
  const searchResults =
    clientCategoryService.searchCategories(sidebarSearchQuery);
  const filteredCategories = searchResults.categories.map((cat) => ({
    name: cat.name,
    href: `/category/${cat.slug}`,
    key: cat.slug,
  }));

  const filteredSubCategories = searchResults.subCategories.map((subCat) => ({
    name: subCat.name,
    href: `/category/${subCat.parentSlug}`,
    key: `${subCat.parentSlug}-${subCat.name}`,
    parentCategory: subCat.parentCategory,
  }));

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container max-w-7xl mx-auto">
        <div className="flex h-16 items-center justify-between px-4 gap-2">
          <div className="flex items-center gap-2 shrink-0">
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Open menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-80 p-0">
                <div className="flex flex-col h-[100vh]">
                  <SheetHeader className="p-4 border-b">
                    <SheetTitle>Browse</SheetTitle>
                  </SheetHeader>
                  <div className="flex-1 overflow-y-auto">
                    <div className="p-4 space-y-6">
                      {/* Sidebar Search */}
                      <div>
                        <Input
                          type="search"
                          placeholder="Search categories"
                          value={sidebarSearchQuery}
                          onChange={(e) =>
                            setSidebarSearchQuery(e.target.value)
                          }
                        />
                      </div>
                      {sidebarSearchQuery.trim() !== '' ? (
                        // Render search results when a query is entered
                        <div className="space-y-4">
                          <h3 className="text-sm font-medium text-muted-foreground">
                            Search Results
                          </h3>
                          {filteredCategories.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground">
                                Categories
                              </h4>
                              <div className="space-y-1">
                                {filteredCategories.map((cat) => (
                                  <button
                                    key={cat.key}
                                    onClick={() => handleNavigation(cat.href)}
                                    className={cn(
                                      'flex items-center w-full px-2 py-1.5 text-sm hover:bg-accent rounded-md',
                                      isActive(cat.href) &&
                                        'bg-accent/50 font-medium text-accent-foreground',
                                    )}
                                  >
                                    {cat.name}
                                    <ChevronRight className="h-4 w-4 ml-auto" />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          {filteredSubCategories.length > 0 && (
                            <div>
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground">
                                Subcategories
                              </h4>
                              <div className="space-y-1">
                                {filteredSubCategories.map((subCat) => (
                                  <button
                                    key={subCat.key}
                                    onClick={() =>
                                      handleNavigation(subCat.href)
                                    }
                                    className={cn(
                                      'flex items-start w-full px-2 py-1.5 text-sm hover:bg-accent rounded-md',
                                      isActive(subCat.href) &&
                                        'bg-accent/50 font-medium text-accent-foreground',
                                    )}
                                  >
                                    <div className="flex flex-col items-start">
                                      <span>{subCat.name}</span>
                                      <span className="text-xs text-muted-foreground">
                                        {subCat.parentCategory}
                                      </span>
                                    </div>
                                    <ChevronRight className="h-4 w-4 ml-auto" />
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          {filteredCategories.length === 0 &&
                            filteredSubCategories.length === 0 && (
                              <div className="text-sm text-muted-foreground">
                                No results found
                              </div>
                            )}
                        </div>
                      ) : (
                        <>
                          {/* Fixed Pages Section */}
                          <div>
                            <div className="space-y-1">
                              {fixedPages.map((page) => (
                                <button
                                  key={page.href}
                                  onClick={() => handleNavigation(page.href)}
                                  className={cn(
                                    'flex items-center w-full px-2 py-1.5 text-sm hover:bg-accent rounded-md',
                                    isActive(page.href) &&
                                      'bg-accent/50 font-medium text-accent-foreground',
                                  )}
                                >
                                  {page.name}
                                  <ChevronRight className="h-4 w-4 ml-auto" />
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Popular Categories Section */}
                          <div>
                            <h3 className="text-sm font-medium text-muted-foreground mb-2">
                              POPULAR CATEGORIES
                            </h3>
                            <div className="space-y-1">
                              {limitedDynamicCategories.map((category) => (
                                <button
                                  key={category.key}
                                  onClick={() =>
                                    handleNavigation(category.href)
                                  }
                                  className={cn(
                                    'flex items-center w-full px-2 py-1.5 text-sm hover:bg-accent rounded-md',
                                    isActive(category.href) &&
                                      'bg-accent/50 font-medium text-accent-foreground',
                                  )}
                                >
                                  {category.name}
                                  <ChevronRight className="h-4 w-4 ml-auto" />
                                </button>
                              ))}
                              <button
                                onClick={() => handleNavigation('/categories')}
                                className={cn(
                                  'flex items-center justify-between w-full px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent rounded-md',
                                  isActive('/categories') &&
                                    'bg-accent/50 font-medium text-accent-foreground',
                                )}
                              >
                                More Categories
                                <ChevronRight className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="border-t p-4">
                    <div className="space-y-1">
                      <button
                        onClick={() => handleNavigation('/stores')}
                        className={cn(
                          'flex items-center justify-between w-full px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent rounded-md',
                          isActive('/stores') &&
                            'bg-accent/50 font-medium text-accent-foreground',
                        )}
                      >
                        View All Stores
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleNavigation('/terms-of-service')}
                        className={cn(
                          'block w-full px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent rounded-md text-left',
                          isActive('/terms-of-service') &&
                            'bg-accent/50 font-medium text-accent-foreground',
                        )}
                      >
                        Terms of Service
                      </button>
                      <button
                        onClick={() => handleNavigation('/privacy-policy')}
                        className={cn(
                          'block w-full px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent rounded-md text-left',
                          isActive('/privacy-policy') &&
                            'bg-accent/50 font-medium text-accent-foreground',
                        )}
                      >
                        Privacy Policy
                      </button>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Link href="/" className="flex items-center gap-2">
              <Rocket className="h-5 w-5 text-primary" />
              <span className="font-bold text-xl">
                <span className="hidden sm:inline">Rocket Deals</span>
                <span className="sm:hidden">RD</span>
              </span>
            </Link>
          </div>

          <form onSubmit={handleSearch} className="flex-1 mx-2 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                type="search"
                placeholder="Search deals..."
                className="w-full pl-9 pr-4"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="lg:hidden" asChild>
              <Link href="/submit">
                <Plus className="h-5 w-5" />
                <span className="sr-only">Create Post</span>
              </Link>
            </Button>

            <div className="hidden lg:flex items-center gap-2">
              <Button className="h-9" asChild>
                <Link href="/submit">Create Post</Link>
              </Button>
            </div>

            <NotificationMenu />

            {/* Always show the user icon as dropdown trigger */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-9 w-9">
                  <UserCircle className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {user ? (
                  <>
                    <DropdownMenuLabel asChild>
                      <Link
                        href="/profile"
                        className="cursor-pointer flex items-center gap-2 px-2 py-2 rounded-md hover:bg-accent transition-colors"
                      >
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">
                            {user.givenName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            View Profile
                          </span>
                        </div>
                      </Link>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link
                        href="/bookmarks"
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Bookmark className="h-4 w-4" />
                        My Bookmarks
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        href="/deal-alerts"
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <BellRing className="h-4 w-4" />
                        Deal Alerts
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        href="/account/settings"
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <Settings className="h-4 w-4" />
                        Settings
                      </Link>
                    </DropdownMenuItem>
                    {canViewModerationDashboard(user) && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link
                            href="/staff/moderation"
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            Moderation Dashboard
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    {canViewStaffDashboard(user) && (
                      <>
                        <DropdownMenuItem asChild>
                          <Link
                            href="/staff/dashboard"
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <FilePenIcon className="h-4 w-4" />
                            Staff Dashboard
                          </Link>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="flex items-center gap-2 cursor-pointer"
                      onClick={() => LogoutRedirect()}
                    >
                      <LogOut className="h-4 w-4" />
                      Log Out
                    </DropdownMenuItem>
                  </>
                ) : (
                  <>
                    <DropdownMenuItem asChild>
                      <a
                        onClick={() => RegisterRedirect()}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <UserPlus className="h-4 w-4" />
                        Register
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <a
                        onClick={() => LoginRedirect()}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <LogIn className="h-4 w-4" />
                        Sign In
                      </a>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  );
}
