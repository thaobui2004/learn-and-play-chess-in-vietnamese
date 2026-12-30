// Side panel for lessons and puzzles.
import { LESSONS } from '../content/lessons.js';
import { PUZZLES } from '../content/puzzles.js';
import { save, persist, view, ui, item } from '../state.js';
import { openItem } from '../modes/study.js';
import { el, button } from './dom.js';
import { bubble } from './bubble.js';

export function studyPanel() {
  const learning = save.tab === 'learn';
  const list = learning ? LESSONS : PUZZLES;
  const key = learning ? 'lesson' : 'puzzle';
  const done = learning ? save.done : save.solved;
  const word = learning ? 'Bài' : 'Câu đố';
  const index = save[key];
  const current = item();
  const go = (next) => {
    save[key] = next;
    persist();
    openItem();
  };
  const showHint = () => {
    view.say = { title: 'Gợi ý', text: current.hint };
    ui.panel();
  };

  const dots = list.map((entry, i) =>
    el('button', {
      type: 'button',
      class: done.includes(i) ? 'done' : '',
      'aria-current': i === index ? 'step' : null,
      'aria-label': `${word} ${i + 1}: ${entry.title}${done.includes(i) ? ' (đã xong)' : ''}`,
      onclick: () => go(i),
    }),
  );

  return [
    el('div', { class: 'dots' }, ...dots),
    el('p', { class: 'eyebrow' }, `${word} ${index + 1} / ${list.length}`),
    el('h2', {}, current.title),
    ...(current.text || ['Trắng đi trước. Tìm nước đi tốt nhất.']).map((text) => el('p', {}, text)),
    bubble(),
    el(
      'div',
      { class: 'row' },
      button('Trước', () => go(index - 1), '', index === 0),
      button('Làm lại', openItem),
      !learning && button('Gợi ý', showHint),
      button(
        learning ? 'Bài tiếp' : 'Câu tiếp',
        () => go(index + 1),
        'solid',
        index === list.length - 1,
      ),
    ),
  ];
}
