import type { api } from '../../preload/preload';

declare global {
  interface Window {
    geminiChat: typeof api;
  }
}
