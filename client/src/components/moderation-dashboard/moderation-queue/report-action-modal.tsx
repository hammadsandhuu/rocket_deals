import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';

export type ReportActionType = 'archive' | 'review' | 'delete' | 'ignore';

interface ReportActionModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (action: ReportActionType, feedback?: string) => void;
  isLoading?: boolean;
}

export function ReportActionModal({
  open,
  onClose,
  onSubmit,
  isLoading,
}: ReportActionModalProps) {
  const [feedback, setFeedback] = useState('');

  const handleReview = () => {
    onSubmit('review', feedback);
    setFeedback('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Take Action on Report</DialogTitle>
          <DialogDescription>
            Choose an action to take on this report.
          </DialogDescription>
        </DialogHeader>

        <>
          <Textarea
            placeholder="Provide feedback (optional)"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={4}
          />
          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleReview} disabled={isLoading}>
              Send to Poster Review
            </Button>
          </DialogFooter>
        </>
      </DialogContent>
    </Dialog>
  );
}
