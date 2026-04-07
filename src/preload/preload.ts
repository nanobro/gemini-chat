import { contextBridge, ipcRenderer } from 'electron';

export const api = {
  // Conversations
  getConversations: () => ipcRenderer.invoke('conversations:list'),
  createConversation: (title?: string) => ipcRenderer.invoke('conversations:create', title),
  deleteConversation: (id: string) => ipcRenderer.invoke('conversations:delete', id),
  renameConversation: (id: string, title: string) => ipcRenderer.invoke('conversations:rename', id, title),
  getMessages: (id: string) => ipcRenderer.invoke('conversations:messages', id),

  // Chat
  sendMessage: (conversationId: string, content: string, attachments?: string[]) =>
    ipcRenderer.invoke('chat:send', conversationId, content, attachments),
  abortResponse: () => ipcRenderer.invoke('chat:abort'),
  onStreamChunk: (callback: (data: any) => void) => {
    const listener = (_event: any, data: any) => callback(data);
    ipcRenderer.on('chat:stream', listener);
    return () => ipcRenderer.removeListener('chat:stream', listener);
  },

  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (partial: any) => ipcRenderer.invoke('settings:update', partial),

  // System
  checkCliStatus: (customPath?: string) => ipcRenderer.invoke('system:check-cli', customPath),
  installCli: () => ipcRenderer.invoke('system:install-cli'),
  onInstallProgress: (callback: (msg: string) => void) => {
    const listener = (_event: any, msg: string) => callback(msg);
    ipcRenderer.on('system:install-progress', listener);
    return () => ipcRenderer.removeListener('system:install-progress', listener);
  },
  selectFiles: () => ipcRenderer.invoke('system:select-files') as Promise<string[]>,
  openExternal: (url: string) => ipcRenderer.invoke('system:open-external', url),
  getSystemTheme: () => ipcRenderer.invoke('system:get-theme') as Promise<'light' | 'dark'>,
  onThemeChange: (callback: (theme: 'light' | 'dark') => void) => {
    const listener = (_event: any, theme: 'light' | 'dark') => callback(theme);
    ipcRenderer.on('system:theme-changed', listener);
    return () => ipcRenderer.removeListener('system:theme-changed', listener);
  },
};

contextBridge.exposeInMainWorld('geminiChat', api);
