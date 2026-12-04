## What's new in 0.1.5

**Agent chat**
- **Bigger image preview**: click an attached image in the composer to open it full-window. Images you already sent show as thumbnails in the chat bubble and open the same way, also in resumed sessions. Esc or a click outside closes it; ← → step through several images.
- **Tool runs grouped like Claude Desktop**: consecutive tool calls fold into one summary line (for example "Executou 3 comandos, leu 1 arquivo"), each expandable.
- **Cards for diagrams, tables and code**: `mermaid` code blocks render as diagrams; code, tables and diagrams get a card with a label and a Copiar (copy) button; the chat column is centered and easier to read.
- **Next-prompt suggestions**: after each reply the composer shows a suggested next prompt as ghost text; Tab fills it, Enter on an empty composer sends it. Suggestions that would run a slash command are never offered.
- **Remote Control**: a toolbar button and the `/remote-control` (`/rc`) command hand the running session to claude.ai so you can continue it from another device.

**Fixes**
- A diagram's own init config can no longer inject CSS into the app's theme.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
