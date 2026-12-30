// Flat board, used when the device cannot run the 3D one.
import { nameOf, colorOf } from '../engine/game.js';
import { NAME, glyph } from '../engine/pieces.js';

export function createBoard2D(host, onSquare) {
  const grid = document.createElement('div');
  grid.className = 'flat';
  const cells = Array.from({ length: 64 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => onSquare(i));
    grid.append(b);
    return b;
  });
  host.append(grid);
  let flipped = false;
  return {
    set(board) {
      cells.forEach((c, i) => {
        const p = board[i];
        c.textContent = p ? glyph(p.toLowerCase()) : '';
        c.setAttribute(
          'aria-label',
          nameOf(i) +
            (p ? ` ${NAME[p.toLowerCase()]} ${colorOf(p) === 'w' ? 'trắng' : 'đen'}` : ''),
        );
        c.dataset.c = colorOf(p) || '';
      });
    },
    mark({
      selected = -1,
      targets = [],
      last = [],
      check = -1,
      stars = [],
      hint = [],
      danger = [],
    } = {}) {
      cells.forEach((c, i) => {
        c.className = [
          ((i & 7) + (i >> 3)) % 2 ? 'dk' : 'lt',
          last.includes(i) && 'last',
          i === selected && 'sel',
          i === check && 'chk',
          targets.includes(i) && 'to',
          stars.includes(i) && 'star',
          danger.includes(i) && 'danger',
          hint.includes(i) && 'hint',
        ]
          .filter(Boolean)
          .join(' ');
      });
    },
    flip(f) {
      flipped = f;
      cells.forEach((c, i) => (c.style.order = flipped ? 63 - i : i));
    },
    setTop() {},
    reset() {},
  };
}
