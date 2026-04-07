import Store from 'electron-store';
import { safeStorage } from 'electron';
import type { Settings } from '../shared/types';
import { DEFAULT_SETTINGS } from '../shared/types';

interface StoredSettings extends Omit<Settings, 'apiKey'> {
  encryptedApiKey: string;
}

const store = new Store<StoredSettings>({
  name: 'settings',
  defaults: {
    ...DEFAULT_SETTINGS,
    encryptedApiKey: '',
  } as StoredSettings,
});

export function getSettings(): Settings {
  const stored = store.store;
  let apiKey = '';

  if (stored.encryptedApiKey && safeStorage.isEncryptionAvailable()) {
    try {
      apiKey = safeStorage.decryptString(Buffer.from(stored.encryptedApiKey, 'base64'));
    } catch {
      apiKey = '';
    }
  }

  return {
    model: stored.model || DEFAULT_SETTINGS.model,
    authMethod: stored.authMethod || DEFAULT_SETTINGS.authMethod,
    apiKey,
    theme: stored.theme || DEFAULT_SETTINGS.theme,
    fontSize: stored.fontSize || DEFAULT_SETTINGS.fontSize,
    sendOnEnter: stored.sendOnEnter ?? DEFAULT_SETTINGS.sendOnEnter,
    cliPath: stored.cliPath || DEFAULT_SETTINGS.cliPath,
  };
}

export function updateSettings(partial: Partial<Settings>): Settings {
  if (partial.apiKey !== undefined) {
    if (partial.apiKey && safeStorage.isEncryptionAvailable()) {
      store.set('encryptedApiKey', safeStorage.encryptString(partial.apiKey).toString('base64'));
    } else {
      store.set('encryptedApiKey', '');
    }
  }

  const { apiKey, ...rest } = partial;
  for (const [key, value] of Object.entries(rest)) {
    store.set(key as keyof StoredSettings, value);
  }

  return getSettings();
}
