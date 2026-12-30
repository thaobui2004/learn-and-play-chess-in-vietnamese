// The coach: finds hanging pieces, grades moves and explains them in Vietnamese.
import { nameOf, colorOf, other } from '../engine/game.js';
import { VALUE, NAME } from '../engine/pieces.js';
import { deepen, MATE } from './search.js';

// Material the side to move can win by exchanging on square `to`.
function exchange(g, to) {
  const takes = g
    .moves(true)
    .filter((m) => m.to === to)
    .sort((a, b) => VALUE[a.piece.toLowerCase()] - VALUE[b.piece.toLowerCase()]);
  if (!takes.length) return 0;
  const m = takes[0],
    gain = VALUE[m.captured.toLowerCase()];
  g.make(m, true);
  const net = gain - exchange(g, to);
  g.undo();
  return Math.max(0, net);
}

// Squares of `c` pieces that the opponent can capture with a material gain.
export function hanging(g, c) {
  const saved = [g.turn, g.ep];
  g.turn = other(c);
  g.ep = -1;
  const out = [];
  g.board.forEach((p, i) => {
    if (p && colorOf(p) === c && p.toLowerCase() !== 'k' && exchange(g, i) > 0) out.push(i);
  });
  [g.turn, g.ep] = saved;
  return out.sort((a, b) => VALUE[g.board[b].toLowerCase()] - VALUE[g.board[a].toLowerCase()]);
}

export const describe = (m) =>
  m.castle
    ? m.castle === 'k'
      ? 'nhập thành gần (O-O)'
      : 'nhập thành xa (O-O-O)'
    : `${NAME[m.piece.toLowerCase()]} ${nameOf(m.from)} → ${nameOf(m.to)}${m.promo ? `, phong ${NAME[m.promo]}` : ''}`;

const at = (g, i) => `${NAME[g.board[i].toLowerCase()]} ở ${nameOf(i)}`;

// Why a move is worth playing, judged from the position before it.
export function reasons(g, m) {
  const us = g.turn,
    them = other(us),
    t = m.piece.toLowerCase(),
    out = [];
  const before = hanging(g, us);
  g.make(m);
  const st = g.status(),
    after = hanging(g, us),
    targets = hanging(g, them);
  const threats = targets.filter((i) => VALUE[g.board[i].toLowerCase()] >= 300);
  g.undo();
  if (st.reason === 'mate') return ['chiếu hết, thắng ngay'];
  if (m.captured) out.push(`ăn ${NAME[m.captured.toLowerCase()]} ở ${nameOf(m.to)}`);
  if (before.includes(m.from) && !after.includes(m.to)) out.push(`cứu ${NAME[t]} đang bị đe doạ`);
  else if (before.some((i) => i !== m.from && !after.includes(i)))
    out.push('bảo vệ quân đang bị đe doạ');
  if (st.check) out.push('chiếu Vua đối phương');
  if (m.castle) out.push('đưa Vua vào chỗ an toàn và đưa Xe ra trận');
  if (m.promo) out.push('phong cấp cho Tốt');
  if (threats.length && !m.captured) out.push('tạo mối đe doạ lên quân đối phương');
  const home = us === 'w' ? 7 : 0;
  if ((t === 'n' || t === 'b') && m.from >> 3 === home) out.push('đưa quân nhẹ ra trận');
  if (t === 'p' && [27, 28, 35, 36].includes(m.to)) out.push('chiếm trung tâm');
  return out.length ? out : ['cải thiện vị trí quân'];
}

export function hint(g) {
  const best = deepen(g, 4, 2000)[0];
  return {
    move: best.move,
    text: `Thầy gợi ý ${describe(best.move)}: ${reasons(g, best.move).slice(0, 2).join(', ')}.`,
  };
}

// Grades the move just played. `g` is the position before that move.
export function review(g, m) {
  const list = deepen(g, 3, 1800),
    best = list[0];
  const mine = list.find(
    (s) => s.move.from === m.from && s.move.to === m.to && s.move.promo === m.promo,
  );
  const loss = best.score - mine.score;
  const us = g.turn;
  g.make(m);
  const st = g.status(),
    danger = hanging(g, us);
  const warn = danger.length ? `${at(g, danger[0])} đang có thể bị ăn.` : '';
  g.undo();
  if (st.reason === 'mate')
    return { grade: 'great', title: 'Chiếu hết!', text: 'Con đã thắng ván cờ. Thầy khen!' };
  if (st.over)
    return {
      grade: 'ok',
      title: 'Ván cờ hoà',
      text: loss > 150 ? `Đáng tiếc, ${describe(best.move)} mạnh hơn nhiều.` : '',
    };
  if (best.score > MATE - 100 && mine.score < MATE - 100)
    return {
      grade: 'bad',
      title: 'Lỡ mất chiếu hết',
      text: `Con có thể chiếu hết bằng ${describe(best.move)}.`,
      best: best.move,
    };
  if (loss <= 30)
    return { grade: 'great', title: 'Nước rất tốt', text: `${cap(reasons(g, m)[0])}. ${warn}` };
  if (loss <= 90)
    return {
      grade: 'ok',
      title: 'Nước ổn',
      text: `${warn} Còn một lựa chọn nhỉnh hơn: ${describe(best.move)}.`,
      best: best.move,
    };
  return {
    grade: 'bad',
    title: loss > 250 ? 'Sai lầm' : 'Chưa chính xác',
    text: `${warn} Nên đi ${describe(best.move)}: ${reasons(g, best.move)[0]}. Con có thể bấm “Đi lại” để thử lại.`,
    best: best.move,
  };
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Explains the opponent move.
export function explain(g, m) {
  const why = reasons(g, m)[0];
  return `Đối phương đi ${describe(m)}: ${why}.`;
}
