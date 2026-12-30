// Clears everything that belongs to the previous screen.
import { cancel } from '../ai/client.js';
import { view } from '../state.js';

export function resetView() {
  cancel();
  Object.assign(view, {
    generation: view.generation + 1,
    selected: -1,
    hintSquares: [],
    stars: [],
    lastMove: null,
    locked: false,
    thinking: false,
    pending: false,
    say: {},
  });
}
