# make-fun-ascii-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kristinwinfredgi705-ship-it/make-fun-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/kristinwinfredgi705-ship-it/make-fun-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — an original desktop-browser ASCII roguelike.
One @ adventurer crosses a seeded mountain pass of nine connected regions,
one keyboard turn at a time. Each seed sets exactly one quest — recover the
Sun Relic, break the curse, or drive out the Beast — and a true clue at the
trailhead cairn says where it waits and what gear gets you past its guard.

The decisions come from gear and from reading beasts: every enemy telegraphs
its next move (a wolf's lunge and a goat's charge paint their line red), so
an ordinary encounter is a real choice — step off the line, brace and
counter, throw a stunning stone, flare your lantern, or dash in first.
Beasts pathfind around rock, wolves flank and bite harder as a pack, and a
goat baited into stone stuns itself; after a special move a beast needs a
breath, and that recovery window is yours to strike, heal or slip past.
Far beasts sleep until you come within earshot, and the pass hardens as you
climb — deeper regions breed tougher beasts, and the hunters on the way
back are harder still. Off the safe line sit small decisions: trail jerky
(`;`, eat with `E` for +3 HP) and warm embers (`'`, stamina refilled), and
a thief crow that steals from you drops the loot if you run it down.
Gear gates the pass: a storm lantern opens the dark, crampons bite the ice,
a rope anchors you in wind and over broken bridges, an iron charm turns
thorns and curses — and in Region 3 you must choose the ash spear (strike
two tiles away) or the round shield (brace for free), never both.

Finishing the quest is only half the run: the pass changes behind you —
avalanches fall, bridges break, fresh beasts hunt — and you must walk the
changed mountain home. Death ends the run. Same seed, same mountain:
share `?seed=wolf-song-42` and dare a friend.

Art and code are original, drawn in ASCII text; no external art pack,
library, font or network request is used.

## Run it

Play in a desktop browser with no build step and no network:

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server. Add
`?seed=<word>` for a specific mountain; `R` restarts the seed, `N` calls a
new one. Controls are listed under the map (arrows/WASD/HJKL move and
bump-attack, `.` brace, `T` throw stone, `Q` potion, `E` eat jerky,
`F` lantern flare, Shift+move dash).

Hand-in program (Node 22, standard library only): copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun game library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split by job under `game/src/`: `random.js` (seeded stream),
`data.js` (regions, gear, beasts, quests), `world.js` (nine-region
generation and the changed return), `state.js` (turns, telegraphed intents,
tactical choices), `render.js` (ASCII map and decision panels),
`input.js` (keyboard turns), `main.js` (boot and screenshot scenes).

---

Entered on [make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · repository `kristinwinfredgi705-ship-it/make-fun-ascii-roguelike`
