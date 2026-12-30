// Entry point: wires the board, the side panel and the tabs together.
import { startWorker } from './ai/client.js';
import { LESSONS } from './content/lessons.js';
import { PUZZLES } from './content/puzzles.js';
import { save, persist, ui, isMatch, TABS } from './state.js';
import { createBoard, draw, orient } from './board/view.js';
import { onSquare } from './modes/input.js';
import { openItem } from './modes/study.js';
import { openMatch } from './modes/match.js';
import { studyPanel } from './ui/study-panel.js';
import { matchPanel } from './ui/match-panel.js';
import { askPromotion, closePromotion } from './ui/promotion.js';

const tabs = document.querySelectorAll('[role=tab]');

function renderPanel() {
  const content = isMatch() ? matchPanel() : studyPanel();
  document.getElementById('panel').replaceChildren(...content.filter(Boolean));
  tabs.forEach((tab) => tab.setAttribute('aria-selected', tab.dataset.tab === save.tab));
}

function open() {
  if (isMatch()) openMatch();
  else openItem();
}

async function start() {
  Object.assign(ui, { panel: renderPanel, board: draw, orient, promote: askPromotion });
  const fromHash = location.hash.slice(1);
  if (TABS.includes(fromHash)) save.tab = fromHash;
  document.getElementById('n-learn').textContent = `${LESSONS.length} bài học`;
  document.getElementById('n-puzzles').textContent = `${PUZZLES.length} câu đố`;
  tabs.forEach((tab) =>
    tab.addEventListener('click', () => {
      save.tab = tab.dataset.tab;
      persist();
      closePromotion();
      open();
    }),
  );
  startWorker();
  await createBoard(onSquare);
  open();
}

start();
