// Bàn cờ 3D (three.js). Ô 0 = a8; cột = i & 7, hàng = i >> 3.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const posOf = i => new THREE.Vector3((i & 7) - 3.5, 0, (i >> 3) - 3.5);
const V = pts => pts.map(([x, y]) => new THREE.Vector2(x, y));
const BASE = [[0, 0], [.36, 0], [.37, .06], [.3, .1], [.3, .15]];

function grain(base, dark, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  let r = seed;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  x.strokeStyle = dark;
  for (let i = 0; i < 46; i++) {
    x.globalAlpha = .08 + rnd() * .14; x.lineWidth = .6 + rnd() * 2.4;
    const y = rnd() * 256;
    x.beginPath(); x.moveTo(0, y);
    x.bezierCurveTo(80, y + rnd() * 14 - 7, 170, y + rnd() * 14 - 7, 256, y + rnd() * 10 - 5);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function pieceBuilder() {
  const lathe = (pts, mat) => new THREE.Mesh(new THREE.LatheGeometry(V([...BASE, ...pts]), 32), mat);
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const ball = r => new THREE.SphereGeometry(r, 20, 14);
  return (type, mat, white) => {
    const g = new THREE.Group();
    if (type === 'p') {
      g.add(lathe([[.2, .2], [.11, .46], [.19, .5], [.1, .53], [0, .53]], mat));
      add(g, ball(.16), mat, 0, .66);
    } else if (type === 'r') {
      g.add(lathe([[.25, .22], [.2, .6], [.29, .66], [.29, .78], [0, .78]], mat));
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3;
        const t = add(g, new THREE.BoxGeometry(.15, .13, .09), mat, Math.cos(a) * .23, .83, Math.sin(a) * .23);
        t.rotation.y = Math.PI / 2 - a;
      }
    } else if (type === 'b') {
      g.add(lathe([[.22, .22], [.1, .62], [.2, .66], [.11, .7], [.19, .83], [.17, .96], [.07, 1.08], [0, 1.1]], mat));
      add(g, ball(.06), mat, 0, 1.13);
    } else if (type === 'q') {
      g.add(lathe([[.24, .22], [.11, .8], [.23, .86], [.13, .9], [.23, 1.12], [.12, 1.1], [0, 1.16]], mat));
      for (let k = 0; k < 8; k++) add(g, ball(.045), mat, Math.cos(k * Math.PI / 4) * .2, 1.14, Math.sin(k * Math.PI / 4) * .2);
      add(g, ball(.08), mat, 0, 1.22);
    } else if (type === 'k') {
      g.add(lathe([[.25, .22], [.13, .86], [.24, .92], [.15, .96], [.23, 1.18], [.08, 1.23], [0, 1.23]], mat));
      add(g, new THREE.BoxGeometry(.07, .28, .07), mat, 0, 1.36);
      add(g, new THREE.BoxGeometry(.2, .07, .07), mat, 0, 1.39);
    } else {
      g.add(lathe([[.27, .2], [.25, .26], [0, .26]], mat));
      const s = new THREE.Shape();
      s.moveTo(-.2, .24); s.lineTo(.2, .24);
      s.quadraticCurveTo(.25, .55, .06, .68); s.lineTo(.29, .62); s.lineTo(.34, .74);
      s.quadraticCurveTo(.22, .92, .07, .99); s.lineTo(.05, 1.12); s.lineTo(-.05, 1.0);
      s.quadraticCurveTo(-.3, .86, -.26, .55); s.quadraticCurveTo(-.25, .38, -.2, .24);
      const head = add(g, new THREE.ExtrudeGeometry(s, { depth: .18, bevelEnabled: true, bevelSize: .035, bevelThickness: .04, bevelSegments: 3 }), mat, 0, 0, -.09);
      // Mã quay nghiêng, hướng nhẹ về phía đối phương
      g.rotation.y = white ? .5 : Math.PI + .5;
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  };
}

export function createBoard3D(host, onSquare) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Bàn cờ vua ba chiều. Chạm vào quân rồi chạm vào ô muốn đến.');
  host.append(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b100b');
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);
  scene.add(new THREE.HemisphereLight('#fff4e0', '#3a2418', 1.5));
  const sun = new THREE.DirectionalLight('#fff0d8', 2.1);
  sun.position.set(-5, 10, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  scene.add(sun);

  const std = o => new THREE.MeshStandardMaterial(o);
  const frameMat = std({ map: grain('#6b3219', '#2a0e05', 7), roughness: .5 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(9.1, .5, 9.1), frameMat);
  frame.position.y = -.27; frame.receiveShadow = true; scene.add(frame);
  const light = [1, 2, 3].map(n => std({ map: grain('#ecd9b4', '#a67c45', n * 91), roughness: .55 }));
  const dark = [1, 2, 3].map(n => std({ map: grain('#97502c', '#3f1c0c', n * 57), roughness: .5 }));
  const squares = [];
  const tile = new THREE.BoxGeometry(1, .06, 1);
  for (let i = 0; i < 64; i++) {
    const m = new THREE.Mesh(tile, ((i & 7) + (i >> 3)) % 2 ? dark[i % 3] : light[i % 3]);
    m.position.copy(posOf(i)).setY(-.03); m.receiveShadow = true; m.userData.square = i;
    scene.add(m); squares.push(m);
  }

  const labels = [];
  const label = (text, x, z) => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#f0dcb0'; g.font = 'italic 600 62px "Playfair Display", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 48, 48);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.45, .45), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, -.015, z); scene.add(m); labels.push(m);
  };
  const drawLabels = () => {
    for (const m of labels.splice(0)) scene.remove(m);
    for (let k = 0; k < 8; k++) for (const s of [-4.27, 4.27]) { label('abcdefgh'[k], k - 3.5, s); label(8 - k, s, k - 3.5); }
  };
  document.fonts?.ready.then(() => { drawLabels(); setFlip(flipped); });

  const mats = {
    w: std({ color: '#f1e7d2', roughness: .32, metalness: .05 }),
    b: std({ color: '#4a3226', roughness: .3, metalness: .15 }),
  };
  const build = pieceBuilder();
  const pieces = new Map();
  const make = (p, i) => {
    const white = p === p.toUpperCase(), g = build(p.toLowerCase(), mats[white ? 'w' : 'b'], white);
    g.position.copy(posOf(i));
    g.userData = { square: i, piece: p };
    scene.add(g); pieces.set(i, g);
    return g;
  };

  const marks = new THREE.Group(); scene.add(marks);
  const flat = (geo, color, opacity) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    return m;
  };
  const geo = {
    dot: new THREE.CircleGeometry(.15, 24), ring: new THREE.RingGeometry(.38, .48, 40),
    plate: new THREE.PlaneGeometry(.98, .98), star: (() => {
      const s = new THREE.Shape();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? .15 : .36, a = Math.PI / 2 + k * Math.PI / 5;
        s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
      }
      return new THREE.ShapeGeometry(s);
    })(),
  };
  const put = (shape, i, color, opacity = .9, y = .012) => {
    const m = flat(geo[shape], color, opacity);
    m.position.copy(posOf(i)).setY(y); marks.add(m);
  };

  let flipped = false, top = false, azimuth = 0, elevation = .97, zoom = 1, anims = [], queued = false;
  function place() {
    const a = camera.aspect, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = (4.95 / (t * Math.min(1, a)) + (top ? .3 : .5)) * zoom;
    const e = top ? 1.5607 : elevation;
    camera.position.set(Math.sin(azimuth) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(azimuth) * Math.cos(e) * d);
    camera.lookAt(0, 0, top ? 0 : .35);
  }
  function frameLoop(now) {
    queued = false;
    anims = anims.filter(a => {
      const k = Math.min(1, (now - a.start) / 320), s = k * k * (3 - 2 * k);
      a.obj.position.lerpVectors(a.from, a.to, s);
      a.obj.position.y = Math.sin(Math.PI * Math.max(0, s)) * a.hop;
      return k < 1;
    });
    renderer.render(scene, camera);
    if (anims.length) draw();
  }
  function draw() { if (!queued) { queued = true; requestAnimationFrame(frameLoop); } }
  function setFlip(f) {
    flipped = f; azimuth = f ? Math.PI : 0;
    for (const l of labels) l.rotation.z = f ? Math.PI : 0;
    place(); draw();
  }
  drawLabels();

  new ResizeObserver(() => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix(); place(); draw();
  }).observe(host);

  // Kéo để xoay, chụm để phóng to, chạm để chọn ô
  const ray = new THREE.Raycaster(), pointers = new Map();
  let moved = 0, pinch = 0;
  canvas.addEventListener('pointerdown', e => {
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 1) moved = 0; else moved = 99;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom = THREE.MathUtils.clamp(zoom * pinch / dist, .65, 1.3);
      pinch = dist;
    } else {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved < 8) return;
      azimuth -= dx * .008;
      if (!top) elevation = THREE.MathUtils.clamp(elevation + dy * .006, .45, 1.45);
    }
    place(); draw();
  });
  const release = e => { pointers.delete(e.pointerId); pinch = 0; };
  canvas.addEventListener('pointercancel', e => { release(e); moved = 99; });
  canvas.addEventListener('pointerup', e => {
    const single = pointers.size === 1;
    release(e);
    if (!single || moved >= 8) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hit = ray.intersectObjects([...squares, ...pieces.values()], true)[0];
    if (!hit) return;
    let o = hit.object;
    while (o && o.userData.square === undefined) o = o.parent;
    if (o) onSquare(o.userData.square);
  });
  canvas.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    zoom = THREE.MathUtils.clamp(zoom + e.deltaY * .004, .65, 1.3); place(); draw();
  }, { passive: false });

  return {
    set(board, move) {
      // Đặt quân đang lướt vào đúng ô trước khi vẽ thế cờ mới
      for (const a of anims) a.obj.position.copy(a.to);
      anims = [];
      let flying = null;
      if (move && pieces.has(move.from)) { flying = pieces.get(move.from); pieces.delete(move.from); }
      for (const [i, g] of pieces) if (board[i] !== g.userData.piece) { scene.remove(g); pieces.delete(i); }
      if (flying) {
        if (flying.userData.piece !== board[move.to]) { scene.remove(flying); flying = make(board[move.to], move.to); }
        if (pieces.has(move.to) && pieces.get(move.to) !== flying) { scene.remove(pieces.get(move.to)); }
        pieces.set(move.to, flying); flying.userData.square = move.to;
      }
      // Xe khi nhập thành cũng lướt đi
      const rook = move?.castle ? (move.castle === 'k' ? [move.to + 1, move.to - 1] : [move.to - 2, move.to + 1]) : null;
      if (rook && pieces.has(rook[0])) {
        const g = pieces.get(rook[0]); pieces.delete(rook[0]); pieces.set(rook[1], g); g.userData.square = rook[1];
        anims.push({ obj: g, from: posOf(rook[0]), to: posOf(rook[1]), hop: .9, start: performance.now() });
      }
      for (const [i, g] of pieces) if (board[i] !== g.userData.piece) { scene.remove(g); pieces.delete(i); }
      board.forEach((p, i) => { if (p && !pieces.has(i)) make(p, i); });
      if (flying) anims.push({ obj: flying, from: posOf(move.from), to: posOf(move.to), hop: flying.userData.piece.toLowerCase() === 'n' ? 1.1 : .25, start: performance.now() });
      draw();
    },
    mark({ selected = -1, targets = [], last = [], check = -1, stars = [], hint = [], danger = [] } = {}, board) {
      for (const m of [...marks.children]) { m.material.dispose(); marks.remove(m); }
      for (const i of last) put('plate', i, '#e8b33c', .32, .006);
      if (selected >= 0) put('plate', selected, '#3f8f6b', .65, .008);
      if (check >= 0) put('plate', check, '#d8321f', .7, .009);
      for (const i of targets) board[i] ? put('ring', i, '#1f7a55') : put('dot', i, '#1f7a55', .8);
      for (const i of stars) put('star', i, '#ffb400', 1, .02);
      for (const i of danger) put('ring', i, '#e0341f', .95, .016);
      for (const i of hint) { put('plate', i, '#2f7fd6', .55, .01); put('ring', i, '#1d5fb0', 1, .018); }
      draw();
    },
    flip: setFlip,
    setTop(v) { top = v; place(); draw(); },
    reset() { zoom = 1; elevation = .97; top = false; setFlip(flipped); },
  };
}
