import { Game, START, sq, nameOf, colorOf, other } from './engine.js';
import { NAME, VALUE, hanging, describe } from './ai.js';
import { replay, runTask } from './tasks.js';
import { LESSONS, PUZZLES } from './content.js';
import { createBoard2D } from './board2d.js';

const $ = id => document.getElementById(id);
const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const glyph = t => GLYPH[t] + '\uFE0E';
const LEVELS = { 1: 'Rất dễ', 2: 'Dễ', 3: 'Vừa', 4: 'Khó' };
const INFO = {
  k: 'Đi 1 ô mọi hướng. Mất Vua là thua.', q: 'Đi thẳng và chéo, mạnh nhất. Đáng 9 điểm.',
  r: 'Đi thẳng ngang, dọc. Đáng 5 điểm.', b: 'Đi chéo. Đáng 3 điểm.',
  n: 'Đi hình chữ L, nhảy qua quân. Đáng 3 điểm.', p: 'Tiến thẳng, ăn chéo. Đáng 1 điểm.',
};

// ---------- Lưu tiến độ ----------
const KEY = 'covua-v1';
const fresh = () => ({ moves: [], human: 'w', level: 2, friend: false });
let save = { tab: 'learn', lesson: 0, puzzle: 0, done: [], solved: [], play: fresh(), coach: { ...fresh(), danger: true }, autoFlip: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

// ---------- Trạng thái đang hiển thị ----------
let game = new Game(), selected = -1, lastMove = null, stars = [], hintSquares = [], view = 0;
let locked = false, thinking = false, say = { title: '', text: '', grade: '' }, pending = false;

// ---------- Máy tính toán trong luồng riêng ----------
let worker = null, seq = 0;
const waiting = new Map();
const local = msg => setTimeout(() => { const cb = waiting.get(msg.id); waiting.delete(msg.id); cb?.(runTask(msg)); }, 30);
function startWorker() {
  try {
    worker = new Worker(new URL('./ai-worker.js', import.meta.url), { type: 'module' });
    let ready = false;
    worker.onmessage = ({ data }) => {
      if (data.ready) { ready = true; return; }
      const cb = waiting.get(data.id); waiting.delete(data.id); cb?.(data.result);
    };
    worker.onerror = () => {
      worker = null;
      for (const [, cb] of waiting) local(cb.msg);
    };
  } catch { worker = null; }
}
function ask(data) {
  const id = ++seq, at = view, msg = { ...data, id };
  return new Promise(resolve => {
    const cb = r => { if (at === view) resolve(r); };
    cb.msg = msg;
    waiting.set(id, cb);
    worker ? worker.postMessage(msg) : local(msg);
  });
}
// Đổi màn hình hay đi lại: bỏ mọi việc máy đang tính
function cancel() {
  view++;
  if (waiting.size && worker) { worker.terminate(); startWorker(); }
  waiting.clear();
  thinking = false; pending = false;
}

// ---------- Bàn cờ ----------
let board, facing = false;
const turn = f => { facing = !!f; board.flip(facing); };
async function makeBoard() {
  const host = $('board');
  try {
    const { createBoard3D } = await import('./board3d.js');
    board = createBoard3D(host, onSquare);
  } catch {
    host.textContent = '';
    board = createBoard2D(host, onSquare);
    host.classList.add('is-flat');
    $('tools').querySelectorAll('[data-3d]').forEach(b => (b.hidden = true));
  }
}

const isPlay = () => save.tab === 'play' || save.tab === 'coach';
const match = () => save[save.tab];
const item = () => (save.tab === 'learn' ? LESSONS[save.lesson] : PUZZLES[save.puzzle]);

function legal() {
  const ms = game.moves();
  if (save.tab === 'learn' && item().only) return ms.filter(m => m.piece === item().only);
  return ms;
}

function myTurn() {
  if (locked || thinking || pending) return false;
  if (!isPlay()) return true;
  if (game.status().over) return false;
  return (save.tab === 'play' && match().friend) || game.turn === match().human;
}

function paint(anim) {
  board.set(game.board, anim);
  const status = isPlay() || item().kind === 'goal' ? game.status() : {};
  const checked = status.check || status.reason === 'mate';
  board.mark({
    selected, stars,
    targets: selected >= 0 ? [...new Set(legal().filter(m => m.from === selected).map(m => m.to))] : [],
    last: lastMove ? [lastMove.from, lastMove.to] : [],
    check: checked ? game.kingSquare(game.turn) : -1,
    hint: hintSquares,
    danger: save.tab === 'coach' && match().danger ? hanging(game, match().human) : [],
  }, game.board);
}

function onSquare(i) {
  if (save.tab === 'learn' && item().kind === 'tour') {
    const p = game.board[i];
    selected = p ? i : -1;
    say = p ? { title: `${NAME[p.toLowerCase()]} ${colorOf(p) === 'w' ? 'trắng' : 'đen'}, ô ${nameOf(i)}`, text: INFO[p.toLowerCase()] }
      : { title: `Ô ${nameOf(i)}`, text: `Cột ${nameOf(i)[0]}, hàng ${nameOf(i)[1]}.` };
    if (!save.done.includes(save.lesson)) { save.done.push(save.lesson); persist(); }
    renderPanel(); paint(); return;
  }
  if (!myTurn()) return;
  if (selected >= 0) {
    const options = legal().filter(m => m.from === selected && m.to === i);
    if (options.length) {
      if (options.length > 1) return promote(options);
      return doMove(options[0]);
    }
  }
  selected = colorOf(game.board[i]) === game.turn && legal().some(m => m.from === i) ? i : -1;
  paint();
}

function promote(options) {
  const box = $('promo');
  box.hidden = false;
  box.querySelectorAll('button').forEach(b => (b.onclick = () => {
    box.hidden = true;
    doMove(options.find(m => m.promo === b.value));
  }));
  box.querySelector('button').focus();
}

function doMove(m) {
  selected = -1; hintSquares = [];
  if (save.tab === 'learn' && item().kind === 'stars') return starMove(m);
  if (!isPlay()) return goalMove(m);
  return matchMove(m);
}

function starMove(m) {
  game.make(m); game.turn = 'w'; game.ep = -1; lastMove = m;
  const had = stars.length;
  stars = stars.filter(s => s !== m.to);
  if (!stars.length) {
    locked = true;
    if (!save.done.includes(save.lesson)) save.done.push(save.lesson);
    persist();
    say = { grade: 'great', title: 'Giỏi quá!', text: 'Con đã lấy hết sao. Sang bài tiếp theo nhé.' };
  } else if (stars.length < had) say = { grade: 'great', title: 'Được 1 sao!', text: `Còn ${stars.length} sao nữa.` };
  else if (!game.moves().some(x => !item().only || x.piece === item().only)) say = { grade: 'bad', title: 'Hết đường rồi', text: 'Bấm “Làm lại” để thử lại.' };
  renderPanel(); paint(m);
}

function goalMove(m) {
  const x = item(), uci = nameOf(m.from) + nameOf(m.to);
  game.make(m); lastMove = m;
  const st = game.status();
  const ok = x.goal === 'take' ? x.answer.includes(uci) : x.goal === 'castle' ? !!m.castle
    : x.goal === 'enpassant' ? !!m.enpassant : x.goal === 'promote' ? !!m.promo : st.reason === 'mate';
  locked = true;
  if (ok) {
    const list = save.tab === 'learn' ? save.done : save.solved, n = save.tab === 'learn' ? save.lesson : save.puzzle;
    if (!list.includes(n)) list.push(n);
    persist();
    say = { grade: 'great', title: 'Đúng rồi!', text: x.goal === 'mate' ? 'Chiếu hết! Vua đen không còn đường thoát.' : 'Thầy khen con. Làm tiếp nhé.' };
  } else {
    say = { grade: 'bad', title: st.reason === 'stalemate' ? 'Hết nước, hoà mất rồi!' : 'Chưa đúng', text: 'Quân sẽ trở về chỗ cũ. Con thử lại nhé.' };
    const at = view;
    setTimeout(() => {
      if (at !== view) return;
      game.undo(); lastMove = null; locked = false; paint();
    }, 1200);
  }
  renderPanel(); paint(m);
}

// ---------- Ván đấu ----------
const vsComputer = () => save.tab === 'coach' || !match().friend;

async function matchMove(m) {
  const s = match(), coach = save.tab === 'coach', before = s.moves.slice();
  game.make(m); s.moves.push(m); lastMove = m; persist();
  if (!coach) {
    say = {};
    renderPanel(); paint(m);
    if (s.friend && save.autoFlip && !game.status().over) turn(game.turn === 'b');
    return computerTurn();
  }
  pending = true;
  say = { title: 'Thầy đang xem nước của con…', text: '' };
  renderPanel(); paint(m);
  const r = await ask({ task: 'review', moves: before, move: m });
  pending = false;
  say = r;
  if (r.grade === 'bad' && !game.status().over) {
    // Dừng lại để người học chọn đi lại hay đi tiếp
    pending = true;
    hintSquares = [];
    say = { ...r, choose: true };
    renderPanel(); paint();
    return;
  }
  renderPanel(); paint();
  computerTurn();
}

async function computerTurn() {
  const s = match();
  if (!vsComputer() || game.turn === s.human || game.status().over || thinking) return;
  thinking = true; renderPanel();
  const [r] = await Promise.all([ask({ task: 'move', moves: s.moves, level: s.level }), new Promise(ok => setTimeout(ok, 450))]);
  if (!thinking) return;
  thinking = false;
  game.make(r.move); s.moves.push(r.move); lastMove = r.move; persist();
  if (save.tab === 'coach') say = { ...say, reply: r.text };
  renderPanel(); paint(r.move);
}

function takeBack() {
  const s = match();
  cancel();
  let n = 1;
  if (vsComputer()) {
    n = game.turn === s.human ? 2 : 1;
    if (s.moves.length < n) return openMatch();
  }
  s.moves.splice(-n);
  persist(); openMatch({ title: 'Đã đi lại', text: 'Con nghĩ kỹ rồi đi nhé.' });
}

async function getHint() {
  if (!myTurn()) return;
  pending = true;
  say = { title: 'Thầy đang nghĩ…', text: '' }; renderPanel();
  const r = await ask({ task: 'hint', moves: match().moves });
  pending = false;
  say = { grade: 'ok', title: 'Gợi ý', text: r.text };
  selected = -1; hintSquares = [r.move.from, r.move.to];
  renderPanel(); paint();
}

function openMatch(message) {
  cancel();
  const s = match();
  game = replay(s.moves);
  selected = -1; hintSquares = []; stars = []; locked = false;
  lastMove = s.moves.at(-1) || null;
  say = message || (save.tab === 'coach'
    ? { title: s.moves.length ? 'Mình chơi tiếp nhé' : 'Chào con, thầy đây!', text: 'Ba việc đầu ván: chiếm trung tâm, đưa Mã và Tượng ra, rồi nhập thành. Thầy sẽ nhận xét từng nước của con.' }
    : {});
  renderPanel();
  turn(s.friend && save.tab === 'play' ? save.autoFlip && game.turn === 'b' : s.human === 'b');
  paint();
  computerTurn();
}

function openItem() {
  cancel();
  const x = item();
  game = new Game(x.fen === 'start' ? START : x.fen);
  selected = -1; hintSquares = []; lastMove = null; locked = false; say = {};
  stars = (x.stars || []).map(sq);
  if (x.tip) say = { text: x.tip };
  renderPanel(); turn(false); paint();
}

const open = () => (isPlay() ? openMatch() : openItem());

// ---------- Khung bên trái ----------
const RESULT = {
  stalemate: 'Hoà: hết nước đi mà không bị chiếu.', material: 'Hoà: không đủ quân để chiếu hết.',
  fifty: 'Hoà: 50 nước không ăn quân, không đi Tốt.', repetition: 'Hoà: thế cờ lặp lại 3 lần.',
};

function turnText() {
  const s = match(), st = game.status(), side = c => (c === 'w' ? 'Trắng' : 'Đen');
  if (st.over) {
    if (st.reason !== 'mate') return ['Ván cờ hoà.', RESULT[st.reason]];
    const title = vsComputer() ? (st.winner === s.human ? 'Con thắng rồi!' : 'Máy thắng ván này.') : `${side(st.winner)} thắng!`;
    return [title, `Chiếu hết: Vua ${side(other(st.winner)).toLowerCase()} không còn cách thoát.`];
  }
  const check = st.check ? 'Đang bị chiếu! Hãy cứu Vua.' : 'Chạm một quân, rồi chạm ô muốn đến.';
  if (thinking) return ['Máy đang nghĩ…', 'Đợi một chút nhé.'];
  if (!vsComputer()) return [`Lượt của ${side(game.turn)}.`, check];
  return game.turn === s.human ? [`Lượt của con. Con cầm ${side(s.human)}.`, check] : ['Lượt của máy.', ''];
}

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter(k => k != null && k !== false));
  return n;
};
const button = (label, onclick, cls = '', disabled = false) => el('button', { type: 'button', class: 'btn ' + cls, onclick, disabled }, label);

const CAT = `<svg viewBox="0 0 70 70" aria-hidden="true"><path d="M20 24 18 7l11 9h8l11-9-2 17c3 12-4 18-13 18s-16-6-13-18ZM24 40c-9 6-12 14-10 26h34c2-11-1-20-9-26M48 64c14 2 19-8 12-15M29 66V55M37 66V55"/><circle cx="27" cy="26" r="2"/><circle cx="40" cy="26" r="2"/><path d="M29 32q5 4 9 0"/></svg>`;

function bubble() {
  if (!say.title && !say.text) return null;
  const cat = el('div', { class: 'cat' });
  cat.innerHTML = CAT;
  return el('div', { class: 'talk' }, cat, el('div', { class: `bubble ${say.grade || ''}`, role: 'status' },
    say.title && el('strong', {}, say.title), say.text && el('p', {}, say.text), say.reply && el('p', { class: 'reply' }, say.reply),
    say.choose && el('div', { class: 'row' },
      button('Đi lại', takeBack, 'solid'),
      button('Cứ đi tiếp', () => { pending = false; say = { ...say, choose: false }; renderPanel(); computerTurn(); }))));
}

function lessonPanel() {
  const list = save.tab === 'learn' ? LESSONS : PUZZLES, key = save.tab === 'learn' ? 'lesson' : 'puzzle';
  const done = save.tab === 'learn' ? save.done : save.solved, n = save[key], x = item(), word = save.tab === 'learn' ? 'Bài' : 'Câu đố';
  const go = k => { save[key] = k; persist(); openItem(); };
  return [
    el('div', { class: 'dots' }, ...list.map((l, k) => el('button', {
      type: 'button', class: done.includes(k) ? 'done' : '', 'aria-current': k === n ? 'step' : null,
      'aria-label': `${word} ${k + 1}: ${l.title}${done.includes(k) ? ' (đã xong)' : ''}`, onclick: () => go(k),
    }))),
    el('p', { class: 'eyebrow' }, `${word} ${n + 1} / ${list.length}`),
    el('h2', {}, x.title),
    ...(x.text || ['Trắng đi trước. Tìm nước đi tốt nhất.']).map(t => el('p', {}, t)),
    bubble(),
    el('div', { class: 'row' },
      button('Trước', () => go(n - 1), '', n === 0),
      button('Làm lại', openItem),
      save.tab === 'puzzles' && button('Gợi ý', () => { say = { title: 'Gợi ý', text: x.hint }; renderPanel(); }),
      button(save.tab === 'learn' ? 'Bài tiếp' : 'Câu tiếp', () => go(n + 1), 'solid', n === list.length - 1)),
  ];
}

function select(id, label, options, value, onchange) {
  const s = el('select', { id, onchange: e => onchange(e.target.value) },
    ...options.map(([v, t]) => el('option', { value: v, selected: String(v) === String(value) }, t)));
  return el('label', { class: 'field', for: id }, el('span', {}, label), s);
}
function check(id, label, value, onchange) {
  return el('label', { class: 'tick', for: id }, el('input', { type: 'checkbox', id, checked: value, onchange: e => onchange(e.target.checked) }), label);
}

function sideBox(c) {
  const s = match(), taken = [];
  for (const m of s.moves) if (m.captured && colorOf(m.captured) !== c) taken.push(m.captured.toLowerCase());
  taken.sort((a, b) => VALUE[b] - VALUE[a]);
  return el('div', { class: 'side' + (game.turn === c && !game.status().over ? ' on' : '') },
    el('b', {}, el('i', { class: 'disc ' + c }), c === 'w' ? 'Trắng' : 'Đen'),
    el('span', { class: 'taken' }, taken.length ? taken.map(glyph).join(' ') : 'chưa ăn quân'));
}

function restart(next = {}) {
  const s = match();
  Object.assign(s, next, { moves: [] });
  persist(); openMatch();
}
let armed = 0;
function newGame(e) {
  // Ván dài: bấm hai lần để khỏi mất ván do lỡ tay
  if (match().moves.length > 4 && !game.status().over && Date.now() - armed > 3000) {
    armed = Date.now(); e.target.textContent = 'Bấm lần nữa để bỏ ván'; return;
  }
  armed = 0; restart();
}

function history() {
  const rows = [];
  match().moves.forEach((m, i) => {
    if (i % 2 === 0) rows.push([describe(m)]); else rows.at(-1).push(describe(m));
  });
  if (!rows.length) return null;
  return el('details', { class: 'log' }, el('summary', {}, 'Biên bản ván cờ'),
    el('ol', {}, ...rows.map(r => el('li', {}, el('span', {}, r[0]), el('span', {}, r[1] || '')))));
}

function matchPanel() {
  const s = match(), coach = save.tab === 'coach', [title, text] = turnText();
  const opponents = coach ? [1, 2, 3].map(l => [l, 'Máy, ' + LEVELS[l].toLowerCase()])
    : [...[1, 2, 3, 4].map(l => [l, 'Máy, ' + LEVELS[l].toLowerCase()]), ['friend', 'Bạn bè, chung một máy']];
  return [
    el('p', { class: 'eyebrow' }, coach ? 'Chơi thật, có thầy bên cạnh' : 'Ván cờ thật'),
    el('div', { class: 'turn', role: 'status' }, el('h2', {}, title), el('p', {}, text)),
    coach && bubble(),
    el('div', { class: 'sides' }, sideBox('w'), sideBox('b')),
    el('div', { class: 'row' },
      coach && button('Gợi ý', getHint, 'solid', !myTurn()),
      button('Đi lại', takeBack, '', !s.moves.some((_, i) => !vsComputer() || (i % 2 === 0) === (s.human === 'w'))),
      button('Ván mới', newGame)),
    select('opp', 'Đối thủ', opponents, s.friend && !coach ? 'friend' : s.level,
      v => restart(v === 'friend' ? { friend: true } : { friend: false, level: +v })),
    (coach || !s.friend) && select('color', 'Con cầm quân', [['w', 'Trắng (đi trước)'], ['b', 'Đen']], s.human, v => restart({ human: v })),
    coach && check('danger', 'Khoanh đỏ quân của con đang có thể bị ăn', s.danger, v => { s.danger = v; persist(); paint(); }),
    !coach && s.friend && check('autoflip', 'Xoay bàn theo lượt', save.autoFlip, v => { save.autoFlip = v; persist(); turn(v && game.turn === 'b'); }),
    history(),
    el('div', { class: 'notes' },
      el('p', {}, el('em', {}, 'Kết thúc. '), 'Chiếu hết là thắng. Hết nước mà không bị chiếu là hoà.'),
      el('p', {}, el('em', {}, 'Giá trị quân. '), 'Tốt 1, Mã 3, Tượng 3, Xe 5, Hậu 9.')),
  ];
}

function renderPanel() {
  $('panel').replaceChildren(...(isPlay() ? matchPanel() : lessonPanel()).filter(Boolean));
  document.querySelectorAll('[role=tab]').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === save.tab));
}

// ---------- Khởi động ----------
async function start() {
  if (location.hash && ['learn', 'puzzles', 'play', 'coach'].includes(location.hash.slice(1))) save.tab = location.hash.slice(1);
  $('n-learn').textContent = `${LESSONS.length} bài học`;
  $('n-puzzles').textContent = `${PUZZLES.length} câu đố`;
  document.querySelectorAll('[role=tab]').forEach(t => t.addEventListener('click', () => {
    save.tab = t.dataset.tab; persist(); $('promo').hidden = true; open();
  }));
  $('flip').addEventListener('click', () => turn(!facing));
  $('top').addEventListener('click', e => {
    const on = e.target.getAttribute('aria-pressed') !== 'true';
    e.target.setAttribute('aria-pressed', on); board.setTop(on);
  });
  $('home').addEventListener('click', () => { $('top').setAttribute('aria-pressed', false); board.reset(); });
  startWorker();
  await makeBoard();
  open();
}
start();
