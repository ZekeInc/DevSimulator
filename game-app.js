// The game screen: draws the state from economy.js, handles taps on the three
// bottom tabs (Tasks, Dev Tube, Shop), shows pop-ups and saves. All the rules
// live in economy.js; this file only asks it to do things and redraws.
(function () {
  'use strict';

  const Config = Economy.Config;
  const SAVE_KEY = 'dev-simulator-save-v1';        // the saved game
  const VIEW_KEY = 'dev-simulator-view-v1';        // which tab and filters were showing
  const HELP_SEEN_KEY = 'dev-simulator-help-seen'; // show How to play on the first visit only
  const ALL_TYPES = 'all';                         // the "All Coding Types" choice in the menu

  const byId = (id) => document.getElementById(id);
  const setMessage = UI.message(byId('message'));

  // ---------- Saving ----------

  function loadJSON(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
  }

  function loadGame() {
    const saved = loadJSON(SAVE_KEY);
    return saved && saved.saveVersion === Config.SAVE_VERSION ? saved : null;
  }

  let state = loadGame() || Economy.newGame();

  // What's showing: the tab, and on Tasks the kind and Coding Type filter.
  const view = Object.assign({ tab: 'tasks', kind: 'coding', type: ALL_TYPES }, loadJSON(VIEW_KEY) || {});

  function save() {
    saveJSON(SAVE_KEY, state);
    saveJSON(VIEW_KEY, view);
  }

  // ---------- Formatting ----------

  function formatMoney(amount) {
    const text = '$' + Math.abs(Math.round(amount)).toLocaleString('en-US');
    return amount < 0 ? '-' + text : text;
  }

  // Minutes since midnight → "9:05 AM".
  function formatClock(minuteOfDay) {
    const hours24 = Math.floor(minuteOfDay / 60) % 24;
    const minutes = minuteOfDay % 60;
    const hours12 = hours24 % 12 || 12;
    return hours12 + ':' + String(minutes).padStart(2, '0') + (hours24 < 12 ? ' AM' : ' PM');
  }

  // 135 → "2 h 15 min", 120 → "2 h", 45 → "45 min".
  function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (!hours) return rest + ' min';
    return rest ? hours + ' h ' + rest + ' min' : hours + ' h';
  }

  const plural = (count, word) => count + ' ' + word + (count === 1 ? '' : 's');

  // Makes an element with a class and text (text is never treated as HTML).
  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // Sets a bar: `fraction` 0–1, `level` adds a colour (see .meter[data-level]).
  function setMeter(meter, fraction, valueText, level) {
    meter.querySelector('.fill').style.width = Math.round(Math.min(1, Math.max(0, fraction)) * 100) + '%';
    const value = meter.querySelector('.meter-value');
    if (value) value.textContent = valueText;
    meter.dataset.level = level || '';
  }

  // ---------- Status ----------

  function drawStatus() {
    byId('day').textContent = 'Day ' + state.day + ' · Wk ' + Economy.weekOf(state.day) + ' · Mo ' + Economy.monthOf(state.day);
    byId('clock').textContent = formatClock(Economy.clockMinute(state));
    const money = byId('money');
    money.textContent = formatMoney(state.money);
    money.classList.toggle('negative', state.money < 0);

    const left = Economy.minutesLeft(state);
    setMeter(byId('time-meter'), left / Economy.workdayMinutes(state), formatDuration(left) + ' left', left < 60 ? 'mid' : '');
    const total = Economy.Content.CODING_TYPES.length;
    const done = Economy.aiSkillCount(state);
    setMeter(byId('goal-meter'), done / total, done + ' / ' + total, state.finished ? 'done' : '');

    const tonight = Economy.billsDue(state, state.day).reduce((sum, bill) => sum + bill.amount, 0);
    byId('bills-text').textContent = 'Bills tonight ' + formatMoney(tonight) + ' · AI bill ' + formatMoney(state.aiBill);
  }

  // ---------- Bottom tabs ----------

  const TABS = ['tasks', 'devtube', 'shop'];

  function drawTabs() {
    TABS.forEach((tab) => {
      byId('tab-' + tab).setAttribute('aria-selected', String(view.tab === tab));
      byId('view-' + tab).hidden = view.tab !== tab;
    });
    // Small notes under each tab.
    const agents = Economy.agentCount(state);
    byId('tab-tasks-note').textContent = agents
      ? 'AI ' + state.automations.length + '/' + agents + ' busy'
      : plural(availableTasks().length, 'task');
    const maxed = Economy.Content.CODING_TYPES.filter((type) => Economy.isMaxed(state, type.id)).length;
    byId('tab-devtube-note').textContent = maxed + '/' + Economy.Content.CODING_TYPES.length + ' maxed';
    const affordable = Economy.Content.SHOP_ITEMS.filter((item) => Economy.canBuy(state, item.id)).length;
    byId('tab-shop-note').textContent = affordable ? affordable + ' affordable' : formatMoney(state.money);
  }

  function availableTasks() {
    return Economy.Content.TASKS.filter((task) => !Economy.taskLock(state, task));
  }

  document.querySelector('.tabbar').addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    view.tab = button.dataset.view;
    byId('panel').scrollTop = 0;
    update('');
  });

  // ---------- Tasks ----------

  // The Coding Type menu: all types, then each one.
  function fillTypeFilter() {
    const select = byId('type-filter');
    select.textContent = '';
    const all = make('option', '', 'All types');
    all.value = ALL_TYPES;
    select.appendChild(all);
    Economy.Content.CODING_TYPES.forEach((type) => {
      const option = make('option', '', type.name);
      option.value = type.id;
      select.appendChild(option);
    });
  }

  function drawTasks() {
    byId('kind-coding').setAttribute('aria-pressed', String(view.kind === 'coding'));
    byId('kind-ai').setAttribute('aria-pressed', String(view.kind === 'ai'));
    byId('type-filter').value = view.type;

    const agents = Economy.agentCount(state);
    const agentsLine = byId('agents-line');
    agentsLine.hidden = !agents;
    if (agents) {
      const totals = Economy.automationTotals(state);
      agentsLine.textContent = 'AI agents: ' + state.automations.length + ' of ' + agents + ' busy'
        + (totals.runs ? ' · ' + formatMoney(totals.pay) + ' a day, ' + formatMoney(totals.aiUsage) + ' AI Usage' : '');
    }

    const list = byId('task-list');
    list.textContent = '';
    // "All types" leaves out machines you don't own yet (they'd fill the list
    // with locked tasks); choosing that type in the menu still shows them.
    const tasks = Economy.Content.TASKS.filter((task) => task.kind === view.kind
      && (view.type === ALL_TYPES ? Economy.typeOpen(state, task.type) : task.type === view.type));
    const closed = Economy.Content.CODING_TYPES.filter((type) => !Economy.typeOpen(state, type.id));
    if (view.type === ALL_TYPES && closed.length) {
      list.appendChild(make('p', 'card-note', 'Buy machines in the Shop to open '
        + listWords(closed.map((type) => type.name)) + '.'));
    }
    if (view.kind === 'ai' && !tasks.some((task) => !Economy.taskLock(state, task))) {
      list.appendChild(make('p', 'empty', 'Max out a Coding Type (level ' + Config.AI_SKILL_UNLOCK_LEVEL
        + ') on Dev Tube to open its Develop Skills for AI tasks.'));
    }
    tasks.forEach((task) => list.appendChild(taskCard(task)));
  }

  // One task: name, joke line, tags, Time / Payment / AI Usage, buttons.
  function taskCard(task) {
    const lock = Economy.taskLock(state, task);
    const automated = Economy.isAutomated(state, task.id);
    const card = make('div', 'card' + (lock ? ' locked' : '') + (automated ? ' automated' : ''));
    card.appendChild(make('span', 'card-title', task.name));
    card.appendChild(make('span', 'card-line', task.line));

    const difficulty = Economy.Content.DIFFICULTIES[task.difficulty];
    const tags = make('span', 'card-tags');
    tags.appendChild(make('span', 'tag', Economy.typeName(task.type)));
    tags.appendChild(make('span', 'tag r' + (task.difficulty - 1), difficulty.name));
    if (task.kind === 'ai' && state.aiSkills[task.type]) tags.appendChild(make('span', 'tag good', '✓ AI knows it'));
    if (automated) tags.appendChild(make('span', 'tag good', 'Automated'));
    card.appendChild(tags);

    const minutes = Economy.taskMinutes(state, task);
    const stats = make('div', 'task-stats');
    stats.appendChild(statBox('time', 'Time', formatDuration(minutes)));
    stats.appendChild(statBox('pay', 'Payment', formatMoney(Economy.taskPay(state, task))));
    stats.appendChild(statBox('ai', 'AI Usage', formatMoney(Economy.taskAIUsage(state, task, false))));
    card.appendChild(stats);

    if (lock) {
      card.appendChild(make('span', 'card-note bad', lockText(task, lock)));
      return card;
    }

    if (automated) {
      const day = Economy.automationDay(state, task);
      card.appendChild(make('span', 'card-note good', 'AI: ' + plural(day.runs, 'run') + ' a day · '
        + formatMoney(day.pay) + ' pay · ' + formatMoney(day.aiUsage) + ' AI Usage'));
    }

    const buttons = make('div', 'card-buttons');
    const doButton = make('button', 'primary', 'Do it · ' + formatDuration(minutes));
    doButton.dataset.action = 'do';
    doButton.dataset.task = task.id;
    if (!Economy.fits(state, minutes)) doButton.textContent = "Won't fit today";
    doButton.disabled = !Economy.fits(state, minutes);
    buttons.appendChild(doButton);
    if (Economy.canAutomate(state, task)) {
      const autoButton = make('button', 'automate', automated ? 'Automated' : 'Automate');
      autoButton.dataset.action = 'automate';
      autoButton.dataset.task = task.id;
      autoButton.setAttribute('aria-pressed', String(automated));
      buttons.appendChild(autoButton);
    }
    card.appendChild(buttons);
    return card;
  }

  // Why a task is locked, in words.
  function lockText(task, lock) {
    if (lock.need === 'machine') return 'Needs a ' + lock.machine + ' (Shop)';
    if (lock.need === 'rarity') return 'Needs ' + lock.rarity + ' ' + Economy.typeName(task.type) + ' (Dev Tube)';
    return 'Needs ' + Economy.typeName(task.type) + ' level ' + lock.level + ' (Dev Tube)';
  }

  // ['A', 'B', 'C'] → "A, B and C".
  function listWords(words) {
    return words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1];
  }

  function statBox(cls, label, value) {
    const box = make('div', cls);
    box.appendChild(make('small', '', label));
    box.appendChild(make('b', '', value));
    return box;
  }

  byId('task-list').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const taskId = button.dataset.task;
    if (button.dataset.action === 'automate') return automate(taskId);
    const result = Economy.doTask(state, taskId);
    if (result.reason === 'time') return outOfTime();
    if (!result.ok) return;
    const text = [result.learnedAI || result.line, '+' + formatMoney(result.pay) + '.', result.levelLine].join(' ').trim();
    update(text, 'good');
    refocus('[data-action="do"][data-task="' + taskId + '"]');
    if (result.finished) await showEnding();
  });

  function automate(taskId) {
    const result = Economy.toggleAutomation(state, taskId);
    if (result.reason === 'agents') {
      setMessage('Every AI agent is busy. Stop one, or buy more in the Shop.', 'bad');
      return;
    }
    if (!result.ok) return;
    update(result.automated ? 'An AI agent took the task. It will work on it all day.' : 'The AI agent is free again.',
      result.automated ? 'good' : '');
    refocus('[data-action="automate"][data-task="' + taskId + '"]');
  }

  byId('kind-coding').addEventListener('click', () => { view.kind = 'coding'; byId('panel').scrollTop = 0; update(); });
  byId('kind-ai').addEventListener('click', () => { view.kind = 'ai'; byId('panel').scrollTop = 0; update(); });
  byId('type-filter').addEventListener('change', (event) => { view.type = event.target.value; byId('panel').scrollTop = 0; update(); });

  // ---------- Dev Tube ----------

  function drawDevTube() {
    const list = byId('devtube-list');
    list.textContent = '';
    Economy.Content.CODING_TYPES.forEach((type) => list.appendChild(devTubeCard(type)));
  }

  // One Coding Type: rarity, level, XP bar, and its three videos.
  function devTubeCard(type) {
    if (!Economy.typeOpen(state, type.id)) return closedTypeCard(type);
    const skill = state.skills[type.id];
    const rarity = Economy.rarityIndex(skill.level);
    const card = make('div', 'card rarity r' + rarity);

    const tags = make('span', 'card-tags');
    tags.appendChild(make('span', 'card-title', type.name));
    tags.appendChild(make('span', 'tag r' + rarity, Economy.rarityName(skill.level)));
    if (state.aiSkills[type.id]) tags.appendChild(make('span', 'tag good', '✓ AI skill'));
    card.appendChild(tags);

    const maxed = Economy.isMaxed(state, type.id);
    const levelLine = make('span', 'level-line');
    levelLine.appendChild(make('span', '', 'Level ' + skill.level + ' / ' + Config.MAX_LEVEL));
    levelLine.appendChild(make('span', '', maxed ? 'Maxed' : skill.xp + ' / ' + Economy.xpToNext(skill.level) + ' XP'));
    card.appendChild(levelLine);
    const bar = make('span', 'xp-bar');
    const fill = make('span', 'fill');
    fill.style.width = (maxed ? 100 : Math.round(skill.xp / Economy.xpToNext(skill.level) * 100)) + '%';
    bar.appendChild(fill);
    card.appendChild(bar);

    const easiest = Economy.Content.TASKS.find((task) => task.type === type.id && task.kind === 'coding');
    card.appendChild(make('span', 'card-note', 'Tasks take ' + Math.round(Economy.taskMinutes(state, easiest)
      / easiestBaseMinutes(easiest) * 100) + '% of their first time'
      + (maxed ? '' : ' · next rarity at level ' + nextRarityLevel(skill.level))));

    if (maxed) {
      card.appendChild(make('span', 'card-note good', Economy.aiSkillsUnlocked(state, type.id)
        ? 'Nothing left to learn, says Dev Tube. Its Skills for AI tasks are open.'
        : 'Nothing left to learn, says Dev Tube.'));
      return card;
    }

    const videos = make('div', 'videos');
    Economy.Content.VIDEOS.forEach((video) => {
      const minutes = Economy.videoMinutes(state, video);
      const button = make('button', 'video');
      button.dataset.type = type.id;
      button.dataset.video = video.id;
      button.disabled = !Economy.fits(state, minutes);
      button.appendChild(make('span', 'video-title', Economy.videoTitle(state, type.id, video.id)));
      button.appendChild(make('span', 'video-meta', video.name + ' · ' + formatDuration(minutes) + ' · +' + video.xp + ' XP'
        + (button.disabled ? " · won't fit today" : '')));
      videos.appendChild(button);
    });
    card.appendChild(videos);
    return card;
  }

  // A machine Coding Type you haven't bought yet: points to the Shop.
  function closedTypeCard(type) {
    const machine = Economy.machineFor(type.id);
    const card = make('div', 'card locked');
    const tags = make('span', 'card-tags');
    tags.appendChild(make('span', 'card-title', type.name));
    tags.appendChild(make('span', 'tag', 'Machine'));
    card.appendChild(tags);
    card.appendChild(make('span', 'card-note', 'Buy a ' + machine.name + ' in the Shop (' + formatMoney(machine.cost)
      + ') to open its videos and tasks.'));
    return card;
  }

  // The easiest task's time with no Shop upgrades at level 1, to show how much faster you've got.
  function easiestBaseMinutes(task) {
    return task.minutes || Economy.Content.DIFFICULTIES[task.difficulty].minutes;
  }
  // First level of the next rarity (e.g. level 3 → 5).
  function nextRarityLevel(level) {
    return Math.min(Config.MAX_LEVEL, (Economy.rarityIndex(level) + 1) * Config.LEVELS_PER_RARITY + 1);
  }

  byId('devtube-list').addEventListener('click', (event) => {
    const button = event.target.closest('button.video');
    if (!button || button.disabled) return;
    const result = Economy.watchVideo(state, button.dataset.type, button.dataset.video);
    if (result.reason === 'time') return outOfTime();
    if (!result.ok) return;
    update((result.levelLine || result.line) + ' +' + result.xp + ' XP.', 'good');
    refocus('button.video[data-type="' + button.dataset.type + '"][data-video="' + button.dataset.video + '"]');
  });

  // ---------- Shop ----------

  function drawShop() {
    const list = byId('shop-list');
    list.textContent = '';
    Economy.Content.SHOP_GROUPS.forEach((group) => {
      list.appendChild(make('h3', 'shop-group', group.name));
      Economy.Content.SHOP_ITEMS.filter((item) => item.group === group.id).forEach((item) => {
        list.appendChild(shopCard(item));
      });
    });
  }

  function shopCard(item) {
    const owned = !!state.owned[item.id];
    const card = make('div', 'card' + (owned ? ' owned' : ''));
    const tags = make('span', 'card-tags');
    tags.appendChild(make('span', 'card-title', item.name));
    tags.appendChild(make('span', 'right', owned ? 'Owned' : formatMoney(item.cost)));
    card.appendChild(tags);
    card.appendChild(make('span', 'card-line', item.text));
    if (owned) return card;
    if (item.needsAI && !Economy.hasAnyAISkill(state)) {
      card.appendChild(make('span', 'card-note', 'Needs your first AI skill.'));
      return card;
    }
    const buttons = make('div', 'card-buttons');
    const buy = make('button', 'primary', state.money >= item.cost ? 'Buy' : 'Need ' + formatMoney(item.cost - state.money) + ' more');
    buy.dataset.item = item.id;
    buy.disabled = !Economy.canBuy(state, item.id);
    buttons.appendChild(buy);
    card.appendChild(buttons);
    return card;
  }

  byId('shop-list').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-item]');
    if (!button || button.disabled) return;
    const result = Economy.buy(state, button.dataset.item);
    if (result.ok) update('Bought: ' + result.item.name + '.', 'good');
  });

  // ---------- Drawing everything ----------

  function draw() {
    drawStatus();
    drawTabs();
    if (view.tab === 'tasks') drawTasks();
    else if (view.tab === 'devtube') drawDevTube();
    else drawShop();
  }

  // Draws, saves, and sets the message (if given).
  function update(text, cls) {
    draw();
    save();
    if (text !== undefined) setMessage(text, cls);
  }

  // Redrawing replaces the buttons, so put focus back on the one just used
  // (keyboard users keep their place). Falls back to the panel.
  function refocus(selector) {
    const el = byId('panel').querySelector(selector);
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }

  function outOfTime() {
    const lines = Economy.Jokes.OUT_OF_TIME;
    setMessage(lines[Math.floor(Math.random() * lines.length)], 'bad');
  }

  // ---------- The pop-up for events ----------

  // Shows a pop-up and resolves with the value of the button pressed.
  //   title:   heading text
  //   lines:   paragraphs; a line can be a string or { text, cls }
  //   rows:    optional [[label, value, rowClass], …] table (receipts)
  //   buttons: [{ label, value, cls }]; the first is focused
  //   dismissValue: value for Escape / tapping outside / back.
  const dialogModal = byId('dialog-modal');
  let dialogResolve = null;
  let dialogDismissValue;
  const showDialog = UI.popup(dialogModal,
    () => byId('dialog-buttons').querySelector('button') || dialogModal.querySelector('.rules'),
    () => {
      if (dialogDismissValue === undefined) return false; // needs an answer
      finishDialog(dialogDismissValue);
      return false; // finishDialog already closed it
    });

  function finishDialog(value) {
    const resolve = dialogResolve;
    dialogResolve = null;
    showDialog(false);
    if (resolve) resolve(value);
  }

  function dialog(options) {
    byId('dialog-title').textContent = options.title;
    const body = byId('dialog-body');
    body.textContent = '';
    (options.lines || []).forEach((line) => {
      const isText = typeof line === 'string';
      body.appendChild(make('p', isText ? '' : line.cls, isText ? line : line.text));
    });
    if (options.rows) body.appendChild(rowsTable(options.rows));
    const buttons = byId('dialog-buttons');
    buttons.textContent = '';
    options.buttons.forEach((button) => {
      const el = make('button', button.cls || '', button.label);
      el.addEventListener('click', () => finishDialog(button.value));
      buttons.appendChild(el);
    });
    dialogDismissValue = options.dismissValue;
    return new Promise((resolve) => {
      dialogResolve = resolve;
      showDialog(true, document.activeElement);
    });
  }

  // rows: [label, value, rowClass]; rowClass 'head' makes a section heading.
  function rowsTable(rows) {
    const table = make('table', 'rows');
    rows.forEach((row) => {
      const tr = make('tr', row[2] || '');
      tr.appendChild(make('td', '', row[0]));
      tr.appendChild(make('td', 'num', row[1] || ''));
      table.appendChild(tr);
    });
    return table;
  }

  // ---------- Bills ----------

  const PERIOD_NAMES = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };

  byId('bills-open').addEventListener('click', () => {
    const rows = [];
    const when = {
      daily: 'every night',
      weekly: Economy.daysUntilWeekly(state.day) === 1 ? 'tonight' : 'in ' + plural(Economy.daysUntilWeekly(state.day), 'workday'),
      monthly: Economy.daysUntilMonthly(state.day) === 1 ? 'tonight' : 'in ' + plural(Economy.daysUntilMonthly(state.day), 'workday'),
    };
    Object.keys(PERIOD_NAMES).forEach((period) => {
      rows.push([PERIOD_NAMES[period] + ' · ' + when[period], '', 'head']);
      Economy.periodBills(state, period).forEach((bill) => rows.push([bill.name, formatMoney(bill.amount)]));
    });
    rows.push(['AI usage so far this month', formatMoney(state.aiBill)]);
    const ai = Economy.automationTotals(state);
    const lines = ['AI Usage adds up as you work and is paid with the monthly bills.'];
    if (ai.runs) lines.push('Your AI agents add about ' + formatMoney(ai.aiUsage) + ' of AI Usage a day.');
    dialog({ title: 'Bills', lines, rows, buttons: [{ label: 'Close', value: true }], dismissValue: true });
  });

  // ---------- End of day ----------

  byId('end-day').addEventListener('click', () => {
    const left = Economy.minutesLeft(state);
    if (left >= Config.LONG_DAY_LEFT_MINUTES && !confirm('End the day with ' + formatDuration(left) + ' left?')) return;
    endDay();
  });

  async function endDay() {
    const summary = Economy.endDay(state);
    update('');
    const rows = [];
    if (summary.worked.earned) rows.push(['You earned (' + plural(summary.worked.tasks, 'task') + ')', '+' + formatMoney(summary.worked.earned), 'good']);
    summary.ai.lines.forEach((line) => {
      rows.push(['AI: ' + line.task.name + ' ×' + line.runs, '+' + formatMoney(line.pay), 'good']);
    });
    let lastPeriod = '';
    summary.bills.forEach((bill) => {
      if (bill.period !== lastPeriod) { rows.push([PERIOD_NAMES[bill.period] + ' bills', '', 'head']); lastPeriod = bill.period; }
      rows.push([bill.name, '−' + formatMoney(bill.amount), 'bad']);
    });
    if (summary.interest) rows.push(['Credit card interest and overdraft fee', '−' + formatMoney(summary.interest), 'bad']);
    rows.push(['Money now', formatMoney(state.money), 'total']);

    const lines = [summary.line];
    if (summary.ai.runs) lines.push(summary.aiLine + ' AI Usage today: ' + formatMoney(summary.ai.aiUsage) + ' (paid monthly).');
    if (summary.debtLine) lines.push({ text: summary.debtLine, cls: 'bad' });
    await dialog({
      title: 'End of day ' + summary.day,
      lines,
      rows,
      buttons: [{ label: 'Start day ' + state.day, value: true }],
      dismissValue: true,
    });
    setMessage(state.money < 0 ? 'You are below $0. Do some paying tasks.' : 'Day ' + state.day + '. Coffee is brewing.', state.money < 0 ? 'bad' : '');
  }

  // ---------- The ending ----------

  async function showEnding() {
    if (state.endingSeen) return;
    state.endingSeen = true;
    save();
    const stats = state.stats;
    await dialog({
      title: Economy.Jokes.ENDING.title,
      lines: Economy.Jokes.ENDING.lines,
      rows: [
        ['Workdays', String(state.day)],
        ['Tasks you did', String(stats.tasksDone)],
        ['Tasks the AI did', String(stats.automatedRuns)],
        ['Dev Tube videos watched', String(stats.videosWatched)],
        ['Money earned', formatMoney(stats.earned)],
      ],
      buttons: [{ label: Economy.Jokes.ENDING.keepPlaying, value: true }],
      dismissValue: true,
    });
  }

  // ---------- How to play and Start over ----------

  const showHelp = UI.popup(byId('help-modal'), byId('help-modal').querySelector('.rules'));
  byId('help-modal').querySelector('.rules').tabIndex = -1;
  byId('help-open').addEventListener('click', () => showHelp(true));
  byId('help-close').addEventListener('click', () => {
    showHelp(false);
    try { localStorage.setItem(HELP_SEEN_KEY, '1'); } catch (e) { /* ignore */ }
  });
  byId('restart').addEventListener('click', () => {
    if (!confirm('Start over from Day 1? Your progress will be lost.')) return;
    state = Economy.newGame();
    showHelp(false);
    update(Economy.Jokes.WELCOME);
  });

  // ---------- Start ----------

  fillTypeFilter();
  update(state.day === 1 && state.minutesUsed === 0 ? Economy.Jokes.WELCOME : 'Welcome back. Day ' + state.day + '.');
  let helpSeen = false;
  try { helpSeen = !!localStorage.getItem(HELP_SEEN_KEY); } catch (e) { /* ignore */ }
  if (!helpSeen) showHelp(true);
})();
