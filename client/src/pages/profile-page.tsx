import PostCard from '@/components/post-card';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/use-auth';
import { Comment, Post } from '@/types';
import { AvatarImage } from '@radix-ui/react-avatar';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import {
  Bookmark,
  Flag,
  Heart,
  Loader2,
  MessageSquare,
  Share2,
  Trophy,
} from 'lucide-react';
import { Link } from 'wouter';

interface UserAnalytics {
  sharedDealsCount: number;
  dealPointsCount: number;
  commentsCount: number;
  featuredDealsCount: number;
}

const LoadingSpinner = () => (
  <div className="w-full h-[200px] flex items-center justify-center">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

export default function ProfilePage() {
  const { user } = useAuth();

  // Fetch user's posts with loading state
  const { data: userPosts, isLoading: isLoadingPosts } = useQuery<Post[]>({
    queryKey: [`/api/user/posts`],
    enabled: !!user,
  });

  // Fetch user's bookmarks with loading state
  const { data: bookmarkedPosts, isLoading: isLoadingBookmarks } = useQuery<
    Post[]
  >({
    queryKey: ['/api/bookmarks'],
    enabled: !!user,
  });

  // Fetch user's comments with loading state
  const { data: userComments, isLoading: isLoadingComments } = useQuery<
    Comment[]
  >({
    queryKey: [`/api/user/comments`],
    enabled: !!user,
  });

  // Fetch user's analytics with loading state
  const { data: userAnalytics, isLoading: isLoadingUserAnalytics } =
    useQuery<UserAnalytics>({
      queryKey: [`/api/user/analytics`],
      enabled: !!user,
    });

  return (
    <div className="container max-w-7xl mx-auto p-4">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left column - Profile info & stats */}
        <div className="w-full lg:w-[300px] space-y-6">
          {/* Profile Card */}
          <Card className="p-6">
            <div className="flex flex-col items-center text-center">
              <h3 className="text-2xl font-semibold mb-1">
                {user?.username || 'no username set'}
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Member since{' '}
                {formatDistanceToNow(new Date(user?.createdAt || Date.now()), {
                  addSuffix: true,
                })}
              </p>
              <Link
                href="/account/settings"
                className="flex items-center gap-1.5"
              >
                <Button className="w-full">Edit Profile</Button>
              </Link>
            </div>
          </Card>

          {/* Stats Card */}
          <Card className="p-6">
            <h2 className="font-semibold mb-4">Statistics</h2>
            {isLoadingUserAnalytics ? (
              <LoadingSpinner />
            ) : (
              userAnalytics && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Share2 className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Shared Deals</p>
                      <p className="text-2xl font-semibold">
                        {userAnalytics.sharedDealsCount || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Heart className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Deal Points</p>
                      <p className="text-2xl font-semibold">
                        {userAnalytics.dealPointsCount || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <MessageSquare className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Comments</p>
                      <p className="text-2xl font-semibold">
                        {userAnalytics.commentsCount || 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-full">
                      <Trophy className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">Featured Deals</p>
                      <p className="text-2xl font-semibold">
                        {userAnalytics.featuredDealsCount || 'N/A'}
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}
          </Card>

          {/* Achievements Card */}
          <Card className="p-6">
            <h2 className="font-semibold mb-4">Achievements</h2>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="bg-yellow-500/10 p-2 rounded-full">
                  <Flag className="h-4 w-4 text-yellow-500" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">First Deal Posted</p>
                  <p className="text-xs text-muted-foreground">Feb 2024</p>
                </div>
              </div>
              {/* Add more achievements as needed */}
            </div>
          </Card>
        </div>

        {/* Right column - Tabs with content */}
        <div className="flex-1">
          <Tabs defaultValue="posts" className="w-full">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="posts" className="flex items-center gap-2">
                <Share2 className="h-4 w-4" />
                Posted Deals
              </TabsTrigger>
              <TabsTrigger value="saved" className="flex items-center gap-2">
                <Bookmark className="h-4 w-4" />
                Saved Deals
              </TabsTrigger>
              <TabsTrigger value="comments" className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                Comments
              </TabsTrigger>
            </TabsList>

            {/* Posted Deals Tab */}
            <TabsContent value="posts" className="mt-6">
              {isLoadingPosts ? (
                <LoadingSpinner />
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {userPosts &&
                    userPosts.map((post: Post) => (
                      <PostCard key={post.id} post={post} />
                    ))}
                </div>
              )}
            </TabsContent>

            {/* Saved Deals Tab */}
            <TabsContent value="saved" className="mt-6">
              {isLoadingBookmarks ? (
                <LoadingSpinner />
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {bookmarkedPosts &&
                    bookmarkedPosts.map((bookmark: Post) => (
                      <PostCard key={bookmark.id} post={bookmark} />
                    ))}
                </div>
              )}
            </TabsContent>

            {/* Comments Tab */}
            <TabsContent value="comments" className="mt-6">
              {isLoadingComments ? (
                <LoadingSpinner />
              ) : (
                <div className="space-y-4">
                  {userComments &&
                    userComments.map((comment: Comment) => (
                      <Link href={`/post/${comment.post.id}`} key={comment.id}>
                        <Card className="p-4 hover:bg-accent transition-colors cursor-pointer">
                          <div className="flex items-start gap-4">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={user?.profilePhotoUrl} />
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-baseline justify-between">
                                <h3 className="text-sm font-medium">
                                  {comment.post.title}
                                </h3>
                                <span className="text-xs text-muted-foreground">
                                  {formatDistanceToNow(
                                    comment.createdAt || new Date(),
                                    {
                                      addSuffix: true,
                                    },
                                  )}
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {comment.content}
                              </p>
                              <div className="mt-2 flex items-center gap-2">
                                <MessageSquare className="h-3 w-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  View Discussion
                                </span>
                              </div>
                              <div className="mt-2 flex items-center gap-2">
                                <Heart className="h-3 w-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {comment.votes} votes
                                </span>
                              </div>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
