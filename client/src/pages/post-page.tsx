import {
  CommentSortDropdown,
  CommentSortOption,
} from '@/components/comment-sort-dropdown';
import DealDescription from '@/components/deal-description';
import { MoreCategoryDeals } from '@/components/more-category-deals.tsx';
import { LoginRedirect } from '@/components/navigation/login-navigation';
import PopularDealsSidebar from '@/components/popular-deals-sidebar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import ClientCategoryService from '@/helpers/client-category-service';
import { getCurrencyFlag } from '@/helpers/get-currency-flag';
import { useAuth } from '@/hooks/use-auth';
import { useBookmark } from '@/hooks/use-bookmark';
import { useCurrency } from '@/hooks/use-currency';
import { useToast } from '@/hooks/use-toast';
import { useVote } from '@/hooks/use-vote';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { cn } from '@/lib/utils';
import { Comment, PostImage, PostStatuses, Store } from '@/types';
import { useMutation, useQuery } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Ban,
  Bookmark as BookmarkIcon,
  ChevronLeft,
  ChevronRight,
  Edit,
  ExternalLink,
  Flag,
  Loader2,
  MessageSquare,
  MoreVertical,
  RefreshCw,
  Search,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import React, { lazy, Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useRoute } from 'wouter';

const CommentThread = lazy(() => import('@/components/comment-thread'));

interface PostUser {
  username: string;
}

interface PostDetails {
  subCategorySlug: string;
  id: number;
  title: string;
  content: string;
  imageUrl?: string;
  price: number;
  originalPrice: number;
  storeSlug: string;
  status: PostStatuses;
  categorySlug: string;
  createdAt: string;
  expiredAt?: string;
  dealUrl?: string;
  votes: number;
  comments: Comment[];
  user: PostUser;
  images?: PostImage[];
  userVote: number;
  isBookmarked?: boolean;
  hasReported?: boolean;
  isOwner?: boolean;
  edited: boolean;
  voteAggregatedAt: string; // ISO string or Date, adjust based on your parsing
  userVoteUpdatedAt: string | null; // ISO string or Date
  store: Store;
}

type CommentFormData = {
  content: string;
  parentId?: number;
};

const reportReasons = [
  { id: 'spam', label: 'Spam or Misleading' },
  { id: 'duplicate', label: 'Duplicate Post' },
  { id: 'harmful', label: 'Harmful or Dangerous Content' },
  { id: 'inappropriate', label: 'Inappropriate Content' },
  { id: 'expired', label: 'Deal is Expired' },
  { id: 'other', label: 'Other' },
];

// Helper function to nest comments based on parentId.
function nestComments(comments: Comment[]): Comment[] {
  const commentMap = new Map<number, Comment & { replies: Comment[] }>();
  const nested: (Comment & { replies: Comment[] })[] = [];

  comments.forEach((comment) => {
    commentMap.set(comment.id, { ...comment, replies: [] });
  });

  commentMap.forEach((comment) => {
    if (comment.parentId) {
      const parent = commentMap.get(comment.parentId);
      if (parent) {
        parent.replies.push(comment);
      } else {
        nested.push(comment);
      }
    } else {
      nested.push(comment);
    }
  });
  return nested;
}

export default function PostPage() {
  const [_, setLocation] = useLocation();
  const [, params] = useRoute('/post/:id');
  const { user } = useAuth();
  const { currency } = useCurrency();
  const { toast } = useToast();
  const postId = params?.id;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<CommentSortOption>('Top');
  const [selectedReportReason, setSelectedReportReason] = useState<string>('');
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [activeReplyId, setActiveReplyId] = useState<number | null>(null);

  const currencyFlag = getCurrencyFlag(currency);

  const form = useForm<CommentFormData>({
    defaultValues: {
      content: '',
    },
  });

  // Mutation to delete a post.
  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('DELETE', `/api/posts/${postId}`);
    },
    onSuccess: () => {
      toast({
        title: 'Post Deleted',
        description: 'Your post has been successfully deleted.',
      });
      window.location.href = '/';
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Query to fetch the post details.
  const { data: post, isLoading: isLoadingPost } = useQuery<PostDetails>({
    queryKey: [`/api/posts/${postId}`],
    enabled: !!postId,
  });

  // Query to fetch comments.
  const { data: comments, isLoading: isLoadingComments } = useQuery<Comment[]>({
    queryKey: [`/api/posts/${postId}/comments`],
    enabled: !!postId,
  });

  // Filter comments based on search query.
  const filteredComments =
    searchQuery && comments
      ? comments.filter(
          (comment) =>
            (comment.parentId === null &&
              comment.content
                .toLowerCase()
                .includes(searchQuery.toLowerCase())) ||
            comment.username.toLowerCase().includes(searchQuery.toLowerCase()),
        )
      : comments;

  const sortedComments = (filteredComments || []).slice().sort((a, b) => {
    switch (sortBy) {
      case 'Top':
        return b.votes - a.votes;
      case 'Controversial':
        return a.votes - b.votes;
      case 'New':
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      case 'Old':
        return (
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
      default:
        return 0;
    }
  });

  // Nest the flat comments into a tree.
  const nestedComments = nestComments(sortedComments);

  // Initialize the vote hook once post data is available.
  const { voteScore, userVote, vote, isVoting } = useVote({
    postId: Number(post?.id),
    initialUserVote: post?.userVote,
    initialVoteScore: post?.votes,
    voteAggregatedAt: post?.voteAggregatedAt,
    userVoteUpdatedAt: post?.userVoteUpdatedAt,
  });

  // Initialize the bookmark hook once post data is available.
  const { isBookmarked, bookmark, isBookmarking } = useBookmark({
    postId: Number(post?.id),
    initialIsBookmarked: post?.isBookmarked ?? false,
  });

  // Mutation to mark a post as expired.
  const expireMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('PATCH', `/api/posts/${postId}/expire`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/posts/${postId}`] });
      toast({
        title: 'Post marked as expired',
        description: 'The deal has been marked as expired.',
      });
    },
  });

  // Mutation to renew a post.
  const renewMutation = useMutation({
    mutationFn: async () => {
      await apiRequest('PATCH', `/api/posts/${postId}/renew`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/posts/${postId}`] });
      toast({
        title: 'Post Renewed',
        description: 'The deal has been marked as renewed.',
      });
    },
  });

  // Mutation to add a comment (top-level).
  const commentMutation = useMutation({
    mutationFn: async (data: CommentFormData) => {
      await apiRequest('POST', '/api/comments', {
        ...data,
        postId: parseInt(postId!),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [`/api/posts/${postId}/comments`],
      });
      form.reset();
      toast({
        title: 'Comment added',
        description: 'Your comment has been posted successfully.',
      });
    },
    onError: (error: Error) => {
      const errorString = error.message;
      const parts = errorString.split(/:\s(.+)/);
      const statusCode = parseInt(parts[0], 10);
      const errorMessage = JSON.parse(parts[1]).message;

      if (statusCode === 400) {
        toast({
          title: 'Comment not added',
          description: errorMessage,
        });
      } else {
        toast({
          title: 'Error',
          description: error.message,
          variant: 'destructive',
        });
        form.reset();
      }
    },
  });

  // Mutation to report a post.
  const reportMutation = useMutation({
    mutationFn: async (reason: string) => {
      await apiRequest('POST', `/api/reports/post/${postId}`, { reason });
    },
    onSuccess: () => {
      toast({
        title: 'Report Submitted',
        description: 'Thank you for helping keep our community safe.',
      });
      setIsReportDialogOpen(false);
      setSelectedReportReason('');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  if (isLoadingPost || isLoadingComments) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <Loader2 className="h-8 w-8 animate-spin text-border" />
      </div>
    );
  }

  if (!post) {
    return <div>Post not found</div>;
  }

  // Prepare images (combining main image and additional images).
  const allImages = post
    ? [
        ...(post.imageUrl
          ? [
              {
                imageUrl: post.imageUrl,
                sequence: 0,
                id: 0,
                postId: post.id,
                createdAt: new Date(),
              },
            ]
          : []),
        ...(post.images || [])
          .filter((img) => img.imageUrl !== post.imageUrl)
          .sort((a, b) => a.sequence - b.sequence),
      ]
    : [];
  const hasMultipleImages = allImages.length > 1;

  return (
    <div className="container px-2 sm:px-4 mx-auto">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 w-full lg:max-w-[70%]">
          {/* Post Detail Section */}
          <Card className="overflow-hidden border-0 shadow-lg bg-gradient-to-b from-card via-card/80 to-muted/5">
            <div className="flex flex-col md:flex-row">
              <div className="w-full md:w-[30%] bg-gradient-to-br from-background/50 to-muted/10">
                <div className="p-3 sm:p-6 space-y-4">
                  <div className="relative aspect-square rounded-xl overflow-hidden shadow-md ring-1 ring-border/10 bg-gradient-to-br from-muted/50 to-muted/20">
                    {allImages[currentImageIndex] ? (
                      <img
                        src={allImages[currentImageIndex].imageUrl}
                        alt={`${post.title} - Image ${currentImageIndex + 1}`}
                        className={cn(
                          'w-full h-full object-contain bg-black/5 backdrop-blur-sm',
                          post.status === 'expired' && 'opacity-50',
                        )}
                      />
                    ) : (
                      <div className="w-full h-full bg-muted/30 flex items-center justify-center rounded-md">
                        <span className="text-muted-foreground">
                          No image available
                        </span>
                      </div>
                    )}
                    {hasMultipleImages && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute left-2 top-1/2 -translate-y-1/2 bg-background/60 hover:bg-background/80 shadow-lg backdrop-blur-sm"
                          onClick={() =>
                            setCurrentImageIndex(
                              (i) =>
                                (i - 1 + allImages.length) % allImages.length,
                            )
                          }
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="absolute right-2 top-1/2 -translate-y-1/2 bg-background/60 hover:bg-background/80 shadow-lg backdrop-blur-sm"
                          onClick={() =>
                            setCurrentImageIndex(
                              (i) => (i + 1) % allImages.length,
                            )
                          }
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                  {hasMultipleImages && (
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-border/50 scrollbar-track-muted/30">
                      {allImages.map((image, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentImageIndex(index)}
                          className={cn(
                            'relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden shadow-sm transition-transform hover:scale-105',
                            currentImageIndex === index
                              ? 'ring-2 ring-primary/70 ring-offset-2 ring-offset-background'
                              : 'ring-1 ring-border/10 hover:ring-border/30',
                          )}
                        >
                          <img
                            src={image.imageUrl}
                            alt={`Thumbnail ${index + 1}`}
                            className="w-full h-full object-contain bg-muted"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex-1 p-3 sm:p-6">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>
                          Posted by{' '}
                          <span className="font-semibold hover:text-primary transition-colors">
                            {post.user?.username}
                          </span>
                        </span>
                        <span>•</span>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <span className="hover:text-primary transition-colors">
                                {formatDistanceToNow(new Date(post.createdAt))}{' '}
                                ago
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{format(new Date(post.createdAt), 'PPpp')}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <div className="flex items-center gap-2">
                        {post.status !== 'active' && (
                          <span className="bg-destructive/10 text-destructive px-3 py-1 rounded-full text-sm font-medium shadow-sm">
                            {post.status}
                          </span>
                        )}
                        {post.edited && (
                          <span className="bg-muted text-muted-foreground px-3 py-1 rounded-full text-sm font-medium shadow-sm">
                            Edited
                          </span>
                        )}
                        {post.isOwner ? (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9"
                              >
                                <MoreVertical className="h-5 w-5" />
                                <span className="sr-only">More options</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => expireMutation.mutate()}
                                disabled={
                                  expireMutation.isPending ||
                                  post.status === 'expired'
                                }
                              >
                                {expireMutation.isPending ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Marking as expired...
                                  </>
                                ) : (
                                  <>
                                    <Ban className="mr-2 h-4 w-4" />
                                    Mark as Expired
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() =>
                                  setLocation(`/edit-post/${post.id}`)
                                }
                              >
                                <Edit className="mr-2 h-4 w-4" />
                                Edit Post
                              </DropdownMenuItem>
                              {post.status === 'expired' ||
                                (new Date().getTime() -
                                  new Date(post.createdAt).getTime() >
                                  5 * 24 * 60 * 60 * 1000 && (
                                  <DropdownMenuItem
                                    onClick={() => renewMutation.mutate()}
                                    disabled={renewMutation.isPending}
                                  >
                                    {renewMutation.isPending ? (
                                      <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-green-500" />
                                        Renewing the deal...
                                      </>
                                    ) : (
                                      <>
                                        <RefreshCw className="mr-2 h-4 w-4 text-green-500" />
                                        <span className="text-green-500">
                                          Renew
                                        </span>
                                      </>
                                    )}
                                  </DropdownMenuItem>
                                ))}
                              <Dialog>
                                <DialogTrigger asChild>
                                  {post.status !== 'archived' && (
                                    <DropdownMenuItem
                                      onSelect={(e) => e.preventDefault()}
                                      className="text-destructive focus:text-destructive"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Delete Post
                                    </DropdownMenuItem>
                                  )}
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Delete Post</DialogTitle>
                                    <DialogDescription>
                                      Are you sure you want to delete this post?
                                      This action cannot be undone.
                                    </DialogDescription>
                                  </DialogHeader>
                                  <DialogFooter>
                                    <Button variant="ghost">Cancel</Button>
                                    <Button
                                      variant="destructive"
                                      onClick={() => deleteMutation.mutate()}
                                      disabled={deleteMutation.isPending}
                                    >
                                      {deleteMutation.isPending ? (
                                        <>
                                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                          Deleting...
                                        </>
                                      ) : (
                                        'Delete'
                                      )}
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        ) : (
                          !post.hasReported && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-9 w-9"
                                >
                                  <MoreVertical className="h-5 w-5" />
                                  <span className="sr-only">More options</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <Dialog
                                  open={isReportDialogOpen}
                                  onOpenChange={setIsReportDialogOpen}
                                >
                                  <DialogTrigger asChild>
                                    <DropdownMenuItem
                                      onSelect={(e) => e.preventDefault()}
                                      disabled={post?.hasReported}
                                    >
                                      <Flag className="mr-2 h-4 w-4" />
                                      Report Post
                                    </DropdownMenuItem>
                                  </DialogTrigger>
                                  <DialogContent>
                                    <DialogHeader>
                                      <DialogTitle>Report Post</DialogTitle>
                                      <DialogDescription>
                                        Please select a reason for reporting
                                        this post.
                                      </DialogDescription>
                                    </DialogHeader>
                                    <div className="py-6">
                                      <RadioGroup
                                        value={selectedReportReason}
                                        onValueChange={setSelectedReportReason}
                                      >
                                        <div className="space-y-4">
                                          {reportReasons.map((reason) => (
                                            <div
                                              key={reason.id}
                                              className="flex items-center space-x-2"
                                            >
                                              <RadioGroupItem
                                                value={reason.id}
                                                id={reason.id}
                                              />
                                              <Label htmlFor={reason.id}>
                                                {reason.label}
                                              </Label>
                                            </div>
                                          ))}
                                        </div>
                                      </RadioGroup>
                                    </div>
                                    <DialogFooter>
                                      <Button
                                        variant="ghost"
                                        onClick={() => {
                                          setIsReportDialogOpen(false);
                                          setSelectedReportReason('');
                                        }}
                                      >
                                        Cancel
                                      </Button>
                                      <Button
                                        onClick={() =>
                                          reportMutation.mutate(
                                            selectedReportReason,
                                          )
                                        }
                                        disabled={
                                          !selectedReportReason ||
                                          reportMutation.isPending
                                        }
                                      >
                                        {reportMutation.isPending ? (
                                          <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Submitting...
                                          </>
                                        ) : (
                                          'Submit Report'
                                        )}
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )
                        )}
                      </div>
                    </div>
                    {/* Category and Subcategory */}
                    <div className="text-sm text-muted-foreground">
                      <span className="font-semibold hover:text-primary transition-colors">
                        {ClientCategoryService.slugMap[post?.categorySlug].name}
                      </span>
                      {post.categorySlug && (
                        <>
                          <span> / </span>
                          <span className="font-semibold hover:text-primary transition-colors">
                            {post.subCategorySlug}
                          </span>
                        </>
                      )}
                    </div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                      {post.title}
                    </h1>
                    <span className="text-sm text-muted-foreground flex items-center gap-2">
                      {currencyFlag}
                      <span className="font-medium hover:text-primary transition-colors">
                        {post.store.name}
                      </span>
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/80">
                      ${post.price}
                    </span>
                    {post.originalPrice && post.originalPrice > post.price && (
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-red-600/80 line-through font-medium">
                          ${post.originalPrice}
                        </span>
                        <span className="text-sm font-semibold px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 shadow-sm">
                          {Math.round(
                            ((post.originalPrice - post.price) /
                              post.originalPrice) *
                              100,
                          )}
                          % off
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <div className="flex items-center gap-1 bg-muted/80 backdrop-blur-sm rounded-full px-1.5 py-0.5 shadow-sm">
                      {/* Vote buttons using useVote hook */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          'h-7 w-7 hover:bg-accent transition-colors',
                          userVote === 1 ? 'text-blue-600' : '',
                        )}
                        onClick={() => vote(1)}
                        disabled={!user || isVoting}
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </Button>
                      <span
                        className={cn(
                          'px-3 py-1 text-sm font-medium transition-colors',
                          userVote
                            ? userVote === 1
                              ? 'text-blue-600'
                              : 'text-red-600'
                            : '',
                        )}
                      >
                        {voteScore}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className={cn(
                          'h-7 w-7 hover:bg-accent transition-colors',
                          userVote === -1 ? 'text-red-600' : '',
                        )}
                        onClick={() => vote(-1)}
                        disabled={!user || isVoting}
                      >
                        <ThumbsDown className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        'h-8 px-3 hover:bg-muted/80 shadow-sm backdrop-blur-sm',
                        'hover:text-foreground',
                        isBookmarked && 'text-yellow-500 hover:text-yellow-600',
                      )}
                      onClick={() => bookmark()}
                      disabled={isBookmarking}
                    >
                      <BookmarkIcon
                        className={cn(
                          'h-4 w-4 mr-1.5',
                          isBookmarked && 'fill-current',
                        )}
                      />
                      <span className="text-sm">Bookmark</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 hover:bg-muted/80 shadow-sm backdrop-blur-sm hover:text-foreground"
                      onClick={() =>
                        navigator
                          .share({ url: window.location.href })
                          .catch((err) => {
                            console.log('Share canceled', err);
                          })
                      }
                    >
                      <Share2 className="h-4 w-4 mr-1.5 flex-shrink-0" />
                      <span className="text-sm">Share</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-3 min-w-[90px] hover:bg-muted/80 shadow-sm backdrop-blur-sm hover:text-foreground"
                      onClick={() => {
                        const commentsSection =
                          document.getElementById('comments-section');
                        commentsSection?.scrollIntoView({ behavior: 'smooth' });
                      }}
                    >
                      <MessageSquare className="h-4 w-4 mr-1.5 flex-shrink-0" />
                      <span className="text-sm whitespace-nowrap">
                        {comments?.length ?? 0} comments
                      </span>
                    </Button>
                    {post.dealUrl && post.status !== 'expired' && (
                      <a
                        href={post.dealUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-4 block w-full"
                      >
                        <Button className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 text-white py-5 px-6 rounded-lg text-lg font-semibold flex items-center justify-center gap-2 shadow-lg transition-all hover:shadow-xl hover:-translate-y-0.5">
                          Get Deal
                          <ExternalLink className="h-5 w-5" />
                        </Button>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>
          <DealDescription
            content={post.content}
            expired={post.status === 'expired'}
          />

          <Card className="mt-6" id="comments-section">
            <div className="mt-4 sm:mt-6 space-y-4 p-4">
              {/* Top-level Comment Input */}
              {user ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = form.getValues();
                    commentMutation.mutate(data);
                  }}
                  className="space-y-2 px-4"
                >
                  <div className="relative">
                    <textarea
                      placeholder="Add a comment"
                      autoComplete="off"
                      className={cn(
                        'w-full min-h-[80px] resize-none rounded-lg p-3 text-sm',
                        'bg-background/80 dark:bg-muted/20',
                        'border-2 border-border/30 dark:border-muted-foreground/20',
                        'hover:bg-background dark:hover:bg-muted/30',
                        'hover:border-border/50 dark:hover:border-muted-foreground/30',
                        'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background',
                        'placeholder:text-muted-foreground/50',
                        'disabled:cursor-not-allowed disabled:opacity-50',
                        'transition-all duration-200',
                        form.watch('content')?.length > 3800 &&
                          'ring-2 ring-yellow-500',
                        form.watch('content')?.length > 4000 &&
                          'ring-2 ring-destructive',
                      )}
                      {...form.register('content', { maxLength: 4000 })}
                    />
                    {form.watch('content')?.length > 3800 && (
                      <span className="absolute bottom-2 right-2 text-xs text-muted-foreground">
                        {form.watch('content')?.length}/4000
                      </span>
                    )}
                  </div>
                  <div className="flex justify-end gap-4">
                    <button
                      type="button"
                      onClick={() => form.reset()}
                      className="text-sm font-semibold text-muted-foreground hover:text-foreground"
                    >
                      Clear
                    </button>
                    <button
                      type="submit"
                      disabled={
                        commentMutation.isPending ||
                        !form.watch('content') ||
                        form.watch('content')?.length > 4000
                      }
                      className={cn(
                        'h-8 rounded px-4 text-sm font-semibold text-white',
                        'bg-blue-600 hover:bg-blue-700',
                        'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-blue-600',
                        'flex items-center gap-2',
                      )}
                    >
                      {commentMutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Posting...</span>
                        </>
                      ) : (
                        'Comment'
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="px-4 py-3 text-center text-sm text-muted-foreground">
                  Please{' '}
                  <button
                    className="text-primary hover:underline"
                    onClick={() => LoginRedirect()}
                  >
                    sign in
                  </button>{' '}
                  to comment
                </div>
              )}

              {/* Sort & Search */}
              {comments && comments.length > 0 && (
                <div className="flex items-center justify-between px-1 sm:px-2">
                  <CommentSortDropdown
                    value={sortBy}
                    onValueChange={setSortBy}
                  />
                  <div className="relative w-full max-w-sm">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input
                      type="search"
                      placeholder="Search comments"
                      className="w-full pl-9 pr-4 h-9 rounded-full bg-muted"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Comments Section */}
              <div className="space-y-6">
                {nestedComments.map((comment) => (
                  <Suspense key={comment.id}>
                    <CommentThread
                      key={comment.id}
                      comment={comment}
                      level={0}
                      activeReplyId={activeReplyId}
                      setActiveReplyId={setActiveReplyId}
                      postId={Number(postId)}
                    />
                  </Suspense>
                ))}
                {searchQuery && nestedComments.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No comments found matching "{searchQuery}"
                  </div>
                )}
              </div>
            </div>
          </Card>
          {post.categorySlug && (
            <MoreCategoryDeals
              categorySlug={post.categorySlug}
              currentDealId={post.id}
            />
          )}
        </div>
        <div className="hidden lg:block lg:w-[30%]">
          <PopularDealsSidebar />
        </div>
      </div>
    </div>
  );
}
