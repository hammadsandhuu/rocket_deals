import { FeedbackDialog } from '@/components/feedback-dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useModeratedPosts, useUpdatePostStatus } from '@/lib/moderation';
import { useModerationContext } from '@/lib/moderation-context';
import { cn } from '@/lib/utils';
import { Post } from '@/types';
import {
  ArrowUpDown,
  CheckCircle,
  Eye,
  MessageSquare,
  MoreVertical,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';

const ENTRIES_PER_PAGE = 10;

export default function ContentSection() {
  const { selectedStatus, setSelectedStatus } = useModerationContext();
  const [currentPage, setCurrentPage] = useState(1);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const {
    data: postsData,
    isLoading: isLoadingPosts,
    error: postsError,
  } = useModeratedPosts(
    selectedStatus,
    currentPage,
    ENTRIES_PER_PAGE,
    'createdAt',
    sortOrder,
  );

  const totalPages = postsData
    ? Math.ceil(postsData.total / ENTRIES_PER_PAGE)
    : 0;
  const updatePostStatus = useUpdatePostStatus();
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

  const handleFilterChange = (status: string) => {
    setSelectedStatus(status);
  };

  const handleSortChange = () => {
    setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
  };

  const handleUpdateStatus = (
    postId: number,
    status: 'active' | 'poster-review' | 'archived',
  ) => {
    if (status === 'poster-review') {
      setSelectedPostId(postId);
      setFeedbackDialogOpen(true);
    } else {
      updatePostStatus.mutate({ postId, status });
    }
  };

  const handleFeedbackSubmit = (feedback: string) => {
    if (selectedPostId) {
      updatePostStatus.mutate({
        postId: selectedPostId,
        status: 'poster-review',
        feedback,
      });
      setFeedbackDialogOpen(false);
      setSelectedPostId(null);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Content</h2>
        <Select value={selectedStatus} onValueChange={handleFilterChange}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Posts</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="staff-review">Staff Review</SelectItem>
            <SelectItem value="poster-review">Poster Review</SelectItem>
            <SelectItem value="ai-review">AI Review</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoadingPosts ? (
        <div className="py-4 text-center">Loading posts...</div>
      ) : postsError ? (
        <div className="py-4 text-center text-red-500">
          Error loading posts: {postsError.message}
        </div>
      ) : (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <Button
                    variant="ghost"
                    onClick={handleSortChange}
                    className="flex items-center gap-2"
                  >
                    Date
                    <ArrowUpDown className="h-4 w-4" />
                    {sortOrder === 'desc' ? '↓' : '↑'}
                  </Button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {postsData?.posts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-gray-500">
                    No posts found
                  </TableCell>
                </TableRow>
              ) : (
                postsData?.posts.map((post: Post) => (
                  <TableRow key={post.id}>
                    <TableCell className="font-medium">{post.title}</TableCell>
                    <TableCell>
                      <span
                        className={cn(
                          'px-2 py-1 rounded-full text-xs font-medium',
                          post.status === 'staff-review' &&
                            'bg-blue-500 text-white',
                          post.status === 'poster-review' &&
                            'bg-yellow-500 text-black',
                          post.status === 'ai-review' &&
                            'bg-purple-500 text-white',
                          post.status === 'expired' && 'bg-gray-500 text-white',
                          post.status === 'active' && 'bg-green-500 text-white',
                          post.status === 'archived' && 'bg-red-500 text-white',
                        )}
                      >
                        {post.status}
                      </span>
                    </TableCell>
                    <TableCell>
                      {new Date(post.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center gap-2 justify-end">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={(e) => {
                                  e.preventDefault();
                                  window.open(`/post/${post.id}`, '_blank');
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>View post</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {post.status === 'staff-review' && (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleUpdateStatus(post.id, 'active')
                                }
                                className="text-green-600"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Approve Post
                              </DropdownMenuItem>
                            )}

                            {post.status === 'expired' && (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleUpdateStatus(post.id, 'active')
                                }
                                className="text-green-600"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Set to Active
                              </DropdownMenuItem>
                            )}

                            {post.status === 'staff-review' && (
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedPostId(post.id);
                                  setFeedbackDialogOpen(true);
                                }}
                                className="text-yellow-600"
                              >
                                <MessageSquare className="mr-2 h-4 w-4" />
                                Request Changes
                              </DropdownMenuItem>
                            )}

                            {post.status === 'archived' ? (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleUpdateStatus(post.id, 'active')
                                }
                                className="text-green-600"
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Set to Active
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onClick={() =>
                                  handleUpdateStatus(post.id, 'archived')
                                }
                                className="text-red-600"
                              >
                                <XCircle className="mr-2 h-4 w-4" />
                                Archive Post
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="container max-w-7xl mx-auto px-4 pb-8">
              <div className="flex justify-center">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          if (currentPage > 1) setCurrentPage(currentPage - 1);
                        }}
                        className={
                          currentPage === 1
                            ? 'pointer-events-none opacity-50'
                            : ''
                        }
                      />
                    </PaginationItem>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => (
                        <PaginationItem key={page}>
                          <PaginationLink
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              setCurrentPage(page);
                            }}
                            isActive={currentPage === page}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      ),
                    )}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          if (currentPage < totalPages)
                            setCurrentPage(currentPage + 1);
                        }}
                        className={
                          currentPage === totalPages
                            ? 'pointer-events-none opacity-50'
                            : ''
                        }
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            </div>
          )}
        </div>
      )}

      <FeedbackDialog
        open={feedbackDialogOpen}
        onClose={() => {
          setFeedbackDialogOpen(false);
          setSelectedPostId(null);
        }}
        onSubmit={handleFeedbackSubmit}
        isLoading={updatePostStatus.isPending}
      />
    </Card>
  );
}
