import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { formatSlug } from '@/helpers/format-store.ts';
import { useAuth } from '@/hooks/use-auth';
import { useBookmark } from '@/hooks/use-bookmark.ts';
import { useVote } from '@/hooks/use-vote.ts';
import { cn } from '@/lib/utils';
import { Post } from '@/types';
import { formatDistanceToNow } from 'date-fns';
import {
  Ban,
  Bookmark,
  Heart,
  MessageSquare,
  Share2,
  SquareChartGantt,
} from 'lucide-react';
import { Link } from 'wouter';

interface PostCardProps {
  post: Post;
  preview?: boolean;
}

export default function PostCard({ post, preview }: PostCardProps) {
  const createdAt = post.createdAt ? new Date(post.createdAt) : new Date();
  const isNew = Date.now() - createdAt.getTime() < 24 * 60 * 60 * 1000;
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

  // Wrapper component to conditionally render Links
  const LinkWrapper = ({
    children,
    href,
    className,
  }: {
    children: React.ReactNode;
    href?: string;
    className?: string;
  }) => {
    if (preview) {
      return <div className={cn('cursor-default', className)}>{children}</div>;
    }
    return (
      <Link href={href!} className={className}>
        {children}
      </Link>
    );
  };

  return (
    <Card className="group relative h-full flex flex-col overflow-hidden transition-all hover:bg-muted/30 hover:shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <CardHeader className="p-2.5 pb-1">
        <div className="flex flex-col">
          <span className="text-[11px] text-muted-foreground">
            Found by <span className="font-bold">{post.foundBy}</span>
          </span>
          <span className="text-[10px] text-muted-foreground">
            {formatDistanceToNow(new Date(post.createdAt), {
              addSuffix: true,
            })}
          </span>
        </div>
      </CardHeader>
      {post.status !== 'active' && (
        <div
          className={cn(
            'absolute top-1.5 right-1.5 z-10 text-[10px] px-1.5 py-0.5 rounded-full flex items-center gap-1',
            post.status === 'staff-review' && 'bg-blue-500 text-white',
            post.status === 'poster-review' && 'bg-yellow-500 text-black',
            post.status === 'ai-review' && 'bg-purple-500 text-white',
            post.status === 'expired' && 'bg-gray-500 text-white',
          )}
        >
          {post.status === 'staff-review' && (
            <SquareChartGantt className="h-2.5 w-2.5" />
          )}
          {post.status === 'poster-review' && (
            <SquareChartGantt className="h-2.5 w-2.5" />
          )}
          {post.status === 'ai-review' && (
            <SquareChartGantt className="h-2.5 w-2.5" />
          )}
          {post.status === 'expired' && <Ban className="h-2.5 w-2.5" />}
          {post.status.replace('-', ' ')}
        </div>
      )}

      <LinkWrapper href={`/post/${post.id}`} className="p-2.5">
        <div className="aspect-square relative overflow-hidden grid w-full h-full place-content-center self-start justify-center p-0 m-0 rounded-lg bg-muted">
          {isNew && (
            <span className="absolute top-1.5 right-1.5 z-10 bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded">
              New
            </span>
          )}
          <img
            src={post.imageUrl}
            alt={post.title}
            loading="lazy"
            className={cn(
              'absolute inset-0 w-full h-full object-contain transition-transform group-hover:scale-105',
              post.status === 'expired' && 'opacity-50',
            )}
          />
        </div>
      </LinkWrapper>

      <CardContent className="flex flex-col flex-grow p-2.5 min-h-0 overflow-hidden">
        <LinkWrapper href={`/post/${post.id}`}>
          <h3
            className={cn(
              'font-medium leading-tight text-sm group-hover:text-primary/80 transition-colors line-clamp-2 break-words',
              post.status === 'expired' && 'text-muted-foreground',
            )}
          >
            {post.title}
          </h3>
        </LinkWrapper>

        <div className="mt-auto min-w-0 overflow-hidden">
          <div className="flex items-baseline gap-1.5 flex-wrap">
            {post.subtitle ? (
              <span className="text-lg font-bold line-clamp-1">
                {post.subtitle}
              </span>
            ) : post.price != null ? (
              <>
                {Number(post.price) === 0 &&
                Number(post.originalPrice) === 0 ? (
                  <span
                    className={cn(
                      'text-base font-bold whitespace-nowrap',
                      post.status === 'expired' && 'text-muted-foreground',
                    )}
                  >
                    Free
                  </span>
                ) : (
                  <>
                    <span
                      className={cn(
                        'text-base font-bold whitespace-nowrap',
                        post.status === 'expired' && 'text-muted-foreground',
                      )}
                    >
                      ${post.price}
                    </span>
                    {Number(post.originalPrice) > Number(post.price) && (
                      <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                        <span className="text-xs text-red-600 line-through whitespace-nowrap">
                          ${post.originalPrice}
                        </span>
                        {((Number(post.originalPrice) - Number(post.price)) /
                          Number(post.originalPrice)) *
                          100 >=
                          50 && (
                          <span
                            role="img"
                            aria-label="hot deal"
                            className="text-xs flex-shrink-0"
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
          <div className="truncate">
            <span className="text-[10px] text-muted-foreground">
              {formatSlug(post.storeSlug)}
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-1.5 pt-0 flex items-center justify-between text-sm min-w-0 overflow-hidden">
        <div className="flex items-center gap-0.5 flex-shrink-0">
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
            className="h-6 px-1.5 text-xs flex-shrink-0"
            onClick={() =>
              !preview &&
              navigator.share({ url: window.location.href }).catch((err) => {
                console.log('Share canceled', err);
              })
            }
            disabled={preview}
          >
            <Share2 className="h-3 w-3" />
          </Button>
          {user && (
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                'h-6 px-1.5 text-xs flex-shrink-0',
                isBookmarked && 'text-yellow-500 hover:text-yellow-600',
              )}
              onClick={() => !preview && bookmark()}
              disabled={preview || isBookmarking}
            >
              <Bookmark
                className={cn(
                  'h-3 w-3 transition-colors',
                  isBookmarked && 'fill-current',
                )}
              />
            </Button>
          )}
        </div>

        <LinkWrapper href={`/post/${post.id}`}>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs gap-1 flex-shrink-0"
            disabled={preview}
          >
            <MessageSquare className="h-3 w-3" />
            {post.commentCount ? post.commentCount : ''}
          </Button>
        </LinkWrapper>
      </CardFooter>
    </Card>
  );
}
