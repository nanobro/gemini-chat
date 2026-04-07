import React, { useState } from 'react';
import { useChat } from '../store/chat-context';

export default function SetupWizard() {
  const { state, dispatch } = useChat();
  const [installing, setInstalling] = useState(false);
  const [progress, setProgress] = useState<string[]>([]);
  const [step, setStep] = useState<'detect' | 'install' | 'done'>('detect');

  if (!state.setupNeeded) return null;

  const handleInstall = async () => {
    setInstalling(true);
    setStep('install');

    const unsub = window.geminiChat.onInstallProgress((msg) => {
      setProgress(prev => [...prev, msg]);
    });

    const success = await window.geminiChat.installCli();
    unsub();

    if (success) {
      const status = await window.geminiChat.checkCliStatus();
      dispatch({ type: 'SET_CLI_STATUS', payload: status });
      setStep('done');
    }
    setInstalling(false);
  };

  const handleSkip = () => {
    dispatch({ type: 'SET_SETUP_NEEDED', payload: false });
  };

  return (
    <div className="setup-overlay">
      <div className="setup-wizard">
        <div className="setup-icon">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L9.19 8.63L2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2z"/>
          </svg>
        </div>
        <h1>Welcome to GeminiChat</h1>

        {step === 'detect' && (
          <>
            <p>Gemini CLI is required but was not found on your system.</p>
            <p className="setup-hint">It will be installed via npm (Node.js required).</p>
            <div className="setup-actions">
              <button className="btn-primary" onClick={handleInstall}>
                Install Gemini CLI
              </button>
              <button className="btn-secondary" onClick={handleSkip}>
                Skip (I'll install manually)
              </button>
            </div>
          </>
        )}

        {step === 'install' && (
          <>
            <div className="install-progress">
              {progress.map((msg, i) => (
                <div key={i} className="progress-line">{msg}</div>
              ))}
              {installing && <div className="progress-line loading">Installing...</div>}
            </div>
          </>
        )}

        {step === 'done' && (
          <>
            <p className="setup-success">Gemini CLI installed successfully!</p>
            <button className="btn-primary" onClick={handleSkip}>
              Get Started
            </button>
          </>
        )}
      </div>
    </div>
  );
}
