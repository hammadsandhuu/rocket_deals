import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
  CommentReport,
  useCommentReports,
  useDeleteReport,
  useModerateComment,
} from '@/lib/moderation';
import { Ban, Eye, XCircle } from 'lucide-react';
import { useState } from 'react';

const ENTRIES_PER_PAGE = 15;

export default function CommentReportsSection() {
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: commentReports,
    isLoading: isCommentReportsLoading,
    error: commentReportsError,
  } = useCommentReports(currentPage, ENTRIES_PER_PAGE);

  const deleteReport = useDeleteReport();
  const moderateComment = useModerateComment();

  const handleDeleteReport = async (reportId: number) => {
    try {
      await deleteReport.mutateAsync({ reportId, type: 'comment' });
    } catch (error) {
      console.error('Failed to delete report:', error);
    }
  };

  if (isCommentReportsLoading) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Comment Reports</h2>
        </div>
        <div className="py-4 text-center">Loading comment reports...</div>
      </Card>
    );
  }

  if (commentReportsError) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Comment Reports</h2>
        </div>
        <div className="py-4 text-center text-red-500">
          Error loading comment reports: {commentReportsError.message}
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Comment Reports</h2>
      </div>
      <div className="space-y-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Comment</TableHead>
              <TableHead>Report Reason</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {commentReports?.reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-gray-500">
                  No reports found
                </TableCell>
              </TableRow>
            ) : (
              commentReports?.reports.map((commentReport: CommentReport) => (
                <TableRow key={commentReport.reportId}>
                  <TableCell>{commentReport.content}</TableCell>
                  <TableCell>{commentReport.reason}</TableCell>
                  <TableCell>{commentReport.reporterUsername}</TableCell>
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
                                window.open(
                                  `/post/${commentReport.postId}`,
                                  '_blank',
                                );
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

                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-gray-500"
                              onClick={() =>
                                handleDeleteReport(commentReport.reportId)
                              }
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Ignore report</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>

                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-gray-500"
                              onClick={() =>
                                moderateComment.mutateAsync({
                                  commentId: commentReport.commentId,
                                })
                              }
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Moderate Comment</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {/* Pagination */}
        {commentReports &&
          commentReports.reports?.length > 0 &&
          commentReports.totalPages > 1 && (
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
                      { length: commentReports.totalPages },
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
                          if (currentPage < commentReports.totalPages) {
                            setCurrentPage(currentPage + 1);
                          }
                        }}
                        className={
                          currentPage === commentReports.totalPages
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
    </Card>
  );
}
