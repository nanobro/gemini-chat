import Store from 'electron-store';
import { app } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { v4 as uuidv4 } from 'uuid';
import type { ConversationMeta, Message } from '../shared/types';

const conversationsDir = () => {
  const dir = path.join(app.getPath('userData'), 'conversations');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const indexStore = new Store<{ conversations: ConversationMeta[] }>({
  name: 'conversations-index',
  defaults: { conversations: [] },
});

function messagesPath(conversationId: string): string {
  return path.join(conversationsDir(), `${conversationId}.json`);
}

export function getConversations(): ConversationMeta[] {
  return indexStore.get('conversations');
}

export function createConversation(title = 'New Chat'): ConversationMeta {
  const now = Date.now();
  const meta: ConversationMeta = {
    id: uuidv4(),
    title,
    createdAt: now,
    updatedAt: now,
    messageCount: 0,
  };

  const conversations = indexStore.get('conversations');
  conversations.unshift(meta);
  indexStore.set('conversations', conversations);

  fs.writeFileSync(messagesPath(meta.id), JSON.stringify([], null, 2));

  return meta;
}

export function deleteConversation(id: string): void {
  const conversations = indexStore.get('conversations').filter(c => c.id !== id);
  indexStore.set('conversations', conversations);

  const msgPath = messagesPath(id);
  if (fs.existsSync(msgPath)) fs.unlinkSync(msgPath);
}

export function renameConversation(id: string, title: string): void {
  const conversations = indexStore.get('conversations');
  const conv = conversations.find(c => c.id === id);
  if (conv) {
    conv.title = title;
    conv.updatedAt = Date.now();
    indexStore.set('conversations', conversations);
  }
}

export function getMessages(conversationId: string): Message[] {
  const msgPath = messagesPath(conversationId);
  if (!fs.existsSync(msgPath)) return [];
  try {
    return JSON.parse(fs.readFileSync(msgPath, 'utf-8'));
  } catch {
    return [];
  }
}

export function addMessage(conversationId: string, message: Message): void {
  const messages = getMessages(conversationId);
  messages.push(message);
  fs.writeFileSync(messagesPath(conversationId), JSON.stringify(messages, null, 2));

  // Update index
  const conversations = indexStore.get('conversations');
  const conv = conversations.find(c => c.id === conversationId);
  if (conv) {
    conv.updatedAt = Date.now();
    conv.messageCount = messages.length;
    if (message.model) conv.lastModel = message.model;

    // Auto-title from first user message
    if (conv.title === 'New Chat' && message.role === 'user') {
      conv.title = message.content.slice(0, 50) + (message.content.length > 50 ? '...' : '');
    }

    indexStore.set('conversations', conversations);
  }
}

export function updateLastMessage(conversationId: string, content: string, extras?: Partial<Message>): void {
  const messages = getMessages(conversationId);
  if (messages.length > 0) {
    const last = messages[messages.length - 1];
    last.content = content;
    if (extras) Object.assign(last, extras);
    fs.writeFileSync(messagesPath(conversationId), JSON.stringify(messages, null, 2));
  }
}
