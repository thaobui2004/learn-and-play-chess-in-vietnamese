// Turns taps on the board into selections and moves.
import { colorOf } from '../engine/game.js';
import { save, view, ui, item, isMatch, legalMoves } from '../state.js';
import { collectStar, tryGoal, describeSquare } from './study.js';
import { canMove, playMove } from './match.js';

function commit(move) {
  view.selected = -1;
  view.hintSquares = [];
  if (isMatch()) playMove(move);
  else if (save.tab === 'learn' && item().kind === 'stars') collectStar(move);
  else tryGoal(move);
}

export function onSquare(square) {
  if (save.tab === 'learn' && item().kind === 'tour') {
    describeSquare(square);
    return;
  }
  if (view.locked || view.thinking || view.pending || (isMatch() && !canMove())) return;

  if (view.selected >= 0) {
    const options = legalMoves().filter((m) => m.from === view.selected && m.to === square);
    if (options.length > 1) {
      ui.promote(options, commit);
      return;
    }
    if (options.length) {
      commit(options[0]);
      return;
    }
  }
  const own = colorOf(view.game.board[square]) === view.game.turn;
  view.selected = own && legalMoves().some((m) => m.from === square) ? square : -1;
  ui.board();
}
