# Cozeeclaw: the guide for whoever is changing it

This file is for the coding assistant (Claude Code, Codex, or another) working in this folder. Read it all before changing anything.

Explain things in plain, everyday words, because the person you're helping may not be an engineer or have a technical background.

## What Cozeeclaw is

Cozeeclaw shows one project folder on a Mac as a small world. Every Claude Code chat about that folder lives in the world (in Meadow, the world it ships with, each chat is a mushroom or a flower). A chat that makes a **prototype** gets a folder for it inside the project, and the prototype floats above its chat. Clicking opens the chat and the prototype, with tools around it: versions, sizes, light and dark, comments, recording, and more.

Cozeeclaw itself runs on this Mac. Each chat goes to Claude exactly as it would in Terminal; nothing else leaves the Mac unless the person chooses to share it.

## When someone wants to make it their own

The welcome tour offers two paths, and the person usually opens you with one of these first messages. Follow them.

**Remix this world** ("give Meadow a new look of my own"): same tools, new world.
1. Ask what kind of place would feel like theirs. A photo, a mood or a few words is plenty.
2. Ask how they use Claude Code day to day, and **offer** to look at their chat history (below) so the world fits how many chats and prototypes they usually have. Only look if they say yes.
3. Show 2 or 3 quick sketches (small HTML pages they can open) before building anything.
4. Build the one they pick as a new world (see "Adding a world"). Keep every tool working exactly as it does in Meadow. Only the place, the creatures, the art style and the sounds change.

**Build your own** ("set Cozeeclaw up around how I actually work"): your tools, new world.
1. Ask about the last few things they did with Claude Code and what got in their way. Ask about real moments, not their job title. **Offer** to look at their chat history if that helps.
2. Then lay out the building blocks (below): which ones they'd use, which they can skip, and how they could fit together. For example, several chats on one prototype, tools in a dock or a menu, chats arranged by date or by what needs them. Don't suggest themed worlds; this path is about how the tools are arranged.
3. Build the **smallest version that works** first, and keep the look plain until they want to style it. Start from an empty world and follow "Adding a world" below: its hooks and rules are what keep the chats, prototypes and every tool working.
4. Grow it a step at a time, checking with them after each step.

Either way, this is their experiment. Don't steer them back toward Meadow or toward anyone's taste but theirs.

### Looking at their Claude Code history (only with permission)

Claude Code keeps past chats on this Mac in `~/.claude/projects/`, one folder per project and one `.jsonl` file per chat. If they say yes, look for **patterns**: how many chats they have, how long they run, whether they come back to old ones, and whether they work on prototypes. Summarise the patterns; don't quote their conversations back to them or copy them anywhere.

## The building blocks

Everything below already works and can be moved, reshaped, combined or dropped.

**Chats**
- Start a chat and talk (with any Claude model, and a plan-first or deep-research mode).
- See whether a chat is busy, needs you, or is done.
- Put a chat away, and bring it back.
- Links clicked in a chat open beside it (only in the Mac app; in a browser they open a new tab).
- A shelf of the pages and links each chat made.

**Prototypes**
- Versions (V1, V2, …) side by side.
- Device sizes (phone to large desktop), and phone + desktop together.
- Light and dark, portrait and landscape.
- Tests: several options of one detail, laid out to compare.
- States: named moments of a screen, shown side by side.

**Feedback**
- Comments pinned on the prototype, sent to its chat.
- Recording: voice, cursor and stills, written up for the chat.
- The token inspector: an element's colours, fonts and spacing.

## How it's built

| Where | What it is |
|---|---|
| `serve.py` | The **helper**: a small local server on `localhost:8600`. It serves the page, runs every chat (each chat is a `claude` process), reads the project's prototype folders, and answers the page's `/api/...` requests. |
| `guard.py` | Checks every command a chat tries to run. Don't weaken it. |
| `cozeeclaw/index.html` | The page's skeleton. |
| `cozeeclaw/page.css` | The page's styles. |
| `cozeeclaw/keys.js` | Every keyboard shortcut, and the shortcut card (the **?** key). |
| `cozeeclaw/parts/01-…19-*.js` | The page's behaviour. The helper joins them **in name order into one script** (`/cozeeclaw/page.js`), and together they are the body of ONE function, so a name made in one part works in every part, and order matters. Each part's first line says what it owns. |
| `cozeeclaw/worlds/meadow-world/` | Meadow: `meadow.js` (the 3D scene, built with three.js), its models, paint and plants. |
| `cozeeclaw/sounds/` | Day, night and music. |
| `app/` | The Mac app (`sh app/build.sh` builds it). It shows the page and opens links beside the chat. |
| `starter-project/` | The empty project new installs start from. |
| `tools/check.js` | A health check that walks through the page in a hidden browser. |
| `settings.json`, `data/`, `logs/` | This person's own settings, chats and logs. **Never commit them, never share them.** |

**Which part owns which tool:**
- 02: talking to the helper
- 03: code / Figma views
- 04: the chat's ⋯ menu
- 05: comments
- 06: the token inspector
- 07: device sizes
- 08: recording
- 09: tests, light and dark, orientation
- 10: the chat panel
- 11: the hooks a world calls (`UI`), and notes
- 12: stepping into a prototype
- 13: put away, and start-up
- 14: states, and phone + desktop
- 15: sound
- 16: push to a prototype repo (until one is hooked up, its card explains how)
- 17: model and mode
- 18: the panel beside the chat
- 19: the welcome tour

**The helper's requests** (in `serve.py`, function `api`):
- `/api/projects`: projects, worlds, setup (including whether a prototype repo is hooked up)
- `/api/state`: every chat and its state, polled by the page
- `/api/new`: start a chat
- `/api/send` and `/api/stop`: send to or stop a chat
- `/api/update`: rename, put away, links
- `/api/delete`: delete a chat
- `/api/families`: the prototypes and their versions
- `/api/famname`: rename a prototype
- `/api/fresh`: start a chat over with a hand-off note
- `/api/newproject`: make a new project
- `/api/upload`: pictures

**A project folder** looks like this. Only `outputs/` is required for prototypes to show up.
```
My project/
  STATUS.md  JOURNAL.md  sources/  working/
  outputs/
    2026-01-01_my-prototype/      one dated folder per prototype
      versions/V1/index.html      one folder per version
      assets/  _working/
```
Keep this layout even if you change how prototypes are shown or organised. It's what lets a prototype move between Cozeeclaw and other places, such as a prototype repo.

## Hooking up Push to repo

Every prototype has a **Push to repo** button. Until it's hooked up, its card explains what it does and asks the person to come here. When they ask you to hook it up:
1. Ask for the repo's GitHub link, and check they can open it.
2. Clone it somewhere outside their project folders (ask where; `~/Developer/<repo name>` is a fine default).
3. Read the repo's README and look at a few of its prototype folders to learn its rules: how folders are named, any files each folder needs, any sync or publish tool it has, and the address prototypes are opened at.
4. Add to `settings.json`:
   ```json
   "prototype_repo": { "name": "<a short name for it>", "folder": "<absolute path of the clone>", "url": "<address a pushed prototype opens at, ending in />", "notes": "<this repo's own rules, in a few plain sentences>" }
   ```
   `url` and `notes` are optional. Everything specific to that repo goes in `notes`, never into Cozeeclaw's own files.
5. Restart the helper (see "Working safely"), then reload the page. The button now shows whether the repo has each version, and each prototype's chat knows how to push (the helper hands it the rules, including the `notes`).

## Adding a world

This section is for both paths: a **remix** (a new place, built from Meadow) and **build your own** (anything at all: a scene, a board, a list, a timeline). Whatever they make, we call it a "world" here. A world's only job is to show the chats and prototypes and let the person open them. Everything else (the chat panel, the workbench, comments, tokens, sizes, recording, sound) belongs to the page and keeps working as long as the world follows the rules below.

### Where a world lives

One folder, `cozeeclaw/worlds/<name>-world/`, holding `<name>.js` and its own pictures, models and sounds. The helper notices the folder, but the page names its worlds in four places that each need the new name:
1. `cozeeclaw/index.html`, the bar `#tod`: a `<button data-w="<name>">` with an icon.
2. `cozeeclaw/index.html`, the loader at the very bottom: load `worlds/<name>-world/<name>.js` when the world is `<name>`.
3. `cozeeclaw/parts/01-data.js`: add `<name>` to the allowed list `/^(meadow|ocean|forest)$/`.
4. `cozeeclaw/parts/15-sound.js` (optional): the world's own sounds.

For a **remix**, copy `meadow-world/` and change it. For **build your own**, start a new, empty `<name>.js`. Read Meadow's code only to see how a hook is done; don't copy its scenery, cat, booth or toys across.

### What the world is given

The world's script runs after the page's script. It reads two things:
- `window.DATA.chats`: the chats on show. Each one has `id`, `title`, `short` (a one-word name), `state`, `fam` (the prototype it belongs to, or nothing), `doing` (what it is doing right now, while working) and `started`.
  - `state` is one of: `idle` (nothing happening), `working`, `waiting` (needs the person), `done` (finished; the person hasn't looked yet), and `gone` once deleted.
- `window.DATA.families`: the prototypes. Each one has `id`, `name`, `date`, `versions` and `thumb` (a picture of it).

### The hooks the world must provide

The page calls these on `window.UI` when something happens. Below, "chat" is the chat itself and `id` is its id.

**Required. The page breaks without these:**
- `UI.renderChat(chat)`: a chat's state changed. Show it (busy, needs you, done).
- `UI.bloom(id)`: a chat just finished while the person was somewhere else. Give it a small "done" moment.
- `UI.famRect(i)`: where prototype number `i` is on screen, as `{ left, top, width, height }`, or `null` if it isn't showing. The workbench grows the prototype out of this spot.
- `UI.setThumb(i, url)`: prototype `i` has a new picture.

**Needed. Without these, things silently go missing:**
- `UI.addPlant(chat)`: a new chat was started. Without it, new chats don't appear.
- `UI.stowPlant(id)`: a chat was deleted or put away. Remove it. Without it, it stays on screen.
- `UI.relabel()`: prototypes or versions changed. Refresh their names.
- `UI.plantInfo(id)`: what the chat looks like, as `{ svg: '<svg …>' }`. The chat panel and notes use it as the chat's icon.
- `UI.plantXY(id)`: where the chat is on screen, as a pair `[x, y]` in screen pixels, or `null`. The welcome tour points at it.
- `UI.snap()`: a picture of the world as it looks now (a data URL), used to cover the moment of switching worlds.
- `UI.open`: wrap it, never replace it: `const open0 = UI.open; UI.open = it => { /* yours */ return open0(it); };`

### What the world can ask the page to do

- Open something: `UI.open({ kind: 'chat', id })`, `UI.open({ kind: 'fam', i })` for prototype `i`, `UI.open({ kind: 'frog' })` for the whole-project chat.
- Start a chat: `UI.newChat()` returns the new chat; then open it.
- The hover card: `UI.tip(x, y, UI.item('chat', index))` or `UI.item('fam', i)`, and `UI.hide()`. This gives the same card everywhere.
- Whether a chat's question is still unread: `UI.waitNew(chat)`.
- Sounds: `UI.sfx('tick')` for hover, `UI.sfx('click')` for click.

### Rules

- **Saving.** The helper keeps only a few details per chat, and `x`, `z`, `kind` and `shape` belong to Meadow. A new world must never write them, or Meadow's layout gets scrambled when the person switches back. Work the layout out each time (from order, state or date), or keep it in the browser under a key that starts with the world's name (`localStorage['<name>-layout']`). If the person needs it kept for good, say so; it needs a small change in the helper.
- **Pausing.** Draw into the page's `<canvas id="scene">`, so the page can blur it. Stop drawing while the body has the class `wb` (they are inside a prototype) or `beside` (a page, link or artifact is open beside a chat). Meadow waits 0.8 seconds, then stops; look for `away` in its frame loop. Keep going while it has `chat-on` (the chat panel is open), but keep the important things out from under the panel. If the world adds its own elements outside the canvas, hide them during `wb` and `beside`.
- **Deleting.** Always delete through `UI.askDelete(chat, both => …)` and then `UI.dropChat(chat, both)`. For a chat with a prototype, this asks "Delete the prototype too?", and "Delete it" moves the prototype's folder to the Trash. Never call `UI.dropChat(chat, true)` without that question.
- **Keys.** M, V, F, C, T, R, ?, Esc, Delete and Backspace are taken. A new shortcut gets a line in `cozeeclaw/keys.js`; never hard-code a letter.
- **Leave alone:** `serve.py`'s house rules, `guard.py`, how chats are sent and resumed, and the prototype folder layout. These are what keep Claude Code working.

### Checking it

`node tools/check.js` only walks Meadow, so for a new world also check by hand:
- Start a chat. It appears, shows "working", and then "needs you" or "done".
- Click a chat. The chat opens. Click a prototype. It grows into the workbench, and the world stops drawing behind it.
- Open a page or link beside a chat. The world freezes and blurs.
- Put a chat away, then delete one with a prototype. The question appears.
- Switch to Meadow and back. Meadow's plants are where they were.
- Reload. Nothing shows an error in the browser's console.

## Working safely

- **After every change:** reload the page (`http://localhost:8600/cozeeclaw/`). Changes to `serve.py` need the helper restarted: `launchctl kickstart -k gui/$(id -u)/com.cozeeclaw.helper`. On Windows, end the `pythonw` process running `serve.py` (Task Manager, or `Get-CimInstance Win32_Process -Filter "Name='pythonw.exe'" | ? CommandLine -like '*serve.py*' | % { Stop-Process -Id $_.ProcessId }`): `winhelper.pyw` starts it again in a couple of seconds. Windows support lives in `winport.py` (see `MY-CHANGES.md`); keep Mac-only code behind a `sys.platform` check. **Never restart it while a chat is working**; it would cut that chat off.
- **Check it still works:** `npm install puppeteer-core` once, then `node tools/check.js`.
- **Keep changes small** and show the person what changed after each step.
- **Their work stays on their Mac unless they choose to share it.** `origin` is the main Cozeeclaw repository: never push to it. Before their first commit, make a branch for their changes (for example `my-cozeeclaw`) so `main` stays a clean copy. When a session ends, offer: "Want me to save today's work?" If yes, commit it. Explain it in plain words: a commit is a saved snapshot on their Mac.
- **Backing up to their fork.** A fork is their own copy on GitHub. Only upload to it if they ask, and remind them first that **a fork of Cozeeclaw is public, so anyone can see what they upload**. Make one if they don't have one (`gh repo fork cozeeclaw/cozeeclaw --clone=false`, then add it as a remote called `fork`), set the commits' author to their GitHub noreply address, do the upload check below, and push their branch there. To submit something to Cozeeclaw itself, follow `CONTRIBUTING.md`.
- **Bringing in updates.** When they ask for the latest Cozeeclaw updates, fetch and merge `origin/main` into their branch. If an update and their changes touch the same lines, explain both in plain words and decide together. Never throw their work away to make an update fit.
- **Keep their work out of the code.** They may use Cozeeclaw for real work: those chats and project files stay in their project folders and `data/`, which are never committed. Never copy work content, anything company-specific, passwords or keys into Cozeeclaw's own files, and only add pictures and fonts they have the right to use.
- **Before every upload, check it.** Look through everything about to be uploaded for company names, work content (documents, designs, customer or client material, screenshots of real work), email addresses, passwords or keys. If you find anything, show the person exactly what and where, and leave it out unless they clearly say it's fine. Their chats, project folders, `settings.json` and `data/` must never be uploaded.
- **Keep a change log: `MY-CHANGES.md`** at the top of this folder. Whenever you make a structural change, add a short entry in plain words: the date, **what** changed, **why** it helps them, and **how** they use it. Structural means:
  - a **new world**, or a remix of one
  - a **new tool**
  - a **new way of structuring the tools**: how chats, prototypes and tools are arranged or connected
  
  Skip small fixes and tweaks. Describe things in general terms, never with their work content. This log is how the person will understand their experiment later, so keep it honest, including ideas they tried and dropped.
- Fonts: Instrument Sans, DM Sans and Monaspace Neon are free and included. Only add fonts and sounds that are free to share.
