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
import { Textarea } from '@/components/ui/textarea';
import { useCurrency } from '@/hooks/use-currency';
import { useToast } from '@/hooks/use-toast';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

// Import Select components

// Define allowed currencies
const allowedCurrencies = ['USD', 'CAD'] as const;

// Basic schema for store request validation
const storeRequestSchema = z.object({
  name: z.string().min(1, 'Store name is required'),
  url: z.string().url('Must be a valid URL').min(1, 'Store URL is required'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  currency: z.enum(allowedCurrencies, {
    // Add currency validation
    required_error: 'Currency is required',
  }),
});

type StoreRequestFormValues = z.infer<typeof storeRequestSchema>;

interface RequestStoreModalProps {
  open: boolean;
  onClose: () => void;
  // Optional: Callback when a store is successfully requested
  // onStoreRequested?: (data: StoreRequestFormValues) => void;
}

export default function RequestStoreModal({
  open,
  onClose,
}: RequestStoreModalProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { currency: contextCurrency } = useCurrency();

  const form = useForm<StoreRequestFormValues>({
    resolver: zodResolver(storeRequestSchema),
    defaultValues: {
      name: '',
      url: '',
      description: '',
      currency: contextCurrency,
    },
  });

  useEffect(() => {
    if (open) {
      form.setValue('currency', contextCurrency);
    }
  }, [contextCurrency, open, form.setValue]);

  const onSubmit = async (data: StoreRequestFormValues) => {
    setIsSubmitting(true);
    console.log('Submitting store request:', data);

    try {
      // Implement API call to submit the store request
      const response = await fetch('/api/store-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to submit request');
      }

      toast({
        title: 'Store Request Submitted',
        description: `Request for "${data.name}" has been sent for review.`,
      });
      form.reset(); // Reset form after successful submission
      onClose(); // Close the modal
    } catch (error: any) {
      console.error('Submission error:', error);
      toast({
        title: 'Submission Failed',
        description: error.message || 'An unexpected error occurred.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return; // Prevent closing while submitting
    form.reset(); // Reset form state on close
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Request a New Store</DialogTitle>
          <DialogDescription>
            Can't find the store you're looking for? Fill out the details below,
            and we'll review your request.
          </DialogDescription>
        </DialogHeader>
        {/* Display auto-detected currency above the form */}
        <div className="text-sm text-muted-foreground pt-2 pb-4 border-t border-b border-border">
          Store Currency:{' '}
          <span className="font-medium text-foreground">{contextCurrency}</span>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
          <div>
            <Label htmlFor="name" className="mb-2 block">
              Name
            </Label>
            <Input
              id="name"
              {...form.register('name')}
              placeholder="e.g., Awesome Gadgets Co."
              disabled={isSubmitting}
              autoComplete="off"
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500 mt-1">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="url" className="mb-2 block">
              URL
            </Label>
            <Input
              id="url"
              type="url"
              {...form.register('url')}
              placeholder="https://www.awesomegadgets.com"
              disabled={isSubmitting}
              autoComplete="off"
            />
            {form.formState.errors.url && (
              <p className="text-sm text-red-500 mt-1">
                {form.formState.errors.url.message}
              </p>
            )}
          </div>
          <div>
            <Label htmlFor="description" className="mb-2 block">
              Description
            </Label>
            <Textarea
              id="description"
              {...form.register('description')}
              placeholder="Briefly describe the store and what it sells."
              disabled={isSubmitting}
            />
            {form.formState.errors.description && (
              <p className="text-sm text-red-500 mt-1">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Request'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
