# Dev Simulator: game design

An **Early Dev To AI Automation Simulation**. Your goal is to get better at developing to the point you
are automating tasks for money with AI. Web game, using the coding standards and guidelines from Multi
Puzzle / Memory Games.

## Decided (from the brief)

- **Bottom of the screen:** Tasks, Dev Tube, Shop.
- **Tasks are reusable.** Two task types:
  - **Coding Type Tasks**
  - **Develop Skills for AI Tasks**, unlocked for a Coding Type by maxing that Coding Type to a
    configurable level (`AI_SKILL_UNLOCK_LEVEL` in `config.js`).
- Every task shows **Coding Type, Difficulty, AI Usage, Time, Payment**.
- **Dev Tube** has upgrades for each Coding Type. Each choice uses time and upgrades that Coding Type.
- Upgrade a Coding Type enough and it **changes rarity**.
- Upgrading a Coding Type **reduces the time** its tasks take.
- **Shop** has upgrades to increase productivity.
- **Coding Types:** Coding tasks, 3D modeling tasks, and other purchasable machine tasks.
- **Expenses:** daily, weekly and monthly, like the real world but in a joking way.
- **AI Usage is charged monthly.**

## Assumptions made for v1.0

Everything below filled a gap in the brief. Each is easy to change; the numbers are all in `config.js`
and `content.js`.

**Time**
- The clock only moves when you act, like AI Dev Take Over: an 8-hour workday from 9:00 AM. Anything
  that doesn't fit in the time left can't be started. **End day** pays the bills and starts the next.
- A week is 5 workdays and a month is 4 weeks (20 workdays). No weekends.

**Coding Types, levels and rarity**
- Five Coding Types. **Coding** and **3D Modeling** are open from the start. The machines are bought in
  the Shop, and each one opens its Coding Type: **3D Printing** (3D printer, $800), **Laser Cutting** (laser
  cutter, $3,000) and **CNC Milling** (CNC router, $7,000). Until then their videos and tasks are locked.
- Each machine adds an upkeep bill while you own it (filament, router bits, a laser air filter).
- Levels 1–20 with XP. A new rarity every 4 levels: Common (1–4), Uncommon (5–8), Rare (9–12), Epic
  (13–16), Legendary (17–20).
- Each level above 1 cuts that type's task times by 3.5% of the base time, down to 30% at the most.
- "Maxing to a configurable level": the AI skill tasks open at `AI_SKILL_UNLOCK_LEVEL`, set to 20 (the
  max) by default.

**Tasks**
- Five Coding Type Tasks per type, one per difficulty: Easy, Medium, Hard, Expert, Nightmare. Each
  difficulty needs the matching rarity (Easy = Common … Nightmare = Legendary), so rarity is what opens
  better-paying work.
- Two Develop Skills for AI Tasks per type (Expert and Nightmare). Doing either one the first time
  gives the AI that Coding Type's skill. They stay reusable and pay well.
- Doing a task by hand adds its AI Usage to the monthly bill (you asked the chatbot a few things) and
  also gives a little XP.

**AI automation** (how "automating tasks for money" works)
- Once the AI has a Coding Type's skill, that type's coding tasks get an **Automate** button.
- An automated task goes to an **AI agent**. You get one agent free with your first AI skill and buy
  more in the Shop. Each agent repeats its task for a full workday and you're paid at the end of the day.
- An automated run uses 6× the task's AI Usage, so the monthly AI bill grows with automation.
- The AI works at your level's speed for that Coding Type (it's only as good as you taught it), but desk
  upgrades don't help it. AI Shop items do.
- AI skill tasks can't be automated: teaching the AI is still your job.

**Dev Tube**
- Each Coding Type has three videos: Short (20 min, +20 XP), Tutorial (1 h, +70 XP), Full course (3 h,
  +240 XP). Longer videos are better per minute. Videos are free; they only cost time.

**Shop** (one-off purchases): machines, desk setup (tasks faster), learning (videos shorter), longer workday, better
pay, and AI (more agents, cheaper AI Usage, faster automated tasks; these need your first AI skill).

**Money**
- Start with $400.
- Bills about $27 a day, $193 a week and $1,535 a month, plus the AI usage bill.
- No game over: below $0 the credit card charges 1% a night plus a $35 overdraft fee.

**Goal and ending:** an AI skill in every Coding Type, so you have to buy every machine. The ending pop-up shows once with some jokes and
your stats; you can keep playing (and collecting money) after it.

**Length:** about 31 workdays and ~235 actions for a focused player (roughly 20 minutes), with the first
AI skill around day 11, by `node tools/balance-sim.js`.

## Ideas for later

- More jokes, more tasks per Coding Type, more Dev Tube video titles.
- Events (a client changes their mind, a production outage, a Dev Tube video that is wrong).
- Lifestyle creep: bills that grow as your income grows.
- AI skill levels (several AI skill tasks per type, each one making automation better).
- An idle-time catch-up: AI agents earning while the app is closed.
