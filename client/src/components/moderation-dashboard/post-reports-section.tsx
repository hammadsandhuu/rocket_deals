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
import {
  PostReport,
  useDeleteReport,
  usePostReports,
  useUpdatePostStatus,
} from '@/lib/moderation';
import { Ban, Eye, MessageSquare, MoreVertical, XCircle } from 'lucide-react';
import { useState } from 'react';

import {
  ReportActionModal,
  ReportActionType,
} from './moderation-queue/report-action-modal';

const ENTRIES_PER_PAGE = 15;

export default function PostReportsSection() {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedReportId, setSelectedReportId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

  const {
    data: postReports,
    isLoading: isPostReportsLoading,
    error: postReportsError,
  } = usePostReports(currentPage, ENTRIES_PER_PAGE);

  const deleteReport = useDeleteReport();
  const updatePostStatus = useUpdatePostStatus();

  const handleDeleteReport = async (reportId: number) => {
    try {
      await deleteReport.mutateAsync({ reportId, type: 'post' });
    } catch (error) {
      console.error('Failed to delete report:', error);
    }
  };

  const handleOpenModal = (reportId: number, postId: number) => {
    setSelectedReportId(reportId);
    setSelectedPostId(postId);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedReportId(null);
    setSelectedPostId(null);
  };

  const handleArchivePost = async (postId: number) => {
    try {
      // Update post status to archived - backend will handle deleting related reports
      await updatePostStatus.mutateAsync({
        postId: postId,
        status: 'archived',
      });
    } catch (error) {
      console.error('Failed to archive post:', error);
    }
  };

  const handleActionSubmit = (action: ReportActionType, feedback?: string) => {
    if (selectedReportId !== null && selectedPostId !== null) {
      if (action === 'review') {
        updatePostStatus.mutate({
          postId: selectedPostId,
          status: 'poster-review',
          feedback,
        });
      } else if (action === 'archive') {
        handleArchivePost(selectedPostId);
      } else if (action === 'ignore') {
        handleDeleteReport(selectedReportId);
      }
      handleCloseModal();
    }
  };

  if (isPostReportsLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Post Reports</h2>
        </div>
        <div className="py-4 text-center">Loading post reports...</div>
      </Card>
    );
  }

  if (postReportsError) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Post Reports</h2>
        </div>
        <div className="py-4 text-center text-red-500">
          Error loading post reports: {postReportsError.message}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Post Reports</h2>
      </div>
      <div className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deal Title</TableHead>
              <TableHead>Report Reason</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {postReports?.reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-gray-500">
                  No reports found
                </TableCell>
              </TableRow>
            ) : (
              postReports?.reports.map((postReport: PostReport) => (
                <TableRow key={postReport.reportId}>
                  <TableCell>{postReport.postTitle}</TableCell>
                  <TableCell>{postReport.reason}</TableCell>
                  <TableCell>{postReport.reporterUsername}</TableCell>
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
                                if (
                                  'postId' in postReport &&
                                  typeof postReport.postId === 'number'
                                ) {
                                  window.open(
                                    `/post/${postReport.postId}`,
                                    '_blank',
                                  );
                                }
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
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() =>
                              handleOpenModal(
                                postReport.reportId,
                                postReport.postId,
                              )
                            }
                            className="text-yellow-600"
                          >
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Send to Poster Review
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleArchivePost(postReport.postId)}
                            className="text-red-600"
                          >
                            <XCircle className="mr-2 h-4 w-4" />
                            Archive Post
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() =>
                              handleOpenModal(
                                postReport.reportId,
                                postReport.postId,
                              )
                            }
                            className="text-gray-600"
                          >
                            <Ban className="mr-2 h-4 w-4" />
                            Ignore Report
                          </DropdownMenuItem>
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
        {postReports &&
          postReports.reports?.length > 0 &&
          postReports.totalPages > 1 && (
            <div className="container pb-8">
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
                    {Array.from(
                      { length: postReports.totalPages },
                      (_, i) => i + 1,
                    ).map((page) => (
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
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          if (currentPage < postReports.totalPages) {
                            setCurrentPage(currentPage + 1);
                          }
                        }}
                        className={
                          currentPage === postReports.totalPages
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

      {/* Action Modal */}
      <ReportActionModal
        open={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleActionSubmit}
        isLoading={updatePostStatus.isPending}
      />
    </Card>
  );
}
