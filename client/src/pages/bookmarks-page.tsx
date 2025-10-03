import PostCard from '@/components/post-card';
import { useAuth } from '@/hooks/use-auth';
import { Post } from '@/types';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';

export default function BookmarksPage() {
  const { user } = useAuth();

  const { data: bookmarkedPosts, isLoading } = useQuery<Post[]>({
    queryKey: ['/api/bookmarks'],
    enabled: !!user,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-6">My Bookmarks</h1>

      {bookmarkedPosts?.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          No bookmarked posts yet
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {bookmarkedPosts?.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}
