## What's new in 0.1.7

**Agent chat**
- **Claude's questions as cards**: when Claude asks a multiple-choice question (AskUserQuestion), it shows as a card like in Claude Desktop. Click an option (or press 1-4), tick several when the question allows it, or type your own answer in "Outro". Several questions go one at a time; once answered, the card folds into a summary of your choices. Before, these questions showed as a plain allow/deny prompt and Claude got no answer.
- **Full-window diagrams**: "Ampliar" now covers the whole window and fits the diagram to it. Zoom with pinch, ⌘+scroll or the + − buttons, drag to move, and switch to native full screen.
- **Download diagrams**: save any diagram as a PNG image (2×) or a standalone HTML page that opens in any browser, from the full-window view or the new "Baixar" menu on the card.
- **Clickable file paths**: file paths Claude writes in its reply (`src/app.ts:42`, `AgentPanel.tsx`, `[file](src/a.ts#L12)`) open the file in a tab, at the line. Only files that exist in the project become links.

**Fixes**
- With the sidebar collapsed, the panels no longer run past the bottom of the window.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
