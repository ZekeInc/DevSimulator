# Dev Simulator

An early-dev-to-AI-automation simulation web game: you start as an early developer and get good
enough to automate your tasks for money with AI. The design, including every assumption made, is in
`GAME_DESIGN.md`.

Built the same way as its sister apps, Multi Puzzle (https://github.com/ZekeInc/Multi-Puzzle), Memory
Games (https://github.com/ZekeInc/MemoryGames) and AI Dev Take Over
(https://github.com/ZekeInc/AIDevTakeOver): plain HTML/CSS/JavaScript, no dependencies and no build step.
Installable as a home-screen app and works offline. Graphics are minimal on purpose (CSS bars, text and
one SVG icon) so it runs on anything.

## Files

| File | Purpose |
|---|---|
| `index.html` | All markup: top bar, status (day, clock, money, bars, bills, End day), the three views, message line, bottom tab bar (Tasks, Dev Tube, Shop), pop-ups (How to play, one shared event pop-up) |
| `style.css` | All styles. Theme colours are CSS variables on `:root` (light) and `:root[data-theme="dark"]`; rarity colours `--r0` (Common) to `--r4` (Legendary) |
| `theme.js` | Light/dark toggle, same as the sister apps. Dark is the default; an inline script in `<head>` applies it before the page draws |
| `ui.js` | Page helpers from the sister apps: `--app-h` screen fitting, `UI.popup`, `UI.message`, `UI.buzz`, `UI.VERSION` |
| `config.js` | **Every tuning number** (`Config`): levels, rarity, AI skill unlock level, XP, time cuts, automation, money trouble |
| `content.js` | Game data (`Content`): Coding Types (incl. machine types), difficulties, tasks, Dev Tube videos, Shop items, expenses |
| `jokes.js` | Every joke and flavour line (`Jokes`), grouped by where it shows. Add a line of text to add a joke |
| `economy.js` | All the rules (`Economy`). No DOM |
| `game-app.js` | The screen: draws the state, handles taps, runs pop-ups, saves |
| `sw.js` | Service worker: offline cache, network-first (cached copy if the network takes over 3 s) |
| `tools/balance-sim.js` | Node balance check: a greedy player plays the whole game and prints days and actions taken |
| `manifest.webmanifest`, `icons/` | Home-screen install. `icon.svg` is the source; PNGs are rendered with `rsvg-convert` (the maskable and Apple icons have the art scaled to 78% on the background colour) |
| `GAME_DESIGN.md` | The game design: decided items and assumptions |
| `TODO.md` | Planned work |

`config.js`, `content.js`, `jokes.js` and `economy.js` have no DOM code and load in Node with
`require()` for testing. `economy.js` gets the other three with `require()` in Node and from `window` in
the browser; it also re-exports them as `Economy.Config`, `Economy.Content` and `Economy.Jokes`.

## How the code fits together

- **The state** is one plain object (`Economy.newGame()`), saved as JSON after every change to
  `localStorage` key `dev-simulator-save-v1`. `saveVersion` in it must equal `Config.SAVE_VERSION` or the
  save is ignored: bump `SAVE_VERSION` if the state's shape changes in a way old saves can't load. Which
  tab and filters are showing is saved separately under `dev-simulator-view-v1`.
- **Rules** are functions in `economy.js` that take the state, change it in place and return a result
  for the UI (`{ ok, reason, … }`; `reason: 'time'` = doesn't fit in today's time). Random joke picks
  take a `rand` function (default `Math.random`).
- **The UI** (`game-app.js`) calls a rule, then `update(message, cls)` redraws the status, tab bar and the
  showing view, saves, and sets the message line. Lists are rebuilt on each redraw (they're short);
  `refocus(selector)` puts keyboard focus back on the button just used.
- **One event pop-up** (`dialog({ title, lines, rows, buttons, dismissValue })`) is used for the end of
  day, the bills and the ending. It returns a promise of the button pressed.

## Rules (`economy.js`)

All numbers are in `config.js` and `content.js`.

- **Workday:** 8 hours from 9:00 AM (+1 h for each workday Shop item). The clock only moves when you
  act; an action that doesn't fit in the time left can't be started. **End day** asks first with 1 h or
  more left.
- **Coding Types** (5): Coding and 3D Modeling are open from the start; 3D Printing, Laser Cutting and
  CNC Milling each have a `machine` (a Shop item with `effects.opensType`) and stay locked until it's
  bought (`typeOpen`, `machineFor`). Each has a level 1–20 and XP. XP to the next level = `XP_BASE + XP_PER_LEVEL ×
  level`. **Rarity** every 4 levels: Common, Uncommon, Rare, Epic, Legendary.
- **Task time** = base × `max(MIN_TIME_SHARE, 1 − TIME_CUT_PER_LEVEL × (level − 1))` × desk upgrades,
  rounded to 5 minutes.
- **Tasks** are reusable. Info shown: Coding Type, Difficulty, Time, Payment, AI Usage.
  - **Coding Type Tasks:** 5 per Coding Type, one per difficulty (Easy … Nightmare). A difficulty needs
    the matching rarity (Easy = Common … Nightmare = Legendary).
  - **Develop Skills for AI Tasks:** 2 per Coding Type, open at `AI_SKILL_UNLOCK_LEVEL` (default 20 =
    maxed). Doing one the first time gives the AI that Coding Type's skill.
  - Doing a task pays, adds its AI Usage to the monthly AI bill and gives `TASK_XP_PER_MINUTE` XP.
- **Dev Tube:** every Coding Type has three videos (Short / Tutorial / Full course); longer ones give more
  XP per minute. Titles are jokes from `jokes.js`, rotating with the level.
- **Automation:** once the AI has a Coding Type's skill, that type's **coding** tasks can be given to an
  AI agent (`START_AI_AGENTS` free, more from the Shop). Each agent does its task all day
  (`AGENT_MINUTES_PER_DAY`) at your level's speed (not your desk upgrades), paid at end of day; each run
  uses `AUTOMATED_AI_USAGE_MULTIPLIER` × the task's AI Usage. AI skill tasks can't be automated.
- **Shop:** one-off items with effects that add up (`effects` in `content.js`). AI items need the first
  AI skill.
- **Expenses:** a bill with `needs` (a Shop item id) is machine upkeep, charged only while owned
  (`periodBills`). Daily every night, weekly every 5th workday, monthly every 20th workday with the AI
  usage bill. Below $0: `CREDIT_CARD_DAILY_INTEREST` + `OVERDRAFT_FEE` each night. No game over.
- **Goal:** an AI skill in every Coding Type (so every machine is needed) → the ending pop-up (once), then play on.

**Balance check (v1.0):** `node tools/balance-sim.js` finishes in about 31 workdays and ~235 actions
(first AI skill around day 11). At the sister game's ~4.5 s per action that's about 18 minutes.

## Conventions

Same as the sister apps:

- **Code:** variable names in readable English, small single-purpose functions, named constants
  instead of magic numbers, comments that explain why, game logic kept separate from the UI. No outside
  libraries unless really needed. Avoid newer JavaScript syntax that older browsers lack (no `?.` or `??`).
- **Cache busting:** when changing any CSS/JS file, bump its `?v=` number in `index.html` and bump the
  version (see Versions), which also names `CACHE` in `sw.js`. If you add a file, add it to `FILES` in `sw.js`.
- **Shared site:** hosted at `zekeinc.github.io/DevSimulator/`, it shares `localStorage` and cache
  storage with the sister apps. App keys and caches start with `dev-simulator-`, and the service worker
  only deletes caches with that prefix. The `theme` key is shared on purpose.
- **Manifest `id`:** `/DevSimulator/`. Never change it once people have installed the app.
- **Pop-ups** use `UI.popup(modal, focusEl, dismiss)`: Escape, tapping outside and the phone's back
  button call `dismiss`.
- **Themes:** check UI changes in both dark and light. Don't use `prefers-color-scheme`.
- **Layout:** fits phones down to 320px wide with no page scrolling; only the work area (`.panel`) and
  pop-ups scroll inside. Landscape phones (`orientation: landscape` and `max-height: 600px`) put the
  status, message and tabs on the left and the work area on the right. Size from `--app-h`, not
  `100dvh`. Keep `select` text at 16px or more (iOS zooms otherwise). Respect `prefers-reduced-motion`.
- **No zooming:** `maximum-scale=1, user-scalable=no`, `touch-action: pan-x pan-y`, and `ui.js` cancels
  Safari's `gesturestart`.
- **Confirm before losing progress:** Start over, and ending the day with 1 h or more left.

## Versions

- `major.minor`, shown as `v1.0` in the corner of How to play (`.app-version`, from `VERSION` in `ui.js`).
  `CACHE` in `sw.js` is `dev-simulator-v<version>`: always change both together.
- **Major** (N.0): one more for each big new feature. **Minor** (1.N): one more for any other release.
  After 1.9 comes 1.10.
- Bump once per release (pull request), not per commit.

## Testing

There is no test framework. Check changes by:
- Running logic in Node, e.g.
  `node -e "const E=require('./economy.js'); const s=E.newGame(); console.log(E.doTask(s,'code-1'))"`,
  and `node tools/balance-sim.js` after changing numbers.
- Serving the folder (`python3 -m http.server`) and driving it with Playwright using phone sizes: the
  owner's Samsung Galaxy S24 (`360 × 780`, plus shorter heights for the browser bars, and `780 × 360`
  landscape), `320 × 568` (iPhone SE) and `390 × 844` (iPhone 13). Check every tab for page errors and no
  page overflow, in both themes. To see late-game screens, put a prepared save (made in Node with
  `economy.js`) in `localStorage` before loading, e.g. two Coding Types at level 20, one AI skill and the 3D printer.
