import React, { useState } from 'react';
import { useChat } from '../store/chat-context';
import type { ConversationMeta } from '../../shared/types';

function timeGroup(ts: number): string {
  const now = Date.now();
  const diff = now - ts;
  const day = 86400000;
  if (diff < day) return 'Today';
  if (diff < 2 * day) return 'Yesterday';
  if (diff < 7 * day) return 'This Week';
  return 'Older';
}

function groupConversations(convs: ConversationMeta[]): Record<string, ConversationMeta[]> {
  const groups: Record<string, ConversationMeta[]> = {};
  for (const c of convs) {
    const g = timeGroup(c.updatedAt);
    (groups[g] ??= []).push(c);
  }
  return groups;
}

export default function Sidebar() {
  const { state, dispatch, createNewChat, switchConversation, loadConversations } = useChat();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; id: string } | null>(null);

  const groups = groupConversations(state.conversations);
  const groupOrder = ['Today', 'Yesterday', 'This Week', 'Older'];

  const handleContextMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, id });
  };

  const handleRename = (id: string) => {
    const conv = state.conversations.find(c => c.id === id);
    if (conv) {
      setEditingId(id);
      setEditTitle(conv.title);
    }
    setContextMenu(null);
  };

  const handleDelete = async (id: string) => {
    setContextMenu(null);
    await window.geminiChat.deleteConversation(id);
    if (state.activeConversationId === id) {
      dispatch({ type: 'SET_ACTIVE_CONVERSATION', payload: null });
    }
    await loadConversations();
  };

  const commitRename = async () => {
    if (editingId && editTitle.trim()) {
      await window.geminiChat.renameConversation(editingId, editTitle.trim());
      await loadConversations();
    }
    setEditingId(null);
  };

  return (
    <div className={`sidebar ${state.sidebarOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <button className="new-chat-btn" onClick={createNewChat}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
          </svg>
          New Chat
        </button>
      </div>

      <div className="conversation-list">
        {groupOrder.map(group =>
          groups[group]?.length ? (
            <div key={group} className="conversation-group">
              <div className="group-label">{group}</div>
              {groups[group].map(conv => (
                <div
                  key={conv.id}
                  className={`conversation-item ${conv.id === state.activeConversationId ? 'active' : ''}`}
                  onClick={() => switchConversation(conv.id)}
                  onContextMenu={(e) => handleContextMenu(e, conv.id)}
                >
                  {editingId === conv.id ? (
                    <input
                      className="rename-input"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <span className="conversation-title">{conv.title}</span>
                  )}
                </div>
              ))}
            </div>
          ) : null
        )}
      </div>

      <div className="sidebar-footer">
        <button
          className="settings-btn"
          onClick={() => dispatch({ type: 'SET_SETTINGS_OPEN', payload: true })}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/>
          </svg>
          Settings
        </button>
      </div>

      {contextMenu && (
        <>
          <div className="context-backdrop" onClick={() => setContextMenu(null)} />
          <div className="context-menu" style={{ top: contextMenu.y, left: contextMenu.x }}>
            <button onClick={() => handleRename(contextMenu.id)}>Rename</button>
            <button className="danger" onClick={() => handleDelete(contextMenu.id)}>Delete</button>
          </div>
        </>
      )}
    </div>
  );
}
