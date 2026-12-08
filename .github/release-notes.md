## What's new in 0.1.11

**Spelling in Portuguese**
- **Suggestions while you type**: misspelled words in the message box get a bar right above it with the fix (`nao` → **não**, `parametros` → **parâmetros**). Click a suggestion to swap the word, or **Corrigir tudo** to fix them all. `+` adds a word to your dictionary, `×` ignores it. It uses the Mac's own spell checker, so nothing is downloaded or sent anywhere. Project names and code (`nx-ui`, `iaAgent`, paths, `@mentions`, text in backticks) and English terms like `deploy` are left alone.
- **Right-click menu**: right-click a word underlined in red in any text field for the spelling suggestions and "add to dictionary", plus cut, copy, paste and select all.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
