import { spawn, execFile, ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import path from 'node:path';
import type { StreamEvent } from '../shared/types';

export class GeminiProcess extends EventEmitter {
  private process: ChildProcess | null = null;
  private buffer = '';
  private fullContent = '';
  private completed = false;
  private timeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly TIMEOUT_MS = 120_000;

  sendPrompt(prompt: string, options: {
    model?: string;
    apiKey?: string;
    attachments?: string[];
    cliPath?: string;
  } = {}): void {
    const cliCmd = options.cliPath || 'gemini';

    // Build the full prompt with attachments
    let fullPrompt = prompt;
    if (options.attachments?.length) {
      const refs = options.attachments.map(f => `@${f}`).join(' ');
      fullPrompt = `${refs} ${prompt}`;
    }

    const args = ['-p', fullPrompt, '--output-format', 'stream-json'];
    if (options.model && options.model !== 'auto') {
      args.push('-m', options.model);
    }

    const env = { ...process.env, NO_COLOR: '1' };
    if (options.apiKey) {
      env.GEMINI_API_KEY = options.apiKey;
    }

    this.process = spawn(cliCmd, args, {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
    });

    this.resetTimeout();

    this.process.stdout?.on('data', (data: Buffer) => {
      this.resetTimeout();
      this.buffer += data.toString();

      const lines = this.buffer.split('\n');
      this.buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        this.parseLine(trimmed);
      }
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      const text = data.toString().trim();
      if (text) {
        console.error('[gemini stderr]', text);
      }
    });

    this.process.on('close', (code) => {
      this.clearTimeout();
      // Process any remaining buffer
      if (this.buffer.trim()) {
        this.parseLine(this.buffer.trim());
        this.buffer = '';
      }

      if (this.completed) return;

      if (code !== 0 && !this.fullContent) {
        this.emit('event', {
          type: 'error',
          error: `Process exited with code ${code}`,
        } as StreamEvent);
      } else if (this.fullContent) {
        // Fallback: emit complete if result event was never received
        this.emit('event', {
          type: 'complete',
          content: this.fullContent,
        } as StreamEvent);
      }
    });

    this.process.on('error', (err) => {
      this.clearTimeout();
      this.emit('event', {
        type: 'error',
        error: err.message.includes('ENOENT')
          ? 'Gemini CLI not found. Please install it first.'
          : err.message,
      } as StreamEvent);
    });
  }

  private parseLine(line: string): void {
    try {
      const event = JSON.parse(line);

      if (event.type === 'init') {
        this.emit('event', {
          type: 'init',
          model: event.model,
        } as StreamEvent);
      } else if (event.type === 'message' && event.role === 'assistant') {
        if (event.delta) {
          const text = event.content || '';
          this.fullContent += text;
          this.emit('event', {
            type: 'chunk',
            content: text,
          } as StreamEvent);
        }
      } else if (event.type === 'result') {
        this.completed = true;
        const stats = event.stats;
        this.emit('event', {
          type: 'complete',
          content: this.fullContent,
          stats: stats ? {
            totalTokens: stats.total_tokens || 0,
            inputTokens: stats.input_tokens || 0,
            outputTokens: stats.output_tokens || 0,
            durationMs: stats.duration_ms || 0,
          } : undefined,
        } as StreamEvent);

        if (event.status === 'error') {
          this.emit('event', {
            type: 'error',
            error: event.error?.message || 'Unknown error from Gemini',
          } as StreamEvent);
        }
      }
    } catch {
      // Not JSON - might be plain text output, accumulate it
      this.fullContent += line + '\n';
      this.emit('event', {
        type: 'chunk',
        content: line + '\n',
      } as StreamEvent);
    }
  }

  abort(): void {
    if (!this.process) return;

    this.process.kill('SIGTERM');
    setTimeout(() => {
      if (this.process && !this.process.killed) {
        this.process.kill('SIGKILL');
      }
    }, 3000);
  }

  private resetTimeout(): void {
    this.clearTimeout();
    this.timeoutTimer = setTimeout(() => {
      this.emit('event', {
        type: 'error',
        error: 'Response timed out after 120 seconds',
      } as StreamEvent);
      this.abort();
    }, this.TIMEOUT_MS);
  }

  private clearTimeout(): void {
    if (this.timeoutTimer) {
      clearTimeout(this.timeoutTimer);
      this.timeoutTimer = null;
    }
  }

  static async detectCli(customPath?: string): Promise<{ installed: boolean; version?: string; path?: string }> {
    const cmd = customPath || 'gemini';
    const which = process.platform === 'win32' ? 'where' : 'which';

    return new Promise((resolve) => {
      execFile(which, [cmd], (err, stdout) => {
        if (err) {
          resolve({ installed: false });
          return;
        }

        const cliPath = stdout.trim().split('\n')[0];

        // Get version
        execFile(cmd, ['--version'], (verErr, verStdout) => {
          resolve({
            installed: true,
            version: verErr ? undefined : verStdout.trim(),
            path: cliPath,
          });
        });
      });
    });
  }

  static installCli(onProgress: (msg: string) => void): Promise<boolean> {
    return new Promise((resolve) => {
      onProgress('Installing Gemini CLI...');

      const proc = spawn('npm', ['install', '-g', '@google/gemini-cli'], {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      proc.stdout?.on('data', (data: Buffer) => {
        onProgress(data.toString().trim());
      });

      proc.stderr?.on('data', (data: Buffer) => {
        const text = data.toString().trim();
        if (text) onProgress(text);
      });

      proc.on('close', (code) => {
        if (code === 0) {
          onProgress('Gemini CLI installed successfully!');
          resolve(true);
        } else {
          onProgress('Failed to install Gemini CLI');
          resolve(false);
        }
      });

      proc.on('error', () => {
        onProgress('Failed to run npm. Is Node.js installed?');
        resolve(false);
      });
    });
  }
}
