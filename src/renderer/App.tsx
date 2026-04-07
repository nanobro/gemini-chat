import React from 'react';
import { ChatProvider, useChat } from './store/chat-context';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import SettingsModal from './components/SettingsModal';
import SetupWizard from './components/SetupWizard';

function AppInner() {
  const { state, dispatch } = useChat();

  return (
    <div className="app" style={{ fontSize: `${state.settings.fontSize}px` }}>
      <Sidebar />
      <main className="main-content">
        <div className="top-bar">
          <button
            className="toggle-sidebar-btn"
            onClick={() => dispatch({ type: 'SET_SIDEBAR_OPEN', payload: !state.sidebarOpen })}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
            </svg>
          </button>
          <span className="top-bar-title">
            {state.conversations.find(c => c.id === state.activeConversationId)?.title || 'GeminiChat'}
          </span>
        </div>
        <ChatView />
      </main>
      <SettingsModal />
      <SetupWizard />
    </div>
  );
}

export default function App() {
  return (
    <ChatProvider>
      <AppInner />
    </ChatProvider>
  );
}
