import React, { useState, useEffect } from 'react';
import { useChat } from '../store/chat-context';
import { AVAILABLE_MODELS } from '../../shared/types';
import type { Settings } from '../../shared/types';

export default function SettingsModal() {
  const { state, dispatch } = useChat();
  const [local, setLocal] = useState<Settings>(state.settings);

  useEffect(() => {
    setLocal(state.settings);
  }, [state.settings]);

  if (!state.settingsOpen) return null;

  const close = () => dispatch({ type: 'SET_SETTINGS_OPEN', payload: false });

  const save = async () => {
    const updated = await window.geminiChat.updateSettings(local);
    dispatch({ type: 'SET_SETTINGS', payload: updated });

    // Update theme
    if (local.theme === 'system') {
      const sys = await window.geminiChat.getSystemTheme();
      dispatch({ type: 'SET_THEME', payload: sys });
    } else {
      dispatch({ type: 'SET_THEME', payload: local.theme as 'light' | 'dark' });
    }
    close();
  };

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Settings</h2>
          <button className="modal-close" onClick={close}>x</button>
        </div>

        <div className="modal-body">
          <div className="setting-group">
            <h3>General</h3>
            <label className="setting-row">
              <span>Model</span>
              <select
                value={local.model}
                onChange={(e) => setLocal({ ...local, model: e.target.value })}
              >
                {AVAILABLE_MODELS.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </label>
            <label className="setting-row">
              <span>Send on Enter</span>
              <input
                type="checkbox"
                checked={local.sendOnEnter}
                onChange={(e) => setLocal({ ...local, sendOnEnter: e.target.checked })}
              />
            </label>
          </div>

          <div className="setting-group">
            <h3>Authentication</h3>
            <label className="setting-row">
              <span>Auth Method</span>
              <select
                value={local.authMethod}
                onChange={(e) => setLocal({ ...local, authMethod: e.target.value as Settings['authMethod'] })}
              >
                <option value="oauth">Google Account (OAuth)</option>
                <option value="api-key">API Key</option>
                <option value="vertex">Vertex AI</option>
              </select>
            </label>
            {local.authMethod === 'api-key' && (
              <label className="setting-row">
                <span>API Key</span>
                <input
                  type="password"
                  value={local.apiKey}
                  onChange={(e) => setLocal({ ...local, apiKey: e.target.value })}
                  placeholder="Enter your Gemini API key"
                />
              </label>
            )}
          </div>

          <div className="setting-group">
            <h3>Appearance</h3>
            <label className="setting-row">
              <span>Theme</span>
              <select
                value={local.theme}
                onChange={(e) => setLocal({ ...local, theme: e.target.value as Settings['theme'] })}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
            <label className="setting-row">
              <span>Font Size</span>
              <input
                type="number"
                min={10}
                max={24}
                value={local.fontSize}
                onChange={(e) => setLocal({ ...local, fontSize: Number(e.target.value) })}
              />
            </label>
          </div>

          <div className="setting-group">
            <h3>Advanced</h3>
            <label className="setting-row">
              <span>Custom CLI Path</span>
              <input
                type="text"
                value={local.cliPath}
                onChange={(e) => setLocal({ ...local, cliPath: e.target.value })}
                placeholder="Leave empty for default"
              />
            </label>
            {state.cliStatus && (
              <div className="cli-info">
                {state.cliStatus.installed ? (
                  <span className="cli-ok">Gemini CLI {state.cliStatus.version || 'installed'}</span>
                ) : (
                  <span className="cli-missing">Gemini CLI not found</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn-secondary" onClick={close}>Cancel</button>
          <button className="btn-primary" onClick={save}>Save</button>
        </div>
      </div>
    </div>
  );
}
