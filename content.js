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
  // Coding and 3D Modeling are open from the start. A type with `machine`
  // opens when that Shop item is bought (see the 'machines' group below).
  const CODING_TYPES = [
    { id: 'code', name: 'Coding' },
    { id: 'model', name: '3D Modeling' },
    { id: 'print', name: '3D Printing', machine: 'printer' },
    { id: 'laser', name: 'Laser Cutting', machine: 'laser-cutter' },
    { id: 'cnc', name: 'CNC Milling', machine: 'cnc-router' },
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
  // Tasks of a machine Coding Type need that machine (bought in the Shop).
  // Doing any 'ai' task of a Coding Type the first time gives the AI that
  // skill, and from then on that Coding Type's paid tasks can be automated
  // (the 'ai' tasks themselves can't: teaching the AI is still your job).
  const TASKS = [
    // Coding
    { id: 'code-1', type: 'code', kind: 'coding', difficulty: 1, name: 'Center a div', line: 'Forty minutes of trying things, five seconds of it suddenly working.' },
    { id: 'code-2', type: 'code', kind: 'coding', difficulty: 2, name: 'Add the missing WHERE clause', line: 'Before anyone notices every user is now called "Dave".' },
    { id: 'code-3', type: 'code', kind: 'coding', difficulty: 3, name: 'Update one npm package', line: 'And its 1,400 closest friends.' },
    { id: 'code-4', type: 'code', kind: 'coding', difficulty: 4, name: "Rewrite the app in this week's framework", line: "Next week's framework is already trending." },
    { id: 'code-5', type: 'code', kind: 'coding', difficulty: 5, name: 'Survive a Friday afternoon deploy', line: 'Your weekend plans have been rolled back.' },
    { id: 'code-ai-1', type: 'code', kind: 'ai', difficulty: 4, name: 'Teach the AI to center a div', line: "Humanity's greatest problem, handed over at last." },
    { id: 'code-ai-2', type: 'code', kind: 'ai', difficulty: 5, name: 'Let the AI review pull requests', line: 'It approves its own. So did you, to be fair.' },

    // 3D Modeling
    { id: 'model-1', type: 'model', kind: 'coding', difficulty: 1, name: 'Model a replacement knob', line: 'Measured twice. Modelled three times. Still 0.2 mm too tight.' },
    { id: 'model-2', type: 'model', kind: 'coding', difficulty: 2, name: 'Design a phone stand', line: 'The internet only has 40,000 of them. It needs one more.' },
    { id: 'model-3', type: 'model', kind: 'coding', difficulty: 3, name: 'Model a part from a blurry photo', line: 'The photo has a thumb in it. The thumb is in the model now.' },
    { id: 'model-4', type: 'model', kind: 'coding', difficulty: 4, name: "Turn the client's napkin sketch into a model", line: 'The napkin has a coffee ring. Is that a hole?' },
    { id: 'model-5', type: 'model', kind: 'coding', difficulty: 5, name: 'Fix a mesh with 40,000 broken edges', line: 'Downloaded from a site called FreeModelsDefinitelyFine.' },
    { id: 'model-ai-1', type: 'model', kind: 'ai', difficulty: 4, name: 'Teach the AI what "more ergonomic" means', line: 'Nobody knows. The AI will at least sound sure.' },
    { id: 'model-ai-2', type: 'model', kind: 'ai', difficulty: 5, name: 'Train the AI on your whole parts folder', line: 'Including "bracket_final_FINAL_v7.stl".' },

    // 3D Printing (needs the 3D printer)
    { id: 'print-1', type: 'print', kind: 'coding', difficulty: 1, name: 'Print a Benchy for a client', line: 'They just want a Benchy. Everyone just wants a Benchy.' },
    { id: 'print-2', type: 'print', kind: 'coding', difficulty: 2, name: 'Print 50 cable clips', line: 'Clip 37 came off the bed and is somewhere in the printer now.' },
    { id: 'print-3', type: 'print', kind: 'coding', difficulty: 3, name: 'Print a cosplay helmet in 14 parts', line: 'Part 9 is a slightly different shade of grey. It is now "weathered".' },
    { id: 'print-4', type: 'print', kind: 'coding', difficulty: 4, name: 'Get the first layer right', line: 'Level the bed. Level it again. Ignore the bed. Pray.' },
    { id: 'print-5', type: 'print', kind: 'coding', difficulty: 5, name: 'Print overnight without spaghetti', line: 'You woke up at 3 AM to check. Twice.' },
    { id: 'print-ai-1', type: 'print', kind: 'ai', difficulty: 4, name: 'Teach the AI to spot spaghetti on the camera', line: 'It also flags your cat. Fair.' },
    { id: 'print-ai-2', type: 'print', kind: 'ai', difficulty: 5, name: 'Let the AI run the print farm', line: 'It has named every printer. It has favourites.' },

    // Laser Cutting (needs the laser cutter)
    { id: 'laser-1', type: 'laser', kind: 'coding', difficulty: 1, name: 'Engrave a name on a cutting board', line: 'Spelled right. Checked four times. Spelled right.' },
    { id: 'laser-2', type: 'laser', kind: 'coding', difficulty: 2, name: 'Cut 100 wedding place cards', line: 'Uncle Gary is now "Uncle Gray". Nobody will notice.' },
    { id: 'laser-3', type: 'laser', kind: 'coding', difficulty: 3, name: 'Engrave a photo on slate', line: "It's their dog. It looks like a different, sadder dog." },
    { id: 'laser-4', type: 'laser', kind: 'coding', difficulty: 4, name: 'Cut a living hinge that bends', line: 'It bends. Once. Then it is two pieces.' },
    { id: 'laser-5', type: 'laser', kind: 'coding', difficulty: 5, name: 'Cut acrylic without the smoke alarm', line: 'The neighbours have started calling it "the incident".' },
    { id: 'laser-ai-1', type: 'laser', kind: 'ai', difficulty: 4, name: 'Teach the AI to tell wood from fire', line: 'An important skill for a laser.' },
    { id: 'laser-ai-2', type: 'laser', kind: 'ai', difficulty: 5, name: 'Let the AI fit parts on each sheet', line: 'It wastes less plywood than you. It mentions this.' },

    // CNC Milling (needs the CNC router)
    { id: 'cnc-1', type: 'cnc', kind: 'coding', difficulty: 1, name: 'Cut a sign from pine', line: '"Live Laugh Love". You are not proud.' },
    { id: 'cnc-2', type: 'cnc', kind: 'coding', difficulty: 2, name: 'Flatten a wood slab', line: 'The slab is flat. Your hearing is also flatter.' },
    { id: 'cnc-3', type: 'cnc', kind: 'coding', difficulty: 3, name: 'Carve a guitar body', line: "It's a guitar shape. Whether it's a guitar is the client's problem." },
    { id: 'cnc-4', type: 'cnc', kind: 'coding', difficulty: 4, name: 'Mill an aluminum bracket', line: 'Chips everywhere. In your hair. In your lunch.' },
    { id: 'cnc-5', type: 'cnc', kind: 'coding', difficulty: 5, name: 'Recover from a broken bit at full speed', line: 'You found most of the bit. Most.' },
    { id: 'cnc-ai-1', type: 'cnc', kind: 'ai', difficulty: 4, name: 'Teach the AI to write G-code', line: 'Its first program went straight down. Through the table.' },
    { id: 'cnc-ai-2', type: 'cnc', kind: 'ai', difficulty: 5, name: 'Let the AI watch the spindle', line: 'It never blinks. You blink a lot. Mostly from sawdust.' },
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
  //   opensType     a Coding Type id: buying this machine opens that Coding Type
  // `needsAI: true` = can't be bought until your first AI skill is done.
  const SHOP_GROUPS = [
    { id: 'machines', name: 'Machines' },
    { id: 'desk', name: 'Desk setup' },
    { id: 'learning', name: 'Learning' },
    { id: 'day', name: 'Longer workday' },
    { id: 'pay', name: 'Better pay' },
    { id: 'ai', name: 'AI' },
  ];
  const SHOP_ITEMS = [
    { id: 'printer', group: 'machines', name: '3D printer', cost: 800, text: 'Opens 3D Printing tasks and videos. Comes with a free Benchy.', effects: { opensType: 'print' } },
    { id: 'laser-cutter', group: 'machines', name: 'Laser cutter', cost: 3000, text: 'Opens Laser Cutting. The smoke alarm is not included, but will be involved.', effects: { opensType: 'laser' } },
    { id: 'cnc-router', group: 'machines', name: 'CNC router', cost: 7000, text: 'Opens CNC Milling. Ear protection sold separately (it should not be).', effects: { opensType: 'cnc' } },

    { id: 'monitor', group: 'desk', name: 'Second monitor', cost: 250, text: 'One for work, one for Dev Tube. Tasks 8% faster.', effects: { taskTimeCut: 0.08 } },
    { id: 'keyboard', group: 'desk', name: 'RGB mechanical keyboard', cost: 450, text: 'Everyone knows RGB adds speed. Tasks 10% faster.', effects: { taskTimeCut: 0.1 } },
    { id: 'chair', group: 'desk', name: 'Gaming chair', cost: 900, text: 'Racing stripes for racing work. Tasks 10% faster.', effects: { taskTimeCut: 0.1 } },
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
    { id: 'prompt-cache', group: 'ai', name: 'Prompt caching', cost: 12000, needsAI: true, text: 'The AI stops re-reading every file every time. Automated tasks 25% faster.', effects: { agentTimeCut: 0.25 } },
    { id: 'ai-enterprise', group: 'ai', name: 'AI plan: Enterprise', cost: 20000, needsAI: true, text: 'Price: "contact sales". You did. AI Usage 25% cheaper again.', effects: { aiUsageCut: 0.25 } },
    { id: 'rack', group: 'ai', name: 'Server rack in the closet', cost: 35000, needsAI: true, text: 'The coats have been evicted. +2 AI agents.', effects: { agents: 2 } },
  ];

  // ---------- Expenses ----------
  // Real-world bills, mildly exaggerated. Daily bills are paid at the end of
  // every workday, weekly at the end of each week, monthly at the end of each
  // month (with the AI usage bill). Amounts in dollars. A bill with `needs`
  // (a Shop item id) is only charged once you own that item: machine upkeep.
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
      { name: "Filament in colours you'll never use", amount: 30, needs: 'printer' },
      { name: 'Router bits (you broke another)', amount: 45, needs: 'cnc-router' },
    ],
    monthly: [
      { name: 'Rent: a studio the size of a server rack', amount: 1100 },
      { name: 'Coding bootcamp loan', amount: 250 },
      { name: 'Phone and internet', amount: 110 },
      { name: 'Gym membership (unused, emotionally important)', amount: 40 },
      { name: 'Cloud bill from a tutorial you never shut down', amount: 35 },
      { name: 'Laser air filter (smells of burnt plywood)', amount: 60, needs: 'laser-cutter' },
    ],
  };

  return {
    CODING_TYPES, DIFFICULTIES, AI_SKILL_DEFAULTS, TASKS, VIDEOS, SHOP_GROUPS, SHOP_ITEMS, EXPENSES,
  };
});
