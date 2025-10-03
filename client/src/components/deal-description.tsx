import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

import { MarkdownPreview } from './wysiwyg-editor/markdown-preview';

interface DealDescriptionProps {
  content: string;
  expired?: boolean;
}

export default function DealDescription({
  content,
  expired,
}: DealDescriptionProps) {
  return (
    <div className="mt-6">
      <Tabs defaultValue="description" className="w-full">
        <TabsList className="border-b rounded-none w-full justify-start h-12 bg-transparent p-0">
          <TabsTrigger
            value="description"
            className="data-[state=active]:bg-transparent data-[state=active]:shadow-none relative h-12 rounded-none border-0 px-4 font-medium data-[state=active]:text-foreground before:absolute before:bottom-0 before:left-0 before:right-0 before:h-[2px] before:bg-primary before:content-[''] before:hidden data-[state=active]:before:block hover:text-primary/80 transition-colors"
          >
            Description
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="description"
          className="mt-6 rounded-lg border-2 border-border/50 bg-gradient-to-b from-card to-card/50"
        >
          <div
            className={cn(
              'text-base p-6',
              expired ? 'text-muted-foreground' : 'text-foreground',
            )}
          >
            <MarkdownPreview
              content={content}
              className="prose prose-sm md:prose-base max-w-none dark:prose-invert
                prose-headings:font-semibold prose-h1:text-xl prose-h2:text-lg prose-h3:text-base 
                prose-a:text-primary hover:prose-a:text-primary/80 
                prose-code:bg-muted/70 prose-code:px-1.5 prose-code:py-1 prose-code:rounded-md prose-code:text-sm 
                prose-pre:bg-muted/70 
                prose-img:rounded-lg prose-img:shadow-md
                prose-blockquote:border-l-primary/50 prose-blockquote:bg-primary/5 prose-blockquote:py-1
                prose-strong:text-foreground/90
                prose-table:overflow-x-auto
                [&_tr]:border-b [&_tr]:border-border/50
                [&_th]:border [&_th]:border-border/50 [&_th]:p-2 [&_th]:bg-muted/70
                [&_td]:border [&_td]:border-border/50 [&_td]:p-2
                [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
