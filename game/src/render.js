// render.js — ASCII on the left, the whole decision on the right.
// Seed, region, quest, clue, gear and every beast's intent stay on screen,
// so the map reads at a glance and the choice is never hidden.

import { W, H, GEAR, QUESTS, CONTROLS, PICKUPS } from './data.js';
import { region, dangerTiles, describeChoices, has } from './state.js';
import { key } from './world.js';

const TILE_CLASS = {
  '#': 'c-wall', '^': 'c-rock', 'T': 'c-tree', '=': 'c-ice', '~': 'c-river',
  '%': 'c-thorn', ',': 'c-snow', '.': 'c-snow', '>': 'c-exit', '<': 'c-exit',
  'H': 'c-exit', '?': 'c-clue', '*': 'c-quest', '&': 'c-quest', '+': 'c-item',
  'A': 'c-rock',
};
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function mapHtml(s) {
  const r = region(s), p = s.player;
  const danger = dangerTiles(s);
  const dark = r.hazard === 'dark' && !has(s, 'lantern');
  const sight = dark ? 3 : 99;
  const items = new Map(r.items.map((it) => [key(it.x, it.y), it]));
  const foes = new Map(r.enemies.filter((e) => e.hp > 0).map((e) => [key(e.x, e.y), e]));
  const rows = [];
  for (let y = 0; y < H; y++) {
    let row = '';
    for (let x = 0; x < W; x++) {
      const dist = Math.max(Math.abs(x - p.x), Math.abs(y - p.y));
      if (dist > sight) { row += '<span class="c-dark"> </span>'; continue; }
      let glyph, cls;
      if (x === p.x && y === p.y) { glyph = '@'; cls = 'c-player'; }
      else if (foes.has(key(x, y))) {
        const e = foes.get(key(x, y));
        glyph = e.glyph; cls = e.type === 'beast' ? 'c-boss' : 'c-enemy';
      } else if (items.has(key(x, y))) {
        const it = items.get(key(x, y));
        glyph = PICKUPS[it.kind] ? PICKUPS[it.kind].glyph : GEAR[it.kind].glyph;
        cls = 'c-item';
      } else {
        glyph = r.tiles[y][x];
        cls = TILE_CLASS[glyph] || 'c-snow';
      }
      if (danger.has(key(x, y)) && !(x === p.x && y === p.y)) cls += ' c-danger';
      if (danger.has(key(x, y)) && x === p.x && y === p.y) cls += ' c-danger';
      row += `<span class="${cls}">${esc(glyph)}</span>`;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

function regionsStrip(s) {
  return s.world.regions.map((r, i) => {
    const label = `${i + 1}`;
    if (i === s.regionIdx) return `<span class="here">[${label}]</span>`;
    if (s.visited.has(i)) return `<span class="done">${label}</span>`;
    return `<span class="dim">${label}</span>`;
  }).join('—');
}

export function render(s) {
  const r = region(s), p = s.player, q = QUESTS[s.world.questKind];
  document.getElementById('map').innerHTML = mapHtml(s);

  const banner = document.getElementById('banner');
  banner.textContent = s.banner;
  banner.className = s.bannerWarn ? 'warn' : '';

  document.getElementById('quest').innerHTML =
    `<h2>QUEST — ${q.title}</h2>` +
    `<p>${esc(s.phase === 'return' ? 'Quest done. Walk WEST home to H in Region 1 — the pass has changed.' : q.goal)}</p>` +
    `<p class="gear">${esc(s.world.clue)}</p>` +
    `<p class="dim">Seed <b>${esc(s.seed)}</b> · Turn ${s.turn} · ${s.phase === 'return' ? 'THE WAY BACK' : 'THE WAY OUT'}</p>`;

  const hearts = '♥'.repeat(Math.max(0, p.hp)) + '·'.repeat(Math.max(0, p.maxHp - p.hp));
  const gearList = [...p.gear].map((g) => `${GEAR[g].glyph} ${GEAR[g].name}`).join(' · ') || 'bare hands (gear waits east)';
  document.getElementById('status').innerHTML =
    `<h2>REGION ${s.regionIdx + 1}/9 — ${esc(r.name.toUpperCase())}${r.changed ? ' (CHANGED)' : ''}</h2>` +
    `<p id="regions">${regionsStrip(s)}</p>` +
    `<p class="hp">${hearts}</p>` +
    `<p>HP ${Math.max(0, p.hp)}/${p.maxHp} · Stamina ${'◆'.repeat(p.stamina)}${'◇'.repeat(3 - p.stamina)} · ` +
    `Stones ${p.stones} (T) · Potions ${p.potions} (Q) · Jerky ${p.jerky ?? 0} (E)</p>` +
    `<p class="gear">Gear: ${esc(gearList)}</p>` +
    `<p class="dim">${esc(r.blurb)}</p>`;

  document.getElementById('choice').innerHTML =
    `<h2>YOUR MOVE — THE TACTICAL CHOICE</h2><ul>` +
    describeChoices(s).map((l) => `<li>${esc(l)}</li>`).join('') + `</ul>`;

  document.getElementById('log').innerHTML =
    s.log.slice(0, 4).map((l) => `<p>${esc(l)}</p>`).join('');
  document.getElementById('controls').innerHTML = CONTROLS;

  const overlay = document.getElementById('overlay');
  if (s.phase === 'won' || s.phase === 'dead') {
    overlay.style.display = 'flex';
    document.getElementById('ov-title').textContent =
      s.phase === 'won' ? '★ YOU CAME HOME ★' : '† THE MOUNTAIN KEEPS YOU †';
    document.getElementById('ov-body').textContent =
      (s.phase === 'won'
        ? `Quest complete: ${q.title.toLowerCase()} in Region ${s.world.target + 1}, and the changed pass walked back.\n`
        : `The run ends in Region ${s.regionIdx + 1} (${r.name}). Death ends the run.\n`) +
      `Seed "${s.seed}" · ${s.turn} turns · ${s.kills} beasts felled · ` +
      `gear carried: ${[...p.gear].map((g) => GEAR[g].name).join(', ') || 'none'}.\n` +
      `Same seed, same mountain: share it and dare a friend.`;
  } else {
    overlay.style.display = 'none';
  }
}
