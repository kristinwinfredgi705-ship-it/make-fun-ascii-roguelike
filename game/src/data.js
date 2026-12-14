// data.js — the mountain's cast: regions, gear, beasts and quests.
// Plain tables only; world.js places them, state.js makes them act.

export const W = 30;
export const H = 15;

export const REGIONS = [
  { name: 'Trailhead',        hazard: 'none',  blurb: 'A cairn, a clue, and the last warm ground.' },
  { name: 'Pine Hollow',      hazard: 'none',  blurb: 'Pines crowd the trail. Something glints here.' },
  { name: 'The Frozen Ford',  hazard: 'ice',   blurb: 'Ice! You slide until rock stops you — crampons bite.' },
  { name: 'Wind Shelf',       hazard: 'wind',  blurb: 'Gusting wind shoves you — a rope anchors you.' },
  { name: 'The Lantern Dark', hazard: 'dark',  blurb: 'A lightless cut in the rock. A lantern opens it.' },
  { name: 'Thorn Switchbacks',hazard: 'thorn', blurb: 'Thorns tear at you — an iron charm turns them.' },
  { name: 'Avalanche Bowl',   hazard: 'wind',  blurb: 'Old snow mutters above the bowl.' },
  { name: 'The Howling Stair',hazard: 'ice',   blurb: 'Steps of black ice, and eyes between them.' },
  { name: 'The Summit',       hazard: 'dark',  blurb: 'The top of the world, and what you came for.' },
];

export const GEAR = {
  lantern:  { glyph: 'L', name: 'Storm Lantern', opens: 'dark',
    text: 'Storm Lantern: lights the dark, and F flares to blind beasts.' },
  crampons: { glyph: 'Y', name: 'Crampons', opens: 'ice',
    text: 'Crampons: ice no longer slides you; you may strike while standing on it.' },
  rope:     { glyph: 'R', name: 'Climbing Rope', opens: 'wind',
    text: 'Climbing Rope: wind cannot shove you, and broken bridges still bear you.' },
  charm:    { glyph: 'O', name: 'Iron Charm', opens: 'thorn',
    text: 'Iron Charm: thorns and curses break on iron, not on you.' },
  spear:    { glyph: '/', name: 'Ash Spear', opens: 'reach',
    text: 'Ash Spear: strike beasts two tiles away (bump toward them) — but no shield.' },
  shield:   { glyph: ']', name: 'Round Shield', opens: 'brace',
    text: 'Round Shield: bracing takes no damage and your counter hits harder.' },
};

// aggro: how far it notices you (beyond that it sleeps — no whole-map swarm).
// rest: turns it must recover after its special move, so baiting a lunge
// buys a real window instead of facing the same red line every turn.
export const ENEMIES = {
  wolf:  { glyph: 'w', name: 'Wolf', hp: 4, dmg: 3, kind: 'lunge', aggro: 9, rest: 1,
    tell: 'will LUNGE along the red line; wolves flank and hit harder in a pack' },
  goat:  { glyph: 'g', name: 'Crag Goat', hp: 5, dmg: 3, kind: 'charge', aggro: 8, rest: 2,
    tell: 'will CHARGE in a straight line — bait it into rock and it stuns itself' },
  shade: { glyph: 's', name: 'Pass Shade', hp: 3, dmg: 2, kind: 'drain', aggro: 7, rest: 2,
    tell: 'will DRAIN your stamina, then strike; rock between you breaks the drain' },
  crow:  { glyph: 'c', name: 'Thief Crow', hp: 2, dmg: 1, kind: 'steal', aggro: 8, rest: 0,
    tell: 'will STEAL a stone or potion and flee — kill it to get the loot back' },
  beast: { glyph: 'B', name: 'THE BEAST', hp: 14, dmg: 4, kind: 'lunge', aggro: 12, rest: 1,
    tell: 'will LUNGE — its whole weight behind it' },
};

// Small pickups that make detours a decision, not just decoration.
export const PICKUPS = {
  potion: { glyph: '!', name: 'potion' },
  stones: { glyph: 'o', name: 'throwing stones' },
  jerky:  { glyph: ';', name: 'trail jerky' },   // carried; E eats it for +3 HP
  ember:  { glyph: '\'', name: 'warm ember' },  // used on pickup: stamina refilled
};

export const QUESTS = {
  relic: {
    title: 'RECOVER THE RELIC',
    goal: 'Take the Sun Relic (*) and carry it home to Region 1.',
    verb: 'recover',
  },
  curse: {
    title: 'BREAK THE CURSE',
    goal: 'Stand on the curse altar (&) for 3 turns to break it, then go home.',
    verb: 'break',
  },
  beast: {
    title: 'DRIVE OUT THE BEAST',
    goal: 'Defeat THE BEAST (B), then walk home to Region 1.',
    verb: 'drive out',
  },
};

export const CLUE_LINES = {
  relic: (r, gear) => `True clue: the Sun Relic hums in Region ${r}. ${gear} will get you past its guard.`,
  curse: (r, gear) => `True clue: the curse knots itself in Region ${r}. ${gear} keeps its teeth off you.`,
  beast: (r, gear) => `True clue: the Beast dens in Region ${r}. ${gear} turns its charge.`,
};

export const CONTROLS =
  '<kbd>←↑↓→</kbd>/<kbd>WASD</kbd>/<kbd>HJKL</kbd> move &amp; bump-attack &nbsp; ' +
  '<kbd>.</kbd> brace (halve the next hit, counter) &nbsp; <kbd>T</kbd> throw stone (stun) &nbsp; ' +
  '<kbd>Q</kbd> drink potion &nbsp; <kbd>E</kbd> eat jerky (+3 HP) &nbsp; <kbd>F</kbd> lantern flare &nbsp; <kbd>Shift</kbd>+move dash (stamina) &nbsp; ' +
  '<kbd>R</kbd> restart seed &nbsp; <kbd>N</kbd> new seed<br>' +
  '<span class="dim">Legend: @ you · # rock · T pine · = ice · ~ river · % thorn · ! potion · o stones · ; jerky · \' ember · &gt; onward · &lt; back · ' +
  'red tiles are where a beast will strike next turn. &nbsp;|&nbsp; ' +
  'Art &amp; code: original ASCII drawn in text for this game — no external art pack used, nothing to credit but the mountain.</span>';
