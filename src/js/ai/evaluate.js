// Static evaluation: material plus simple piece placement bonuses.
import { colorOf } from '../engine/game.js';
import { VALUE } from '../engine/pieces.js';

const CENTER = (i) => 3.5 - Math.max(Math.abs((i & 7) - 3.5), Math.abs((i >> 3) - 3.5));

function placement(t, i, c, endgame) {
  const rank = c === 'w' ? 7 - (i >> 3) : i >> 3,
    mid = CENTER(i);
  if (t === 'p') return rank * rank * 3 + ((i & 7) === 3 || (i & 7) === 4 ? rank * 6 : 0);
  if (t === 'n') return mid * 16 - 24;
  if (t === 'b') return mid * 9 - (rank === 0 ? 14 : 0);
  if (t === 'r') return rank === 6 ? 24 : 0;
  if (t === 'q') return mid * 3;
  return endgame
    ? mid * 20
    : -mid * 14 - rank * 12 + (rank === 0 && ((i & 7) === 6 || (i & 7) === 2) ? 36 : 0);
}

export function evaluate(g) {
  let score = 0,
    heavy = 0;
  for (const p of g.board)
    if (p && 'qrbn'.includes(p.toLowerCase())) heavy += VALUE[p.toLowerCase()];
  for (let i = 0; i < 64; i++) {
    const p = g.board[i];
    if (!p) continue;
    const t = p.toLowerCase(),
      c = colorOf(p),
      v = VALUE[t] + placement(t, i, c, heavy < 2600);
    score += c === g.turn ? v : -v;
  }
  return score;
}
