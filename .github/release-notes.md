## What's new in 0.1.8

**Agent chat**
- **Links inside code open in the browser**: a web address Claude writes as code (`` `https://…` ``) is now clickable, like a plain link.
- **Paths on your Mac open in Finder**: an absolute or `~/` path Claude mentions (a download, a log, a folder) shows in Finder when it exists. Folders open; files and apps are only selected, never opened or run. ⌘-click on a project file also shows it in Finder (a plain click still opens it in a tab).

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
