// input.js — keyboard turns only. Arrows, WASD and vi-keys all walk;
// Shift dashes. Every key is one turn, then the beasts keep their promises.

const MOVES = {
  arrowup: [0, -1], w: [0, -1], k: [0, -1],
  arrowdown: [0, 1], s: [0, 1], j: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], h: [-1, 0],
  arrowright: [1, 0], d: [1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: null, // n is new-seed, handled below
};

export function bindInput(onAction, onRestart, onNewSeed) {
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (k === 'r') { onRestart(); return; }
    if (k === 'n') { onNewSeed(); return; }
    if (k === '.' || k === ' ') { ev.preventDefault(); onAction({ type: 'brace' }); return; }
    if (k === 't') { onAction({ type: 'stone' }); return; }
    if (k === 'q') { onAction({ type: 'potion' }); return; }
    if (k === 'e') { onAction({ type: 'jerky' }); return; }
    if (k === 'f') { onAction({ type: 'flare' }); return; }
    const move = MOVES[k];
    if (move) {
      ev.preventDefault();
      onAction({ type: 'move', dx: move[0], dy: move[1], dash: ev.shiftKey });
    }
  });
}
