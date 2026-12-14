// world.js — builds the seeded pass: nine connected regions, one quest,
// a true clue, and gear placed before the danger it opens.

import { W, H, REGIONS, ENEMIES, CLUE_LINES } from './data.js';
import { makeRng } from './random.js';

export const BLOCKED = new Set(['#', 'T', '^', '~', 'A']);
export const key = (x, y) => x + ',' + y;

function blankTiles() {
  const t = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) row.push(x === 0 || x === W - 1 || y === 0 || y === H - 1 ? '#' : '.');
    t.push(row);
  }
  return t;
}

// Carve a wandering guaranteed path west -> east; scatter the rest around it.
function carveRegion(rng, idx) {
  const tiles = blankTiles();
  const midY = Math.floor(H / 2);
  const path = new Set();
  let y = midY;
  for (let x = 1; x < W - 1; x++) {
    path.add(key(x, y));
    if (rng.chance(0.42)) y = Math.max(2, Math.min(H - 3, y + rng.pick([-1, 1])));
    path.add(key(x, y));
  }
  const hazard = REGIONS[idx].hazard;
  for (let yy = 1; yy < H - 1; yy++) {
    for (let xx = 1; xx < W - 1; xx++) {
      const onPath = path.has(key(xx, yy));
      const r = rng.next();
      if (!onPath && r < 0.13) tiles[yy][xx] = rng.pick(['#', 'T', 'T', '^']);
      else if (hazard === 'ice' && r < 0.40) tiles[yy][xx] = '=';
      else if (hazard === 'thorn' && r < 0.34) tiles[yy][xx] = '%';
      else if (r < 0.30) tiles[yy][xx] = ',';
      else tiles[yy][xx] = '.';
    }
  }
  // A river with one bridge in the ford and the bowl: rope matters on the way back.
  if (idx === 2 || idx === 6) {
    const rx = rng.int(12, 18);
    let bridgeY = midY;
    for (let yy = 1; yy < H - 1; yy++) if (path.has(key(rx, yy))) bridgeY = yy;
    for (let yy = 1; yy < H - 1; yy++) tiles[yy][rx] = yy === bridgeY ? '+' : '~';
    tiles[bridgeY][rx - 1] = '.'; tiles[bridgeY][rx + 1] = '.';
  }
  tiles[midY][0] = idx === 0 ? 'H' : '<';
  tiles[midY][W - 1] = idx === 8 ? '#' : '>';
  tiles[midY][1] = '.'; tiles[midY][W - 2] = '.';
  return { tiles, midY, path };
}

function freeSpot(rng, region, taken, minX = 3) {
  for (let tries = 0; tries < 300; tries++) {
    const x = rng.int(minX, W - 3), y = rng.int(1, H - 2);
    const t = region.tiles[y][x];
    if (BLOCKED.has(t) || t === '>' || t === '<' || taken.has(key(x, y))) continue;
    taken.add(key(x, y));
    return { x, y };
  }
  return { x: 4, y: region.midY };
}

// Depth scaling: the pass hardens as you climb. From Region 5 beasts carry
// +1 HP, from Region 7 another +1 and +1 damage — the same wolf is a
// different question near the summit than in Pine Hollow. The Beast and
// the return-journey hunters keep their own numbers (see mutateForReturn).
function makeEnemy(rng, type, x, y, regionIdx = 0, hardened = false) {
  const base = ENEMIES[type];
  const deep = type === 'beast' ? 0 : (regionIdx >= 6 ? 2 : regionIdx >= 4 ? 1 : 0);
  const hp = base.hp + deep + (hardened ? 1 : 0);
  return { type, glyph: base.glyph, name: base.name, kind: base.kind,
    x, y, hp, maxHp: hp, dmg: base.dmg + (regionIdx >= 6 && type !== 'beast' ? 1 : 0),
    aggro: base.aggro, rest: base.rest, cooldown: 0, stunned: 0, intent: null,
    loot: null, home: { x, y } };
}

export function generateWorld(seed) {
  const rng = makeRng('mountain:' + seed);
  const questKind = rng.pick(['relic', 'curse', 'beast']);
  const target = rng.int(6, 8); // regions 7..9 (0-based)
  const regions = [];

  for (let i = 0; i < 9; i++) {
    const { tiles, midY } = carveRegion(rng, i);
    regions.push({ idx: i, name: REGIONS[i].name, hazard: REGIONS[i].hazard,
      blurb: REGIONS[i].blurb, tiles, midY, items: [], enemies: [], changed: false });
  }

  const taken = regions.map(() => new Set());
  const putItem = (ri, kind, minX) => {
    const p = freeSpot(rng, regions[ri], taken[ri], minX);
    regions[ri].items.push({ kind, x: p.x, y: p.y });
    return p;
  };

  // Gear always sits before the danger it opens — the clue says so, truly.
  putItem(1, 'lantern', 4);
  putItem(1, 'crampons', 8);
  // The great choice: spear (reach) or shield (brace). Taking one buries the other.
  const spearAt = putItem(2, 'spear', 3);
  const shieldAt = { x: Math.min(W - 3, spearAt.x + 2), y: spearAt.y };
  regions[2].tiles[shieldAt.y][shieldAt.x] = '.';
  regions[2].items.push({ kind: 'shield', x: shieldAt.x, y: shieldAt.y });
  taken[2].add(key(shieldAt.x, shieldAt.y));
  putItem(2, 'rope', 14);
  putItem(4, 'charm', 3);
  for (let i = 0; i < 9; i++) {
    if (rng.chance(0.8)) putItem(i, 'potion');
    if (rng.chance(0.85)) putItem(i, 'stones');
    if (i > 3 && rng.chance(0.45)) putItem(i, 'potion');
    // A small heal and a stamina refill, usually off the safe line: worth
    // the detour when hurt, skippable when the red tiles say otherwise.
    if (i > 0 && rng.chance(0.7)) putItem(i, 'jerky');
    if (i > 1 && rng.chance(0.45)) putItem(i, 'ember');
  }

  // The clue cairn at the trailhead tells the truth, every seed.
  regions[0].tiles[regions[0].midY - 2][3] = '?';
  const gearHint = { relic: 'A lantern and crampons', curse: 'An iron charm (Region 5)',
    beast: 'A spear or a shield (Region 3)' }[questKind];
  const clue = CLUE_LINES[questKind](target + 1, gearHint);

  // Objective in the target region, far from its door.
  const obj = freeSpot(rng, regions[target], taken[target], W - 8);
  if (questKind === 'relic') regions[target].tiles[obj.y][obj.x] = '*';
  if (questKind === 'curse') regions[target].tiles[obj.y][obj.x] = '&';
  if (questKind === 'beast') regions[target].enemies.push(makeEnemy(rng, 'beast', obj.x, obj.y, target));

  // Ordinary encounters: mixed kinds so every fight asks a question.
  const pools = [
    [], ['wolf'], ['wolf', 'goat'], ['goat', 'crow'], ['shade', 'wolf'],
    ['wolf', 'goat', 'crow'], ['goat', 'shade'], ['wolf', 'shade', 'goat'],
    ['shade', 'wolf'],
  ];
  for (let i = 1; i < 9; i++) {
    const count = i === target ? 3 : Math.min(4, 1 + Math.floor(i / 2) + (rng.chance(0.5) ? 1 : 0));
    for (let n = 0; n < count; n++) {
      const p = freeSpot(rng, regions[i], taken[i], 9);
      regions[i].enemies.push(makeEnemy(rng, rng.pick(pools[i]), p.x, p.y, i));
    }
  }

  return { seed, questKind, target, clue, regions, objective: obj };
}

// The pass changes behind you: avalanche, broken bridges, fresh teeth.
// Connectivity west<->east is re-checked after every fallen rock.
export function mutateForReturn(world) {
  const rng = makeRng('return:' + world.seed);
  for (const region of world.regions) {
    region.changed = true;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++)
        if (region.tiles[y][x] === '+') region.tiles[y][x] = '~'; // bridge gone: rope or swim-risk
    let dropped = 0;
    for (let tries = 0; tries < 90 && dropped < 7; tries++) {
      const x = rng.int(3, W - 4), y = rng.int(1, H - 2);
      const t = region.tiles[y][x];
      if (t !== '.' && t !== ',') continue;
      region.tiles[y][x] = 'A';
      if (!connected(region)) region.tiles[y][x] = t;
      else dropped++;
    }
    // New hunters on the way home, even in "safe" early regions.
    if (region.idx > 0 && region.enemies.length < 4) {
      const taken = new Set(region.enemies.map((e) => key(e.x, e.y)));
      const p = freeSpot(rng, region, taken, 6);
      region.enemies.push(makeEnemy(rng, rng.pick(['wolf', 'goat', 'shade']), p.x, p.y, region.idx, true));
    }
  }
}

export function connected(region) {
  const seen = new Set([key(1, region.midY)]);
  const queue = [[1, region.midY]];
  while (queue.length) {
    const [x, y] = queue.pop();
    if (x === W - 2) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen.has(key(nx, ny))) continue;
      const t = region.tiles[ny][nx];
      if (BLOCKED.has(t) && t !== '~') continue; // river crossable at a cost, never a hard wall
      seen.add(key(nx, ny));
      queue.push([nx, ny]);
    }
  }
  return false;
}
