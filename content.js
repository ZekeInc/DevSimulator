// Game data: Coding Types, tasks, Dev Tube videos, Shop items and expenses.
// No page (DOM) code: loads in Node with require('./content.js') for testing.
// To add a task, video, upgrade or bill, add a line here; the rules in
// economy.js and the screens in game-app.js pick it up by themselves.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Content = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- Coding Types ----------
  // Each one has its own level (raised on Dev Tube) and its own tasks.
  const CODING_TYPES = [
    { id: 'html', name: 'HTML & CSS' },
    { id: 'js', name: 'JavaScript' },
    { id: 'python', name: 'Python' },
    { id: 'sql', name: 'SQL' },
    { id: 'git', name: 'Git' },
    { id: 'devops', name: 'DevOps' },
  ];

  // ---------- Difficulty ----------
  // `rarity` = the Coding Type rarity needed to take the task (0 Common … 4 Legendary).
  // minutes / pay / aiUsage are the defaults for a task of that difficulty;
  // a task can override any of them. aiUsage is dollars added to the monthly
  // AI bill each time the task is done (you asked the chatbot a few things).
  const DIFFICULTIES = [
    null, // difficulties start at 1
    { name: 'Easy', rarity: 0, minutes: 60, pay: 45, aiUsage: 2 },
    { name: 'Medium', rarity: 1, minutes: 90, pay: 100, aiUsage: 5 },
    { name: 'Hard', rarity: 2, minutes: 120, pay: 190, aiUsage: 10 },
    { name: 'Expert', rarity: 3, minutes: 180, pay: 360, aiUsage: 20 },
    { name: 'Nightmare', rarity: 4, minutes: 240, pay: 650, aiUsage: 35 },
  ];

  // "Develop Skills for AI" tasks don't use the rarity lock: they unlock at
  // Config.AI_SKILL_UNLOCK_LEVEL. These are their defaults by difficulty.
  const AI_SKILL_DEFAULTS = {
    4: { minutes: 300, pay: 1100, aiUsage: 60 },
    5: { minutes: 420, pay: 1800, aiUsage: 110 },
  };

  // ---------- Tasks ----------
  // kind 'coding' = Coding Type Tasks; kind 'ai' = Develop Skills for AI Tasks.
  // Tasks are reusable: do them as often as you like.
  // Doing any 'ai' task of a Coding Type the first time gives the AI that
  // skill, and from then on that Coding Type's coding tasks can be automated
  // (the 'ai' tasks themselves can't: teaching the AI is still your job).
  const TASKS = [
    // HTML & CSS
    { id: 'html-1', type: 'html', kind: 'coding', difficulty: 1, name: 'Center a div', line: 'Forty minutes of trying things, five seconds of it suddenly working.' },
    { id: 'html-2', type: 'html', kind: 'coding', difficulty: 2, name: 'Make the logo bigger', line: 'Then smaller. Then make it "pop".' },
    { id: 'html-3', type: 'html', kind: 'coding', difficulty: 3, name: "Fix the layout on the CEO's phone", line: 'It is a phone from 2014. It is the only phone that matters.' },
    { id: 'html-4', type: 'html', kind: 'coding', difficulty: 4, name: 'Build the landing page from a napkin sketch', line: 'The napkin has a coffee ring. Is that a button?' },
    { id: 'html-5', type: 'html', kind: 'coding', difficulty: 5, name: 'Match the design exactly in every browser', line: 'Pixel perfect. Including the one browser the client still uses.' },
    { id: 'html-ai-1', type: 'html', kind: 'ai', difficulty: 4, name: 'Teach the AI to center a div', line: 'Humanity\'s greatest problem, handed over at last.' },
    { id: 'html-ai-2', type: 'html', kind: 'ai', difficulty: 5, name: 'Train the AI on the 90-page brand guide', line: 'Page 61 is just the word "synergy" in four greys.' },

    // JavaScript
    { id: 'js-1', type: 'js', kind: 'coding', difficulty: 1, name: "Fix 'undefined is not a function'", line: 'It was a function yesterday.' },
    { id: 'js-2', type: 'js', kind: 'coding', difficulty: 2, name: 'Add a loading spinner', line: 'It spins forever, which is technically accurate.' },
    { id: 'js-3', type: 'js', kind: 'coding', difficulty: 3, name: 'Update one npm package', line: 'And its 1,400 closest friends.' },
    { id: 'js-4', type: 'js', kind: 'coding', difficulty: 4, name: "Rewrite the app in this week's framework", line: 'Next week\'s framework is already trending.' },
    { id: 'js-5', type: 'js', kind: 'coding', difficulty: 5, name: 'Find the memory leak in a 6-year-old web app', line: 'The tab uses more memory than your first computer had disk.' },
    { id: 'js-ai-1', type: 'js', kind: 'ai', difficulty: 4, name: "Teach the AI which framework is this week's", line: 'It needs retraining every Tuesday.' },
    { id: 'js-ai-2', type: 'js', kind: 'ai', difficulty: 5, name: 'Give the AI a node_modules folder', line: 'It has been quiet for a while. Too quiet.' },

    // Python
    { id: 'python-1', type: 'python', kind: 'coding', difficulty: 1, name: 'Fix an IndentationError', line: 'Tabs and spaces, together at last, fighting.' },
    { id: 'python-2', type: 'python', kind: 'coding', difficulty: 2, name: 'Write a script to rename 400 files', line: 'It renamed 400 files. Not those 400 files.' },
    { id: 'python-3', type: 'python', kind: 'coding', difficulty: 3, name: "Read the finance team's spreadsheet", line: 'Merged cells. Colour-coded meaning. One tab called "DONT".' },
    { id: 'python-4', type: 'python', kind: 'coding', difficulty: 4, name: 'Speed up the 9-hour report', line: 'Someone made a loop inside a loop inside a loop.' },
    { id: 'python-5', type: 'python', kind: 'coding', difficulty: 5, name: 'Untangle a Python 2 script nobody owns', line: 'It runs payroll. Nobody knows how.' },
    { id: 'python-ai-1', type: 'python', kind: 'ai', difficulty: 4, name: 'Teach the AI to use the virtual environment', line: 'It installed everything globally anyway.' },
    { id: 'python-ai-2', type: 'python', kind: 'ai', difficulty: 5, name: 'Turn all your scripts into one AI skill', line: 'It understands them better than you do. Low bar.' },

    // SQL
    { id: 'sql-1', type: 'sql', kind: 'coding', difficulty: 1, name: 'Add the missing WHERE clause', line: 'Before anyone notices every user is now called "Dave".' },
    { id: 'sql-2', type: 'sql', kind: 'coding', difficulty: 2, name: "Build the sales team's quick report", line: '"Quick" is doing a lot of work in that sentence.' },
    { id: 'sql-3', type: 'sql', kind: 'coding', difficulty: 3, name: 'Add an index to the table everyone joins', line: 'The query went from 40 seconds to 40 milliseconds. Nobody says thanks.' },
    { id: 'sql-4', type: 'sql', kind: 'coding', difficulty: 4, name: 'Migrate the database during business hours', line: 'The business did not have hours, it turns out. It had customers.' },
    { id: 'sql-5', type: 'sql', kind: 'coding', difficulty: 5, name: 'Explain why revenue shows as negative', line: 'It was a JOIN. It is always a JOIN.' },
    { id: 'sql-ai-1', type: 'sql', kind: 'ai', difficulty: 4, name: 'Teach the AI to always use a WHERE clause', line: 'It learned faster than you did.' },
    { id: 'sql-ai-2', type: 'sql', kind: 'ai', difficulty: 5, name: 'Give the AI read-only database access', line: 'It has asked for write access eleven times.' },

    // Git
    { id: 'git-1', type: 'git', kind: 'coding', difficulty: 1, name: 'Undo the last commit', line: 'And the one before it, by accident.' },
    { id: 'git-2', type: 'git', kind: 'coding', difficulty: 2, name: 'Fix a merge conflict in a lock file', line: 'Six thousand lines of <<<<<<< HEAD.' },
    { id: 'git-3', type: 'git', kind: 'coding', difficulty: 3, name: 'Find who broke main', line: 'git blame says it was you. git blame is rude.' },
    { id: 'git-4', type: 'git', kind: 'coding', difficulty: 4, name: 'Remove a leaked password from history', line: 'The password was "password". It still had to go.' },
    { id: 'git-5', type: 'git', kind: 'coding', difficulty: 5, name: "Untangle 47 branches called 'final-v2'", line: 'final-v2, final-v2-real, final-v2-real-USE-THIS...' },
    { id: 'git-ai-1', type: 'git', kind: 'ai', difficulty: 4, name: "Teach the AI to write commit messages better than 'fix'", line: 'Its first message: "fix (but descriptive)".' },
    { id: 'git-ai-2', type: 'git', kind: 'ai', difficulty: 5, name: 'Let the AI review pull requests', line: 'It approves its own. So did you, to be fair.' },

    // DevOps
    { id: 'devops-1', type: 'devops', kind: 'coding', difficulty: 1, name: 'Restart the server', line: 'Have you tried turning it off and on again? Now you have.' },
    { id: 'devops-2', type: 'devops', kind: 'coding', difficulty: 2, name: 'Renew the SSL certificate', line: 'On the day it expires. As tradition demands.' },
    { id: 'devops-3', type: 'devops', kind: 'coding', difficulty: 3, name: 'Write a Dockerfile that works off your machine', line: '"Works on my machine." Now we ship your machine.' },
    { id: 'devops-4', type: 'devops', kind: 'coding', difficulty: 4, name: 'Fix the build that has been red since March', line: 'Everyone stopped seeing the colour red in April.' },
    { id: 'devops-5', type: 'devops', kind: 'coding', difficulty: 5, name: 'Survive a Friday afternoon deploy', line: 'Your weekend plans have been rolled back.' },
    { id: 'devops-ai-1', type: 'devops', kind: 'ai', difficulty: 4, name: 'Teach the AI to read the logs', line: 'It found the error on line 2 of 4 million. You never would have.' },
    { id: 'devops-ai-2', type: 'devops', kind: 'ai', difficulty: 5, name: 'Give the AI the on-call pager', line: 'It does not sleep. It does sigh, somehow.' },
  ];

  // ---------- Dev Tube ----------
  // Every Coding Type offers these three videos. Longer videos give more XP
  // per minute, so a long video is worth it if you have the time.
  const VIDEOS = [
    { id: 'short', name: 'Short', minutes: 20, xp: 20 },
    { id: 'tutorial', name: 'Tutorial', minutes: 60, xp: 70 },
    { id: 'course', name: 'Full course', minutes: 180, xp: 240 },
  ];

  // ---------- Shop ----------
  // Bought once each. Effects (all add up across items):
  //   taskTimeCut   share cut from your task times      (0.1 = 10% faster)
  //   videoTimeCut  share cut from Dev Tube video times
  //   extraMinutes  minutes added to every workday
  //   payBonus      share added to every payment
  //   agents        more AI agents (automation slots)
  //   aiUsageCut    share cut from all AI Usage
  //   agentTimeCut  share cut from automated task times (desk upgrades only help you, not the AI)
  // `needsAI: true` = can't be bought until your first AI skill is done.
  const SHOP_GROUPS = [
    { id: 'desk', name: 'Desk setup' },
    { id: 'learning', name: 'Learning' },
    { id: 'day', name: 'Longer workday' },
    { id: 'pay', name: 'Better pay' },
    { id: 'ai', name: 'AI' },
  ];
  const SHOP_ITEMS = [
    { id: 'monitor', group: 'desk', name: 'Second monitor', cost: 250, text: 'One for code, one for Dev Tube. Tasks 8% faster.', effects: { taskTimeCut: 0.08 } },
    { id: 'keyboard', group: 'desk', name: 'RGB mechanical keyboard', cost: 450, text: 'Everyone knows RGB adds speed. Tasks 10% faster.', effects: { taskTimeCut: 0.1 } },
    { id: 'chair', group: 'desk', name: 'Gaming chair', cost: 900, text: 'Racing stripes for racing code. Tasks 10% faster.', effects: { taskTimeCut: 0.1 } },
    { id: 'standing-desk', group: 'desk', name: 'Standing desk', cost: 1600, text: 'You will sit at it. Tasks 8% faster anyway.', effects: { taskTimeCut: 0.08 } },

    { id: 'headphones', group: 'learning', name: 'Noise-cancelling headphones', cost: 200, text: 'Cancels the noise of your own doubts. Videos 10% shorter.', effects: { videoTimeCut: 0.1 } },
    { id: 'premium', group: 'learning', name: 'Dev Tube Premium', cost: 400, text: 'No more ads for coding bootcamps. Videos 15% shorter.', effects: { videoTimeCut: 0.15 } },
    { id: 'speed-2x', group: 'learning', name: 'Playback speed 2×', cost: 800, text: 'You understand the same amount, faster. Videos 15% shorter.', effects: { videoTimeCut: 0.15 } },

    { id: 'espresso', group: 'day', name: 'Espresso machine', cost: 600, text: 'Sleep is a dependency you can remove. +1 hour each workday.', effects: { extraMinutes: 60 } },
    { id: 'decline-standup', group: 'day', name: 'Auto-decline the stand-up', cost: 1400, text: 'A calendar rule that saves an hour a day. +1 hour each workday.', effects: { extraMinutes: 60 } },

    { id: 'linkedin', group: 'pay', name: '"Rockstar Ninja" job title', cost: 500, text: 'Recruiters can smell it. Every payment +10%.', effects: { payBonus: 0.1 } },
    { id: 'portfolio', group: 'pay', name: 'Portfolio site with dark mode', cost: 1500, text: 'Clients assume dark mode means senior. Every payment +15%.', effects: { payBonus: 0.15 } },

    { id: 'gpu', group: 'ai', name: 'Used gaming GPU', cost: 6000, needsAI: true, text: 'Previously mined crypto. Now mines your job. +1 AI agent.', effects: { agents: 1 } },
    { id: 'ai-pro', group: 'ai', name: 'AI plan: Pro', cost: 5000, needsAI: true, text: 'Same AI, but it says "certainly!" more. AI Usage 25% cheaper.', effects: { aiUsageCut: 0.25 } },
    { id: 'gpu-2', group: 'ai', name: 'Second GPU', cost: 14000, needsAI: true, text: 'Your office is now the warmest room in the building. +1 AI agent.', effects: { agents: 1 } },
    { id: 'prompt-cache', group: 'ai', name: 'Prompt caching', cost: 12000, needsAI: true, text: 'The AI stops re-reading the whole codebase every time. Automated tasks 25% faster.', effects: { agentTimeCut: 0.25 } },
    { id: 'ai-enterprise', group: 'ai', name: 'AI plan: Enterprise', cost: 20000, needsAI: true, text: 'Price: "contact sales". You did. AI Usage 25% cheaper again.', effects: { aiUsageCut: 0.25 } },
    { id: 'rack', group: 'ai', name: 'Server rack in the closet', cost: 35000, needsAI: true, text: 'The coats have been evicted. +2 AI agents.', effects: { agents: 2 } },
  ];

  // ---------- Expenses ----------
  // Real-world bills, mildly exaggerated. Daily bills are paid at the end of
  // every workday, weekly at the end of each week, monthly at the end of each
  // month (with the AI usage bill). Amounts in dollars.
  const EXPENSES = {
    daily: [
      { name: 'Coffee (load-bearing)', amount: 6 },
      { name: 'Lunch eaten over the keyboard', amount: 12 },
      { name: 'Parking at an office that could have been remote', amount: 9 },
    ],
    weekly: [
      { name: 'Groceries (mostly energy drinks)', amount: 120 },
      { name: 'Gas for the commute', amount: 45 },
      { name: "Streaming services you forgot you have", amount: 28 },
    ],
    monthly: [
      { name: 'Rent: a studio the size of a server rack', amount: 1100 },
      { name: 'Coding bootcamp loan', amount: 250 },
      { name: 'Phone and internet', amount: 110 },
      { name: 'Gym membership (unused, emotionally important)', amount: 40 },
      { name: 'Cloud bill from a tutorial you never shut down', amount: 35 },
    ],
  };

  return {
    CODING_TYPES, DIFFICULTIES, AI_SKILL_DEFAULTS, TASKS, VIDEOS, SHOP_GROUPS, SHOP_ITEMS, EXPENSES,
  };
});
