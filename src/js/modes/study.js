// Lessons and puzzles.
import { Game, START, sq, nameOf, colorOf } from '../engine/game.js';
import { NAME } from '../engine/pieces.js';
import { save, persist, view, ui, item } from '../state.js';
import { resetView } from './reset.js';

const INFO = {
  k: 'Đi 1 ô mọi hướng. Mất Vua là thua.',
  q: 'Đi thẳng và chéo, mạnh nhất. Đáng 9 điểm.',
  r: 'Đi thẳng ngang, dọc. Đáng 5 điểm.',
  b: 'Đi chéo. Đáng 3 điểm.',
  n: 'Đi hình chữ L, nhảy qua quân. Đáng 3 điểm.',
  p: 'Tiến thẳng, ăn chéo. Đáng 1 điểm.',
};

export function openItem() {
  resetView();
  const current = item();
  view.game = new Game(current.fen === 'start' ? START : current.fen);
  view.stars = (current.stars || []).map(sq);
  if (current.tip) view.say = { text: current.tip };
  ui.panel();
  ui.orient(false);
  ui.board();
}

function markComplete() {
  const list = save.tab === 'learn' ? save.done : save.solved;
  const index = save.tab === 'learn' ? save.lesson : save.puzzle;
  if (!list.includes(index)) list.push(index);
  persist();
}

/** The board tour: tapping a square describes what is on it. */
export function describeSquare(square) {
  const piece = view.game.board[square];
  view.selected = piece ? square : -1;
  view.say = piece
    ? {
        title: `${NAME[piece.toLowerCase()]} ${colorOf(piece) === 'w' ? 'trắng' : 'đen'}, ô ${nameOf(square)}`,
        text: INFO[piece.toLowerCase()],
      }
    : {
        title: `Ô ${nameOf(square)}`,
        text: `Cột ${nameOf(square)[0]}, hàng ${nameOf(square)[1]}.`,
      };
  markComplete();
  ui.panel();
  ui.board();
}

export function collectStar(move) {
  const { game } = view;
  game.make(move);
  // Black never replies in these lessons.
  game.turn = 'w';
  game.ep = -1;
  view.lastMove = move;
  const before = view.stars.length;
  view.stars = view.stars.filter((s) => s !== move.to);
  const only = item().only;
  if (!view.stars.length) {
    view.locked = true;
    markComplete();
    view.say = {
      grade: 'great',
      title: 'Giỏi quá!',
      text: 'Con đã lấy hết sao. Sang bài tiếp theo nhé.',
    };
  } else if (view.stars.length < before) {
    view.say = { grade: 'great', title: 'Được 1 sao!', text: `Còn ${view.stars.length} sao nữa.` };
  } else if (!game.moves().some((m) => !only || m.piece === only)) {
    view.say = { grade: 'bad', title: 'Hết đường rồi', text: 'Bấm “Làm lại” để thử lại.' };
  }
  ui.panel();
  ui.board(move);
}

export function tryGoal(move) {
  const { game } = view;
  const current = item();
  game.make(move);
  view.lastMove = move;
  const status = game.status();
  const solved = {
    take: () => current.answer.includes(nameOf(move.from) + nameOf(move.to)),
    castle: () => !!move.castle,
    enpassant: () => !!move.enpassant,
    promote: () => !!move.promo,
    mate: () => status.reason === 'mate',
  }[current.goal]();
  view.locked = true;
  if (solved) {
    markComplete();
    view.say = {
      grade: 'great',
      title: 'Đúng rồi!',
      text:
        current.goal === 'mate'
          ? 'Chiếu hết! Vua đen không còn đường thoát.'
          : 'Thầy khen con. Làm tiếp nhé.',
    };
  } else {
    view.say = {
      grade: 'bad',
      title: status.reason === 'stalemate' ? 'Hết nước, hoà mất rồi!' : 'Chưa đúng',
      text: 'Quân sẽ trở về chỗ cũ. Con thử lại nhé.',
    };
    const { generation } = view;
    setTimeout(() => {
      if (generation !== view.generation) return;
      game.undo();
      view.lastMove = null;
      view.locked = false;
      ui.board();
    }, 1200);
  }
  ui.panel();
  ui.board(move);
}
