// BugReportPage.tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import React, { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useLocation } from 'wouter';

type BugReportForm = {
  reportType: 'bug' | 'feature';
  title: string;
  severity?: string;
  description: string;
};

export default function BugReportPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, control, reset, watch } =
    useForm<BugReportForm>({
      defaultValues: {
        reportType: 'bug',
        title: '',
        description: '',
      },
    });

  // Watch the reportType field to conditionally render UI content.
  const reportType = watch('reportType');

  const onSubmit = async (data: BugReportForm) => {
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/bug-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const errorData = await res.json();
        toast({
          title: 'Error',
          description: errorData.message,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Success',
          description:
            reportType === 'bug'
              ? 'Bug report submitted successfully'
              : 'Feature request submitted successfully',
        });
        reset();
        setLocation('/');
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Submission failed',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-2xl">
      <Card className="bg-background">
        <CardHeader>
          <CardTitle>
            {reportType === 'bug'
              ? 'Submit a Bug Report'
              : 'Submit a Feature Request'}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {reportType === 'bug'
              ? 'Please provide as much detail as possible about the bug.'
              : 'Please provide detailed information about the feature request.'}
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block font-semibold mb-1">Report Type</label>
              <Controller
                control={control}
                name="reportType"
                render={({ field: { onChange, value } }) => (
                  <Select value={value} onValueChange={onChange}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Select report type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bug">Bug</SelectItem>
                      <SelectItem value="feature">Feature Request</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Short Summary</label>
              <Input
                placeholder={
                  reportType === 'bug'
                    ? 'What was the issue?'
                    : 'What is the requested feature?'
                }
                {...register('title', { required: true })}
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">
                {reportType === 'bug'
                  ? 'Detailed Bug Description'
                  : 'Feature Request Details'}
              </label>
              <p className="text-sm text-muted-foreground mb-2">
                {reportType === 'bug' ? (
                  <>
                    Combine the following details:
                    <br />
                    • Severity (high, medium, low)
                    <br />
                    • What happened, what you were doing, and when the error
                    occurred
                    <br />
                    • Environment (OS, hardware, firmware, etc.)
                    <br />
                    • Steps to Reproduce (detailed, step-by-step instructions)
                    <br />
                    • What Happened vs. What Was Expected
                    <br />• Contact Details (if follow-up is needed)
                  </>
                ) : (
                  <>
                    Please provide a detailed description of the feature request
                    including:
                    <br />
                    • The purpose and benefits of the feature
                    <br />
                    • How the feature would be used
                    <br />
                    • Any specific requirements or design ideas
                    <br />• Potential impact on the user experience
                  </>
                )}
              </p>
              <Textarea
                placeholder={
                  reportType === 'bug'
                    ? 'Provide detailed information...'
                    : 'Describe the feature in detail...'
                }
                className="min-h-[200px]"
                {...register('description', { required: true })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setLocation('/')}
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
                  'Submit Report'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
