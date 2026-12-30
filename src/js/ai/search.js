// Negamax search with alpha-beta pruning, quiescence and iterative deepening.
import { evaluate } from './evaluate.js';
import { VALUE } from '../engine/pieces.js';

export const MATE = 100000;

const order = (ms) => ms.sort((a, b) => rankMove(b) - rankMove(a));
const rankMove = (m) =>
  (m.captured ? 10 * VALUE[m.captured.toLowerCase()] - VALUE[m.piece.toLowerCase()] : 0) +
  (m.promo === 'q' ? 9000 : 0);

class Timeout extends Error {}

function quiesce(g, alpha, beta, depth) {
  const stand = evaluate(g);
  if (stand >= beta || depth <= 0) return stand;
  if (stand > alpha) alpha = stand;
  for (const m of order(g.moves(true))) {
    g.make(m, true);
    const s = -quiesce(g, -beta, -alpha, depth - 1);
    g.undo();
    if (s >= beta) return s;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

function search(g, depth, alpha, beta, ply, deadline) {
  if (deadline && Date.now() > deadline) throw new Timeout();
  const ms = g.moves();
  if (!ms.length) return g.inCheck() ? -MATE + ply : 0;
  if (g.half >= 100 || g.insufficient()) return 0;
  if (depth <= 0) return quiesce(g, alpha, beta, 6);
  for (const m of order(ms)) {
    g.make(m, true);
    let s;
    try {
      s = -search(g, depth - 1, -beta, -alpha, ply + 1, deadline);
    } finally {
      g.undo();
    }
    if (s >= beta) return s;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

// Exact score for every root move, best first.
export function scoreMoves(g, depth, deadline) {
  const seen = new Set(g.history.map((h) => h.key));
  return order(g.moves())
    .map((m) => {
      g.make(m);
      let score;
      try {
        score = seen.has(g.key()) ? 0 : -search(g, depth - 1, -MATE - 1, MATE + 1, 1, deadline);
      } finally {
        g.undo();
      }
      return { move: m, score };
    })
    .sort((a, b) => b.score - a.score);
}

export function deepen(g, maxDepth, ms) {
  const deadline = Date.now() + ms;
  let best = scoreMoves(g, 1);
  for (let d = 2; d <= maxDepth; d++) {
    try {
      best = scoreMoves(g, d, deadline);
    } catch (e) {
      if (e instanceof Timeout) break;
      throw e;
    }
    if (Math.abs(best[0].score) > MATE - 100) break;
  }
  return best;
}

/**
 * Picks a move for the computer.
 * @param {import('../engine/game.js').Game} g
 * @param {1|2|3|4} level 1 is very easy, 4 is the strongest
 */
export function chooseMove(g, level) {
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  if (level === 1) {
    const ms = g.moves(),
      grabs = ms.filter((m) => m.captured);
    return grabs.length && Math.random() < 0.5 ? pick(grabs) : pick(ms);
  }
  if (level === 2) {
    const scored = scoreMoves(g, 1);
    scored.forEach((s) => (s.score += Math.random() * 140));
    return scored.sort((a, b) => b.score - a.score)[0].move;
  }
  const scored = level === 3 ? deepen(g, 2, 2500) : deepen(g, 5, 2500);
  return pick(scored.filter((s) => s.score >= scored[0].score - 8)).move;
}
