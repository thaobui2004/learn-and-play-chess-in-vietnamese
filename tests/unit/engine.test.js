import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, sq, START } from '../../src/js/engine/game.js';

function perft(g, d) {
  if (!d) return 1;
  let n = 0;
  for (const m of g.moves()) {
    g.make(m);
    n += perft(g, d - 1);
    g.undo();
  }
  return n;
}
const cases = [
  ['start', START, [20, 400, 8902, 197281]],
  [
    'kiwipete',
    'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    [48, 2039, 97862],
  ],
  ['en passant pins', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  [
    'promotions',
    'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    [6, 264, 9467],
  ],
];
for (const [name, fen, counts] of cases)
  test('perft ' + name, () =>
    counts.forEach((c, i) => assert.equal(perft(new Game(fen), i + 1), c)),
  );

const play = (g, a, b) => g.make(g.moves().find((m) => m.from === sq(a) && m.to === sq(b)));
test('game results', () => {
  const g = new Game();
  for (const [a, b] of [
    ['f2', 'f3'],
    ['e7', 'e5'],
    ['g2', 'g4'],
    ['d8', 'h4'],
  ])
    play(g, a, b);
  assert.equal(g.status().reason, 'mate');
  assert.equal(g.status().winner, 'b');
  assert.equal(new Game('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').status().reason, 'stalemate');
  assert.equal(new Game('8/8/4k3/8/8/3BK3/8/8 w - - 0 1').status().reason, 'material');
  const r = new Game();
  for (let i = 0; i < 2; i++)
    for (const [a, b] of [
      ['g1', 'f3'],
      ['g8', 'f6'],
      ['f3', 'g1'],
      ['f6', 'g8'],
    ])
      play(r, a, b);
  assert.equal(r.status().reason, 'repetition');
});
