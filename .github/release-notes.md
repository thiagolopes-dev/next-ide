## What's new in 0.1.16

**Chat**
- **Status line shows the model version**: after picking a model with `/model opus`, the status line said only "Opus" until the next message. It now shows the full version right away ("Opus 5.6"), including in your own `statusLine` script. The version comes from your installed Claude Code, so it stays right when an alias moves to a newer model.

## Install

1. Download the DMG for your Mac below:
   - `next-ide-<version>-arm64.dmg` for **Apple Silicon** (M1 and later)
   - `next-ide-<version>-x64.dmg` for **Intel**

   Not sure which? Apple menu → About This Mac → Chip / Processor.
2. Open the DMG and drag **next-ide** to **Applications**.
3. Open **next-ide**. The app is signed with a Developer ID and notarized by Apple, so it opens like any other app.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) installed and logged in (`claude` in your terminal). next-ide drives your own `claude` binary; it never sees or stores your credentials.
