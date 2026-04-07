# GeminiChat

A beautiful desktop chat app that wraps [Google's Gemini CLI](https://github.com/google-gemini/gemini-cli) into a simple GUI. No terminal needed - just install and chat.

![Platform](https://img.shields.io/badge/Platform-macOS%20%7C%20Windows-blue) ![License](https://img.shields.io/badge/License-MIT-green) ![Electron](https://img.shields.io/badge/Electron-41-47848F)

## Why?

Google's Gemini CLI is powerful, free, and gives you access to Gemini 2.5 Pro/Flash right from your machine. But not everyone loves the terminal. **GeminiChat** gives it a friendly face - a ChatGPT-like interface that anyone can use.

## Features

- **Zero config** - Auto-detects and installs Gemini CLI for you
- **Streaming responses** - Watch Gemini think in real time
- **Markdown & code** - Syntax-highlighted code blocks with one-click copy
- **Image support** - Drag & drop images or use the attach button
- **Conversations** - Multiple chats with full history, rename, delete
- **Model picker** - Switch between Auto, Gemini 2.5 Pro, Gemini 2.5 Flash
- **Dark & Light themes** - Follows your system or set manually
- **Secure** - API keys encrypted with your OS keychain (macOS Keychain / Windows Credential Locker)
- **Cross-platform** - macOS and Windows

## Quick Start

### Option 1: Download (easiest)

Download from [Releases](../../releases):

| Platform | File |
|----------|------|
| macOS | `.dmg` or `.zip` |
| Windows | `.exe` installer |

### Option 2: Build from source

```bash
# Clone
git clone https://github.com/nanobro/gemini-chat.git
cd gemini-chat

# Install dependencies
npm install

# Run
npm start
```

> Requires [Node.js](https://nodejs.org/) 18+

## Getting Started

### Step 1: Launch the app

When you first open GeminiChat, it checks if the Gemini CLI is installed on your system.

If it's **not installed**, you'll see the Setup Wizard:

- Click **"Install Gemini CLI"** - the app runs `npm install -g @google/gemini-cli` for you
- Wait for the installation to complete (usually under a minute)
- Click **"Get Started"**

If it's **already installed**, you'll go straight to the chat.

### Step 2: Authenticate

Gemini CLI needs authentication. You have two options:

**Option A: Google Account (recommended)**
- The first time you send a message, Gemini CLI will open your browser for Google sign-in
- Sign in once and you're set - no API key needed

**Option B: API Key**
- Get a free key from [Google AI Studio](https://ai.google.dev)
- Open Settings (gear icon, bottom-left) > Authentication > API Key
- Paste your key and save

### Step 3: Chat!

Type a message and hit Enter. That's it.

## Tips & Tricks

| What | How |
|------|-----|
| Send a message | Type and press `Enter` |
| New line without sending | `Shift + Enter` |
| Attach an image | Click the paperclip icon, or drag & drop an image |
| New conversation | Click **+ New Chat** in the sidebar |
| Rename a conversation | Right-click it > Rename |
| Delete a conversation | Right-click it > Delete |
| Switch models | Settings > General > Model |
| Stop a response | Click the red stop button while Gemini is responding |
| Change theme | Settings > Appearance > Theme |

## How It Works

Under the hood, GeminiChat is a thin wrapper around the Gemini CLI:

1. You type a message
2. The app spawns `gemini -p "your message" --output-format stream-json`
3. Gemini CLI streams back JSON events (init, chunks, result)
4. The app renders each chunk in real time as a chat bubble
5. Conversations are saved as JSON files in your app data folder

No server, no cloud relay, no middleman. Your messages go directly from the CLI to Google's API.

## Tech Stack

| Layer | Tech |
|-------|------|
| Desktop shell | Electron 41 |
| UI framework | React 19 + TypeScript |
| Build tool | Vite 5 + electron-forge |
| Markdown | react-markdown + remark-gfm |
| Code highlighting | react-syntax-highlighter (Prism) |
| Storage | electron-store (JSON files) |
| Security | Electron safeStorage (OS keychain) |

## Development

```bash
npm start        # Run in dev mode with hot reload
npm run make     # Build .dmg (macOS) / .exe (Windows)
npm run package  # Package without installer
```

### Project Structure

```
src/
  main/               # Electron main process
    main.ts           # Window creation, app lifecycle
    gemini-process.ts # CLI subprocess manager (the core)
    ipc-handlers.ts   # IPC bridge between main and renderer
    conversation-store.ts
    settings-store.ts
  preload/
    preload.ts        # Secure contextBridge API
  renderer/           # React app
    App.tsx
    components/       # ChatView, Sidebar, Settings, etc.
    store/            # React Context state management
    styles/           # CSS with light/dark themes
```

## Contributing

PRs welcome! Some ideas:

- [ ] Export conversations as markdown
- [ ] System prompt / custom instructions
- [ ] Keyboard shortcuts (Cmd+N for new chat, etc.)
- [ ] Auto-update
- [ ] Linux support

## License

MIT - do whatever you want with it.

---

Built with Gemini CLI + Electron + React by [@nanobro](https://github.com/nanobro)
