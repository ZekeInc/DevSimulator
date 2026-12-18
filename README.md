# Dev Simulator

**Play it at https://zekeinc.github.io/DevSimulator/** once GitHub Pages is turned on (Settings → Pages →
Deploy from a branch → `main` / root). On a phone, choose **Add to Home screen** or **Install app** in the
browser menu to install it.

An early-dev-to-AI-automation simulation. You start knowing nothing. Watch Dev Tube to level up six
Coding Types (each level makes their tasks quicker, and every few levels the rarity goes up from Common to
Legendary). Do reusable tasks for money, pay your daily, weekly and monthly bills, and buy upgrades in the
Shop. Max out a Coding Type to teach the AI that skill, then hand its tasks to AI agents and watch the
money (and the monthly AI usage bill) roll in. Goal: an AI skill in every Coding Type.

Plain HTML, CSS and JavaScript: no dependencies, no build step. Works offline and installs to the home
screen. To run it locally:

```
python3 -m http.server
```

then open http://localhost:8000. All tuning numbers are in `config.js`; tasks, videos, Shop items and
bills are in `content.js`; jokes are in `jokes.js`. The design and its assumptions are in
[`GAME_DESIGN.md`](GAME_DESIGN.md).
