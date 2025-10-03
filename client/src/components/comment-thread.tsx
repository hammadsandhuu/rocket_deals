import { Button } from '@/components/ui/button';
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAuth } from '@/hooks/use-auth';
import { useCommentVote } from '@/hooks/use-comment-vote';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { cn } from '@/lib/utils';
import { Comment } from '@/types';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import {
  Loader2,
  MoreVertical,
  Reply,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { useState } from 'react';

import { Input } from './ui/input';

interface CommentThreadProps {
  comment: Comment;
  level: number;
  activeReplyId: number | null;
  setActiveReplyId: (id: number | null) => void;
  postId: number;
}

const reportReasons = [
  { id: 'spam', label: 'Spam or Misleading' },
  { id: 'duplicate', label: 'Duplicate Post' },
  { id: 'harmful', label: 'Harmful or Dangerous Content' },
  { id: 'inappropriate', label: 'Inappropriate Content' },
  { id: 'other', label: 'Other' },
];

export default function CommentThread({
  comment,
  level,
  activeReplyId,
  setActiveReplyId,
  postId,
}: CommentThreadProps) {
  const [replyContent, setReplyContent] = useState('');
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Use the new useCommentVote hook
  const { voteScore, userVote, vote, isVoting } = useCommentVote({
    commentId: comment.id,
    postId,
    initialUserVote: comment.userVote,
    initialVoteScore: comment.votes,
    voteAggregatedAt: comment.voteAggregatedAt,
    userVoteUpdatedAt: comment.userVoteUpdatedAt,
  });

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [commentContent, setCommentContent] = useState(comment.content);
  const [edited, setEdited] = useState(comment.edited);
  const [selectedReportReason, setSelectedReportReason] = useState<string>('');
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);

  const handleReplyClick = () => {
    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'You must be signed in to reply to comments.',
        variant: 'destructive',
      });
      return;
    }
    setActiveReplyId(comment.id);
  };

  // Mutation for replying to a comment
  const replyMutation = useMutation({
    mutationFn: async () => {
      const newReply = await apiRequest('POST', '/api/comments', {
        content: replyContent,
        parentId: comment.id,
        postId: postId,
      });
      return newReply;
    },
    onSuccess: () => {
      toast({
        title: 'Reply added',
        description: 'Your reply has been posted successfully.',
      });
      setReplyContent('');
      setActiveReplyId(null);
      queryClient.invalidateQueries({
        queryKey: [`/api/posts/${postId}/comments`],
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

  // Mutation for deleting a comment
  const deleteCommentMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('DELETE', `/api/comments/${comment.id}`);
      return res;
    },
    onSuccess: () => {
      toast({
        title: 'Comment deleted',
        description: 'The comment has been deleted successfully.',
      });
      queryClient.cancelQueries({ queryKey: ['comments', postId] });
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation for editing a comment
  const editCommentMutation = useMutation({
    mutationFn: async (updatedContent: string) => {
      return await apiRequest('PATCH', `/api/comments/${comment.id}`, {
        content: updatedContent,
      });
    },
    onSuccess: async (response) => {
      const { comment } = await response.json();
      toast({
        title: 'Comment updated',
        description: 'The comment has been updated successfully.',
      });
      setIsEditing(false);
      setCommentContent(comment.content);
      setEdited(comment.edited);
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation to report a comment.
  const reportMutation = useMutation({
    mutationFn: async (reason: string) => {
      await apiRequest('POST', `/api/reports/comment/${comment.id}`, {
        reason,
      });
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

  const nestedReplies = comment.replies || [];
  const maxLevel = 6;
  const currentLevel = Math.min(level, maxLevel);
  const showThreadLine = level > 0;

  // Updated thread colors to be more subtle like Reddit mobile
  const threadColors = [
    'rgba(137, 142, 180, 0.2)', // Light blue-gray
    'rgba(246, 146, 30, 0.2)', // Light orange
    'rgba(87, 204, 153, 0.2)', // Light green
    'rgba(175, 122, 197, 0.2)', // Light purple
    'rgba(241, 196, 15, 0.2)', // Light yellow
    'rgba(231, 76, 60, 0.2)', // Light red
  ];

  return (
    <div className="relative group">
      {showThreadLine && (
        <div
          className="absolute left-0 top-0 bottom-0 w-[1px] md:w-[2px] transition-all group-hover:w-[2px] md:group-hover:w-[3px]"
          style={{
            left: `${currentLevel * 12}px`,
            backgroundColor: threadColors[currentLevel % threadColors.length],
          }}
        />
      )}
      <div
        className="relative flex gap-2 md:gap-4 rounded-lg hover:bg-muted/40 transition-all hover:shadow-sm p-2"
        style={{
          marginLeft: currentLevel > 0 ? `${currentLevel * 12 + 8}px` : '0',
          marginBottom: '0.5rem',
        }}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-x-1.5 mb-0.5 flex-wrap">
            <span className="text-xs md:text-sm font-medium truncate text-blue-600 hover:text-blue-500 transition-colors">
              {(!comment.deleted && comment.username) || '[deleted]'}
            </span>
            <span className="text-[11px] md:text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(comment.createdAt))} ago
            </span>
            {edited && (
              <span className="text-[11px] md:text-xs text-muted-foreground italic">
                • edited
              </span>
            )}
          </div>
          {isEditing ? (
            <div className="mt-2">
              <Input
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                className="w-full border p-2 rounded-md text-sm shadow-sm focus:shadow-md transition-shadow"
              />
              <div className="mt-1 flex gap-2">
                <Button
                  variant="default"
                  size="xs"
                  className="shadow-sm hover:shadow transition-shadow"
                  onClick={() => {
                    editCommentMutation.mutate(commentContent);
                  }}
                  disabled={
                    editCommentMutation.isPending ||
                    commentContent.trim() === ''
                  }
                >
                  {editCommentMutation.isPending ? 'Saving...' : 'Save'}
                </Button>
                <Button
                  variant="ghost"
                  size="xs"
                  className="hover:shadow-sm transition-shadow"
                  onClick={() => setIsEditing(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-[13px] md:text-sm whitespace-pre-wrap break-words">
              {commentContent}
            </div>
          )}
          {!comment.deleted && (
            <div className="mt-1 flex items-center gap-2 text-[11px] md:text-xs">
              <div className="flex items-center gap-0.5 rounded-full bg-muted/50 shadow-sm">
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'h-6 w-6 hover:bg-transparent rounded-l-full',
                    userVote === 1
                      ? 'text-blue-600'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                  onClick={() => {
                    if (!user) {
                      toast({
                        title: 'Authentication Required',
                        description: 'You must be signed in to vote.',
                        variant: 'destructive',
                      });
                      return;
                    }
                    vote(1);
                  }}
                  disabled={isVoting}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </Button>
                <span
                  className={cn(
                    'px-2 font-medium',
                    userVote === 1
                      ? 'text-blue-600'
                      : userVote === -1
                        ? 'text-red-600'
                        : 'text-muted-foreground',
                  )}
                >
                  {voteScore}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'h-6 w-6 hover:bg-transparent rounded-r-full',
                    userVote === -1
                      ? 'text-red-600'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                  onClick={() => {
                    if (!user) {
                      toast({
                        title: 'Authentication Required',
                        description: 'You must be signed in to vote.',
                        variant: 'destructive',
                      });
                      return;
                    }
                    vote(-1);
                  }}
                  disabled={isVoting}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </Button>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-[11px] md:text-xs gap-1 hover:bg-muted/50 hover:shadow-sm text-muted-foreground hover:text-foreground transition-all rounded-full"
                onClick={handleReplyClick}
              >
                <Reply className="h-3 w-3" />
                Reply
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[11px] md:text-xs gap-1 hover:bg-muted/50 hover:shadow-sm text-muted-foreground hover:text-foreground transition-all rounded-full"
                  >
                    <MoreVertical className="h-3 w-3" />
                    More
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  className="w-[160px] shadow-lg"
                >
                  <Dialog
                    open={isReportDialogOpen}
                    onOpenChange={setIsReportDialogOpen}
                  >
                    <DialogTrigger asChild>
                      <DropdownMenuItem
                        onSelect={(e) => e.preventDefault()}
                        disabled={comment?.hasReported || comment.isOwner}
                      >
                        Report
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Report Post</DialogTitle>
                        <DialogDescription>
                          Please select a reason for reporting this post.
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
                            reportMutation.mutate(selectedReportReason)
                          }
                          disabled={
                            !selectedReportReason || reportMutation.isPending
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

                  <DropdownMenuItem>Share</DropdownMenuItem>
                  {comment.isOwner && (
                    <DropdownMenuItem
                      onSelect={(e) => {
                        e.preventDefault();
                        setIsEditing(true);
                      }}
                    >
                      Edit
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <Dialog
                    open={isDeleteDialogOpen}
                    onOpenChange={setIsDeleteDialogOpen}
                  >
                    <DialogTrigger asChild>
                      <DropdownMenuItem
                        onSelect={(e) => {
                          e.preventDefault();
                          setIsDeleteDialogOpen(true);
                        }}
                        className="text-destructive focus:text-destructive"
                      >
                        Delete
                      </DropdownMenuItem>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Delete Post</DialogTitle>
                        <DialogDescription>
                          Are you sure you want to delete the comment? This
                          action cannot be undone.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button
                          variant="ghost"
                          onClick={() => setIsDeleteDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => {
                            deleteCommentMutation.mutate();
                            setIsDeleteDialogOpen(false);
                          }}
                          disabled={deleteCommentMutation.isPending}
                        >
                          {deleteCommentMutation.isPending ? (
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
            </div>
          )}
          {/* Show reply input only if this comment is active */}
          {activeReplyId === comment.id && (
            <div className="mt-2 bg-muted/30 p-3 rounded-lg shadow-sm">
              <Input
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write a reply..."
                className="w-full border p-2 rounded-md text-sm shadow-sm focus:shadow-md transition-shadow"
              />
              <div className="mt-2 flex justify-end gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setActiveReplyId(null);
                    setReplyContent('');
                  }}
                  className="text-xs md:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => replyMutation.mutate()}
                  disabled={
                    replyMutation.isPending || replyContent.trim() === ''
                  }
                  className={cn(
                    'h-7 rounded-full px-4 text-xs md:text-sm font-medium text-white',
                    'bg-blue-600 hover:bg-blue-700 shadow-sm hover:shadow',
                    'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-blue-600',
                    'flex items-center gap-2 transition-all',
                  )}
                >
                  {replyMutation.isPending ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Replying...</span>
                    </>
                  ) : (
                    'Reply'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {nestedReplies.length > 0 &&
        nestedReplies.map((reply) => (
          <CommentThread
            key={reply.id}
            comment={reply}
            level={currentLevel + 1}
            activeReplyId={activeReplyId}
            setActiveReplyId={setActiveReplyId}
            postId={postId}
          />
        ))}
    </div>
  );
}
