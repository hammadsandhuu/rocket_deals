import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { formatSlug } from '@/helpers/format-store.ts';
import { useAuth } from '@/hooks/use-auth';
import { useBookmark } from '@/hooks/use-bookmark.ts';
import { useVote } from '@/hooks/use-vote.ts';
import { cn } from '@/lib/utils';
import { Post } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import { Ban, Bookmark, Heart, MessageSquare, Share2 } from 'lucide-react';
import { Link } from 'wouter';

interface PostListCardProps {
  post: Post;
}

export default function PostListCard({ post }: PostListCardProps) {
  const { user } = useAuth();

  // Use the custom hooks for voting and bookmarking.
  const { voteScore, userVote, vote, isVoting } = useVote({
    postId: post.id,
    initialUserVote: post.userVote,
    initialVoteScore: post.votes,
    voteAggregatedAt: post.voteAggregatedAt,
    userVoteUpdatedAt: post.userVoteUpdatedAt,
  });
  const { isBookmarked, bookmark, isBookmarking } = useBookmark({
    postId: post.id,
    initialIsBookmarked: post.isBookmarked,
  });

  const createdAt = post.createdAt ? new Date(post.createdAt) : new Date();
  const isNew = Date.now() - createdAt.getTime() < 24 * 60 * 60 * 1000;

  return (
    <Card
      className={cn(
        'group relative flex gap-3 p-3 transition-all hover:bg-muted/30 hover:shadow-[0_1px_2px_rgba(0,0,0,0.05)]',
        post.status === 'expired' && 'opacity-80',
      )}
    >
      <Link href={`/post/${post.id}`} className="flex-shrink-0 p-2.5">
        <div className="relative w-28 h-28 overflow-hidden rounded-md grid place-content-center self-start justify-center p-0 m-0 bg-muted">
          <img
            src={post.imageUrl}
            alt={post.title}
            loading="lazy"
            className={cn(
              'absolute inset-0 w-full h-full object-contain transition-transform group-hover:scale-105',
              post.status === 'expired' && 'opacity-50',
            )}
          />
          {isNew && (
            <span className="absolute top-1.5 left-1.5 z-10 bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded">
              New
            </span>
          )}
        </div>
      </Link>

      <div className="flex-grow flex flex-col min-w-0">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <Link href={`/post/${post.id}`} className="min-w-0">
            <h3
              className={cn(
                'text-sm font-medium leading-tight line-clamp-2',
                post.status === 'expired' && 'text-muted-foreground',
              )}
            >
              {post.title}
            </h3>
          </Link>
          {post.status === 'expired' && (
            <span className="bg-destructive/90 text-destructive-foreground text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-1 whitespace-nowrap">
              <Ban className="h-2.5 w-2.5" />
              Expired
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 mb-1">
          <span className="text-[11px] text-muted-foreground">
            Found by <span className="font-bold">{post.foundBy}</span>
          </span>
          <span className="text-[10px] text-muted-foreground">
            {formatDistanceToNow(new Date(post.createdAt), {
              addSuffix: true,
            })}
          </span>
        </div>

        <div className="flex items-baseline gap-2 flex-wrap">
          {post.subtitle ? (
            <div className="flex items-baseline justify-between w-full">
              <span className="text-lg font-bold line-clamp-1">
                {post.subtitle}
              </span>
            </div>
          ) : post.price != null ? (
            <>
              {Number(post.price) === 0 && Number(post.originalPrice) === 0 ? (
                <span
                  className={cn(
                    'text-base font-bold',
                    post.status === 'expired' && 'text-muted-foreground',
                  )}
                >
                  Free
                </span>
              ) : (
                <>
                  <span
                    className={cn(
                      'text-base font-bold',
                      post.status === 'expired' && 'text-muted-foreground',
                    )}
                  >
                    ${post.price}
                  </span>
                  {Number(post.originalPrice) > Number(post.price) && (
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-red-600 line-through">
                        ${post.originalPrice}
                      </span>
                      {((Number(post.originalPrice) - Number(post.price)) /
                        Number(post.originalPrice)) *
                        100 >=
                        50 && (
                        <span
                          role="img"
                          aria-label="hot deal"
                          className="text-xs"
                        >
                          🔥
                        </span>
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          ) : null}
        </div>

        {post.storeSlug && (
          <span className="text-[10px] text-muted-foreground mt-0.5">
            {formatSlug(post.storeSlug)}
          </span>
        )}

        <p className="text-xs text-muted-foreground line-clamp-2 mt-1 mb-2">
          {post.content}
        </p>

        <div className="flex items-center gap-2 mt-auto">
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              'h-6 px-1.5 text-xs gap-1 min-w-0',
              userVote === 1 && 'text-pink-500',
            )}
            disabled={!user || isVoting}
            onClick={() => vote(1)}
          >
            <Heart
              className={cn(
                'h-3 w-3 flex-shrink-0',
                userVote === 1 && 'fill-current',
              )}
            />
            <span className="truncate">{voteScore}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-1.5 text-xs"
            onClick={() =>
              navigator.share({ url: window.location.href }).catch((err) => {
                console.log('Share canceled', err);
              })
            }
          >
            <Share2 className="h-3 w-3" />
          </Button>
          {user && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-6 px-1.5 text-xs',
                isBookmarked && 'text-yellow-500 hover:text-yellow-600',
              )}
              onClick={bookmark}
              disabled={isBookmarking}
            >
              <Bookmark
                className={cn('h-3 w-3', isBookmarked && 'fill-current')}
              />
            </Button>
          )}
          <Link href={`/post/${post.id}`}>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-1.5 text-xs gap-1"
            >
              <MessageSquare className="h-3 w-3" />
              {post.commentCount ?? 0}
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
