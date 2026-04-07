import React, { useState } from 'react';
import MarkdownRenderer from './MarkdownRenderer';
import type { Message } from '../../shared/types';

interface Props {
  message: Message;
  isStreaming?: boolean;
  streamingContent?: string;
}

export default function MessageBubble({ message, isStreaming, streamingContent }: Props) {
  const [copied, setCopied] = useState(false);

  const content = isStreaming ? (streamingContent || '') : message.content;
  const isUser = message.role === 'user';
  const isError = message.role === 'error';

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`message-bubble ${isUser ? 'user' : 'assistant'} ${isError ? 'error' : ''}`}>
      <div className="message-avatar">
        {isUser ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L9.19 8.63L2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z"/>
          </svg>
        )}
      </div>
      <div className="message-content">
        {message.attachments?.length ? (
          <div className="message-attachments">
            {message.attachments.map((path, i) => (
              <img key={i} src={`file://${path}`} alt="attachment" className="message-attachment-img" />
            ))}
          </div>
        ) : null}

        {isUser ? (
          <p className="user-text">{content}</p>
        ) : isError ? (
          <div className="error-content">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="error-icon">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            <span>{content}</span>
          </div>
        ) : (
          <>
            <MarkdownRenderer content={content} />
            {isStreaming && <span className="streaming-cursor" />}
          </>
        )}

        {!isUser && !isStreaming && content && (
          <button className="copy-message-btn" onClick={handleCopy}>
            {copied ? 'Copied!' : 'Copy'}
          </button>
        )}

        {message.stats && (
          <div className="message-stats">
            {message.stats.totalTokens} tokens - {(message.stats.durationMs / 1000).toFixed(1)}s
          </div>
        )}
      </div>
    </div>
  );
}
