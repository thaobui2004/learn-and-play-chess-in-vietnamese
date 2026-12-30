// Side panel for full games.
import { colorOf, other } from '../engine/game.js';
import { VALUE, glyph } from '../engine/pieces.js';
import { describe } from '../ai/coach.js';
import { save, persist, view, ui, match, vsComputer } from '../state.js';
import { canMove, showHint, takeBack, restart } from '../modes/match.js';
import { el, button, select, checkbox } from './dom.js';
import { bubble } from './bubble.js';

const LEVELS = { 1: 'Rất dễ', 2: 'Dễ', 3: 'Vừa', 4: 'Khó' };
const COACH_LEVELS = [1, 2, 3];
const RESULT = {
  stalemate: 'Hoà: hết nước đi mà không bị chiếu.',
  material: 'Hoà: không đủ quân để chiếu hết.',
  fifty: 'Hoà: 50 nước không ăn quân, không đi Tốt.',
  repetition: 'Hoà: thế cờ lặp lại 3 lần.',
};
const sideName = (color) => (color === 'w' ? 'Trắng' : 'Đen');

function headline() {
  const settings = match();
  const { game } = view;
  const status = game.status();
  if (status.over) {
    if (status.reason !== 'mate') return ['Ván cờ hoà.', RESULT[status.reason]];
    let title = `${sideName(status.winner)} thắng!`;
    if (vsComputer()) {
      title = status.winner === settings.human ? 'Con thắng rồi!' : 'Máy thắng ván này.';
    }
    const loser = sideName(other(status.winner)).toLowerCase();
    return [title, `Chiếu hết: Vua ${loser} không còn cách thoát.`];
  }
  const help = status.check ? 'Đang bị chiếu! Hãy cứu Vua.' : 'Chạm một quân, rồi chạm ô muốn đến.';
  if (view.thinking) return ['Máy đang nghĩ…', 'Đợi một chút nhé.'];
  if (!vsComputer()) return [`Lượt của ${sideName(game.turn)}.`, help];
  if (game.turn !== settings.human) return ['Lượt của máy.', ''];
  return [`Lượt của con. Con cầm ${sideName(settings.human)}.`, help];
}

function capturedBy(color) {
  const taken = match()
    .moves.filter((m) => m.captured && colorOf(m.captured) !== color)
    .map((m) => m.captured.toLowerCase())
    .sort((a, b) => VALUE[b] - VALUE[a]);
  const active = view.game.turn === color && !view.game.status().over;
  return el(
    'div',
    { class: active ? 'side on' : 'side' },
    el('b', {}, el('i', { class: `disc ${color}` }), sideName(color)),
    el('span', { class: 'taken' }, taken.length ? taken.map(glyph).join(' ') : 'chưa ăn quân'),
  );
}

let armedAt = 0;
function newGame(event) {
  // A long game needs a second press, so a stray tap does not throw it away.
  const atRisk = match().moves.length > 4 && !view.game.status().over;
  if (atRisk && Date.now() - armedAt > 3000) {
    armedAt = Date.now();
    event.target.textContent = 'Bấm lần nữa để bỏ ván';
    return;
  }
  armedAt = 0;
  restart();
}

function moveLog() {
  const rows = [];
  match().moves.forEach((move, i) => {
    if (i % 2 === 0) rows.push([describe(move)]);
    else rows.at(-1).push(describe(move));
  });
  if (!rows.length) return null;
  const items = rows.map(([white, black = '']) =>
    el('li', {}, el('span', {}, white), el('span', {}, black)),
  );
  return el(
    'details',
    { class: 'log' },
    el('summary', {}, 'Biên bản ván cờ'),
    el('ol', {}, ...items),
  );
}

function settingsControls(coaching) {
  const settings = match();
  const opponent = (level) => [level, `Máy, ${LEVELS[level].toLowerCase()}`];
  const opponents = coaching
    ? COACH_LEVELS.map(opponent)
    : [...[1, 2, 3, 4].map(opponent), ['friend', 'Bạn bè, chung một máy']];
  const againstFriend = !coaching && settings.friend;
  return [
    select('opp', 'Đối thủ', opponents, againstFriend ? 'friend' : settings.level, (value) =>
      restart(value === 'friend' ? { friend: true } : { friend: false, level: +value }),
    ),
    !againstFriend &&
      select(
        'color',
        'Con cầm quân',
        [
          ['w', 'Trắng (đi trước)'],
          ['b', 'Đen'],
        ],
        settings.human,
        (human) => restart({ human }),
      ),
    coaching &&
      checkbox('danger', 'Khoanh đỏ quân của con đang có thể bị ăn', settings.danger, (on) => {
        settings.danger = on;
        persist();
        ui.board();
      }),
    againstFriend &&
      checkbox('autoflip', 'Xoay bàn theo lượt', save.autoFlip, (on) => {
        save.autoFlip = on;
        persist();
        ui.orient(on && view.game.turn === 'b');
      }),
  ];
}

export function matchPanel() {
  const settings = match();
  const coaching = save.tab === 'coach';
  const [title, text] = headline();
  const canTakeBack = settings.moves.some(
    (_, i) => !vsComputer() || (i % 2 === 0) === (settings.human === 'w'),
  );
  const myTurn = !view.thinking && !view.pending && canMove();
  return [
    el('p', { class: 'eyebrow' }, coaching ? 'Chơi thật, có thầy bên cạnh' : 'Ván cờ thật'),
    el('div', { class: 'turn', role: 'status' }, el('h2', {}, title), el('p', {}, text)),
    coaching && bubble(),
    el('div', { class: 'sides' }, capturedBy('w'), capturedBy('b')),
    el(
      'div',
      { class: 'row' },
      coaching && button('Gợi ý', showHint, 'solid', !myTurn),
      button('Đi lại', takeBack, '', !canTakeBack),
      button('Ván mới', newGame),
    ),
    ...settingsControls(coaching),
    moveLog(),
    el(
      'div',
      { class: 'notes' },
      el(
        'p',
        {},
        el('em', {}, 'Kết thúc. '),
        'Chiếu hết là thắng. Hết nước mà không bị chiếu là hoà.',
      ),
      el('p', {}, el('em', {}, 'Giá trị quân. '), 'Tốt 1, Mã 3, Tượng 3, Xe 5, Hậu 9.'),
    ),
  ];
}
