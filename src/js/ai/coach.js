// The coach: finds hanging pieces, grades moves and explains them in Vietnamese.
import { sq, nameOf, colorOf, other } from '../engine/game.js';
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

const DEVELOPMENT_MOVES = 10;
const squares = (...names) => names.map(sq);

/**
 * The opening principle a move ignores, or null. The engine's evaluation is too
 * coarse to notice these, so the coach checks them itself.
 */
function principle(g, m) {
  if (g.full > DEVELOPMENT_MOVES || m.captured || m.castle || m.promo) return null;
  const us = g.turn;
  const type = m.piece.toLowerCase();
  const threatened = hanging(g, us).includes(m.from);
  g.make(m);
  const givesCheck = g.inCheck();
  g.undo();
  if (givesCheck || threatened) return null;

  const home = us === 'w' ? squares('b1', 'g1', 'c1', 'f1') : squares('b8', 'g8', 'c8', 'f8');
  const developed = home.filter((i) => !'nb'.includes(g.board[i].toLowerCase() || '-')).length;
  if (type === 'q' && developed < 2)
    return 'Hậu ra quá sớm dễ bị đuổi. Hãy đưa Mã và Tượng ra trước';
  if (type === 'k' && !g.inCheck() && g.castle.toLowerCase() !== g.castle.toUpperCase()) {
    const rights = us === 'w' ? /[KQ]/ : /[kq]/;
    if (rights.test(g.castle)) return 'Đi Vua lúc này là mất quyền nhập thành';
  }
  if (type === 'n' && ((m.to & 7) === 0 || (m.to & 7) === 7))
    return 'Mã ở rìa bàn kiểm soát rất ít ô. Hãy đưa Mã về phía trung tâm';
  if (type === 'p' && ((m.from & 7) === 0 || (m.from & 7) === 7))
    return 'Đẩy Tốt ở cột biên chưa giúp gì cho trung tâm';
  const forward = us === 'w' ? -8 : 8;
  const centrePawns = us === 'w' ? squares('d2', 'e2') : squares('d7', 'e7');
  if ((type === 'n' || type === 'b') && centrePawns.some((i) => g.board[i] && m.to === i + forward))
    return 'Nước này chặn Tốt trung tâm của con, làm các quân khác khó ra';
  return null;
}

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
  return out.length ? out : ['nước đi an toàn, không để hở quân'];
}

/** The best move that also makes sense to a beginner. */
function teachingMove(g, list) {
  const close = list.filter((entry) => entry.score >= list[0].score - 60);
  return (close.find((entry) => !principle(g, entry.move)) ?? list[0]).move;
}

export function hint(g) {
  const move = teachingMove(g, deepen(g, 4, 2000));
  return {
    move,
    text: `Thầy gợi ý ${describe(move)}: ${reasons(g, move).slice(0, 2).join(', ')}.`,
  };
}

/**
 * Grades the move just played.
 * @param {import('../engine/game.js').Game} g the position before the move
 */
export function review(g, m) {
  const list = deepen(g, 3, 1800);
  const best = list[0];
  const mine = list.find(
    (s) => s.move.from === m.from && s.move.to === m.to && s.move.promo === m.promo,
  );
  const loss = best.score - mine.score;
  const us = g.turn;
  const rule = principle(g, m);
  g.make(m);
  const st = g.status();
  const danger = hanging(g, us);
  const warn = danger.length ? `Cẩn thận: ${at(g, danger[0])} đang có thể bị ăn.` : '';
  g.undo();

  if (st.reason === 'mate')
    return { grade: 'great', title: 'Chiếu hết!', text: 'Con đã thắng ván cờ. Thầy khen!' };
  const better = teachingMove(g, list);
  if (st.over)
    return {
      grade: 'ok',
      title: 'Ván cờ hoà',
      text: loss > 150 ? `Đáng tiếc, ${describe(better)} mạnh hơn nhiều.` : '',
    };
  if (best.score > MATE - 100 && mine.score < MATE - 100)
    return {
      grade: 'bad',
      title: 'Lỡ mất chiếu hết',
      text: `Con có thể chiếu hết bằng ${describe(best.move)}.`,
      best: best.move,
    };

  const lesson = rule ? `${rule}.` : '';
  const say = (...parts) => parts.filter(Boolean).join(' ');
  if (loss > 90)
    return {
      grade: 'bad',
      title: loss > 250 ? 'Sai lầm' : 'Chưa chính xác',
      text: say(
        warn,
        lesson,
        `Nên đi ${describe(better)}: ${reasons(g, better)[0]}.`,
        'Con có thể bấm “Đi lại” để thử lại.',
      ),
      best: better,
    };
  const suggestion =
    better.from !== m.from || better.to !== m.to ? `Thử so với ${describe(better)}.` : '';
  if (rule)
    return {
      grade: 'ok',
      title: 'Chưa hay lắm',
      text: say(lesson, warn, suggestion),
      best: better,
    };
  if (warn) return { grade: 'ok', title: 'Để ý nhé', text: say(warn, suggestion), best: better };
  if (loss <= 30)
    return { grade: 'great', title: 'Nước rất tốt', text: `${cap(reasons(g, m)[0])}.` };
  return { grade: 'ok', title: 'Nước ổn', text: suggestion, best: better };
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);

/**
 * Explains the opponent's move, putting what the learner should react to first.
 * @param {import('../engine/game.js').Game} g the position before the move
 */
export function explain(g, m) {
  const mover = g.turn;
  const why = reasons(g, m)[0];
  g.make(m);
  const check = g.inCheck();
  const loose = hanging(g, mover);
  const threatened = hanging(g, other(mover));
  const notes = [
    check && 'Con đang bị chiếu, hãy cứu Vua trước.',
    !check &&
      loose.length &&
      `Cơ hội: ${at(g, loose[0])} của đối phương đang hở. Con tìm cách ăn nhé.`,
    threatened.length && `Chú ý: ${at(g, threatened[0])} của con đang bị đe doạ.`,
  ].filter(Boolean);
  g.undo();
  const head = `Đối phương đi ${describe(m)}`;
  return notes.length ? `${head}. ${notes.join(' ')}` : `${head}: ${why}.`;
}
