# My changes

## 21 Dec 2026 — Cozeeclaw runs on Windows too

**What changed.** Cozeeclaw now also runs on a Windows PC, without changing how it works on the Mac. Everything Windows-only lives in new files (`install.ps1`, `winport.py`, `winhelper.pyw`, `winlaunch.py`, `app/Cozeeclaw.ico`), and the Mac-only spots in the existing code check which computer they're on first.

**Why it helps.** The same Tokyo street, chats and prototypes work on the Windows machine.

**How to use it.** In this folder on Windows, run `powershell -ExecutionPolicy Bypass -File install.ps1`. Open Cozeeclaw from the Start menu or the desktop: it opens in Edge as an app window with its own profile.

How the Mac pieces map on Windows:
- The background helper: a scheduled task called "Cozeeclaw Helper" (it starts at logon and comes back within a minute if it stops; no window) instead of a LaunchAgent.
- The Mac app: an Edge app window instead of Cozeeclaw.app.
- Terminal windows: Windows Terminal tabs. One character on the street for every Claude running in a terminal.
- Mac Trash: the Recycle Bin. Mac notifications: Windows toasts.
- Shrinking big pictures before Claude sees them (`sips` on the Mac): Pillow, which install.ps1 adds if it's missing.

Switched off on Windows: the 🔴 Jam button (it scripts Chrome's toolbar through macOS), meeting-recording transcription (mlx-whisper runs only on a Mac), typing a menu prompt into a Terminal without sending it (on Windows the prompt is sent as Claude's first message), resuming a stopped Terminal window (a character only exists while its Claude runs), and closing Claude's Chrome tabs once their Claude is gone or idle (`chrometabs.py` drives Chrome through AppleScript; on Windows those tabs stay open until you close them).
