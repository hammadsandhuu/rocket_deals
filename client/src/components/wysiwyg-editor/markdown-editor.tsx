import {
  BoldItalicUnderlineToggles,
  listsPlugin,
  ListsToggle,
  MDXEditor,
  MDXEditorMethods,
  toolbarPlugin,
  UndoRedo,
} from '@mdxeditor/editor';

import '@mdxeditor/editor/style.css';

import { useEffect, useRef } from 'react';

type MarkdownEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const editorRef = useRef<MDXEditorMethods | null>(null);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.setMarkdown(value);
    }
  }, [value]);

  return (
    <MDXEditor
      ref={editorRef}
      markdown={value}
      onChange={onChange}
      plugins={[
        // Order matters - lists plugin should be initialized before toolbar
        listsPlugin(),
        toolbarPlugin({
          toolbarClassName:
            'flex items-center gap-2 bg-muted p-2 rounded-md shadow-sm',
          toolbarContents: () => (
            <>
              <UndoRedo />
              <BoldItalicUnderlineToggles />
              <ListsToggle options={['number', 'bullet']} />
            </>
          ),
        }),
      ]}
      contentEditableClassName="prose max-w-full text-foreground/90 leading-7 [&_strong]:text-foreground [&_em]:text-foreground [&_u]:text-foreground"
      placeholder="Write your description here..."
      className="border border-input bg-background rounded-md p-4 shadow-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none [&_[data-lexical-editor]]:min-h-[150px] [&_.mdxeditor-toolbar-button]:text-foreground/90 [&_.mdxeditor-toolbar-button.active]:bg-accent [&_.mdxeditor-toolbar-button.active]:text-accent-foreground [&_.mdxeditor-toolbar-button:hover]:bg-accent [&_.mdxeditor-toolbar-button:hover]:text-accent-foreground"
    />
  );
}
