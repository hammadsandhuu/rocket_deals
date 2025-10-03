import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SelectStoreRequest } from '@db/schema'; // Import the type
import { useMutation, useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { AlertCircle, Loader2 } from 'lucide-react';
import React from 'react';

interface StoreRequestWithUser extends SelectStoreRequest {
  user: {
    username: string | null;
  } | null;
}

interface StoreRequestsResponse {
  requests: StoreRequestWithUser[];
  total: number;
  page: number;
  limit: number;
}

// Placeholder for Approve Modal - to be created next
const ApproveStoreRequestModal = ({
  open,
  onClose,
  request,
  onApprove,
}: any) => {
  const [slug, setSlug] = React.useState('');
  const [description, setDescription] = React.useState(
    request?.description || '',
  );

  const handleApprove = () => {
    if (!slug) {
      alert('Please enter a slug for the store.');
      return;
    }
    onApprove(slug, description);
  };

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg w-96"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold mb-4">
          Approve Store Request (ID: {request.id})
        </h2>
        <p className="mb-2">Name: {request.name}</p>
        <p className="mb-2">
          URL:{' '}
          <a
            href={request.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
          >
            {request.url}
          </a>
        </p>
        <p className="mb-4">Requester: {request.user?.username || 'N/A'}</p>
        <textarea
          placeholder="Edit description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full p-2 mb-4 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-black dark:text-white"
        />
        <input
          type="text"
          placeholder="Enter store slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className="w-full p-2 mb-4 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-black dark:text-white"
        />
        <div className="flex justify-end">
          <button
            onClick={handleApprove}
            className="bg-blue-500 text-white px-4 py-2 rounded-md mr-2 hover:bg-blue-600"
          >
            Approve
          </button>
          <button
            onClick={onClose}
            className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const fetchStoreRequests = async (
  page = 1,
  limit = 10,
): Promise<StoreRequestsResponse> => {
  // Explicitly fetch and parse JSON
  const response = await fetch(
    `/api/staff/store-requests?page=${page}&limit=${limit}`,
  );
  if (!response.ok) {
    throw new Error(
      'Network response was not ok while fetching store requests',
    );
  }
  return response.json(); // Return the parsed JSON promise
};

export default function StoreRequestsSection() {
  const [currentPage, setCurrentPage] = React.useState(1);
  const [isApproveModalOpen, setIsApproveModalOpen] = React.useState(false);
  const [selectedRequest, setSelectedRequest] =
    React.useState<StoreRequestWithUser | null>(null);

  const { data, isLoading, error, refetch } = useQuery<StoreRequestsResponse>({
    queryKey: ['staffStoreRequests', currentPage],
    queryFn: () => fetchStoreRequests(currentPage),
    placeholderData: (previousData) => previousData,
  });

  const { refetch: refetchStores } = useQuery({
    queryKey: ['stores'],
    queryFn: () => fetch('/api/stores').then((res) => res.json()),
    enabled: false, // Disable automatic fetching
  });

  const rejectMutation = useMutation({
    mutationFn: (requestId: number) =>
      fetch(`/api/staff/store-requests/${requestId}/reject`, {
        method: 'POST',
      }),
    onSuccess: () => {
      refetch();
    },
    onError: (error: any) => {
      console.error('Failed to reject store request:', error);
    },
  });

  const handleApproveClick = (request: StoreRequestWithUser) => {
    setSelectedRequest(request);
    setIsApproveModalOpen(true);
  };

  const handleApprove = (slug: string, description: string) => {
    if (!selectedRequest) return;
    fetch(`/api/staff/store-requests/${selectedRequest.id}/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ slug, description }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to approve store request');
        }
        return response.json();
      })
      .then(() => {
        refetch();
        refetchStores();
        setIsApproveModalOpen(false);
      })
      .catch((error) => {
        console.error(error);
        alert('Error approving store request.');
      });
  };

  const handleRejectClick = (requestId: number) => {
    rejectMutation.mutate(requestId);
  };

  const totalPages = data ? Math.ceil(data.total / data.limit) : 0;

  return (
    <Card className="p-6">
      <h2 className="text-xl font-semibold mb-4">Pending Store Requests</h2>
      {isLoading && (
        <div className="flex justify-center items-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      )}
      {error && (
        <div className="flex flex-col items-center justify-center py-10 text-red-600">
          <AlertCircle className="h-8 w-8 mb-2" />
          <span>Failed to load store requests.</span>
        </div>
      )}
      {!isLoading && !error && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Store Name</TableHead>
                <TableHead>URL</TableHead>
                <TableHead>Requester</TableHead>
                <TableHead>Requested At</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.requests.map((request: StoreRequestWithUser) => (
                <TableRow key={request.id}>
                  <TableCell>{request.name}</TableCell>
                  <TableCell>
                    <a
                      href={request.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {request.url}
                    </a>
                  </TableCell>
                  <TableCell>{request.user?.username || 'N/A'}</TableCell>
                  <TableCell>
                    {formatDistanceToNow(new Date(request.createdAt), {
                      addSuffix: true,
                    })}
                  </TableCell>
                  <TableCell className="space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleApproveClick(request)}
                    >
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRejectClick(request.id)}
                    >
                      Reject
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {data?.requests.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-muted-foreground"
                  >
                    No pending store requests.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div className="flex justify-between items-center mt-4">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            >
              Previous
            </Button>
            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage === totalPages}
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
            >
              Next
            </Button>
          </div>
        </>
      )}
      <ApproveStoreRequestModal
        open={isApproveModalOpen}
        onClose={() => setIsApproveModalOpen(false)}
        request={selectedRequest}
        onApprove={handleApprove}
      />
    </Card>
  );
}
