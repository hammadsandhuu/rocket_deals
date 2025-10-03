import { Toaster } from '@/components/ui/toaster';
import { PostsStateProvider } from '@/hooks/use-posts-state.tsx';
import AccountSettingsPage from '@/pages/account-settings';
import BookmarksPage from '@/pages/bookmarks-page';
import CategoriesPage from '@/pages/categories-page';
import CategoryPage from '@/pages/category-page';
import DealAlertsPage from '@/pages/deal-alerts-page';
import ForYouPage from '@/pages/for-you-page';
import HomePage from '@/pages/home-page';
import ModerationDashboard from '@/pages/moderation-dashboard';
import NotFound from '@/pages/not-found';
import PostPage from '@/pages/post-page';
import PrivacyPolicyPage from '@/pages/privacy-policy';
import ProfilePage from '@/pages/profile-page';
import SearchPage from '@/pages/search-page';
import StorePage from '@/pages/store-page';
import StoresPage from '@/pages/stores-page';
import SubmitPage from '@/pages/submit-page';
import TermsOfServicePage from '@/pages/terms-of-service';
import TrendingPage from '@/pages/trending-page';
import Unauthorised from '@/pages/unauthorised.tsx';
import { QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch } from 'wouter';

import Footer from './components/footer';
import Header from './components/header';
import NavigationBar from './components/navigation-bar';
import clientCategoryService from './helpers/client-category-service';
import { AuthProvider } from './hooks/use-auth';
import { CurrencyProvider } from './hooks/use-currency';
import { LayoutProvider } from './hooks/use-layout';
import { ThemeProvider } from './hooks/use-theme';
import { ProtectedRoute } from './lib/protected-route';
import { queryClient } from './lib/queryClient';
import BugReportPage from './pages/bug-report-page';
import EditPage from './pages/edit-page';
import NotificationsPage from './pages/notifications';
import PopularPage from './pages/popular-page';
import StaffDashboard from './pages/staff-page';
import { Theme } from './types';

function Router() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <NavigationBar />
      <div className="container mx-auto px-3 sm:px-4 py-3 max-w-[1600px] flex-1">
        <div className="mx-2 sm:mx-4 md:mx-[5%]">
          <main>
            <Switch>
              <Route path="/" component={HomePage} />
              <Route path="/for-you" component={ForYouPage} />
              <Route path="/popular" component={PopularPage} />
              <Route path="/trending" component={TrendingPage} />
              <Route path="/post/:id" component={PostPage} />
              <Route path="/search" component={SearchPage} />
              <Route path="/categories" component={CategoriesPage} />
              {Object.keys(clientCategoryService.slugMap).map(
                (categorySlug) => (
                  <Route key={categorySlug} path={`/category/${categorySlug}`}>
                    {() => <CategoryPage categorySlug={categorySlug} />}
                  </Route>
                ),
              )}
              <Route path="/stores" component={StoresPage} />
              <Route path="/store/:slug" component={StorePage} />
              <Route path="/privacy-policy" component={PrivacyPolicyPage} />
              <Route path="/terms-of-service" component={TermsOfServicePage} />
              <Route path="/bug-report" component={BugReportPage} />
              <ProtectedRoute path="/submit" component={SubmitPage} />
              <ProtectedRoute path="/edit-post/:id" component={EditPage} />
              <ProtectedRoute
                path="/account/settings"
                component={AccountSettingsPage}
              />
              <ProtectedRoute path="/bookmarks" component={BookmarksPage} />
              <ProtectedRoute
                path="/notifications"
                component={NotificationsPage}
              />
              <ProtectedRoute path="/profile" component={ProfilePage} />
              <ProtectedRoute path="/deal-alerts" component={DealAlertsPage} />
              <ProtectedRoute
                path="/staff/dashboard"
                component={StaffDashboard}
              />
              <ProtectedRoute
                path="/staff/moderation/:tab?"
                component={ModerationDashboard}
              />
              <Route path="/unauthorised" component={Unauthorised} />
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}

function App() {
  const storedTheme =
    typeof window !== 'undefined'
      ? (localStorage.getItem('theme') as Theme) || 'system'
      : 'system';

  // if redirected from login
  const nextUrl = localStorage.getItem('nextUrl');
  if (nextUrl) {
    localStorage.removeItem('nextUrl');
    window.location.replace(nextUrl);
  }

  return (
    <PostsStateProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider defaultTheme={storedTheme}>
            <CurrencyProvider>
              <LayoutProvider>
                <Router />
                <Toaster />
              </LayoutProvider>
            </CurrencyProvider>
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </PostsStateProvider>
  );
}

export default App;
