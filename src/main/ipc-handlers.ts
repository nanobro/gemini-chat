import { ipcMain, BrowserWindow, dialog, shell, nativeTheme } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import { GeminiProcess } from './gemini-process';
import * as conversationStore from './conversation-store';
import * as settingsStore from './settings-store';
import type { Message, StreamEvent } from '../shared/types';

let activeProcess: GeminiProcess | null = null;

export function registerIpcHandlers(): void {
  // === Conversations ===
  ipcMain.handle('conversations:list', () => {
    return conversationStore.getConversations();
  });

  ipcMain.handle('conversations:create', (_e, title?: string) => {
    return conversationStore.createConversation(title);
  });

  ipcMain.handle('conversations:delete', (_e, id: string) => {
    conversationStore.deleteConversation(id);
  });

  ipcMain.handle('conversations:rename', (_e, id: string, title: string) => {
    conversationStore.renameConversation(id, title);
  });

  ipcMain.handle('conversations:messages', (_e, id: string) => {
    return conversationStore.getMessages(id);
  });

  // === Chat ===
  ipcMain.handle('chat:send', (event, conversationId: string, content: string, attachments?: string[]) => {
    const settings = settingsStore.getSettings();
    const win = BrowserWindow.fromWebContents(event.sender);
    if (!win) return;

    // Save user message
    const userMsg: Message = {
      id: uuidv4(),
      role: 'user',
      content,
      attachments,
      timestamp: Date.now(),
    };
    conversationStore.addMessage(conversationId, userMsg);

    // Create placeholder assistant message
    const assistantMsg: Message = {
      id: uuidv4(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };
    conversationStore.addMessage(conversationId, assistantMsg);

    // Start streaming
    activeProcess = new GeminiProcess();
    let fullContent = '';

    activeProcess.on('event', (streamEvent: StreamEvent) => {
      switch (streamEvent.type) {
        case 'init':
          win.webContents.send('chat:stream', {
            conversationId,
            messageId: assistantMsg.id,
            type: 'init',
            model: streamEvent.model,
          });
          break;

        case 'chunk':
          fullContent += streamEvent.content || '';
          win.webContents.send('chat:stream', {
            conversationId,
            messageId: assistantMsg.id,
            type: 'chunk',
            content: streamEvent.content,
          });
          break;

        case 'complete':
          if (streamEvent.content) fullContent = streamEvent.content;
          conversationStore.updateLastMessage(conversationId, fullContent, {
            model: streamEvent.model,
            stats: streamEvent.stats,
          });
          win.webContents.send('chat:stream', {
            conversationId,
            messageId: assistantMsg.id,
            type: 'complete',
            content: fullContent,
            stats: streamEvent.stats,
          });
          activeProcess = null;
          break;

        case 'error':
          win.webContents.send('chat:stream', {
            conversationId,
            messageId: assistantMsg.id,
            type: 'error',
            error: streamEvent.error,
          });
          activeProcess = null;
          break;
      }
    });

    activeProcess.sendPrompt(content, {
      model: settings.model,
      apiKey: settings.authMethod === 'api-key' ? settings.apiKey : undefined,
      attachments,
      cliPath: settings.cliPath || undefined,
    });

    return { userMsg, assistantMsg };
  });

  ipcMain.handle('chat:abort', () => {
    if (activeProcess) {
      activeProcess.abort();
      activeProcess = null;
    }
  });

  // === Settings ===
  ipcMain.handle('settings:get', () => {
    return settingsStore.getSettings();
  });

  ipcMain.handle('settings:update', (_e, partial) => {
    return settingsStore.updateSettings(partial);
  });

  // === System ===
  ipcMain.handle('system:check-cli', (_e, customPath?: string) => {
    return GeminiProcess.detectCli(customPath);
  });

  ipcMain.handle('system:install-cli', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    return GeminiProcess.installCli((msg) => {
      win?.webContents.send('system:install-progress', msg);
    });
  });

  ipcMain.handle('system:select-files', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    return result.filePaths;
  });

  ipcMain.handle('system:open-external', (_e, url: string) => {
    shell.openExternal(url);
  });

  ipcMain.handle('system:get-theme', () => {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  });

  nativeTheme.on('updated', () => {
    BrowserWindow.getAllWindows().forEach(win => {
      win.webContents.send('system:theme-changed', nativeTheme.shouldUseDarkColors ? 'dark' : 'light');
    });
  });
}
