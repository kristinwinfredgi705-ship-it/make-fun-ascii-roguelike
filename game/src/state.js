// state.js — turns, teeth and choices. One keyboard action, then every
// beast does exactly what its telegraphed intent promised. No surprises:
// the tactics are in reading the red tiles and spending gear well.

import { W, H, GEAR } from './data.js';
import { generateWorld, mutateForReturn, BLOCKED, key } from './world.js';
import { makeRng } from './random.js';

export function newGame(seed) {
  const world = generateWorld(seed);
  const state = {
    world, seed, regionIdx: 0, phase: 'out', turn: 0, curseTurns: 0,
    player: { x: 2, y: world.regions[0].midY, hp: 14, maxHp: 14, stamina: 3,
      gear: new Set(), stones: 3, potions: 1, jerky: 0, braced: false },
    log: [], banner: '', bannerWarn: false, kills: 0, visited: new Set([0]),
    rng: makeRng('play:' + seed),
  };
  say(state, `Seed "${seed}" — the mountain calls. Read the cairn (?), then head east (>).`);
  say(state, world.clue);
  planIntents(state);
  return state;
}

export const region = (s) => s.world.regions[s.regionIdx];
export const tileAt = (s, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : region(s).tiles[y][x]);
export const enemyAt = (s, x, y) => region(s).enemies.find((e) => e.x === x && e.y === y && e.hp > 0);
export const has = (s, gear) => s.player.gear.has(gear);

export function say(s, text) {
  s.log.unshift(text);
  s.log = s.log.slice(0, 5);
}

function passable(s, x, y, forEnemy = false) {
  const t = tileAt(s, x, y);
  if (t === '~') return forEnemy ? false : true; // you may swim it, at a price
  return !BLOCKED.has(t);
}

function lineClear(s, x0, y0, x1, y1) {
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
  let x = x0 + dx, y = y0 + dy;
  while (x !== x1 || y !== y1) {
    if (BLOCKED.has(tileAt(s, x, y))) return false;
    x += dx; y += dy;
  }
  return true;
}

// Every beast declares its next move. The render paints these tiles red.
export function planIntents(s) {
  const p = s.player;
  for (const e of region(s).enemies) {
    if (e.hp <= 0) { e.intent = null; continue; }
    if (e.stunned > 0) { e.intent = { kind: 'stunned', tiles: [], text: `${e.name} is stunned` }; continue; }
    const dx = p.x - e.x, dy = p.y - e.y;
    const dist = Math.abs(dx) + Math.abs(dy);
    const aligned = (dx === 0 || dy === 0) && dist > 0;
    // Far beasts sleep until you come within earshot: entering a region is
    // a scouting beat, not an instant swarm from the far wall.
    if (dist > (e.aggro ?? 99)) {
      e.intent = { kind: 'sleep', tiles: [], text: `${e.name} has not noticed you yet` };
    } else if ((e.cooldown ?? 0) > 0 && dist > 1) {
      // Recovering from its last special move: this is your window to
      // close in, heal, or slip past — the panel says so out loud.
      e.intent = { kind: 'recover', tiles: [], text: `${e.name} is recovering — your window!` };
    } else if ((e.kind === 'lunge' || e.kind === 'charge') && (e.cooldown ?? 0) <= 0 &&
        aligned && dist <= 5 && lineClear(s, e.x, e.y, p.x, p.y)) {
      const tiles = [];
      const sx = Math.sign(dx), sy = Math.sign(dy);
      for (let i = 1; i <= dist; i++) tiles.push([e.x + sx * i, e.y + sy * i]);
      e.intent = { kind: e.kind, tiles, dir: [sx, sy],
        text: `${e.name} ${e.kind === 'lunge' ? 'will LUNGE' : 'will CHARGE'} — red tiles!` };
    } else if (e.kind === 'drain' && (e.cooldown ?? 0) <= 0 && dist <= 3 &&
        (dist === 1 || lineClear(s, e.x, e.y, p.x, p.y) || (Math.abs(dx) === Math.abs(dy) && dist <= 2))) {
      e.intent = { kind: 'drain', tiles: [[p.x, p.y]], text: `${e.name} will DRAIN stamina, then strike` };
    } else if (e.kind === 'steal' && dist === 1 && !e.loot) {
      e.intent = { kind: 'steal', tiles: [[p.x, p.y]], text: `${e.name} will STEAL and flee` };
    } else if (dist === 1) {
      e.intent = { kind: 'bite', tiles: [[p.x, p.y]], text: `${e.name} will BITE for ${e.dmg}` };
    } else {
      e.intent = { kind: 'stalk', tiles: [], text: `${e.name} stalks closer (${e.hp} HP)` };
    }
  }
}

export function dangerTiles(s) {
  const set = new Set();
  for (const e of region(s).enemies)
    if (e.hp > 0 && e.intent) for (const [x, y] of e.intent.tiles) set.add(key(x, y));
  return set;
}

function hurt(s, amount, why) {
  const p = s.player;
  let dmg = amount;
  if (p.braced) dmg = has(s, 'shield') ? 0 : Math.ceil(amount / 2);
  p.hp -= dmg;
  say(s, dmg === 0 ? `Your shield swallows the ${why}.` :
    `The ${why} hits you for ${dmg}${p.braced ? ' (braced!)' : ''}. HP ${Math.max(0, p.hp)}/${p.maxHp}.`);
  if (p.braced && dmg >= 0) counter(s);
  if (p.hp > 0 && p.hp <= 4 && dmg > 0)
    say(s, `⚠ You are badly hurt (${p.hp} HP) — potion (Q)${p.jerky > 0 ? ', jerky (E)' : ''}, or break away.`);
  if (p.hp <= 0) {
    s.phase = 'dead';
    s.banner = 'THE MOUNTAIN KEEPS YOU';
    say(s, 'Death ends the run, as promised.');
  }
  return dmg;
}

function counter(s) {
  const p = s.player;
  const foe = region(s).enemies.find((e) => e.hp > 0 &&
    Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1);
  if (foe) strike(s, foe, has(s, 'shield') ? 3 : 2, 'counter');
}

function strike(s, foe, dmg, how = 'strike') {
  foe.hp -= dmg;
  say(s, `You ${how} the ${foe.name} for ${dmg}. ${foe.hp > 0 ? foe.hp + ' HP left.' : 'It falls!'}`);
  if (foe.hp <= 0) {
    s.kills++;
    foe.intent = null;
    if (foe.type === 'beast') completeQuest(s, 'The Beast breaks and flees into the white. The pass is yours — if you can walk it back.');
    else if (foe.loot) {
      // The crow dies holding what it stole: chasing it was worth it.
      region(s).items.push({ kind: foe.loot, x: foe.x, y: foe.y });
      say(s, `The crow drops your stolen ${foe.loot === 'stones' ? 'stone' : 'potion'}!`);
      foe.loot = null;
    } else if (s.rng.chance(0.4)) {
      region(s).items.push({ kind: s.rng.pick(['stones', 'potion', 'jerky']), x: foe.x, y: foe.y });
      say(s, 'It dropped something useful.');
    }
  }
}

function completeQuest(s, text) {
  if (s.phase !== 'out') return;
  s.phase = 'return';
  mutateForReturn(s.world);
  planIntents(s);
  s.banner = 'QUEST DONE — NOW THE PASS HAS CHANGED BEHIND YOU. GO HOME (west, to H).';
  s.bannerWarn = true;
  say(s, text);
  say(s, 'Avalanches have fallen, bridges are gone, fresh beasts hunt the way back.');
}

function pickup(s) {
  const p = s.player, r = region(s);
  const i = r.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (i < 0) return;
  const [item] = r.items.splice(i, 1);
  if (item.kind === 'potion') { p.potions++; say(s, `Picked up a potion (Q to drink, +6 HP). You carry ${p.potions}.`); }
  else if (item.kind === 'stones') { p.stones += 2; say(s, `Picked up throwing stones (T stuns). You carry ${p.stones}.`); }
  else if (item.kind === 'jerky') { p.jerky++; say(s, `Picked up trail jerky (E to eat, +3 HP). You carry ${p.jerky}.`); }
  else if (item.kind === 'ember') {
    p.stamina = 3;
    say(s, 'A warm ember! Stamina refilled — dash while it lasts.');
  }
  else {
    p.gear.add(item.kind);
    say(s, GEAR[item.kind].text);
    if (item.kind === 'spear' || item.kind === 'shield') {
      const other = item.kind === 'spear' ? 'shield' : 'spear';
      const j = r.items.findIndex((it) => it.kind === other);
      if (j >= 0) { r.items.splice(j, 1); say(s, `You leave the ${GEAR[other].name} in the snow. One pair of hands, one choice.`); }
    }
  }
}

function enterRegion(s, idx, fromEast) {
  s.regionIdx = idx;
  const r = region(s);
  s.player.x = fromEast ? W - 3 : 2;
  s.player.y = r.midY;
  s.visited.add(idx);
  s.banner = `REGION ${idx + 1}/9 — ${r.name.toUpperCase()}${r.changed ? ' (CHANGED!)' : ''}: ${r.blurb}`;
  s.bannerWarn = r.changed;
  say(s, `Region ${idx + 1}/9: ${r.name}. ${r.blurb}`);
  planIntents(s);
}

function stepOnto(s, x, y) {
  const p = s.player;
  p.x = x; p.y = y;
  const t = tileAt(s, x, y);
  if (t === '>') { enterRegion(s, s.regionIdx + 1, false); return 'moved-region'; }
  if (t === '<') { enterRegion(s, s.regionIdx - 1, true); return 'moved-region'; }
  if (t === 'H') {
    if (s.phase === 'return') {
      s.phase = 'won';
      s.banner = 'HOME. THE MOUNTAIN LETS YOU GO — THIS TIME.';
    } else say(s, 'Home. But the quest is not done; the mountain still calls east.');
    return 'moved';
  }
  if (t === '?') say(s, s.world.clue);
  if (t === '*') {
    region(s).tiles[y][x] = '.';
    completeQuest(s, 'You lift the Sun Relic (*). It is warm. Everything behind you just changed.');
  }
  if (t === '%' && !has(s, 'charm')) hurt(s, 1, 'thorns');
  if (t === '~' && !has(s, 'rope')) hurt(s, 1, 'icy river (a rope would have spared you)');
  pickup(s);
  return 'moved';
}

function tryMove(s, dx, dy, dash) {
  const p = s.player;
  const steps = dash && p.stamina > 0 ? 2 : 1;
  if (dash && p.stamina <= 0) { say(s, 'No stamina to dash. Brace (.) to breathe.'); return false; }
  if (dash) p.stamina--;

  // Spear reach: bump toward a beast two tiles away and strike over the gap.
  const near = enemyAt(s, p.x + dx, p.y + dy);
  const far = enemyAt(s, p.x + dx * 2, p.y + dy * 2);
  if (!near && far && has(s, 'spear')) { strike(s, far, 2, 'spear-thrust'); return true; }
  if (near) { strike(s, near, 2); return true; }

  let moved = false;
  for (let i = 0; i < steps; i++) {
    const nx = p.x + dx, ny = p.y + dy;
    if (enemyAt(s, nx, ny)) { strike(s, enemyAt(s, nx, ny), 2); moved = true; break; }
    if (!passable(s, nx, ny)) { if (!moved) say(s, 'Rock and pine say no.'); break; }
    const before = s.regionIdx;
    stepOnto(s, nx, ny);
    moved = true;
    if (s.regionIdx !== before || s.phase === 'won' || s.phase === 'dead') break;
    // Ice slides you onward unless crampons bite.
    while (tileAt(s, p.x, p.y) === '=' && !has(s, 'crampons')) {
      const sx = p.x + dx, sy = p.y + dy;
      if (enemyAt(s, sx, sy) || !passable(s, sx, sy)) { say(s, 'Ice! You slide and slam to a stop.'); break; }
      say(s, 'Ice! You slide…');
      const b2 = s.regionIdx;
      stepOnto(s, sx, sy);
      if (s.regionIdx !== b2) break;
    }
  }
  return moved;
}

// Breadth-first step toward (or away from) the player, around rock and
// pine — greedy beasts used to wedge themselves on corners forever.
// Wolves prefer a flanking tile: one that leaves a packmate on the other
// side of you, which is exactly where their pack bite gets meaner.
function stalkStep(s, e, fleeing) {
  const p = s.player;
  const start = key(e.x, e.y);
  const prev = new Map([[start, null]]);
  const queue = [[e.x, e.y]];
  let goal = null;
  while (queue.length) {
    const [x, y] = queue.shift();
    const d = Math.abs(x - p.x) + Math.abs(y - p.y);
    if (!fleeing && d === 1 && !(x === e.x && y === e.y)) { goal = [x, y]; break; }
    if (fleeing && d >= 6 && !(x === e.x && y === e.y)) { goal = [x, y]; break; }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || !passable(s, nx, ny, true)) continue;
      if (enemyAt(s, nx, ny) && !(nx === e.x && ny === e.y)) continue;
      if (nx === p.x && ny === p.y) continue;
      prev.set(k, [x, y]);
      queue.push([nx, ny]);
    }
  }
  if (!goal) return null;
  let cur = goal;
  while (prev.get(key(cur[0], cur[1])) &&
         !(prev.get(key(cur[0], cur[1]))[0] === e.x && prev.get(key(cur[0], cur[1]))[1] === e.y))
    cur = prev.get(key(cur[0], cur[1]));
  // Flank: if a wolf can end beside you opposite a packmate, it does.
  if (e.type === 'wolf' && !fleeing) {
    const mates = region(s).enemies.filter((m) => m !== e && m.hp > 0 &&
      Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1);
    if (mates.length) {
      const want = [2 * p.x - mates[0].x, 2 * p.y - mates[0].y];
      if (Math.abs(want[0] - e.x) + Math.abs(want[1] - e.y) === 1 &&
          passable(s, want[0], want[1], true) && !enemyAt(s, want[0], want[1]))
        return want;
    }
  }
  return cur;
}

function enemyTurn(s) {
  const p = s.player;
  for (const e of region(s).enemies) {
    if (s.phase === 'dead' || s.phase === 'won') return;
    if (e.hp <= 0 || !e.intent) continue;
    if (e.intent.kind === 'sleep') continue;
    if (e.stunned > 0) { e.stunned--; say(s, `The ${e.name} shakes off the stun.`); continue; }
    if ((e.cooldown ?? 0) > 0) e.cooldown--;
    const it = e.intent;
    if (it.kind === 'lunge' || it.kind === 'charge') {
      const [sx, sy] = it.dir;
      let hit = false, crashed = false;
      for (let i = 0; i < 5; i++) {
        const nx = e.x + sx, ny = e.y + sy;
        if (nx === p.x && ny === p.y) { hit = true; break; }
        if (!passable(s, nx, ny, true) || enemyAt(s, nx, ny)) { crashed = !passable(s, nx, ny, true); break; }
        e.x = nx; e.y = ny;
      }
      e.cooldown = e.rest ?? 1;
      if (hit) hurt(s, e.dmg, `${e.name}'s ${it.kind}`);
      else if (it.kind === 'charge' && crashed) {
        // The goat cannot stop: bait the red line so rock ends it, and
        // the mountain does your fighting for a turn.
        e.stunned = 2;
        say(s, `CRASH! The goat charges into rock and stuns itself. Strike now!`);
      } else say(s, `The ${e.name} ${it.kind}s past where you stood. It needs a breath — your window.`);
    } else if (it.kind === 'bite') {
      if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) === 1) {
        // Pack bite: a second wolf beside you makes the first one braver.
        const pack = e.type === 'wolf' && region(s).enemies.some((m) => m !== e && m.hp > 0 &&
          m.type === 'wolf' && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1);
        if (pack) say(s, 'The pack closes in — flanked wolves bite harder!');
        hurt(s, e.dmg + (pack ? 1 : 0), `${e.name}'s bite`);
      }
    } else if (it.kind === 'drain') {
      e.cooldown = e.rest ?? 2;
      if (Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 3) {
        p.stamina = Math.max(0, p.stamina - 1);
        say(s, `The Shade drains your stamina (${p.stamina} left)${has(s, 'charm') ? ' — the charm halves its bite' : ''}.`);
        hurt(s, has(s, 'charm') ? 1 : e.dmg, "Shade's cold touch");
      }
    } else if (it.kind === 'steal') {
      if (p.stones > 0) { p.stones--; e.loot = 'stones'; say(s, `The crow steals a stone! (${p.stones} left) Chase it down to win it back.`); }
      else if (p.potions > 0) { p.potions--; e.loot = 'potion'; say(s, 'The crow steals a potion! Kill it and the potion drops.'); }
      else hurt(s, 1, "crow's beak");
      const step = stalkStep(s, e, true);
      if (step) [e.x, e.y] = step;
    } else { // stalk / recover: pathfind around rock; a laden crow flees
      const fleeing = e.type === 'crow' && (e.loot || p.stones + p.potions === 0);
      if (fleeing || Math.abs(e.x - p.x) + Math.abs(e.y - p.y) > 1) {
        const step = stalkStep(s, e, fleeing);
        if (step) [e.x, e.y] = step;
      }
    }
  }
}

// The heart of the game, spelled out for the player every turn.
export function describeChoices(s) {
  const p = s.player;
  const danger = dangerTiles(s);
  const threatened = danger.has(key(p.x, p.y));
  const foes = region(s).enemies.filter((e) => e.hp > 0 && e.intent);
  const lines = foes.slice(0, 3).map((e) => `⚠ ${e.intent.text} (${e.hp} HP)`);
  if (threatened) {
    lines.push('You stand on RED. Real choices:');
    lines.push('• Move off the line — safe, but lose ground');
    lines.push(`• Brace (.) — take ${has(s, 'shield') ? 'NO' : 'half'} damage, then counter`);
    if (p.stones > 0) lines.push('• Throw a stone (T) — stun it, keep your ground');
    if (has(s, 'lantern')) lines.push('• Lantern flare (F) — blind everything beside you');
    if (p.stamina > 0) lines.push('• Shift+move — dash through to strike first');
  } else if (foes.some((e) => e.intent.kind === 'recover')) {
    lines.push('A beast is recovering from its special move — strike, heal, or slip past NOW.');
    if (p.hp <= 6 && p.jerky > 0) lines.push('• Eat jerky (E, +3 HP) while it catches its breath');
    if (p.hp <= 6 && p.potions > 0) lines.push('• Drink a potion (Q, +6 HP) in the window');
  } else if (foes.length && foes.every((e) => e.intent.kind === 'sleep')) {
    lines.push('Nothing has noticed you. Scout the gear and the exits, then choose your ground.');
  } else if (foes.length) {
    lines.push('No red under you. Press the attack, bait a lunge, or slip past — gear decides.');
  } else {
    lines.push('Quiet here. Gear before danger: check the quest panel, then walk on.');
  }
  return lines;
}

export function act(s, action) {
  if (s.phase === 'won' || s.phase === 'dead') return;
  const p = s.player;
  p.braced = false;
  let spent = true;

  if (action.type === 'move') spent = tryMove(s, action.dx, action.dy, action.dash);
  else if (action.type === 'brace') {
    p.braced = true;
    p.stamina = Math.min(3, p.stamina + 1);
    say(s, `You brace${has(s, 'shield') ? ' behind your shield' : ''} and breathe. Stamina ${p.stamina}/3.`);
  } else if (action.type === 'stone') {
    const foes = region(s).enemies.filter((e) => e.hp > 0 &&
      Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 4)
      .sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
    if (p.stones <= 0) { say(s, 'No stones left.'); spent = false; }
    else if (!foes.length) { say(s, 'No beast within stone range (4).'); spent = false; }
    else { p.stones--; foes[0].stunned = 2; strike(s, foes[0], 1, 'stone-stun'); }
  } else if (action.type === 'potion') {
    if (p.potions <= 0) { say(s, 'No potions left.'); spent = false; }
    else if (p.hp >= p.maxHp) { say(s, 'Already whole; save it.'); spent = false; }
    else { p.potions--; p.hp = Math.min(p.maxHp, p.hp + 6); say(s, `Warmth spreads. HP ${p.hp}/${p.maxHp}.`); }
  } else if (action.type === 'jerky') {
    if (p.jerky <= 0) { say(s, 'No jerky left. It turns up off the safe line (;).'); spent = false; }
    else if (p.hp >= p.maxHp) { say(s, 'Already whole; save it.'); spent = false; }
    else { p.jerky--; p.hp = Math.min(p.maxHp, p.hp + 3); say(s, `Salt and smoke. HP ${p.hp}/${p.maxHp}.`); }
  } else if (action.type === 'flare') {
    if (!has(s, 'lantern')) { say(s, 'No lantern to flare. It waits in Region 2.'); spent = false; }
    else {
      let blinded = 0;
      for (const e of region(s).enemies)
        if (e.hp > 0 && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 2) { e.stunned = 2; blinded++; }
      say(s, blinded ? `Flare! ${blinded} beast(s) blinded for a turn.` : 'Flare! Nothing close enough to blind.');
    }
  }
  if (!spent || s.phase === 'won' || s.phase === 'dead') { planIntents(s); return; }

  s.turn++;
  // The curse altar: three turns standing on it, iron or blood.
  if (tileAt(s, p.x, p.y) === '&' && s.phase === 'out') {
    s.curseTurns++;
    if (has(s, 'charm')) say(s, `The charm hums. Curse unravels ${s.curseTurns}/3.`);
    else { say(s, `The curse bites as you channel ${s.curseTurns}/3.`); hurt(s, 1, 'curse'); }
    if (s.curseTurns >= 3 && s.phase === 'out')
      completeQuest(s, 'The curse snaps like a frozen rope. Now walk it back — the pass has changed.');
  }
  enemyTurn(s);
  // Wind shelf gusts every third turn; rope or a brace anchors you.
  if (region(s).hazard === 'wind' && s.turn % 3 === 0 && s.phase !== 'dead') {
    if (has(s, 'rope')) say(s, 'Wind howls; your rope holds you fast.');
    else if (p.braced) say(s, 'Wind howls past your braced stance.');
    else {
      const dx = s.rng.pick([-1, 1]);
      if (passable(s, p.x + dx, p.y) && !enemyAt(s, p.x + dx, p.y)) {
        say(s, `A gust shoves you ${dx > 0 ? 'east' : 'west'}! (A rope would anchor you.)`);
        stepOnto(s, p.x + dx, p.y);
      }
    }
  }
  if (s.turn % 6 === 0) p.stamina = Math.min(3, p.stamina + 1);
  planIntents(s);
}
