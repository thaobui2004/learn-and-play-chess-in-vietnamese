import { Game } from '../engine/game.js';
import { chooseMove } from './search.js';
import { hint, review, explain } from './coach.js';

// Rebuild a game from its move list, which also restores repetition history.
export function replay(moves, fen) {
  const g = new Game(fen);
  for (const m of moves) g.make(m);
  return g;
}

export function runTask({ task, moves, level, move }) {
  const g = replay(moves);
  if (task === 'move') {
    const m = chooseMove(g, level);
    return { move: m, text: explain(g, m) };
  }
  if (task === 'hint') return hint(g);
  return review(g, move);
}
