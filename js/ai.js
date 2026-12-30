// Máy chơi cờ và người hướng dẫn: tìm kiếm alpha-beta + giải thích bằng tiếng Việt.
import { nameOf, colorOf, other } from './engine.js';

export const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
export const NAME = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };
const MATE = 100000;
const CENTER = i => 3.5 - Math.max(Math.abs((i & 7) - 3.5), Math.abs((i >> 3) - 3.5));

function placement(t, i, c, endgame) {
  const rank = c === 'w' ? 7 - (i >> 3) : i >> 3, mid = CENTER(i);
  if (t === 'p') return rank * rank * 3 + ((i & 7) === 3 || (i & 7) === 4 ? rank * 6 : 0);
  if (t === 'n') return mid * 16 - 24;
  if (t === 'b') return mid * 9 - (rank === 0 ? 14 : 0);
  if (t === 'r') return rank === 6 ? 24 : 0;
  if (t === 'q') return mid * 3;
  return endgame ? mid * 20 : -mid * 14 - rank * 12 + (rank === 0 && ((i & 7) === 6 || (i & 7) === 2) ? 36 : 0);
}

export function evaluate(g) {
  let score = 0, heavy = 0;
  for (const p of g.board) if (p && 'qrbn'.includes(p.toLowerCase())) heavy += VALUE[p.toLowerCase()];
  for (let i = 0; i < 64; i++) {
    const p = g.board[i];
    if (!p) continue;
    const t = p.toLowerCase(), c = colorOf(p), v = VALUE[t] + placement(t, i, c, heavy < 2600);
    score += c === g.turn ? v : -v;
  }
  return score;
}

const order = ms => ms.sort((a, b) => rankMove(b) - rankMove(a));
const rankMove = m => (m.captured ? 10 * VALUE[m.captured.toLowerCase()] - VALUE[m.piece.toLowerCase()] : 0) + (m.promo === 'q' ? 9000 : 0);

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
    try { s = -search(g, depth - 1, -beta, -alpha, ply + 1, deadline); } finally { g.undo(); }
    if (s >= beta) return s;
    if (s > alpha) alpha = s;
  }
  return alpha;
}

// Điểm chính xác của từng nước ở gốc, tốt nhất đứng đầu
export function scoreMoves(g, depth, deadline) {
  const seen = new Set(g.history.map(h => h.key));
  return order(g.moves()).map(m => {
    g.make(m);
    let score;
    try {
      score = seen.has(g.key()) ? 0 : -search(g, depth - 1, -MATE - 1, MATE + 1, 1, deadline);
    } finally { g.undo(); }
    return { move: m, score };
  }).sort((a, b) => b.score - a.score);
}

function deepen(g, maxDepth, ms) {
  const deadline = Date.now() + ms;
  let best = scoreMoves(g, 1);
  for (let d = 2; d <= maxDepth; d++) {
    try { best = scoreMoves(g, d, deadline); } catch (e) { if (e instanceof Timeout) break; throw e; }
    if (Math.abs(best[0].score) > MATE - 100) break;
  }
  return best;
}

export function chooseMove(g, level) {
  const pick = list => list[Math.floor(Math.random() * list.length)];
  if (level === 1) {
    const ms = g.moves(), grabs = ms.filter(m => m.captured);
    return grabs.length && Math.random() < 0.5 ? pick(grabs) : pick(ms);
  }
  if (level === 2) {
    const scored = scoreMoves(g, 1);
    scored.forEach(s => (s.score += Math.random() * 140));
    return scored.sort((a, b) => b.score - a.score)[0].move;
  }
  const scored = level === 3 ? deepen(g, 2, 2500) : deepen(g, 5, 2500);
  return pick(scored.filter(s => s.score >= scored[0].score - 8)).move;
}

// Lợi quân mà bên đang đi giành được khi đổi quân tại ô `to`
function exchange(g, to) {
  const takes = g.moves(true).filter(m => m.to === to).sort((a, b) => VALUE[a.piece.toLowerCase()] - VALUE[b.piece.toLowerCase()]);
  if (!takes.length) return 0;
  const m = takes[0], gain = VALUE[m.captured.toLowerCase()];
  g.make(m, true);
  const net = gain - exchange(g, to);
  g.undo();
  return Math.max(0, net);
}

// Các quân của màu `c` có thể bị đối phương ăn có lời
export function hanging(g, c) {
  const saved = [g.turn, g.ep];
  g.turn = other(c); g.ep = -1;
  const out = [];
  g.board.forEach((p, i) => {
    if (p && colorOf(p) === c && p.toLowerCase() !== 'k' && exchange(g, i) > 0) out.push(i);
  });
  [g.turn, g.ep] = saved;
  return out.sort((a, b) => VALUE[g.board[b].toLowerCase()] - VALUE[g.board[a].toLowerCase()]);
}

export const describe = m =>
  m.castle ? (m.castle === 'k' ? 'nhập thành gần (O-O)' : 'nhập thành xa (O-O-O)')
    : `${NAME[m.piece.toLowerCase()]} ${nameOf(m.from)} → ${nameOf(m.to)}${m.promo ? `, phong ${NAME[m.promo]}` : ''}`;

const at = (g, i) => `${NAME[g.board[i].toLowerCase()]} ở ${nameOf(i)}`;

// Lý do một nước đi đáng chơi, nhìn từ thế cờ trước khi đi
export function reasons(g, m) {
  const us = g.turn, them = other(us), t = m.piece.toLowerCase(), out = [];
  const before = hanging(g, us);
  g.make(m);
  const st = g.status(), after = hanging(g, us), targets = hanging(g, them);
  const threats = targets.filter(i => VALUE[g.board[i].toLowerCase()] >= 300);
  g.undo();
  if (st.reason === 'mate') return ['chiếu hết, thắng ngay'];
  if (m.captured) out.push(`ăn ${NAME[m.captured.toLowerCase()]} ở ${nameOf(m.to)}`);
  if (before.includes(m.from) && !after.includes(m.to)) out.push(`cứu ${NAME[t]} đang bị đe doạ`);
  else if (before.some(i => i !== m.from && !after.includes(i))) out.push('bảo vệ quân đang bị đe doạ');
  if (st.check) out.push('chiếu Vua đối phương');
  if (m.castle) out.push('đưa Vua vào chỗ an toàn và đưa Xe ra trận');
  if (m.promo) out.push('phong cấp cho Tốt');
  if (threats.length && !m.captured) out.push('tạo mối đe doạ lên quân đối phương');
  const home = us === 'w' ? 7 : 0;
  if ((t === 'n' || t === 'b') && (m.from >> 3) === home) out.push('đưa quân nhẹ ra trận');
  if (t === 'p' && [27, 28, 35, 36].includes(m.to)) out.push('chiếm trung tâm');
  return out.length ? out : ['cải thiện vị trí quân'];
}

export function hint(g) {
  const best = deepen(g, 4, 2000)[0];
  return { move: best.move, text: `Thầy gợi ý ${describe(best.move)}: ${reasons(g, best.move).slice(0, 2).join(', ')}.` };
}

// Nhận xét nước vừa đi. `g` là thế cờ trước nước đó.
export function review(g, m) {
  const list = deepen(g, 3, 1800), best = list[0];
  const mine = list.find(s => s.move.from === m.from && s.move.to === m.to && s.move.promo === m.promo);
  const loss = best.score - mine.score;
  const us = g.turn;
  g.make(m);
  const st = g.status(), danger = hanging(g, us);
  const warn = danger.length ? `${at(g, danger[0])} đang có thể bị ăn.` : '';
  g.undo();
  if (st.reason === 'mate') return { grade: 'great', title: 'Chiếu hết!', text: 'Con đã thắng ván cờ. Thầy khen!' };
  if (st.over) return { grade: 'ok', title: 'Ván cờ hoà', text: loss > 150 ? `Đáng tiếc, ${describe(best.move)} mạnh hơn nhiều.` : '' };
  if (best.score > MATE - 100 && mine.score < MATE - 100)
    return { grade: 'bad', title: 'Lỡ mất chiếu hết', text: `Con có thể chiếu hết bằng ${describe(best.move)}.`, best: best.move };
  if (loss <= 30) return { grade: 'great', title: 'Nước rất tốt', text: `${cap(reasons(g, m)[0])}. ${warn}` };
  if (loss <= 90) return { grade: 'ok', title: 'Nước ổn', text: `${warn} Còn một lựa chọn nhỉnh hơn: ${describe(best.move)}.`, best: best.move };
  return {
    grade: 'bad', title: loss > 250 ? 'Sai lầm' : 'Chưa chính xác',
    text: `${warn} Nên đi ${describe(best.move)}: ${reasons(g, best.move)[0]}. Con có thể bấm “Đi lại” để thử lại.`, best: best.move,
  };
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// Giải thích nước của đối phương
export function explain(g, m) {
  const why = reasons(g, m)[0];
  return `Đối phương đi ${describe(m)}: ${why}.`;
}
