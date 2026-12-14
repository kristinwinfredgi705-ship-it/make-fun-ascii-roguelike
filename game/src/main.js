// main.js — boot, seed from the URL, and staged screenshot scenes.
// ?seed=wolf-song-42 plays that exact mountain. ?shot=cover|encounter|
// return|end arranges a real mid-run state through the game's own rules
// so screenshots show the game itself, never a mock-up.

import { newGame, act, planIntents, say, region } from './state.js';
import { mutateForReturn } from './world.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { makeRng, seedWord } from './random.js';

const params = new URLSearchParams(location.search);
let seed = params.get('seed') || 'ash-call-7';
let state = newGame(seed);

function clearAround(s, cx, cy, rad = 2) {
  const r = region(s);
  for (let y = cy - rad; y <= cy + rad; y++)
    for (let x = cx - rad; x <= cx + rad; x++)
      if (x > 0 && y > 0 && x < 29 && y < 14 && !['>', '<', 'H'].includes(r.tiles[y][x]))
        r.tiles[y][x] = '.';
}

function place(s, regionIdx, px, py, gear, foes) {
  s.regionIdx = regionIdx;
  s.visited = new Set(Array.from({ length: regionIdx + 1 }, (_, i) => i));
  s.player.x = px; s.player.y = py;
  for (const g of gear) s.player.gear.add(g);
  clearAround(s, px, py, 3);
  const r = region(s);
  r.items = r.items.filter((it) => !gear.includes(it.kind));
  r.enemies = foes.map(([type, x, y, hp]) => {
    clearAround(s, x, y, 1);
    return { type, glyph: { wolf: 'w', goat: 'g', shade: 's', crow: 'c', beast: 'B' }[type],
      name: { wolf: 'Wolf', goat: 'Crag Goat', shade: 'Pass Shade', crow: 'Thief Crow', beast: 'THE BEAST' }[type],
      kind: { wolf: 'lunge', goat: 'charge', shade: 'drain', crow: 'steal', beast: 'lunge' }[type],
      x, y, hp, maxHp: hp, dmg: type === 'beast' ? 4 : 3, stunned: 0, intent: null, home: { x, y } };
  });
  planIntents(s);
}

function stageShot(name) {
  const s = state;
  if (name === 'cover') {
    place(s, 1, 10, 7, ['lantern'], [['wolf', 15, 7, 4], ['crow', 18, 4, 2]]);
    s.turn = 18; s.player.stones = 4; s.player.potions = 2;
    s.banner = 'REGION 2/9 — PINE HOLLOW: the clue was true, and the wolf means it.';
    s.log = [];
    say(s, 'You found the Storm Lantern (L). The dark ahead is open now.');
    say(s, s.world.clue);
    planIntents(s);
  } else if (name === 'encounter') {
    place(s, 5, 14, 7, ['lantern', 'crampons', 'rope', 'spear'],
      [['wolf', 10, 7, 4], ['goat', 14, 3, 5], ['shade', 19, 9, 3]]);
    s.turn = 64; s.player.hp = 9; s.player.stones = 2; s.player.potions = 1;
    s.banner = 'AN ORDINARY ENCOUNTER — two red lines cross on you. Move, brace, stun, flare, or dash?';
    s.log = [];
    say(s, 'Thorns (%): your Iron Charm is still ahead — every step here is a price.');
    say(s, 'Your Ash Spear strikes two tiles: dash east and thrust, or hold and stun the wolf.');
    planIntents(s);
  } else if (name === 'return') {
    s.phase = 'return';
    mutateForReturn(s.world);
    place(s, 3, 12, 7, ['lantern', 'crampons', 'rope', 'charm', 'shield'],
      [['wolf', 17, 7, 4], ['goat', 8, 10, 5]]);
    s.turn = 121; s.player.hp = 8; s.kills = 6;
    s.banner = 'THE PASS HAS CHANGED: avalanches (A), broken bridges, fresh beasts — walk WEST home.';
    s.bannerWarn = true;
    s.log = [];
    say(s, 'Quest done. But Region 4 is not the Region 4 you crossed: snow has fallen across the trail.');
    say(s, 'Your rope anchors you in the wind; your shield makes bracing free. Gear is the way back.');
    planIntents(s);
  } else if (name === 'end') {
    place(s, 0, 3, 7, ['lantern', 'crampons', 'rope', 'charm', 'spear'], []);
    s.phase = 'won'; s.turn = 148; s.kills = 9; s.player.hp = 6;
    s.banner = 'HOME. THE MOUNTAIN LETS YOU GO — THIS TIME.';
    s.log = [];
    say(s, 'You walk out of the pass carrying what the seed asked for.');
    planIntents(s);
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot);
render(state);

bindInput(
  (action) => { act(state, action); render(state); },
  () => { state = newGame(seed); render(state); },
  () => {
    seed = seedWord(makeRng('new:' + Date.now()));
    state = newGame(seed);
    history.replaceState(null, '', '?seed=' + encodeURIComponent(seed));
    render(state);
  },
);
