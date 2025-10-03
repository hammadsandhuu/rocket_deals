import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { useLayout } from '@/hooks/use-layout.tsx';
import { useTheme } from '@/hooks/use-theme';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { Layout, Theme, UserPreferences } from '@/types';
import * as Tabs from '@radix-ui/react-tabs';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Coffee,
  Flower,
  Grid,
  List,
  Loader2,
  Mail,
  Monitor,
  Moon,
  Sun,
} from 'lucide-react';
import { useState } from 'react';

import categoriesData from '../../../shared-data/categories.json';

function isMoreThanAMonthAgo(inputDate: Date) {
  const now = new Date();
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(now.getMonth() - 1);
  return inputDate < oneMonthAgo;
}

export default function AccountSettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { setTheme } = useTheme();
  const { layout, setLayout } = useLayout();
  const [newUsername, setNewUsername] = useState(user?.username || '');
  const { data: preferences, isLoading } = useQuery<UserPreferences>({
    queryKey: ['/api/user/preferences'],
    enabled: !!user,
  });

  const updatePreferencesMutation = useMutation({
    mutationFn: async (newPreferences: Partial<UserPreferences>) => {
      const response = await apiRequest(
        'PATCH',
        '/api/user/preferences',
        newPreferences,
      );
      const data = await response.json();
      return data as UserPreferences;
    },
    onSuccess: (data) => {
      // Update the cache with the returned data instead of refetching
      queryClient.setQueryData(['/api/user/preferences'], data);
      toast({
        title: 'Preferences updated',
        description: 'Your settings have been saved successfully.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const { mutate: updateUsername, status } = useMutation({
    mutationFn: async (username: string) => {
      await apiRequest('PATCH', '/api/user/create-username', { username });
    },
    onSuccess: () => {
      toast({
        title: 'Username updated',
        description: 'Your username has been updated successfully.',
      });
      window.location.reload();
    },
    onError: (error: Error) => {
      toast({
        title: 'Error updating username',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const isUpdatingUsername = status === 'pending';

  const usernameUpdateAllowed =
    !user?.username ||
    (user?.usernameChangeDate
      ? isMoreThanAMonthAgo(new Date(user.usernameChangeDate))
      : true);

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      // Make sure credentials are included
      return await fetch('/api/user', {
        method: 'DELETE',
        credentials: 'include',
      });
    },
    onSuccess: async (response: Response) => {
      // If fetch followed a redirect, response.redirected will be true
      if (response.redirected) {
        window.location.href = response.url;
        return;
      }
      const body = await response.json();
      toast({
        title: 'Account Deleted',
        description: body.message,
      });
      // Optionally, redirect manually if the server didn't trigger a redirect.
      window.location.href = '/';
    },
    onError: (error: Error) => {
      toast({
        title: 'Error deleting account',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  const handlePreferenceUpdate = (
    key: keyof UserPreferences,
    value: Theme | Layout,
  ) => {
    // If updating theme, use the ThemeProvider's setTheme function
    // and don't call updatePreferencesMutation
    if (key === 'theme') {
      setTheme(value as Theme);
      return;
    }

    // For other preferences, update them in the backend
    updatePreferencesMutation.mutate({
      [key]: value,
    } as Partial<UserPreferences>);
  };

  const handleEmailPreferenceUpdate = (
    key: keyof UserPreferences['emailPreferences'],
    value: boolean,
  ) => {
    if (preferences?.emailPreferences) {
      updatePreferencesMutation.mutate({
        emailPreferences: {
          ...preferences.emailPreferences,
          [key]: value,
        },
      });
    }
  };

  const handlePinnedCategoriesUpdate = (slug: string) => {
    const currentPinnedCategories = preferences?.pinnedCategories || [];
    const updatedCategories = currentPinnedCategories.includes(slug)
      ? currentPinnedCategories.filter((cat) => cat !== slug)
      : [...currentPinnedCategories, slug];

    updatePreferencesMutation.mutate({
      pinnedCategories: updatedCategories,
    });
  };

  return (
    <div className="container max-w-4xl mx-auto p-4">
      <h1 className="text-3xl font-bold mb-8">Account Settings</h1>
      <Tabs.Root defaultValue="general">
        <div className="flex flex-col md:flex-row">
          {/* Side Navigation: horizontal on mobile, vertical on desktop */}
          <Tabs.List
            className="flex flex-row md:flex-col space-x-2 md:space-x-0 md:space-y-2 w-full md:w-48 border-b md:border-b-0 md:border-r pb-2 md:pr-4"
            aria-label="Settings Navigation"
          >
            <Tabs.Trigger
              value="general"
              className="px-4 py-2 rounded hover:bg-muted data-[state=active]:bg-primary data-[state=active]:text-white"
            >
              General
            </Tabs.Trigger>
            <Tabs.Trigger
              value="notifications"
              className="px-4 py-2 rounded hover:bg-muted data-[state=active]:bg-primary data-[state=active]:text-white"
            >
              Notifications
            </Tabs.Trigger>
            <Tabs.Trigger
              value="favorites"
              className="px-4 py-2 rounded hover:bg-muted data-[state=active]:bg-primary data-[state=active]:text-white"
            >
              Favorites
            </Tabs.Trigger>
          </Tabs.List>

          {/* Content Areas */}
          <div className="flex-1 pt-4 md:pt-0 md:pl-6">
            <Tabs.Content value="general" className="space-y-6">
              {/* Username Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Username</CardTitle>
                  <CardDescription>
                    This is the only information that will be shared publicly
                    should you choose to engage in the community.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Label className="block mb-2">
                    Last edited:{' '}
                    {user?.usernameChangeDate
                      ? new Date(user.usernameChangeDate).toDateString()
                      : 'never'}
                    {!usernameUpdateAllowed && (
                      <p className="text-xs text-muted-foreground mt-1">
                        You can update your username only once a month.
                      </p>
                    )}
                  </Label>
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Enter your username"
                      className="w-full"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      disabled={!usernameUpdateAllowed}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    maximum 30 characters. Only letters, numbers, periods, and
                    underscores are allowed.
                  </p>
                  {usernameUpdateAllowed && (
                    <Button
                      onClick={() => updateUsername(newUsername)}
                      className="mt-4 px-4 py-2 bg-primary text-white rounded-md"
                      disabled={isUpdatingUsername}
                    >
                      {isUpdatingUsername ? 'Updating...' : 'Update Username'}
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Layout Preferences Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Layout Preferences</CardTitle>
                  <CardDescription>
                    Choose how you want to view deals
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="p-2 rounded-md bg-muted">
                        {preferences?.layout === 'grid' ? (
                          <Grid className="h-5 w-5" />
                        ) : (
                          <List className="h-5 w-5" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <Label>Deal Layout</Label>
                        <p className="text-sm text-muted-foreground">
                          Choose between grid or list view
                        </p>
                      </div>
                    </div>
                    <Select
                      value={layout}
                      onValueChange={(value: 'grid' | 'list') =>
                        setLayout(value)
                      }
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Select layout" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="grid">Grid View</SelectItem>
                        <SelectItem value="list">List View</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Theme Preferences Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Theme Preferences</CardTitle>
                  <CardDescription>
                    Customize the appearance of Rocket Deals
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="p-2 rounded-md bg-muted">
                        {preferences?.theme === 'dark' ? (
                          <Moon className="h-5 w-5" />
                        ) : preferences?.theme === 'light' ? (
                          <Sun className="h-5 w-5" />
                        ) : preferences?.theme === 'latte' ||
                          preferences?.theme === 'frappe' ||
                          preferences?.theme === 'macchiato' ||
                          preferences?.theme === 'mocha' ? (
                          <Coffee className="h-5 w-5" />
                        ) : preferences?.theme === 'rose-pine' ||
                          preferences?.theme === 'rose-pine-moon' ||
                          preferences?.theme === 'rose-pine-dawn' ? (
                          <Flower className="h-5 w-5" />
                        ) : preferences?.theme === 'solarized-dark' ? (
                          <Moon className="h-5 w-5" />
                        ) : (
                          <Monitor className="h-5 w-5" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <Label>Theme</Label>
                        <p className="text-sm text-muted-foreground">
                          Choose your preferred theme
                        </p>
                      </div>
                    </div>
                    <Select
                      value={preferences?.theme}
                      onValueChange={(
                        value:
                          | 'light'
                          | 'dark'
                          | 'system'
                          | 'latte'
                          | 'frappe'
                          | 'macchiato'
                          | 'mocha'
                          | 'rose-pine'
                          | 'rose-pine-moon'
                          | 'rose-pine-dawn'
                          | 'solarized-dark',
                      ) => handlePreferenceUpdate('theme', value)}
                    >
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Select theme" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="system">System</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="latte">Latte (Beta)</SelectItem>
                        <SelectItem value="frappe">Frappe (Beta)</SelectItem>
                        <SelectItem value="macchiato">
                          Macchiato (Beta)
                        </SelectItem>
                        <SelectItem value="mocha">Mocha (Beta)</SelectItem>
                        <SelectItem value="rose-pine">
                          Rosé Pine (Beta)
                        </SelectItem>
                        <SelectItem value="rose-pine-moon">
                          Rosé Pine Moon (Beta)
                        </SelectItem>
                        <SelectItem value="rose-pine-dawn">
                          Rosé Pine Dawn (Beta)
                        </SelectItem>
                        <SelectItem value="solarized-dark">
                          Solarized Dark (Beta)
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Delete Account Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-destructive">
                    Delete Account
                  </CardTitle>
                  <CardDescription>
                    Warning: This action is irreversible. Your username will
                    never be able to be used again, and all your settings will
                    be cleared.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="destructive" className="mt-4">
                        Delete Account
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="text-destructive">
                          Confirm Account Deletion
                        </DialogTitle>
                        <DialogDescription>
                          Are you sure you want to delete your account? This
                          action is irreversible. Your username will never be
                          used again, and all your settings will be cleared.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button variant="ghost">Cancel</Button>
                        <Button
                          variant="destructive"
                          onClick={() => deleteAccountMutation.mutate()}
                          disabled={deleteAccountMutation.isPending}
                        >
                          {deleteAccountMutation.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Deleting...
                            </>
                          ) : (
                            'Delete Account'
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardContent>
              </Card>
            </Tabs.Content>

            <Tabs.Content
              value="notifications"
              className="space-y-6 relative overflow-hidden pt-6"
            >
              {/* Notifications Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Notification Settings</CardTitle>
                  <CardDescription>
                    Manage your email notifications
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="p-2 rounded-md bg-muted">
                        <Mail className="h-5 w-5" />
                      </div>
                      <div className="space-y-0.5">
                        <Label>Deal Alerts</Label>
                        <p className="text-sm text-muted-foreground">
                          Get notified about new deals in your favorite
                          categories
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={preferences?.emailPreferences?.dealAlerts}
                      onCheckedChange={(checked) =>
                        handleEmailPreferenceUpdate('dealAlerts', checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Newsletter</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive our weekly newsletter with top deals
                      </p>
                    </div>
                    <Switch
                      checked={preferences?.emailPreferences?.newsletter}
                      onCheckedChange={(checked) =>
                        handleEmailPreferenceUpdate('newsletter', checked)
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Price Drop Alerts</Label>
                      <p className="text-sm text-muted-foreground">
                        Get notified when prices drop on items you're watching
                      </p>
                    </div>
                    <Switch
                      checked={preferences?.emailPreferences?.priceDrops}
                      onCheckedChange={(checked) =>
                        handleEmailPreferenceUpdate('priceDrops', checked)
                      }
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Overlay to disable interactions */}
              <div className="absolute inset-0 bg-white/15 flex items-center justify-center z-50 pointer-events-auto">
                <h1 className="text-4xl font-bold text-primary">Coming Soon</h1>
              </div>
            </Tabs.Content>

            <Tabs.Content value="favorites" className="space-y-6">
              {/* Favorite Categories Card */}
              <Card>
                <CardHeader>
                  <CardTitle>Favorite Categories</CardTitle>
                  <CardDescription>
                    Choose your favorite categories, this will influence your
                    feed.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {categoriesData.map((category) => (
                    <div
                      key={category.slug}
                      className="flex items-center justify-between"
                    >
                      <Label>{category.name}</Label>
                      <Switch
                        checked={
                          preferences?.pinnedCategories?.includes(
                            category.slug,
                          ) ?? false
                        }
                        onCheckedChange={() =>
                          handlePinnedCategoriesUpdate(category.slug)
                        }
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </Tabs.Content>
          </div>
        </div>
      </Tabs.Root>
    </div>
  );
}
