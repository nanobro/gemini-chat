import React, { useRef, useEffect, useState } from 'react';
import { useChat } from '../store/chat-context';
import MessageBubble from './MessageBubble';
import InputBar from './InputBar';
import WelcomeScreen from './WelcomeScreen';

export default function ChatView() {
  const { state } = useChat();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const nearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setAutoScroll(nearBottom);
    setShowScrollBtn(!nearBottom);
  };

  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.messages, state.streamingContent, autoScroll]);

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      setAutoScroll(true);
      setShowScrollBtn(false);
    }
  };

  const hasMessages = state.messages.length > 0;

  return (
    <div className="chat-view">
      <div className="messages-container" ref={scrollRef} onScroll={handleScroll}>
        {!hasMessages ? (
          <WelcomeScreen />
        ) : (
          <div className="messages-list">
            {state.messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isStreaming={state.isStreaming && msg.id === state.streamingMessageId}
                streamingContent={msg.id === state.streamingMessageId ? state.streamingContent : undefined}
              />
            ))}
          </div>
        )}
      </div>

      {showScrollBtn && (
        <button className="scroll-to-bottom" onClick={scrollToBottom}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
          </svg>
        </button>
      )}

      <InputBar />
    </div>
  );
}
