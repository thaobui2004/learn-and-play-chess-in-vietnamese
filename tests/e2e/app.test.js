// Drives the real app in a browser. Third-party requests are blocked, so the
// run is offline and uses the flat fallback board.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from '../../scripts/serve.js';

test('lessons, puzzles, games and the coach', { timeout: 120_000 }, async (t) => {
  const server = await serve();
  const browser = await chromium.launch();
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const pg = await browser.newPage();
  const errors = [];
  pg.on('pageerror', (error) => errors.push(error.message));
  await pg.route(/^https:/, (route) => route.abort());
  await pg.goto(`http://127.0.0.1:${server.address().port}/`);
  await pg.waitForSelector('.flat');

  const sq = (n) => pg.click(`.flat [aria-label="${n}"], .flat [aria-label^="${n} "]`);
  const move = async (a, b) => {
    await sq(a);
    await sq(b);
  };
  const bubble = () => pg.textContent('.bubble'),
    turn = () => pg.textContent('.turn');
  const btn = (t) => pg.click(`#panel button:text-is("${t}")`),
    tab = (t) => pg.click(`[data-tab=${t}]`),
    dot = (n) => pg.click(`.dots button:nth-child(${n})`);
  const wait = (ms) => pg.waitForTimeout(ms),
    until = (re) =>
      pg.waitForFunction(
        (s) => new RegExp(s).test(document.querySelector('#panel').textContent),
        re,
        { timeout: 15000 },
      );
  await sq('e2');
  assert.match(await bubble(), /Tốt trắng, ô e2/);
  await dot(2);
  for (const [a, b] of [
    ['a1', 'a6'],
    ['a6', 'f6'],
    ['f6', 'f2'],
  ])
    await move(a, b);
  assert.match(await bubble(), /lấy hết sao/);
  await dot(9);
  await move('d1', 'd8');
  assert.match(await bubble(), /Chiếu hết/);
  await dot(13);
  await move('b7', 'b8');
  await pg.click('#promo button[value=q]');
  assert.match(await bubble(), /Đúng rồi/);
  await tab('puzzles');
  await move('d2', 'd3');
  assert.match(await bubble(), /Chưa đúng/);
  await wait(1600);
  await move('d2', 'd5');
  assert.match(await bubble(), /Đúng rồi/);
  await btn('Câu tiếp');
  await btn('Gợi ý');
  assert.match(await bubble(), /Gợi ý/);
  await tab('play');
  await pg.selectOption('#opp', 'friend');
  for (const [a, b] of [
    ['e2', 'e4'],
    ['e7', 'e5'],
  ])
    await move(a, b);
  await btn('Đi lại');
  assert.equal(await pg.$$eval('.log li span', (s) => s.filter((x) => x.textContent).length), 1);
  await pg.reload();
  await pg.waitForSelector('.flat');
  await wait(500);
  assert.equal(await pg.$$eval('.log li', (l) => l.length), 1, 'game survives reload');
  for (const [a, b] of [
    ['e7', 'e5'],
    ['f1', 'c4'],
    ['b8', 'c6'],
    ['d1', 'h5'],
    ['g8', 'f6'],
    ['h5', 'f7'],
  ])
    await move(a, b);
  assert.match(await turn(), /Trắng thắng/);
  await pg.selectOption('#opp', '1');
  await move('d2', 'd4');
  await until('Lượt của con');
  await pg.selectOption('#color', 'b');
  await until('Con cầm Đen');
  await pg.selectOption('#color', 'w');
  await pg.selectOption('#opp', '4');
  await move('e2', 'e4');
  await until('Lượt của con');
  await tab('coach');
  await btn('Gợi ý');
  await until('Thầy gợi ý');
  await move('e2', 'e4');
  await until('Đối phương đi');
  await btn('Đi lại');
  assert.match(await bubble(), /Đã đi lại/);
  await move('d1', 'h5').catch(() => {});
  await tab('learn');
  await tab('coach');
  assert.deepEqual(errors, []);
});
