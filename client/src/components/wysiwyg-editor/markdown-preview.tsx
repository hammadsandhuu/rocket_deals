import { cn } from '@/lib/utils';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MarkdownPreviewProps = {
  content: string;
  className?: string;
};

export function MarkdownPreview({
  content,
  className = '',
}: MarkdownPreviewProps) {
  const components: Components = {
    h1: ({ ...props }) => (
      <h1
        className="scroll-m-20 text-xl font-bold tracking-tight my-4 first:mt-0 text-foreground"
        {...props}
      />
    ),
    h2: ({ ...props }) => (
      <h2
        className="scroll-m-20 text-lg font-semibold tracking-tight my-3 text-foreground"
        {...props}
      />
    ),
    h3: ({ ...props }) => (
      <h3
        className="scroll-m-20 text-base font-semibold tracking-tight my-2 text-foreground"
        {...props}
      />
    ),
    p: ({ ...props }) => (
      <p
        className="leading-7 [&:not(:first-child)]:mt-4 text-foreground/90"
        {...props}
      />
    ),
    ul: ({ ...props }) => (
      <ul
        className="my-4 ml-6 list-disc [&>li]:mt-2 text-foreground/90"
        {...props}
      />
    ),
    ol: ({ ...props }) => (
      <ol
        className="my-4 ml-6 list-decimal [&>li]:mt-2 text-foreground/90"
        {...props}
      />
    ),
    li: ({ ...props }) => (
      <li className="leading-7 text-foreground/90" {...props} />
    ),
    strong: ({ ...props }) => (
      <strong className="font-semibold text-foreground" {...props} />
    ),
    table: ({ ...props }) => (
      <div className="my-4 w-full overflow-y-auto">
        <table
          className="w-full border-collapse border-2 border-border text-sm"
          {...props}
        />
      </div>
    ),
    th: ({ ...props }) => (
      <th
        className="border-2 border-border bg-muted px-4 py-3 text-left font-medium text-foreground [&[align=center]]:text-center [&[align=right]]:text-right"
        {...props}
      />
    ),
    td: ({ ...props }) => (
      <td
        className="border-2 border-border px-4 py-3 text-left text-foreground/90 [&[align=center]]:text-center [&[align=right]]:text-right"
        {...props}
      />
    ),
    em: ({ ...props }) => (
      <em className="italic text-foreground/90" {...props} />
    ),
    code: ({ children, className, ...props }) => {
      const match = /language-(\w+)/.exec(className || '');
      const inline = !match;

      return (
        <code
          className={cn(
            'relative font-mono text-sm text-foreground/90',
            inline
              ? 'rounded-md bg-muted/70 px-[0.4rem] py-[0.2rem]'
              : 'block rounded-lg bg-muted/70 p-4',
          )}
          {...props}
        >
          {children}
        </code>
      );
    },
    pre: ({ ...props }) => (
      <pre
        className="my-4 overflow-x-auto rounded-lg border-2 border-border bg-muted/70 p-4"
        {...props}
      />
    ),
    blockquote: ({ ...props }) => (
      <blockquote
        className="mt-4 border-l-4 border-primary/30 bg-primary/5 pl-6 pr-4 py-4 italic text-foreground/90"
        {...props}
      />
    ),
    a: ({ ...props }) => (
      <a
        className="font-medium text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary transition-colors"
        {...props}
      />
    ),
    img: ({ ...props }) => (
      <img
        className="rounded-lg border-2 border-border bg-muted shadow-md"
        {...props}
      />
    ),
  };

  return (
    <div className={cn('markdown-preview', className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
