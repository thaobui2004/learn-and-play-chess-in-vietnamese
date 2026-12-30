import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, START, sq, nameOf } from '../../src/js/engine/game.js';
import { LESSONS } from '../../src/js/content/lessons.js';
import { PUZZLES } from '../../src/js/content/puzzles.js';
import { chooseMove } from '../../src/js/ai/search.js';
import { review, hint, hanging } from '../../src/js/ai/coach.js';

const uci = (m) => nameOf(m.from) + nameOf(m.to);
const solutions = (fen, goal, answer) => {
  const g = new Game(fen);
  return g.moves().filter((m) => {
    if (goal === 'take') return answer.includes(uci(m));
    if (goal === 'castle') return m.castle;
    if (goal === 'enpassant') return m.enpassant;
    if (goal === 'promote') return m.promo;
    g.make(m);
    const ok = g.status().reason === 'mate';
    g.undo();
    return ok;
  });
};

test('every goal lesson and puzzle has a legal solution', () => {
  for (const x of [...LESSONS.filter((l) => l.kind === 'goal'), ...PUZZLES]) {
    assert.ok(solutions(x.fen, x.goal, x.answer).length, x.title);
    assert.equal(
      new Game(x.fen).attackers(new Game(x.fen).kingSquare('b'), 'w').length,
      0,
      x.title + ': illegal position',
    );
  }
});

test('every star lesson can be finished', () => {
  for (const l of LESSONS.filter((l) => l.kind === 'stars')) {
    const g = new Game(l.fen),
      seen = new Set();
    const queue = [[g.board, l.stars.map(sq)]];
    let done = false;
    while (queue.length && !done) {
      const [board, left] = queue.shift();
      g.board = board.slice();
      g.turn = 'w';
      for (const m of g.moves()) {
        if (l.only && m.piece !== l.only) continue;
        const next = board.slice();
        next[m.from] = '';
        next[m.to] = m.promo ? 'Q' : m.piece;
        const rest = left.filter((s) => s !== m.to),
          key = next.join() + rest;
        if (!rest.length) done = true;
        else if (!seen.has(key)) {
          seen.add(key);
          queue.push([next, rest]);
        }
      }
    }
    assert.ok(done, l.title);
  }
});

test('computer finds mate and free pieces at the hard level', () => {
  assert.equal(uci(chooseMove(new Game(PUZZLES[1].fen), 4)), 'e1e8');
  assert.equal(uci(chooseMove(new Game(PUZZLES[0].fen), 3)), 'd2d5');
});

test('every level returns a legal move without changing the game', () => {
  for (const level of [1, 2, 3, 4]) {
    const g = new Game(START),
      before = g.key(),
      m = chooseMove(g, level);
    assert.equal(g.key(), before);
    assert.ok(g.moves().some((x) => uci(x) === uci(m)));
  }
});

test('coach spots a blunder and a hanging piece', () => {
  const g = new Game('4k3/8/4p3/8/8/8/8/3QK3 w - - 0 1');
  const m = g.moves().find((x) => uci(x) === 'd1d5');
  assert.equal(review(g, m).grade, 'bad');
  g.make(m);
  assert.deepEqual(hanging(g, 'w').map(nameOf), ['d5']);
  assert.match(hint(new Game(PUZZLES[0].fen)).text, /ăn Mã/);
});
