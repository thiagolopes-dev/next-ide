## What's new in 0.1.6

**Layout**
- **Rounded, minimal look**: panels are rounded cards with pill tabs and a small gap between them, the composer is one rounded card centered under the chat, and the agent dialogs share the same centered style. Project color dots and tab color lines are gone.
- **Larger resume dialog**: the `/resume` list is wider and taller, shows how many conversations the project has, and marks the ones already open in a tab.

**Fixes**
- **`/resume` no longer replaces the conversation you are in**: picking a session opens it in a new tab next to the current one. An empty chat is still reused, and a session that is already open in another tab is focused instead of opened twice.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
