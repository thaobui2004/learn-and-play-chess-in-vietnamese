// The speech bubble used by the teacher.
import { view } from '../state.js';
import { keepPlaying, takeBack } from '../modes/match.js';
import { el, button } from './dom.js';

const CAT = `<svg viewBox="0 0 70 70" aria-hidden="true"><path d="M20 24 18 7l11 9h8l11-9-2 17c3 12-4 18-13 18s-16-6-13-18ZM24 40c-9 6-12 14-10 26h34c2-11-1-20-9-26M48 64c14 2 19-8 12-15M29 66V55M37 66V55"/><circle cx="27" cy="26" r="2"/><circle cx="40" cy="26" r="2"/><path d="M29 32q5 4 9 0"/></svg>`;

export function bubble() {
  const { say } = view;
  if (!say.title && !say.text) return null;
  const cat = el('div', { class: 'cat' });
  cat.innerHTML = CAT;
  const choices =
    say.choose &&
    el(
      'div',
      { class: 'row' },
      button('Đi lại', takeBack, 'solid'),
      button('Cứ đi tiếp', keepPlaying),
    );
  return el(
    'div',
    { class: 'talk' },
    cat,
    el(
      'div',
      { class: `bubble ${say.grade || ''}`, role: 'status' },
      say.title && el('strong', {}, say.title),
      say.text && el('p', {}, say.text),
      say.reply && el('p', { class: 'reply' }, say.reply),
      choices,
    ),
  );
}
