// All the game rules: the workday clock, Coding Type levels and rarity,
// tasks, Dev Tube, the Shop, AI automation, expenses and the ending.
// No page (DOM) code, so it loads in Node with require() for testing:
//   node -e "const E=require('./economy.js'); console.log(E.newGame())"
// Functions that change the game take the state object, change it in place
// and return a result for the screen ({ ok, reason, … }; reason 'time' =
// doesn't fit in today's time). The screen saves the state afterwards.
// Every tuning number is in config.js; all game data is in content.js.
(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const api = factory(
    isNode ? require('./config.js') : root.Config,
    isNode ? require('./content.js') : root.Content,
    isNode ? require('./jokes.js') : root.Jokes
  );
  if (isNode) module.exports = api;
  else root.Economy = api;
})(typeof self !== 'undefined' ? self : this, function (Config, Content, Jokes) {
  'use strict';

  // ---------- Look-ups ----------

  // Index the content lists by id once, so look-ups are quick and simple.
  function byId(list) {
    const map = {};
    list.forEach((item) => { map[item.id] = item; });
    return map;
  }
  const TYPES = byId(Content.CODING_TYPES);
  const TASKS = byId(Content.TASKS);
  const VIDEOS = byId(Content.VIDEOS);
  const ITEMS = byId(Content.SHOP_ITEMS);

  const findTask = (taskId) => TASKS[taskId] || null;
  const typeName = (typeId) => TYPES[typeId].name;
  // The Shop item a machine Coding Type needs, or null for Coding / 3D Modeling.
  const machineFor = (typeId) => (TYPES[typeId].machine ? ITEMS[TYPES[typeId].machine] : null);
  // A Coding Type is open if it needs no machine, or you bought its machine.
  const typeOpen = (state, typeId) => !TYPES[typeId].machine || !!state.owned[TYPES[typeId].machine];

  // Picks a random line from a list. `rand` returns 0 to <1 (Math.random by default).
  const pick = (list, rand) => list[Math.floor((rand || Math.random)() * list.length)];
  // Fills {placeholders} in a joke line.
  function fill(text, values) {
    return text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
  }

  // ---------- New game ----------

  function newGame() {
    const skills = {};
    Content.CODING_TYPES.forEach((type) => { skills[type.id] = { level: 1, xp: 0 }; });
    return {
      saveVersion: Config.SAVE_VERSION,
      day: 1,
      minutesUsed: 0,       // minutes of today's workday spent so far
      money: Config.START_MONEY,
      skills,               // Coding Type id → { level, xp toward the next level }
      aiSkills: {},         // Coding Type id → true once the AI has that skill
      owned: {},            // Shop item id → true
      automations: [],      // task ids, one per busy AI agent
      aiBill: 0,            // AI Usage owed, paid with the monthly bills
      today: newDayTally(),
      stats: { tasksDone: 0, videosWatched: 0, automatedRuns: 0, earned: 0, aiSpent: 0 },
      finished: false,      // every Coding Type has an AI skill
      endingSeen: false,    // the ending pop-up has been shown
    };
  }

  // What happened today, for the end-of-day report.
  function newDayTally() {
    return { earned: 0, aiUsage: 0, tasks: 0, videos: 0 };
  }

  // ---------- Calendar and clock ----------

  const DAYS_PER_MONTH = Config.DAYS_PER_WEEK * Config.WEEKS_PER_MONTH;
  const weekOf = (day) => Math.floor((day - 1) / Config.DAYS_PER_WEEK) + 1;
  const monthOf = (day) => Math.floor((day - 1) / DAYS_PER_MONTH) + 1;
  // Workdays until the weekly / monthly bills, counting today (1 = paid tonight).
  const daysUntilWeekly = (day) => Config.DAYS_PER_WEEK - ((day - 1) % Config.DAYS_PER_WEEK);
  const daysUntilMonthly = (day) => DAYS_PER_MONTH - ((day - 1) % DAYS_PER_MONTH);

  const workdayMinutes = (state) => Config.WORKDAY_MINUTES + effect(state, 'extraMinutes');
  const minutesLeft = (state) => Math.max(0, workdayMinutes(state) - state.minutesUsed);
  const fits = (state, minutes) => minutes <= minutesLeft(state);
  const clockMinute = (state) => Config.DAY_START_MINUTE + state.minutesUsed;

  // Rounds a time to the clock step (5 min), never below one step.
  function roundMinutes(minutes) {
    const step = Config.TIME_STEP_MINUTES;
    return Math.max(step, Math.round(minutes / step) * step);
  }

  // ---------- Shop effects ----------

  // Total of one effect across everything bought (see SHOP_ITEMS in content.js).
  function effect(state, key) {
    let total = 0;
    Content.SHOP_ITEMS.forEach((item) => {
      if (state.owned[item.id] && item.effects[key]) total += item.effects[key];
    });
    return total;
  }
  // A "cut" effect as the share of time or cost left, e.g. 0.3 cut → 0.7.
  // Kept at 10% or more so stacking upgrades can't make anything free.
  const MIN_SHARE_LEFT = 0.1;
  const shareLeft = (state, key) => Math.max(MIN_SHARE_LEFT, 1 - effect(state, key));

  // ---------- Coding Type levels and rarity ----------

  const xpToNext = (level) => Config.XP_BASE + Config.XP_PER_LEVEL * level;
  const rarityIndex = (level) => Math.min(Config.RARITIES.length - 1,
    Math.floor((level - 1) / Config.LEVELS_PER_RARITY));
  const rarityName = (level) => Config.RARITIES[rarityIndex(level)];
  const isMaxed = (state, typeId) => state.skills[typeId].level >= Config.MAX_LEVEL;
  const aiSkillsUnlocked = (state, typeId) => state.skills[typeId].level >= Config.AI_SKILL_UNLOCK_LEVEL;
  const aiSkillCount = (state) => Content.CODING_TYPES.filter((type) => state.aiSkills[type.id]).length;
  const hasAnyAISkill = (state) => aiSkillCount(state) > 0;

  // Adds XP to a Coding Type and levels it up as far as the XP goes.
  // Returns what changed, so the screen can celebrate.
  function gainXP(state, typeId, xp) {
    const skill = state.skills[typeId];
    const before = { level: skill.level, rarity: rarityIndex(skill.level), aiOpen: aiSkillsUnlocked(state, typeId) };
    if (skill.level >= Config.MAX_LEVEL) return { levels: 0, rarityUp: false, aiUnlocked: false };
    skill.xp += xp;
    while (skill.level < Config.MAX_LEVEL && skill.xp >= xpToNext(skill.level)) {
      skill.xp -= xpToNext(skill.level);
      skill.level += 1;
    }
    if (skill.level >= Config.MAX_LEVEL) skill.xp = 0; // nothing more to fill
    return {
      levels: skill.level - before.level,
      rarityUp: rarityIndex(skill.level) > before.rarity,
      aiUnlocked: !before.aiOpen && aiSkillsUnlocked(state, typeId),
    };
  }

  // A line for the message bar about a level-up, or ''.
  function levelUpLine(state, typeId, change, rand) {
    const values = { type: typeName(typeId), rarity: rarityName(state.skills[typeId].level) };
    if (change.aiUnlocked) return fill(Jokes.AI_UNLOCKED, values);
    if (change.rarityUp) return fill(pick(Jokes.RARITY_UP, rand), values);
    if (change.levels) return values.type + ' level ' + state.skills[typeId].level + '.';
    return '';
  }

  // ---------- Tasks ----------

  // A task's base numbers: its own, or the defaults for its difficulty.
  function baseNumbers(task) {
    const defaults = task.kind === 'ai' ? Content.AI_SKILL_DEFAULTS[task.difficulty] : Content.DIFFICULTIES[task.difficulty];
    return {
      minutes: task.minutes || defaults.minutes,
      pay: task.pay || defaults.pay,
      aiUsage: task.aiUsage || defaults.aiUsage,
    };
  }

  // Share of the base time a task takes at a Coding Type level (before the Shop).
  const levelTimeShare = (level) => Math.max(Config.MIN_TIME_SHARE, 1 - Config.TIME_CUT_PER_LEVEL * (level - 1));

  // Minutes the task takes you now: its base time, cut by your level and the Shop.
  function taskMinutes(state, task) {
    const level = state.skills[task.type].level;
    return roundMinutes(baseNumbers(task).minutes * levelTimeShare(level) * shareLeft(state, 'taskTimeCut'));
  }
  // Minutes an AI agent takes for one run. It uses your Coding Type level
  // (the AI is only as good as you taught it) but not your desk upgrades
  // (it doesn't sit in your chair); the AI upgrades cut it instead.
  function automatedMinutes(state, task) {
    const level = state.skills[task.type].level;
    return roundMinutes(baseNumbers(task).minutes * levelTimeShare(level) * shareLeft(state, 'agentTimeCut'));
  }
  const taskPay = (state, task) => Math.round(baseNumbers(task).pay * (1 + effect(state, 'payBonus')));
  // AI Usage in dollars, added to the monthly AI bill. Automated runs use more.
  function taskAIUsage(state, task, automated) {
    const multiplier = automated ? Config.AUTOMATED_AI_USAGE_MULTIPLIER : 1;
    return Math.round(baseNumbers(task).aiUsage * multiplier * shareLeft(state, 'aiUsageCut'));
  }

  // Why a task can't be done yet, or null if it can.
  //   { need: 'machine', machine: '3D printer' } machine not bought yet
  //   { need: 'rarity', rarity: 'Rare' }       Coding Type rarity too low
  //   { need: 'level', level: 20 }             AI skill task: Coding Type not high enough
  function taskLock(state, task) {
    if (!typeOpen(state, task.type)) return { need: 'machine', machine: machineFor(task.type).name };
    if (task.kind === 'ai') {
      return aiSkillsUnlocked(state, task.type) ? null : { need: 'level', level: Config.AI_SKILL_UNLOCK_LEVEL };
    }
    const needed = Content.DIFFICULTIES[task.difficulty].rarity;
    return rarityIndex(state.skills[task.type].level) >= needed ? null : { need: 'rarity', rarity: Config.RARITIES[needed] };
  }

  function doTask(state, taskId, rand) {
    const task = findTask(taskId);
    if (!task || taskLock(state, task)) return { ok: false, reason: 'locked' };
    const minutes = taskMinutes(state, task);
    if (!fits(state, minutes)) return { ok: false, reason: 'time' };

    const pay = taskPay(state, task);
    const aiUsage = taskAIUsage(state, task, false);
    state.minutesUsed += minutes;
    state.money += pay;
    state.aiBill += aiUsage;
    state.today.earned += pay;
    state.today.aiUsage += aiUsage;
    state.today.tasks += 1;
    state.stats.tasksDone += 1;
    state.stats.earned += pay;

    const change = gainXP(state, task.type, Math.round(minutes * Config.TASK_XP_PER_MINUTE));
    const result = { ok: true, pay, aiUsage, minutes, line: task.line, levelLine: levelUpLine(state, task.type, change, rand) };

    // The first "Develop Skills for AI" task of a Coding Type gives the AI that skill.
    if (task.kind === 'ai' && !state.aiSkills[task.type]) {
      state.aiSkills[task.type] = true;
      result.learnedAI = fill(pick(Jokes.AI_SKILL_LEARNED, rand), { type: typeName(task.type) });
      result.finished = checkFinished(state);
    }
    return result;
  }

  // ---------- Dev Tube ----------

  const videoMinutes = (state, video) => roundMinutes(video.minutes * shareLeft(state, 'videoTimeCut'));

  // A video's title for a Coding Type. It changes with the level, so the
  // list doesn't look the same every time.
  function videoTitle(state, typeId, videoId) {
    const titles = Jokes.VIDEO_TITLES[videoId];
    const typeIndex = Content.CODING_TYPES.findIndex((type) => type.id === typeId);
    const title = titles[(state.skills[typeId].level + typeIndex) % titles.length];
    return fill(title, { type: typeName(typeId) });
  }

  function watchVideo(state, typeId, videoId, rand) {
    const video = VIDEOS[videoId];
    if (!video || !TYPES[typeId]) return { ok: false };
    if (!typeOpen(state, typeId)) return { ok: false, reason: 'machine' };
    if (isMaxed(state, typeId)) return { ok: false, reason: 'maxed' };
    const minutes = videoMinutes(state, video);
    if (!fits(state, minutes)) return { ok: false, reason: 'time' };
    state.minutesUsed += minutes;
    state.today.videos += 1;
    state.stats.videosWatched += 1;
    const change = gainXP(state, typeId, video.xp);
    return { ok: true, xp: video.xp, line: pick(Jokes.VIDEO_DONE, rand), levelLine: levelUpLine(state, typeId, change, rand) };
  }

  // ---------- Shop ----------

  function canBuy(state, itemId) {
    const item = ITEMS[itemId];
    if (!item || state.owned[itemId]) return false;
    if (item.needsAI && !hasAnyAISkill(state)) return false;
    return state.money >= item.cost;
  }

  function buy(state, itemId) {
    if (!canBuy(state, itemId)) return { ok: false };
    const item = ITEMS[itemId];
    state.money -= item.cost;
    state.owned[itemId] = true;
    return { ok: true, item };
  }

  // ---------- AI automation ----------

  // AI agents you have: none until the first AI skill, then the free one plus the Shop's.
  const agentCount = (state) => (hasAnyAISkill(state) ? Config.START_AI_AGENTS + effect(state, 'agents') : 0);
  // Only coding tasks can be automated, once the AI has their Coding Type.
  const canAutomate = (state, task) => task.kind === 'coding' && !!state.aiSkills[task.type] && !taskLock(state, task);
  const isAutomated = (state, taskId) => state.automations.indexOf(taskId) !== -1;

  // Gives a task to a free AI agent, or takes it back.
  function toggleAutomation(state, taskId) {
    const task = findTask(taskId);
    if (!task) return { ok: false };
    const index = state.automations.indexOf(taskId);
    if (index !== -1) {
      state.automations.splice(index, 1);
      return { ok: true, automated: false };
    }
    if (!canAutomate(state, task)) return { ok: false, reason: 'skill' };
    if (state.automations.length >= agentCount(state)) return { ok: false, reason: 'agents' };
    state.automations.push(taskId);
    return { ok: true, automated: true };
  }

  // What one automated task makes in a workday: { runs, pay, aiUsage }.
  function automationDay(state, task) {
    const runs = Math.floor(Config.AGENT_MINUTES_PER_DAY / automatedMinutes(state, task));
    return { runs, pay: runs * taskPay(state, task), aiUsage: runs * taskAIUsage(state, task, true) };
  }

  // All automated tasks together for one workday.
  function automationTotals(state) {
    const totals = { runs: 0, pay: 0, aiUsage: 0, lines: [] };
    state.automations.forEach((taskId) => {
      const task = findTask(taskId);
      if (!task) return;
      const day = automationDay(state, task);
      totals.runs += day.runs;
      totals.pay += day.pay;
      totals.aiUsage += day.aiUsage;
      totals.lines.push({ task, runs: day.runs, pay: day.pay, aiUsage: day.aiUsage });
    });
    return totals;
  }

  // ---------- Expenses ----------

  const sumAmounts = (list) => list.reduce((total, bill) => total + bill.amount, 0);
  // The bills you pay for a period ('daily', 'weekly', 'monthly'): machine
  // upkeep (a bill with `needs`) only once you own that machine.
  const periodBills = (state, period) => Content.EXPENSES[period].filter((bill) => !bill.needs || state.owned[bill.needs]);
  const dailyTotal = (state) => sumAmounts(periodBills(state, 'daily'));
  const weeklyTotal = (state) => sumAmounts(periodBills(state, 'weekly'));
  const monthlyTotal = (state) => sumAmounts(periodBills(state, 'monthly'));

  // The bills due at the end of `day`: [{ name, amount, period }].
  function billsDue(state, day) {
    const due = [];
    const add = (period) => periodBills(state, period).forEach((bill) => due.push({ name: bill.name, amount: bill.amount, period }));
    add('daily');
    if (day % Config.DAYS_PER_WEEK === 0) add('weekly');
    if (day % DAYS_PER_MONTH === 0) {
      add('monthly');
      if (state.aiBill > 0) due.push({ name: 'AI usage (the robot\'s allowance)', amount: state.aiBill, period: 'monthly' });
    }
    return due;
  }

  // ---------- End of day ----------

  // Runs the AI agents, pays the bills, charges interest if below $0, and
  // starts the next morning. Returns everything the end-of-day pop-up shows.
  function endDay(state, rand) {
    const summary = { day: state.day, worked: Object.assign({}, state.today) };

    // The AI agents work their shift. Their AI Usage goes on the monthly bill.
    const ai = automationTotals(state);
    state.money += ai.pay;
    state.aiBill += ai.aiUsage;
    state.stats.automatedRuns += ai.runs;
    state.stats.earned += ai.pay;
    summary.ai = ai;
    if (ai.runs) summary.aiLine = pick(Jokes.AI_REPORT, rand);

    // Bills. The AI bill is read before paying, so it shows on the receipt.
    summary.bills = billsDue(state, state.day);
    const paid = sumAmounts(summary.bills);
    state.money -= paid;
    summary.paid = paid;
    if (state.day % DAYS_PER_MONTH === 0) {
      state.stats.aiSpent += state.aiBill;
      state.aiBill = 0;
    }

    // Below $0: credit card interest and an overdraft fee.
    summary.interest = 0;
    if (state.money < 0) {
      summary.interest = Math.ceil(-state.money * Config.CREDIT_CARD_DAILY_INTEREST) + Config.OVERDRAFT_FEE;
      state.money -= summary.interest;
      summary.debtLine = pick(Jokes.CREDIT_CARD, rand);
    }

    summary.line = pick(Jokes.END_OF_DAY, rand);
    state.day += 1;
    state.minutesUsed = 0;
    state.today = newDayTally();
    summary.money = state.money;
    return summary;
  }

  // ---------- Goal ----------

  // True once every Coding Type has an AI skill (sets state.finished).
  function checkFinished(state) {
    state.finished = aiSkillCount(state) === Content.CODING_TYPES.length;
    return state.finished;
  }

  return {
    Config, Content, Jokes,
    // state and look-ups
    newGame, findTask, typeName, machineFor, typeOpen, weekOf, monthOf, daysUntilWeekly, daysUntilMonthly,
    // time
    workdayMinutes, minutesLeft, fits, clockMinute,
    // levels
    xpToNext, rarityIndex, rarityName, isMaxed, aiSkillsUnlocked, aiSkillCount, hasAnyAISkill, gainXP,
    // tasks
    taskMinutes, automatedMinutes, taskPay, taskAIUsage, taskLock, doTask,
    // Dev Tube
    videoMinutes, videoTitle, watchVideo,
    // Shop
    canBuy, buy, effect,
    // automation
    agentCount, canAutomate, isAutomated, toggleAutomation, automationDay, automationTotals,
    // expenses and days
    periodBills, dailyTotal, weeklyTotal, monthlyTotal, billsDue, endDay,
    // goal
    checkFinished,
  };
});
