import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, nameOf } from '../../src/js/engine/game.js';
import { review, hint, explain } from '../../src/js/ai/coach.js';

const uci = (m) => nameOf(m.from) + nameOf(m.to);
const move = (g, s) => g.moves().find((m) => uci(m) === s);
const after = (line) => {
  const g = new Game();
  for (const s of line.split(' ').filter(Boolean)) g.make(move(g, s));
  return g;
};
const judge = (line, s) => {
  const g = after(line);
  return review(g, move(g, s));
};

test('moves against opening principles are not praised, and the reason is given', () => {
  const cases = [
    ['', 'h2h4', /Tốt ở cột biên/],
    ['e2e4 e7e5', 'b1a3', /rìa bàn/],
    ['e2e4 e7e5', 'd1h5', /Hậu ra quá sớm/],
    ['e2e4 e7e5', 'e1e2', /nhập thành/],
    ['e2e4 e7e5 g1f3 b8c6', 'f1d3', /chặn Tốt/],
  ];
  for (const [line, s, why] of cases) {
    const r = judge(line, s);
    assert.notEqual(r.grade, 'great', s);
    assert.match(r.text, why, s);
  }
});

test('sound opening moves are still praised', () => {
  for (const [line, s] of [
    ['', 'e2e4'],
    ['e2e4 e7e5', 'g1f3'],
    ['e2e4 e7e5 g1f3 b8c6', 'f1c4'],
  ])
    assert.equal(judge(line, s).grade, 'great', s);
});

test('the hint never breaks an opening principle when a sound move is as good', () => {
  const g = after('e2e4 d7d5 g1f3 e7e5');
  assert.notEqual(uci(hint(g).move), 'f1d3');
});

test('after a blunder by the opponent the coach points at the chance', () => {
  const g = after('e2e4 e7e5 d2d4');
  const text = explain(g, move(g, 'd8g5'));
  assert.match(text, /Cơ hội/);
  assert.match(text, /Hậu ở g5/);
});

test('when the opponent attacks a piece the coach warns about it', () => {
  const g = after('e2e4 e7e5 g1f3');
  g.make(move(g, 'b8c6'));
  g.make(move(g, 'f3g5'));
  g.make(move(g, 'g8f6'));
  g.make(move(g, 'd2d3'));
  assert.match(explain(g, move(g, 'h7h6')), /Chú ý.*Mã ở g5/);
});
