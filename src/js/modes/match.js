// Full games: against the computer, against a friend, or with the coach.
import { ask } from '../ai/client.js';
import { replay } from '../ai/tasks.js';
import { save, persist, view, ui, match, vsComputer } from '../state.js';
import { resetView } from './reset.js';

const WELCOME =
  'Ba việc đầu ván: chiếm trung tâm, đưa Mã và Tượng ra, rồi nhập thành. Thầy sẽ nhận xét từng nước của con.';

export function canMove() {
  if (view.game.status().over) return false;
  return (save.tab === 'play' && match().friend) || view.game.turn === match().human;
}

export function openMatch(message) {
  resetView();
  const settings = match();
  view.game = replay(settings.moves);
  view.lastMove = settings.moves.at(-1) || null;
  const title = settings.moves.length ? 'Mình chơi tiếp nhé' : 'Chào con, thầy đây!';
  view.say = message || (save.tab === 'coach' ? { title, text: WELCOME } : {});
  ui.panel();
  const flipped =
    settings.friend && save.tab === 'play'
      ? save.autoFlip && view.game.turn === 'b'
      : settings.human === 'b';
  ui.orient(flipped);
  ui.board();
  computerTurn();
}

export async function playMove(move) {
  const settings = match();
  const before = settings.moves.slice();
  view.game.make(move);
  settings.moves.push(move);
  view.lastMove = move;
  persist();

  if (save.tab !== 'coach') {
    view.say = {};
    ui.panel();
    ui.board(move);
    if (settings.friend && save.autoFlip && !view.game.status().over)
      ui.orient(view.game.turn === 'b');
    computerTurn();
    return;
  }

  view.pending = true;
  view.say = { title: 'Thầy đang xem nước của con…', text: '' };
  ui.panel();
  ui.board(move);
  const review = await ask({ task: 'review', moves: before, move });
  view.pending = false;
  view.say = review;
  if (review.grade === 'bad' && !view.game.status().over) {
    // Pause so the learner can choose to take the move back.
    view.pending = true;
    view.say = { ...review, choose: true };
    ui.panel();
    ui.board();
    return;
  }
  ui.panel();
  ui.board();
  computerTurn();
}

export async function computerTurn() {
  const settings = match();
  const { game } = view;
  if (!vsComputer() || game.turn === settings.human || game.status().over || view.thinking) return;
  view.thinking = true;
  ui.panel();
  const [reply] = await Promise.all([
    ask({ task: 'move', moves: settings.moves, level: settings.level }),
    new Promise((done) => setTimeout(done, 450)),
  ]);
  if (!view.thinking) return;
  view.thinking = false;
  game.make(reply.move);
  settings.moves.push(reply.move);
  view.lastMove = reply.move;
  persist();
  if (save.tab === 'coach') view.say = { ...view.say, reply: reply.text };
  ui.panel();
  ui.board(reply.move);
}

export function keepPlaying() {
  view.pending = false;
  view.say = { ...view.say, choose: false };
  ui.panel();
  computerTurn();
}

export function takeBack() {
  const settings = match();
  let count = 1;
  if (vsComputer()) {
    count = view.game.turn === settings.human ? 2 : 1;
    if (settings.moves.length < count) {
      openMatch();
      return;
    }
  }
  settings.moves.splice(-count);
  persist();
  openMatch({ title: 'Đã đi lại', text: 'Con nghĩ kỹ rồi đi nhé.' });
}

export async function showHint() {
  if (view.thinking || view.pending || !canMove()) return;
  view.pending = true;
  view.say = { title: 'Thầy đang nghĩ…', text: '' };
  ui.panel();
  const hint = await ask({ task: 'hint', moves: match().moves });
  view.pending = false;
  view.say = { grade: 'ok', title: 'Gợi ý', text: hint.text };
  view.selected = -1;
  view.hintSquares = [hint.move.from, hint.move.to];
  ui.panel();
  ui.board();
}

export function restart(changes = {}) {
  Object.assign(match(), changes, { moves: [] });
  persist();
  openMatch();
}
