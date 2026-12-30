import { Game } from './engine.js';
import { chooseMove, hint, review, explain } from './ai.js';

// Dựng lại ván từ danh sách nước đi để giữ lịch sử lặp thế cờ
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
