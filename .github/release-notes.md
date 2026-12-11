## What's new in 0.1.14

**Chat**
- **Background task notices look like part of the chat**: when a background agent or command finishes, the chat shows one quiet line, e.g. "✓ Agente concluiu · Builder check on design doc · 8,6s · 72,6k tokens", instead of the raw `<task-notification>` block that showed up after reopening a session. Green check when it finished, red ✕ when it failed, grey square when it was stopped. Click the line to see the summary, the output file and the task id.
- The same line now also appears live, so a finished background task stays in the conversation instead of only flashing in the tasks bar.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
