import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import type { ConversationMeta, Message, Settings, CliStatus } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../../shared/types';

interface AppState {
  conversations: ConversationMeta[];
  activeConversationId: string | null;
  messages: Message[];
  streamingContent: string;
  streamingMessageId: string | null;
  isStreaming: boolean;
  settings: Settings;
  cliStatus: CliStatus | null;
  sidebarOpen: boolean;
  settingsOpen: boolean;
  setupNeeded: boolean;
  resolvedTheme: 'light' | 'dark';
}

type Action =
  | { type: 'SET_CONVERSATIONS'; payload: ConversationMeta[] }
  | { type: 'SET_ACTIVE_CONVERSATION'; payload: string | null }
  | { type: 'SET_MESSAGES'; payload: Message[] }
  | { type: 'ADD_MESSAGE'; payload: Message }
  | { type: 'STREAM_INIT'; payload: { messageId: string; model?: string } }
  | { type: 'STREAM_CHUNK'; payload: string }
  | { type: 'STREAM_COMPLETE'; payload: { content: string; stats?: Message['stats'] } }
  | { type: 'STREAM_ERROR'; payload: string }
  | { type: 'SET_SETTINGS'; payload: Settings }
  | { type: 'SET_CLI_STATUS'; payload: CliStatus }
  | { type: 'SET_SIDEBAR_OPEN'; payload: boolean }
  | { type: 'SET_SETTINGS_OPEN'; payload: boolean }
  | { type: 'SET_SETUP_NEEDED'; payload: boolean }
  | { type: 'SET_THEME'; payload: 'light' | 'dark' };

const initialState: AppState = {
  conversations: [],
  activeConversationId: null,
  messages: [],
  streamingContent: '',
  streamingMessageId: null,
  isStreaming: false,
  settings: DEFAULT_SETTINGS,
  cliStatus: null,
  sidebarOpen: true,
  settingsOpen: false,
  setupNeeded: false,
  resolvedTheme: 'dark',
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'SET_CONVERSATIONS':
      return { ...state, conversations: action.payload };
    case 'SET_ACTIVE_CONVERSATION':
      return { ...state, activeConversationId: action.payload, messages: [], streamingContent: '', isStreaming: false };
    case 'SET_MESSAGES':
      return { ...state, messages: action.payload };
    case 'ADD_MESSAGE':
      return { ...state, messages: [...state.messages, action.payload] };
    case 'STREAM_INIT':
      return { ...state, isStreaming: true, streamingContent: '', streamingMessageId: action.payload.messageId };
    case 'STREAM_CHUNK':
      return { ...state, streamingContent: state.streamingContent + action.payload };
    case 'STREAM_COMPLETE': {
      const updated = state.messages.map(m =>
        m.id === state.streamingMessageId
          ? { ...m, content: action.payload.content, stats: action.payload.stats }
          : m
      );
      return { ...state, messages: updated, isStreaming: false, streamingContent: '', streamingMessageId: null };
    }
    case 'STREAM_ERROR': {
      const updated = state.messages.map(m =>
        m.id === state.streamingMessageId
          ? { ...m, role: 'error' as const, content: action.payload }
          : m
      );
      return { ...state, messages: updated, isStreaming: false, streamingContent: '', streamingMessageId: null };
    }
    case 'SET_SETTINGS':
      return { ...state, settings: action.payload };
    case 'SET_CLI_STATUS':
      return { ...state, cliStatus: action.payload, setupNeeded: !action.payload.installed };
    case 'SET_SIDEBAR_OPEN':
      return { ...state, sidebarOpen: action.payload };
    case 'SET_SETTINGS_OPEN':
      return { ...state, settingsOpen: action.payload };
    case 'SET_SETUP_NEEDED':
      return { ...state, setupNeeded: action.payload };
    case 'SET_THEME':
      return { ...state, resolvedTheme: action.payload };
    default:
      return state;
  }
}

interface ChatContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  loadConversations: () => Promise<void>;
  switchConversation: (id: string) => Promise<void>;
  createNewChat: () => Promise<void>;
  sendMessage: (content: string, attachments?: string[]) => Promise<void>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const loadConversations = useCallback(async () => {
    const convs = await window.geminiChat.getConversations();
    dispatch({ type: 'SET_CONVERSATIONS', payload: convs });
  }, []);

  const switchConversation = useCallback(async (id: string) => {
    dispatch({ type: 'SET_ACTIVE_CONVERSATION', payload: id });
    const msgs = await window.geminiChat.getMessages(id);
    dispatch({ type: 'SET_MESSAGES', payload: msgs });
  }, []);

  const createNewChat = useCallback(async () => {
    const conv = await window.geminiChat.createConversation();
    await loadConversations();
    await switchConversation(conv.id);
  }, [loadConversations, switchConversation]);

  const sendMessage = useCallback(async (content: string, attachments?: string[]) => {
    if (!state.activeConversationId || state.isStreaming) return;

    const result = await window.geminiChat.sendMessage(state.activeConversationId, content, attachments);
    if (result) {
      dispatch({ type: 'ADD_MESSAGE', payload: result.userMsg });
      dispatch({ type: 'ADD_MESSAGE', payload: result.assistantMsg });
    }
  }, [state.activeConversationId, state.isStreaming]);

  // Listen for stream events
  useEffect(() => {
    const unsub = window.geminiChat.onStreamChunk((data) => {
      if (data.conversationId !== state.activeConversationId) return;

      switch (data.type) {
        case 'init':
          dispatch({ type: 'STREAM_INIT', payload: { messageId: data.messageId, model: data.model } });
          break;
        case 'chunk':
          dispatch({ type: 'STREAM_CHUNK', payload: data.content });
          break;
        case 'complete':
          dispatch({ type: 'STREAM_COMPLETE', payload: { content: data.content, stats: data.stats } });
          loadConversations(); // refresh sidebar
          break;
        case 'error':
          dispatch({ type: 'STREAM_ERROR', payload: data.error });
          break;
      }
    });
    return unsub;
  }, [state.activeConversationId, loadConversations]);

  // Initial load
  useEffect(() => {
    const init = async () => {
      const [settings, cliStatus, systemTheme] = await Promise.all([
        window.geminiChat.getSettings(),
        window.geminiChat.checkCliStatus(),
        window.geminiChat.getSystemTheme(),
      ]);
      dispatch({ type: 'SET_SETTINGS', payload: settings });
      dispatch({ type: 'SET_CLI_STATUS', payload: cliStatus });

      const theme = settings.theme === 'system' ? systemTheme : settings.theme;
      dispatch({ type: 'SET_THEME', payload: theme });

      await loadConversations();
    };
    init();
  }, [loadConversations]);

  // Listen for system theme changes
  useEffect(() => {
    const unsub = window.geminiChat.onThemeChange((theme) => {
      if (state.settings.theme === 'system') {
        dispatch({ type: 'SET_THEME', payload: theme });
      }
    });
    return unsub;
  }, [state.settings.theme]);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.resolvedTheme);
  }, [state.resolvedTheme]);

  return (
    <ChatContext.Provider value={{ state, dispatch, loadConversations, switchConversation, createNewChat, sendMessage }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used within ChatProvider');
  return ctx;
}
