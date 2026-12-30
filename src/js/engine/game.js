// Chess rules. Square 0 is a8, square 63 is h1. White pieces are upper case.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const sq = (n) => (8 - +n[1]) * 8 + n.charCodeAt(0) - 97;
export const nameOf = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3));
export const colorOf = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
export const other = (c) => (c === 'w' ? 'b' : 'w');

const DIAG = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  ORTH = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
const LEAP = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1],
];
const ray = (dirs, max) =>
  Array.from({ length: 64 }, (_, i) =>
    dirs
      .map(([dx, dy]) => {
        const out = [];
        for (
          let x = (i & 7) + dx, y = (i >> 3) + dy;
          x >= 0 && x < 8 && y >= 0 && y < 8 && out.length < max;
          x += dx, y += dy
        )
          out.push(y * 8 + x);
        return out;
      })
      .filter((r) => r.length),
  );
const RAYS = {
  b: ray(DIAG, 7),
  r: ray(ORTH, 7),
  q: ray([...DIAG, ...ORTH], 7),
  k: ray([...DIAG, ...ORTH], 1),
  n: ray(LEAP, 1),
};
// Castling rights lost when a piece leaves or reaches these squares.
const CASTLE_LOSS = { 60: 'KQ', 63: 'K', 56: 'Q', 4: 'kq', 7: 'k', 0: 'q' };

export class Game {
  constructor(fen = START) {
    this.load(fen);
  }

  load(fen) {
    const [rows, turn = 'w', castle = '-', ep = '-', half = '0', full = '1'] = fen.split(' ');
    this.board = [];
    for (const ch of rows.replace(/\//g, '')) {
      if (ch >= '1' && ch <= '8') for (let i = 0; i < +ch; i++) this.board.push('');
      else this.board.push(ch);
    }
    this.turn = turn;
    this.castle = castle === '-' ? '' : castle;
    this.ep = ep === '-' ? -1 : sq(ep);
    this.half = +half;
    this.full = +full;
    this.history = [];
  }

  key() {
    return this.board.map((p) => p || '.').join('') + this.turn + this.castle + this.ep;
  }

  // Squares of the `by` pieces that attack square i.
  attackers(i, by) {
    const b = this.board,
      out = [],
      mine = (t) => (by === 'w' ? t.toUpperCase() : t);
    const x = i & 7,
      y = i >> 3,
      dy = by === 'w' ? 1 : -1;
    for (const dx of [-1, 1]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx >= 0 && nx < 8 && ny >= 0 && ny < 8 && b[ny * 8 + nx] === mine('p'))
        out.push(ny * 8 + nx);
    }
    for (const t of ['n', 'k']) for (const [j] of RAYS[t][i]) if (b[j] === mine(t)) out.push(j);
    for (const [t, rays] of [
      ['b', RAYS.b[i]],
      ['r', RAYS.r[i]],
    ])
      for (const r of rays)
        for (const j of r) {
          if (!b[j]) continue;
          if (b[j] === mine(t) || b[j] === mine('q')) out.push(j);
          break;
        }
    return out;
  }

  kingSquare(c) {
    return this.board.indexOf(c === 'w' ? 'K' : 'k');
  }
  inCheck(c = this.turn) {
    const k = this.kingSquare(c);
    return k >= 0 && this.attackers(k, other(c)).length > 0;
  }

  pseudo(capturesOnly = false) {
    const b = this.board,
      us = this.turn,
      out = [];
    const add = (from, to, extra) =>
      out.push({ from, to, piece: b[from], captured: b[to], ...extra });
    const pawn = (from, to, extra) => {
      if (to < 8 || to >= 56) for (const promo of 'qrbn') add(from, to, { ...extra, promo });
      else add(from, to, extra);
    };
    for (let i = 0; i < 64; i++) {
      const p = b[i];
      if (colorOf(p) !== us) continue;
      const t = p.toLowerCase();
      if (t === 'p') {
        const d = us === 'w' ? -8 : 8,
          one = i + d,
          x = i & 7;
        if (one < 0 || one > 63) continue;
        if (!b[one] && (!capturesOnly || one < 8 || one >= 56)) {
          pawn(i, one);
          if (i >> 3 === (us === 'w' ? 6 : 1) && !b[one + d] && !capturesOnly)
            add(i, one + d, { double: true });
        }
        for (const dx of [-1, 1]) {
          if (x + dx < 0 || x + dx > 7) continue;
          const to = one + dx;
          if (b[to] && colorOf(b[to]) !== us) pawn(i, to);
          else if (to === this.ep)
            add(i, to, { enpassant: true, captured: us === 'w' ? 'p' : 'P' });
        }
        continue;
      }
      for (const r of RAYS[t][i])
        for (const j of r) {
          if (colorOf(b[j]) === us) break;
          if (b[j] || !capturesOnly) add(i, j);
          if (b[j]) break;
        }
      if (t === 'k' && !capturesOnly && i === (us === 'w' ? 60 : 4)) {
        const them = other(us),
          can = (c) => this.castle.includes(us === 'w' ? c.toUpperCase() : c);
        const safe = (...s) => s.every((j) => !this.attackers(j, them).length);
        const rook = us === 'w' ? 'R' : 'r';
        if (can('k') && b[i + 3] === rook && !b[i + 1] && !b[i + 2] && safe(i, i + 1, i + 2))
          add(i, i + 2, { castle: 'k' });
        if (
          can('q') &&
          b[i - 4] === rook &&
          !b[i - 1] &&
          !b[i - 2] &&
          !b[i - 3] &&
          safe(i, i - 1, i - 2)
        )
          add(i, i - 2, { castle: 'q' });
      }
    }
    return out;
  }

  moves(capturesOnly = false) {
    const us = this.turn;
    return this.pseudo(capturesOnly).filter((m) => {
      this.make(m, true);
      const ok = !this.inCheck(us);
      this.undo();
      return ok;
    });
  }

  make(m, light = false) {
    const b = this.board,
      us = this.turn;
    this.history.push({
      m,
      castle: this.castle,
      ep: this.ep,
      half: this.half,
      full: this.full,
      key: light ? '' : this.key(),
    });
    b[m.to] = m.promo ? (us === 'w' ? m.promo.toUpperCase() : m.promo) : m.piece;
    b[m.from] = '';
    if (m.enpassant) b[m.to + (us === 'w' ? 8 : -8)] = '';
    if (m.castle === 'k') {
      b[m.to - 1] = b[m.to + 1];
      b[m.to + 1] = '';
    }
    if (m.castle === 'q') {
      b[m.to + 1] = b[m.to - 2];
      b[m.to - 2] = '';
    }
    for (const s of [m.from, m.to])
      for (const c of CASTLE_LOSS[s] || '') this.castle = this.castle.replace(c, '');
    this.ep = m.double ? (m.from + m.to) / 2 : -1;
    this.half = m.piece.toLowerCase() === 'p' || m.captured ? 0 : this.half + 1;
    if (us === 'b') this.full++;
    this.turn = other(us);
  }

  undo() {
    const h = this.history.pop();
    if (!h) return null;
    const { m } = h,
      b = this.board,
      us = other(this.turn);
    b[m.from] = m.piece;
    b[m.to] = m.enpassant ? '' : m.captured;
    if (m.enpassant) b[m.to + (us === 'w' ? 8 : -8)] = m.captured;
    if (m.castle === 'k') {
      b[m.to + 1] = b[m.to - 1];
      b[m.to - 1] = '';
    }
    if (m.castle === 'q') {
      b[m.to - 2] = b[m.to + 1];
      b[m.to + 1] = '';
    }
    this.turn = us;
    this.castle = h.castle;
    this.ep = h.ep;
    this.half = h.half;
    this.full = h.full;
    return m;
  }

  insufficient() {
    const rest = this.board.filter((p) => p && p.toLowerCase() !== 'k').map((p) => p.toLowerCase());
    return rest.length === 0 || (rest.length === 1 && 'bn'.includes(rest[0]));
  }

  status() {
    const none = this.moves().length === 0,
      check = this.inCheck();
    if (none)
      return check
        ? { over: true, reason: 'mate', winner: other(this.turn) }
        : { over: true, reason: 'stalemate' };
    if (this.insufficient()) return { over: true, reason: 'material' };
    if (this.half >= 100) return { over: true, reason: 'fifty' };
    const key = this.key();
    if (this.history.filter((h) => h.key === key).length >= 2)
      return { over: true, reason: 'repetition' };
    return { over: false, check };
  }
}
