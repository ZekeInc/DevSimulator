// Every tuning number in the game, in one place, so the game can be
// rebalanced without touching the rules. Change a number here and reload.
// No page (DOM) code: loads in Node with require('./config.js') for testing.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Config = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  return {
    // Bump when the saved game's shape changes so old saves are ignored
    // instead of breaking the game.
    SAVE_VERSION: 1,

    // ---------- Start of the game ----------
    START_MONEY: 400,

    // ---------- Calendar ----------
    DAY_START_MINUTE: 9 * 60,   // the workday starts at 9:00 AM...
    WORKDAY_MINUTES: 8 * 60,    // ...and lasts 8 hours, before Shop upgrades
    DAYS_PER_WEEK: 5,           // weekly bills are paid at the end of every 5th workday
    WEEKS_PER_MONTH: 4,         // monthly bills (and the AI usage bill) every 4 weeks = 20 workdays
    LONG_DAY_LEFT_MINUTES: 60,  // ask before ending the day with at least this much time left

    // ---------- Coding Type levels and rarity ----------
    MAX_LEVEL: 20,
    // Levels per rarity: 1–4 Common, 5–8 Uncommon, 9–12 Rare, 13–16 Epic, 17–20 Legendary.
    LEVELS_PER_RARITY: 4,
    RARITIES: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'],
    // XP needed to go from level L to L + 1 = XP_BASE + XP_PER_LEVEL × L.
    XP_BASE: 40,
    XP_PER_LEVEL: 25,
    // "Develop Skills for AI" tasks for a Coding Type unlock at this level.
    // The design says "max it out", so it starts at MAX_LEVEL; lower it to make the game shorter.
    AI_SKILL_UNLOCK_LEVEL: 20,
    // Doing a task also teaches a little: XP per minute actually spent on it.
    TASK_XP_PER_MINUTE: 0.25,

    // ---------- Task time ----------
    // Each level above 1 cuts a Coding Type's task time by this share of the base time...
    TIME_CUT_PER_LEVEL: 0.035,
    // ...but never below this share of the base time (before Shop upgrades).
    MIN_TIME_SHARE: 0.3,
    // Times are rounded to this many minutes so the clock reads nicely.
    TIME_STEP_MINUTES: 5,

    // ---------- AI automation ----------
    // AI agents you get for free when your first AI skill is done ("free tier").
    START_AI_AGENTS: 1,
    // Each agent works this many minutes per workday on the task it's given.
    AGENT_MINUTES_PER_DAY: 8 * 60,
    // An automated run uses this many times the task's listed AI Usage
    // (the AI does the whole thing, not just answers your questions).
    AUTOMATED_AI_USAGE_MULTIPLIER: 6,

    // ---------- Money trouble ----------
    // Below $0 you're on the credit card: this share of the debt is added each night...
    CREDIT_CARD_DAILY_INTEREST: 0.01,
    // ...plus this fee, every night you end below $0.
    OVERDRAFT_FEE: 35,
  };
});
