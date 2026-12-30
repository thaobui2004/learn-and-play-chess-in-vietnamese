// Owns the board widget: picks 3D or flat, draws highlights, handles the toolbar.
import { createBoard2D } from './board2d.js';
import { hanging } from '../ai/coach.js';
import { save, view, item, isMatch, match, legalMoves } from '../state.js';

let board;
let flipped = false;

export function orient(value) {
  flipped = !!value;
  board.flip(flipped);
}

export function draw(animatedMove) {
  const { game, selected, lastMove, stars, hintSquares } = view;
  board.set(game.board, animatedMove);
  const status = isMatch() || item().kind === 'goal' ? game.status() : {};
  const targets =
    selected >= 0
      ? [
          ...new Set(
            legalMoves()
              .filter((m) => m.from === selected)
              .map((m) => m.to),
          ),
        ]
      : [];
  board.mark(
    {
      selected,
      stars,
      targets,
      last: lastMove ? [lastMove.from, lastMove.to] : [],
      check: status.check || status.reason === 'mate' ? game.kingSquare(game.turn) : -1,
      hint: hintSquares,
      danger: save.tab === 'coach' && match().danger ? hanging(game, match().human) : [],
    },
    game.board,
  );
}

function bindToolbar(document) {
  const top = document.getElementById('top');
  document.getElementById('flip').addEventListener('click', () => orient(!flipped));
  top.addEventListener('click', () => {
    const on = top.getAttribute('aria-pressed') !== 'true';
    top.setAttribute('aria-pressed', on);
    board.setTop(on);
  });
  document.getElementById('home').addEventListener('click', () => {
    top.setAttribute('aria-pressed', false);
    board.reset();
  });
}

export async function createBoard(onSquare) {
  const host = document.getElementById('board');
  try {
    const { createBoard3D } = await import('./board3d.js');
    board = createBoard3D(host, onSquare);
  } catch {
    // No WebGL or the 3D library did not load.
    host.textContent = '';
    board = createBoard2D(host, onSquare);
    host.classList.add('is-flat');
    document.querySelectorAll('[data-3d]').forEach((button) => (button.hidden = true));
  }
  bindToolbar(document);
}
