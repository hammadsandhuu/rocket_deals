import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useLocation } from 'wouter';

export default function CreateCommunityPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm({
    defaultValues: {
      name: '',
      description: '',
    },
  });

  const createCommunityMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      await apiRequest('POST', '/api/communities', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/communities'] });
      toast({
        title: 'Success',
        description: 'Community created successfully!',
      });
      setLocation('/');
    },
    onError: (error: Error) => {
      toast({
        title: 'Error creating community',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Create a Community</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={form.handleSubmit((data) =>
              createCommunityMutation.mutate(data),
            )}
            className="space-y-4"
          >
            <div className="space-y-2">
              <Input
                placeholder="Community name"
                {...form.register('name', { required: true })}
              />
              <div className="text-sm text-muted-foreground">
                Community names must be unique and contain only letters,
                numbers, and underscores
              </div>
            </div>

            <div className="space-y-2">
              <Textarea
                placeholder="Description"
                className="min-h-[100px]"
                {...form.register('description', { required: true })}
              />
              <div className="text-sm text-muted-foreground">
                Tell people what this community is about
              </div>
            </div>

            <Button type="submit" disabled={createCommunityMutation.isPending}>
              Create Community
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
