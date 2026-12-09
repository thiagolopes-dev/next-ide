## What's new in 0.1.13

**New chat from anywhere**
- **"+" in the message box**: opens a project picker like Claude Desktop's: search, your recent projects first, then every workspace. Pick one and a new Claude chat opens there. "New conversation in this project" sits on top.

**Sidebar**
- **Collapsed sidebar is now an icon rail**: instead of disappearing, it keeps a "+" for a new chat and one icon per open session, with the project's short name under it. Hover shows the project, the chat title and its state. The collapsed/expanded choice is remembered.
- **Full project name on hover**: long project names cut with "…" show the whole name, branch and path in a tooltip.

**Chat**
- **Dictation button** moved to the top-right of the message box.
- **No blue outline** around the conversation after clicking it.
- **Question badges** in answered questions no longer break into stacked letters.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
