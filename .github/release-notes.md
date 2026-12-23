## What's new in 0.1.15

**Chat**
- **New Claude models without reopening chats**: Claude Code updates itself in the background, but a chat keeps the version it started with, so newly released models did not show up in chats that were already open. The chat now tells you when a newer Claude Code is installed ("Claude atualizou para 2.1.357. Este chat ainda usa 2.1.352.") and **Reiniciar chat** moves it to the new version, keeping the conversation. The button waits while the agent is working or a background task is running.
- The `/model` and `/` menus reload after that restart, so they always match the version the chat is running.

**Under the hood**
- Claude Agent SDK updated to 0.3.357.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
