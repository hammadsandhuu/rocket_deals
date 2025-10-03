import CommentReportsSection from '@/components/moderation-dashboard/comment-reports-section';
import ContentSection from '@/components/moderation-dashboard/content-section';
import PostReportsSection from '@/components/moderation-dashboard/post-reports-section';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ModerationProvider } from '@/lib/moderation-context';
import { AlertTriangle, FileText, MessageSquare } from 'lucide-react';
import { useLocation, useRoute } from 'wouter';

export default function ModerationDashboard() {
  const [_, setLocation] = useLocation();
  const [, params] = useRoute('/staff/moderation/:tab?');

  const currentTab = params?.tab || 'content';

  const handleTabChange = (value: string) => {
    setLocation(`/staff/moderation/${value}`);
  };

  return (
    <ModerationProvider>
      <div className="container max-w-7xl mx-auto p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Moderation Dashboard</h1>
            <p className="text-muted-foreground mt-1">
              Manage community content
            </p>
          </div>
        </div>

        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="space-y-6"
        >
          <TabsList>
            <TabsTrigger value="content" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              Content
            </TabsTrigger>
            <TabsTrigger value="post-reports" className="gap-2">
              <FileText className="h-4 w-4" />
              Post Reports
            </TabsTrigger>
            <TabsTrigger value="comment-reports" className="gap-2">
              <MessageSquare className="h-4 w-4" />
              Comment Reports
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content">
            <ContentSection />
          </TabsContent>

          <TabsContent value="post-reports">
            <PostReportsSection />
          </TabsContent>

          <TabsContent value="comment-reports">
            <CommentReportsSection />
          </TabsContent>
        </Tabs>
      </div>
    </ModerationProvider>
  );
}
