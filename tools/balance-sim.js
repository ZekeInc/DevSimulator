// Balance check: plays the game with a simple greedy player and prints how long it took.
// Usage (from the repo folder): node tools/balance-sim.js [studyShare 0–1, default 0.6]
// studyShare = how much of each day goes to Dev Tube while money is tight.
const E = require('../economy.js');
const studyShare = Number(process.argv[2] || 0.6);
const s = E.newGame();
let actions = 0, minMoney = s.money, firstAI = null;
const tasks = E.Content.TASKS;
function bestTask() {
  let best = null, bestRate = 0;
  for (const t of tasks) {
    if (E.taskLock(s, t)) continue;
    const m = E.taskMinutes(s, t);
    if (!E.fits(s, m)) continue;
    const rate = E.taskPay(s, t) / m;
    if (rate > bestRate) { bestRate = rate; best = t; }
  }
  return best;
}
// reserve needed: next bills roughly
const reserve = () => E.monthlyTotal(s) + s.aiBill + 300;
while (!s.finished && s.day < 400) {
  // buy shop stuff with spare money
  for (const it of E.Content.SHOP_ITEMS) if (s.money - it.cost > reserve() && E.canBuy(s, it.id)) { E.buy(s, it.id); actions++; }
  // automate: fill agents with best automatable
  const auto = tasks.filter((t) => E.canAutomate(s, t) && !E.isAutomated(s, t.id))
    .sort((a, b) => E.automationDay(s, b).pay - E.automationDay(s, b).aiUsage - (E.automationDay(s, a).pay - E.automationDay(s, a).aiUsage));
  while (s.automations.length < E.agentCount(s) && auto.length) { E.toggleAutomation(s, auto.shift().id); actions++; }
  // do AI skill tasks if available and not learned
  let acted = true;
  while (acted) {
    acted = false;
    const aiT = tasks.find((t) => t.kind === 'ai' && !s.aiSkills[t.type] && !E.taskLock(s, t) && E.fits(s, E.taskMinutes(s, t)));
    if (aiT) { E.doTask(s, aiT.id); actions++; acted = true; continue; }
    const study = s.money > reserve() * (1 - studyShare) || s.minutesUsed < E.workdayMinutes(s) * studyShare;
    const types = E.Content.CODING_TYPES.filter((t) => E.typeOpen(s, t.id) && !E.isMaxed(s, t.id)).sort((a, b) => s.skills[a.id].level - s.skills[b.id].level);
    if (study && types.length) {
      const v = ['course', 'tutorial', 'short'].find((v) => E.fits(s, E.videoMinutes(s, E.Content.VIDEOS.find((x) => x.id === v))));
      // focus on one type at a time (highest not maxed) to unlock AI sooner
      const focus = E.Content.CODING_TYPES.filter((t) => E.typeOpen(s, t.id) && !E.isMaxed(s, t.id)).sort((a, b) => s.skills[b.id].level - s.skills[a.id].level)[0];
      if (v) { E.watchVideo(s, focus.id, v); actions++; acted = true; continue; }
    }
    const t = bestTask();
    if (t) { E.doTask(s, t.id); actions++; acted = true; }
  }
  const sum = E.endDay(s); actions++;
  minMoney = Math.min(minMoney, s.money);
  if (!firstAI && E.hasAnyAISkill(s)) firstAI = s.day;
}
console.log({ studyShare, day: s.day, actions, money: s.money, minMoney, firstAI, levels: Object.values(s.skills).map((k) => k.level).join(','), owned: Object.keys(s.owned).length, stats: s.stats });
