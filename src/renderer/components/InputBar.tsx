import React, { useState, useRef, useCallback } from 'react';
import { useChat } from '../store/chat-context';

export default function InputBar() {
  const [text, setText] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { state, sendMessage, createNewChat } = useChat();

  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed && !attachments.length) return;
    if (state.isStreaming) return;

    // Auto-create conversation if none active
    if (!state.activeConversationId) {
      await createNewChat();
    }

    await sendMessage(trimmed, attachments.length ? attachments : undefined);
    setText('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [text, attachments, state.isStreaming, state.activeConversationId, sendMessage, createNewChat]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (state.settings.sendOnEnter && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  };

  const handleAttach = async () => {
    const files = await window.geminiChat.selectFiles();
    if (files.length) {
      setAttachments(prev => [...prev, ...files]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files)
      .filter(f => f.type.startsWith('image/'))
      .map(f => f.path);
    if (files.length) {
      setAttachments(prev => [...prev, ...files]);
    }
  };

  const handleAbort = () => {
    window.geminiChat.abortResponse();
  };

  return (
    <div
      className={`input-bar ${dragOver ? 'drag-over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      {attachments.length > 0 && (
        <div className="input-attachments">
          {attachments.map((path, i) => (
            <div key={i} className="input-attachment-thumb">
              <img src={`file://${path}`} alt="attach" />
              <button className="remove-attachment" onClick={() => removeAttachment(i)}>x</button>
            </div>
          ))}
        </div>
      )}
      <div className="input-row">
        <button className="attach-btn" onClick={handleAttach} title="Attach image">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5c0-1.38 1.12-2.5 2.5-2.5s2.5 1.12 2.5 2.5v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5c0 1.38 1.12 2.5 2.5 2.5s2.5-1.12 2.5-2.5V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z"/>
          </svg>
        </button>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Message Gemini..."
          rows={1}
          className="input-textarea"
          disabled={state.isStreaming}
        />
        {state.isStreaming ? (
          <button className="stop-btn" onClick={handleAbort} title="Stop generating">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2"/>
            </svg>
          </button>
        ) : (
          <button
            className="send-btn"
            onClick={handleSend}
            disabled={!text.trim() && !attachments.length}
            title="Send message"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        )}
      </div>
      {dragOver && <div className="drag-overlay">Drop images here</div>}
    </div>
  );
}
