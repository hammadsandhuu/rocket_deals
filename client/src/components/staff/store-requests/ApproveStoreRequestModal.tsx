import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { SelectStoreRequest } from '@db/schema';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

interface StoreRequestWithUser extends SelectStoreRequest {
  user: {
    username: string | null;
  } | null;
}

// Schema for the approval form (just the slug for now)
const approveSchema = z.object({
  slug: z
    .string()
    .min(3, 'Slug must be at least 3 characters')
    .regex(
      /^[a-z0-9-]+$/,
      'Slug can only contain lowercase letters, numbers, and hyphens',
    ),
});

type ApproveFormValues = z.infer<typeof approveSchema>;

interface ApproveStoreRequestModalProps {
  open: boolean;
  onClose: () => void;
  request: StoreRequestWithUser | null;
}

// API function for approving
const approveStoreRequest = async (
  requestId: number,
  data: ApproveFormValues,
) => {
  // Assuming apiRequest signature is (url, method, body)
  return apiRequest(
    `/api/staff/store-requests/${requestId}/approve`,
    'POST',
    data,
  );
};

export default function ApproveStoreRequestModal({
  open,
  onClose,
  request,
}: ApproveStoreRequestModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ApproveFormValues>({
    resolver: zodResolver(approveSchema),
    defaultValues: {
      slug: '',
    },
  });

  // Suggest a slug based on the name when the modal opens
  useEffect(() => {
    if (request && open) {
      const suggestedSlug = request.name
        .toLowerCase()
        .replace(/\s+/g, '-') // Replace spaces with hyphens
        .replace(/[^a-z0-9-]/g, ''); // Remove invalid characters
      form.setValue('slug', suggestedSlug);
    }
    // Reset errors when modal opens/request changes
    form.clearErrors();
  }, [request, open, form.setValue, form.clearErrors]);

  const approveMutation = useMutation({
    mutationFn: (data: ApproveFormValues) => {
      if (!request) throw new Error('No request selected');
      return approveStoreRequest(request.id, data);
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: `Store "${request?.name}" approved and created.`,
      });
      queryClient.invalidateQueries({ queryKey: ['staffStoreRequests'] });
      onClose(); // Close modal on success
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: 'Approval Failed',
        description: error.message || 'Could not approve store request.',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: ApproveFormValues) => {
    approveMutation.mutate(data);
  };

  const handleClose = () => {
    if (approveMutation.isPending) return;
    form.reset();
    onClose();
  };

  if (!request) return null; // Don't render if no request is selected

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Approve Store Request</DialogTitle>
          <DialogDescription>
            Review the details and provide a unique slug to create the store.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2 text-sm">
          <p>
            <span className="font-medium">Requested Name:</span> {request.name}
          </p>
          <p>
            <span className="font-medium">Requested URL:</span> {request.url}
          </p>
          <p>
            <span className="font-medium">Currency:</span> {request.currency}
          </p>
          <p>
            <span className="font-medium">Requester:</span>{' '}
            {request.user?.username || 'N/A'}
          </p>
          <p>
            <span className="font-medium">Description:</span>{' '}
            {request.description}
          </p>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
          <div>
            <Label htmlFor="slug" className="mb-2 block">
              Store Slug
            </Label>
            <Input
              id="slug"
              {...form.register('slug')}
              placeholder="e.g., awesome-gadgets-co"
              disabled={approveMutation.isPending}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Lowercase letters, numbers, and hyphens only. Used in URLs.
            </p>
            {form.formState.errors.slug && (
              <p className="text-sm text-red-500 mt-1">
                {form.formState.errors.slug.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={approveMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={approveMutation.isPending}>
              {approveMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Approving...
                </>
              ) : (
                'Approve and Create Store'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
