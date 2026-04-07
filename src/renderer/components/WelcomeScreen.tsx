import React from 'react';
import { useChat } from '../store/chat-context';

const SUGGESTIONS = [
  'Explain quantum computing in simple terms',
  'Write a Python function to find prime numbers',
  'What are the best practices for React performance?',
  'Help me plan a weekend trip to Tokyo',
];

export default function WelcomeScreen() {
  const { state, sendMessage, createNewChat } = useChat();

  const handleSuggestion = async (text: string) => {
    if (!state.activeConversationId) {
      await createNewChat();
    }
    // Small delay to ensure conversation is set
    setTimeout(() => sendMessage(text), 100);
  };

  return (
    <div className="welcome-screen">
      <div className="welcome-icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2L9.19 8.63L2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z"/>
        </svg>
      </div>
      <h1 className="welcome-title">GeminiChat</h1>
      <p className="welcome-subtitle">How can I help you today?</p>
      <div className="suggestions">
        {SUGGESTIONS.map((s, i) => (
          <button key={i} className="suggestion-btn" onClick={() => handleSuggestion(s)}>
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
