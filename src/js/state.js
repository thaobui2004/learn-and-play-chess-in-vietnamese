// Saved progress and the state of the screen being shown.
import { Game } from './engine/game.js';
import { LESSONS } from './content/lessons.js';
import { PUZZLES } from './content/puzzles.js';

const STORAGE_KEY = 'covua-v1';
export const TABS = ['learn', 'puzzles', 'coach', 'play'];

const newMatch = () => ({ moves: [], human: 'w', level: 2, friend: false });

export const save = {
  tab: 'learn',
  lesson: 0,
  puzzle: 0,
  done: [],
  solved: [],
  play: newMatch(),
  coach: { ...newMatch(), danger: true },
  autoFlip: false,
};
try {
  Object.assign(save, JSON.parse(localStorage.getItem(STORAGE_KEY)) || {});
} catch {
  // Storage can be unavailable or corrupt; start fresh.
}

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Progress is a convenience; the app works without it.
  }
}

export const view = {
  game: new Game(),
  selected: -1,
  lastMove: null,
  stars: [],
  hintSquares: [],
  generation: 0, // bumped on every screen change to discard delayed callbacks
  locked: false,
  thinking: false,
  pending: false,
  say: {},
};

/** Redraw hooks, filled in by main.js. */
export const ui = { panel: () => {}, board: () => {}, orient: () => {}, promote: () => {} };

export const isMatch = () => save.tab === 'play' || save.tab === 'coach';
export const match = () => save[save.tab];
export const item = () => (save.tab === 'learn' ? LESSONS[save.lesson] : PUZZLES[save.puzzle]);
export const vsComputer = () => save.tab === 'coach' || !match().friend;

export function legalMoves() {
  const moves = view.game.moves();
  if (save.tab === 'learn' && item().only) return moves.filter((m) => m.piece === item().only);
  return moves;
}
