## What's new in 0.1.10

**Claude login**
- **Sign in again in one click**: when Claude's login expires ("Failed to authenticate: this login reached its time limit"), the error in the chat has an **Entrar de novo** button. It opens the browser to sign in, then reconnects the chat on the same session and resends the message that failed. With several chats hit at once, the browser opens only once.
- **Warning before it expires**: the sidebar shows when the login expires in 3 days or less, with a button to sign in again ahead of time.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
