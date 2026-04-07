import React from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import CodeBlock from './CodeBlock';

interface Props {
  content: string;
}

export default function MarkdownRenderer({ content }: Props) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        code({ className, children, ...props }) {
          const match = /language-(\w+)/.exec(className || '');
          const isBlock = (props as any).node?.position?.start?.line !== (props as any).node?.position?.end?.line
            || String(children).includes('\n');

          if (match || isBlock) {
            return (
              <CodeBlock language={match?.[1] || ''}>
                {String(children).replace(/\n$/, '')}
              </CodeBlock>
            );
          }
          return <code className="inline-code" {...props}>{children}</code>;
        },
        a({ href, children }) {
          return (
            <a
              href={href}
              onClick={(e) => {
                e.preventDefault();
                if (href) window.geminiChat.openExternal(href);
              }}
              className="md-link"
            >
              {children}
            </a>
          );
        },
        table({ children }) {
          return <table className="md-table">{children}</table>;
        },
      }}
    >
      {content}
    </Markdown>
  );
}
