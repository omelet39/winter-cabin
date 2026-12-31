// 小木屋場景：880x334 的像素畫布。座標都是世界像素，x 從 -PAD 到 XR，y 從 -TOP 到 BOT，牆腳在 y=168。
const Scene = (() => {
  const CW = 880, H = 334, PAD = 187, TOP = 26, XR = CW - PAD, BOT = H - TOP, LANE = 208;
  // 各組家具相對原始繪製座標的位移：要搬家具改這裡，app.js 的熱區也要跟著改
  const AT = { desk: [-86, 0], win: [26, 0], cattree: [-234, -34], shelf: [80, 0], fire: [80, 0], chair: [54, 14], table: [156, 14], gram: [92, 0], tree: [-204, -32], jars: [17, 0], robe: [0, 0] };
  const at = (c, k, fn) => { c.save(); c.translate(...AT[k]); fn(); c.restore(); };
  const cv = document.getElementById('scene'), g = cv.getContext('2d');
  cv.width = CW; cv.height = H; g.imageSmoothingEnabled = false; g.translate(PAD, TOP);
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const S = {
    t: 0, fire: 1, lamp: true, tree: true, weather: 0, music: false, logs: 0, papers: 2,
    p: { x: 380, y: 261, dir: 1, pose: 'warm', path: [], cb: null, f: 0, cozy: false, nap: false, pj: false, act: '', actT: 0, gap: 60, swap: 0, sip: 0, thirst: 40 },
    cat: { awake: 0 }, glow: 1, day: 0, dayTo: 0, door: 0, doorTo: 0, robe: 0, robeTo: 0, total: 0, days: {}, ev: null, parcel: 0, party: 0,
    tw: 0, twTo: 0, twK: 'dusk', dim: 0, dimTo: 0, bond: 0, carry: null, mail: 0 // 晨昏、睡前變暗、貓的親近程度、貓叼著的東西、門口的信
  };
  // 清晨和黃昏：在白天的底子上換天色和光。amb 房間、beam 窗光、tint 蓋在風景上
  const TWI = {
    dawn: { sky: ['#7f8fc4', '#a99bcb', '#d3a9c6', '#f0b9b8', '#fbceb2', '#ffe3bd'], tint: '#f3a9a8', amb: [176, 154, 176], beam: [255, 196, 178] },
    dusk: { sky: ['#4a4a86', '#7a5490', '#b8608a', '#e87a68', '#f9a155', '#ffcb72'], tint: '#e0653f', amb: [164, 122, 122], beam: [255, 158, 92] }
  };
  const WINTER = { name: '冬天', accent: '#b8453f', fire: 1, scarf: true, slotName: '聖誕樹：燈飾', wx: ['小雪', '風雪', '放晴', '極光', '下雨'], wsay: ['雪慢慢地下。', '風雪變大了，還好在屋裡。', '雪停了，太陽出來了！', '雪停了，是極光！', '下雨了，雪慢慢融成雨。'], wet: 'rain' }; // wx、wsay 有第 5 項（加上 wet）的主題，天氣多一個選項 3
  let TH = WINTER; // 目前的主題，只記跟冬天不同的地方，見 themes.js
  const PK = 1.55; // 角色比例：站姿約 65 格高，是房間所有家具的尺寸基準
  let spr = null, SK = 1; // 畫角色時把座標乘上 SK 再取整，像素大小與場景一致
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; if (c === spr && SK !== 1) { const x0 = Math.round(x * SK), y0 = Math.round(y * SK); return c.fillRect(x0, y0, Math.max(1, Math.round((x + w) * SK) - x0), Math.max(1, Math.round((y + h) * SK) - y0)); } c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const line = (c, x0, y0, x1, y1, col, th = 1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, th, th, col); };
  const disc = (c, cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y * y) / ((ry + .5) ** 2))); R(c, cx - w, cy + y, w * 2 + 1, 1, col); } };

  const TK = Themes({ R, line, disc });
  /* ---------- 靜態背景 ---------- */
  const [bg, b] = mk(CW, H); b.translate(PAD, TOP);
  const WIN = { x: 130, y: 48, w: 66, h: 66 };
  function bakeRoom() {
    // 原木牆
    for (let y = -28, i = 0; y < 168; y += 14, i++) {
      R(b, -PAD, y, CW, 14, '#8a5338'); R(b, -PAD, y, CW, 2, '#a86a45'); R(b, -PAD, y + 2, CW, 2, '#98603f');
      R(b, -PAD, y + 10, CW, 2, '#74432f'); R(b, -PAD, y + 12, CW, 2, '#4a2824');
      for (let k = 0; k < 17; k++) { const x = rnd() * CW - PAD; R(b, x, y + 4 + rnd() * 5, 8 + rnd() * 26, 1, rnd() > .5 ? '#7d4a33' : '#98603f'); }
      for (let k = 0; k < 2; k++) { const x = rnd() * CW - PAD; R(b, x, y + 5, 5, 3, '#6a3b2b'); R(b, x + 1, y + 6, 3, 1, '#4a2824'); }
      const jx = (i * 137) % CW - PAD; R(b, jx, y + 1, 1, 11, '#4a2824');
    }
    // 地板
    R(b, -PAD, 168, CW, BOT - 168, '#7a4632');
    let y = 168; for (let i = 0; y < BOT; i++) {
      const h = 7 + i * 2;
      R(b, -PAD, y, CW, h, ['#80492f', '#754230', '#7c4731'][i % 3]); R(b, -PAD, y, CW, 1, '#93593b'); R(b, -PAD, y + h - 1, CW, 1, '#54302a');
      for (let k = 0; k < 10; k++) { const x = (k * 97 + i * 53) % CW - PAD; R(b, x, y, 1, h, '#54302a'); R(b, x + 3, y + 2, 1, 1, '#4a2824'); }
      for (let k = 0; k < 16; k++) R(b, rnd() * CW - PAD, y + 2 + rnd() * (h - 4), 6 + rnd() * 22, 1, '#8b5239');
      y += h;
    }
    R(b, -PAD, 162, CW, 6, '#5e3428'); R(b, -PAD, 162, CW, 1, '#93593b'); R(b, -PAD, 168, CW, 3, '#4a2a26');
    // 屋樑
    R(b, -PAD, -TOP, CW, 20, '#4f2c25'); R(b, -PAD, 16 - TOP, CW, 2, '#6e4030'); R(b, -PAD, 20 - TOP, CW, 3, '#3a1f1f');
    for (const x of [-132, -2, 102, 424, 495, 634]) { R(b, x - 5, -TOP, 10, 168 + TOP, '#63382a'); R(b, x - 5, -TOP, 2, 168 + TOP, '#85503a'); R(b, x + 3, -TOP, 2, 168 + TOP, '#442521'); R(b, x - 8, 20 - TOP, 16, 6, '#63382a'); R(b, x - 8, 25 - TOP, 16, 1, '#3a1f1f'); }
  }
  function bakeWindow() {
    const { x, y, w, h } = WIN;
    R(b, x - 6, y - 6, w + 12, h + 12, '#4a2824'); R(b, x - 5, y - 5, w + 10, h + 9, '#b57a4e'); R(b, x - 5, y - 5, w + 10, 1, '#d29a66');
    R(b, x - 9, y + h + 3, w + 18, 5, '#c58a59'); R(b, x - 9, y + h + 3, w + 18, 1, '#e0ae78'); R(b, x - 9, y + h + 8, w + 18, 1, '#4a2824');
    // 窗簾
    R(b, x - 16, y - 12, w + 32, 2, '#3a1f1f'); R(b, x - 18, y - 13, 3, 4, '#e0ae78'); R(b, x + w + 15, y - 13, 3, 4, '#e0ae78');
    for (const s of [0, 1]) for (let i = 0; i < 12; i++) { const cx = s ? x + w + 13 - i : x - 14 + i; const len = 76 - (i > 6 ? (i - 6) * 3 : 0); R(b, cx, y - 10, 1, len, (TH.curtain || ['#a8413c', '#8c3035', '#c05046'])[i % 3]); R(b, cx, y - 10 + len - 5, 1, 2, '#f0cfa0'); }
  }
  function bakeNook() { // 書桌上方的小層板
    R(b, 48, 96, 36, 3, '#c58a59'); R(b, 48, 99, 36, 1, '#4a2824'); R(b, 52, 99, 2, 4, '#4a2824'); R(b, 78, 99, 2, 4, '#4a2824');
    R(b, 52, 88, 7, 8, '#c9694a'); R(b, 51, 87, 9, 2, '#e08a63'); for (const [x, y] of [[51, 82], [54, 79], [58, 81], [55, 84], [60, 84]]) R(b, x, y, 3, 4, '#5f9358');
    R(b, 62, 104, 1, 6, '#2b1420'); R(b, 58, 110, 9, 2, '#3a1f1f'); R(b, 59, 112, 7, 9, '#e9a34f'); R(b, 58, 121, 9, 2, '#3a1f1f'); R(b, 66, 86, 14, 10, '#e9c27c'); R(b, 68, 88, 10, 6, '#4d7f94'); R(b, 70, 91, 6, 3, '#f7ecd8');
  }
  function bakeDesk() { // 桌高 32：約到站姿的一半
    R(b, 98, 160, 80, 5, '#c58a59'); R(b, 98, 160, 80, 1, '#e8b880'); R(b, 98, 165, 80, 2, '#5e3428');
    R(b, 101, 167, 5, 25, '#8f5a3c'); R(b, 101, 167, 1, 25, '#c58a59'); R(b, 148, 167, 27, 21, '#96603f'); R(b, 148, 167, 1, 21, '#c58a59');
    for (const y of [169, 179]) { R(b, 151, y, 21, 8, '#a86d47'); R(b, 151, y, 21, 1, '#c58a59'); R(b, 159, y + 3, 5, 2, '#f0cf8a'); }
    R(b, 149, 188, 4, 4, '#5e3428'); R(b, 170, 188, 4, 4, '#5e3428'); R(b, 100, 191, 78, 3, 'rgba(30,12,20,.4)');
    R(b, 128, 157, 28, 3, '#a9b4c4'); R(b, 130, 140, 24, 17, '#39445c'); R(b, 131, 141, 22, 15, '#cfe6ee'); R(b, 134, 144, 12, 1, '#7fa6bb'); R(b, 134, 147, 16, 1, '#7fa6bb'); R(b, 134, 150, 9, 1, '#7fa6bb');
    R(b, 160, 156, 15, 4, '#b8453f'); R(b, 162, 152, 12, 4, '#3f6f77'); R(b, 160, 158, 15, 1, '#f0dcc0');
    R(b, 103, 158, 11, 2, '#3f6f77'); R(b, 107, 143, 2, 15, '#3f6f77'); R(b, 103, 135, 11, 2, '#58939a'); R(b, 101, 137, 15, 6, '#3f6f77'); R(b, 101, 137, 15, 1, '#7ab8ba');
  }
  const books = [], JARS = [['#d9763f', 14], ['#e9c27c', 12], ['#b8453f', 16], ['#5f9358', 12]];
  // 專注的痕跡：S.total 是累計番茄數。書櫃每顆多一本書，玻璃罐每顆多一顆紙星星，聖誕樹多吊飾
  function drawBooks() { for (let k = 0, n = 15 + S.total; k < 12 && n > 0; k++) for (const row of books) { const o = row[k]; if (!o || n-- <= 0) continue; const [x, base, w, h, c] = o; R(g, x, base - h, w, h, c); R(g, x, base - h, 1, h, 'rgba(255,240,210,.35)'); R(g, x, base - h + 3, w, 1, 'rgba(255,240,210,.6)'); } }
  function drawStars() { const cs = ['#ffd36a', '#ff9d8a', '#a9e0ef', '#c8ec9a', '#f3c4ea']; let n = S.total; JARS.forEach(([, h], i) => { const x = 496 + i * 14, rows = Math.floor((h - 3) / 2); for (let r = 0; r < rows; r++) for (let c = 0; c < 4 && n > 0; c++, n--) R(g, x + c * 2, 89 - r * 2, 2, 2, cs[(c * 3 + r * 2 + i) % 5]); R(g, x, 93 - h, 1, h - 3, 'rgba(255,255,255,.35)'); }); }
  const num = (c, n, x, y, col) => { const F = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111']; String(n).split('').forEach((d, k) => { for (let i = 0; i < 15; i++) if (F[d][i] === '1') R(c, x + k * 4 + i % 3, y + Math.floor(i / 3), 1, 1, col); }); };
  function drawCalendar() { // 牆上的月曆：有完成番茄的日子會塗上顏色
    const x = 588, y = 54, d = new Date(), m = d.getMonth(), first = new Date(d.getFullYear(), m, 1).getDay(), len = new Date(d.getFullYear(), m + 1, 0).getDate();
    R(g, x - 1, y - 1, 29, 34, '#2b1420'); R(g, x, y, 27, 32, '#fff3d8'); R(g, x, y, 27, 9, TH.accent); num(g, m + 1, x + (m > 8 ? 10 : 12), y + 2, '#fff3d8'); R(g, x + 13, y - 4, 1, 3, '#2b1420');
    for (let i = 1; i <= len; i++) { const k = first + i - 1, X = x + 4 + k % 7 * 3, Y = y + 12 + Math.floor(k / 7) * 3, n = S.days[i] || 0; R(g, X, Y, 2, 2, n > 3 ? '#d8431f' : n ? '#ff9d4a' : i === d.getDate() ? '#58708f' : '#d8c3ab'); }
  }
  function bakeShelf() {
    R(b, 182, 62, 36, 128, '#5e3428'); R(b, 182, 62, 36, 3, '#c58a59'); R(b, 182, 65, 2, 125, '#a86a45'); R(b, 216, 65, 2, 125, '#3a1f1f');
    const cs = ['#b8453f', '#e9c27c', '#3f6f77', '#d9763f', '#58708f', '#f0dcc0', '#7d4a6a', '#5f9358'];
    for (let r = 0; r < 5; r++) {
      const base = 87 + r * 24; R(b, 184, base - 20, 32, 20, '#3a1f1f'); R(b, 184, base, 32, 3, '#a86a45'); R(b, 184, base + 3, 32, 1, '#4a2824');
      const row = books[r] = []; let x = 185; while (x < 211) { if ((r === 1 && x > 199) || (r === 3 && x < 196)) { x++; continue; } const w = 3 + Math.floor(rnd() * 3); row.push([x, base, w, 12 + Math.floor(rnd() * 6), cs[Math.floor(rnd() * 8)]]); x += w; }
    }
    disc(b, 208, 104, 5, 5, '#58939a'); R(b, 205, 101, 4, 3, '#7fbf86'); R(b, 209, 105, 3, 2, '#7fbf86'); R(b, 205, 109, 7, 2, '#e9c27c');
    R(b, 187, 149, 8, 10, '#d9763f'); R(b, 188, 147, 6, 2, '#f0dcc0');
    R(b, 180, 189, 42, 3, 'rgba(30,12,20,.4)');
  }
  const FP = { x: 232, w: 86, ox: 251, oy: 128, ow: 48, oh: 52 };
  function bakeFire() {
    const { x, w, ox, oy, ow, oh } = FP;
    const stones = (X, Y, WW, HH) => { R(b, X, Y, WW, HH, '#4d4350'); let row = 0; for (let y = Y; y < Y + HH; y += 9, row++) { let sx = X - (row % 2 ? 6 : 0); while (sx < X + WW) { const sw = 10 + Math.floor(rnd() * 9), x0 = Math.max(X, sx + 1), x1 = Math.min(X + WW, sx + sw), hh = Math.min(8, Y + HH - y); if (x1 - x0 > 1) { const c = ['#8b7f8a', '#7c707e', '#978a90', '#847680', '#8f7c7c'][Math.floor(rnd() * 5)]; R(b, x0, y, x1 - x0, hh, c); R(b, x0 + 1, y, x1 - x0 - 2, 1, '#b3a5a8'); R(b, x0, y + hh - 1, x1 - x0, 1, '#625665'); } sx += sw; } } };
    stones(x + 10, -TOP, w - 20, 108 + TOP); stones(x, 114, w, 72);
    R(b, x + 9, -TOP, 1, 108 + TOP, '#3a1f1f'); R(b, x + w - 10, -TOP, 1, 108 + TOP, '#3a1f1f');
    // 壁爐架
    R(b, x - 6, 106, w + 12, 9, '#a86a45'); R(b, x - 6, 106, w + 12, 2, '#d29a66'); R(b, x - 6, 113, w + 12, 2, '#4a2824');
    // 爐口
    R(b, ox - 3, oy - 5, ow + 6, oh + 5, '#5a4d58'); for (let i = 0; i < 8; i++) R(b, ox - 3 + i * 7, oy - 6, 6, 6, i % 2 ? '#a08f90' : '#93838a');
    R(b, ox, oy, ow, oh, '#22131a'); R(b, ox + 5, oy + 4, ow - 10, oh - 12, '#2f1a1f');
    for (let yy = oy + 6; yy < oy + oh - 10; yy += 7) for (let i = 0; i < 4; i++) R(b, ox + 6 + i * 9 + (yy % 2) * 3, yy, 7, 5, '#3b2226');
    R(b, x - 6, 182, w + 12, 9, '#7c707e'); R(b, x - 6, 182, w + 12, 2, '#aa9b9f'); R(b, x - 6, 189, w + 12, 3, '#4d4350');
    // 掛襪
    if (TH.mantel) { b.save(); b.translate(275, 106); TH.mantel(b); b.restore(); } else for (const [sx, c] of [[238, '#b8453f'], [306, '#3f6f77']]) { R(b, sx, 114, 8, 4, '#f7ecd8'); R(b, sx + 1, 118, 6, 10, c); R(b, sx + 1, 126, 10, 5, c); R(b, sx + 8, 127, 3, 4, '#f0dcc0'); R(b, sx + 1, 121, 6, 1, 'rgba(255,240,210,.5)'); }
    // 畫框：雪山
    R(b, 257, 48, 36, 28, '#4a2824'); R(b, 258, 49, 34, 26, '#e0ae78'); R(b, 261, 52, 28, 20, '#7aa6bd');
    for (let i = 0; i < 11; i++) { R(b, 275 - i, 56 + i, i * 2 + 1, 1, i < 4 ? '#fff' : '#58708f'); } R(b, 261, 67, 28, 5, '#e8f1f2'); R(b, 265, 63, 3, 5, '#2f5a55'); R(b, 283, 62, 3, 6, '#2f5a55');
    // 架上：燭台、鐘
    for (const cx of [241, 249, 303]) { R(b, cx, 97 + (cx % 3), 4, 9 - (cx % 3), '#f7ecd8'); R(b, cx - 1, 104, 6, 2, '#e0ae78'); }
    if (!TH.mantel) for (let i = 0; i < 9; i++) { R(b, 258 + i * 4, 103 - (i % 3), 5, 3, '#4c7d52'); if (i % 3 === 1) R(b, 260 + i * 4, 102, 2, 2, '#d2483f'); }
  }
  function bakeRight() {
    // 備忘板
    b.save(); b.translate(0, 10); R(b, 344, 50, 52, 40, '#4a2824'); R(b, 345, 51, 50, 38, '#c58a59'); R(b, 348, 54, 44, 32, '#b98458'); for (let i = 0; i < 40; i++) R(b, 348 + rnd() * 43, 54 + rnd() * 31, 1, 1, '#d3a274'); b.restore();
    // 唱機櫃
    R(b, 346, 154, 46, 36, '#7a4632'); R(b, 344, 151, 50, 4, '#c58a59'); R(b, 344, 151, 50, 1, '#e8b880'); R(b, 349, 158, 40, 28, '#4a2824');
    for (let i = 0; i < 17; i++) R(b, 351 + i * 2, 162, 1, 22, ['#b8453f', '#e9c27c', '#58939a', '#f0dcc0', '#d9763f'][(i * 3) % 5]);
    R(b, 346, 190, 46, 3, 'rgba(30,12,20,.4)'); R(b, 353, 143, 30, 8, '#96603f'); R(b, 353, 143, 30, 1, '#d29a66'); R(b, 353, 148, 30, 1, '#5e3428');
  }
  function bakeRug() {
    const x = 350, y = 247, [k0, k1, k2, k3, k4] = TH.rug || ['#5b1f2b', '#a63d3d', '#ecd3a8', '#35616b', '#e09a55']; disc(b, x, y + 1, 92, 21, k0); for (const [a, c, q] of [[91, 20, k1], [82, 17, k2], [79, 16, k3], [63, 12, k2], [60, 11, k1], [32, 5, k4]]) disc(b, x, y, a, c, q);
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; R(b, x - 1 + Math.cos(a) * 71, y - 1 + Math.sin(a) * 14, 3, 2, '#f0dcc0'); }
  }
  function bakeSides() {
    // 左：木門、花圈、壁燈、外套
    R(b, -114, 54, 62, 114, '#4a2824'); R(b, -112, 56, 58, 112, '#c58a59'); R(b, -107, 61, 48, 107, '#4a2824');
    R(b, -107, 61, 48, 24, '#7a4632'); R(b, -107, 84, 48, 2, '#4a2824');
    // 門牌（文字由網頁疊上去，見 app.js 的 #plate）
    line(b, -98, 65, -84, 57, '#2b1420'); line(b, -70, 65, -84, 57, '#2b1420'); R(b, -85, 56, 3, 3, '#ffd36a');
    R(b, -113, 64, 59, 20, '#2b1420'); R(b, -112, 65, 57, 18, '#f0cf96'); R(b, -112, 65, 57, 2, '#fff0cc'); R(b, -112, 81, 57, 2, '#b98458'); for (const [x, y] of [[-111, 67], [-57, 67], [-111, 79], [-57, 79]]) R(b, x, y, 1, 1, '#6a3b2b');
    R(b, -118, 170, 70, 9, '#5b1f2b'); R(b, -117, 171, 68, 7, '#a63d3d'); for (let i = 0; i < 9; i++) R(b, -113 + i * 7, 174, 4, 1, '#ecd3a8');
    TH.door?.(b);
    R(b, -46, 84, 36, 4, '#c58a59'); R(b, -46, 88, 36, 1, '#4a2824');
    R(b, -42, 90, 15, 5, '#4d7f94'); R(b, -44, 94, 19, 34, '#3f6f77'); R(b, -44, 94, 2, 34, '#58939a'); R(b, -35, 94, 1, 34, '#2c5a63'); for (const y of [100, 108, 116]) R(b, -33, y, 2, 2, '#e9c27c');
    if (TH.scarf) R(b, -21, 90, 6, 30, '#b8453f'); if (TH.scarf) for (const y of [96, 104, 112]) R(b, -21, y, 6, 3, '#f0dcc0');
    for (const x of [-42, -30]) { R(b, x, 160, 6, 12, '#6a3b2b'); R(b, x, 169, 10, 4, '#4a2824'); R(b, x, 158, 6, 3, '#f0dcc0'); }
  }
  function bakeJars() {
    R(b, 490, 92, 62, 4, '#c58a59'); R(b, 490, 96, 62, 1, '#4a2824'); R(b, 496, 97, 3, 5, '#4a2824'); R(b, 543, 97, 3, 5, '#4a2824');
    JARS.forEach(([c, h], i) => { const x = 495 + i * 14; R(b, x, 92 - h, 10, h, '#8fb0b4'); R(b, x + 1, 93 - h, 8, h - 2, '#5d5560'); R(b, x - 1, 90 - h, 12, 3, c); R(b, x - 1, 90 - h, 12, 1, 'rgba(255,245,220,.5)'); });
  }
  /* 床旁邊的衣櫃：一年四季都一樣（使用者要求，取代滑雪板和各季的擺設）。平常關著，換裝時才打開 */
  const RX = 579, RY = 95, robeDoor = (c, X, n, right) => { // n：看得到的門寬，全關是 19
    const D = '#5e3428', L = '#c58a59', E = '#b5764e', y = RY; R(c, X - 1, y + 7, n + 2, 60, D); R(c, X, y + 8, n, 58, '#9c6040'); R(c, X, y + 8, n, 1, L); R(c, X, y + 8, 1, 58, E);
    if (n > 8) for (const [a, h] of [[12, 22], [38, 24]]) { R(c, X + 3, y + a, n - 6, h, D); R(c, X + 4, y + a + 1, n - 7, h - 1, '#84503a'); R(c, X + 4, y + a + h - 1, n - 7, 1, E); }
    const k = right ? 1 : n - 3; R(c, X + k, y + 34, 2, 4, '#e9c27c'); R(c, X + k, y + 38, 2, 1, '#8a5a30');
  };
  function bakeRobe() {
    const x = RX, y = RY, w = 47, W = '#8a5236', L = '#c58a59', D = '#5e3428', K = '#2b1420';
    R(b, x - 3, 187, w + 8, 4, 'rgba(30,12,20,.4)');
    R(b, x - 3, y - 1, w + 6, 6, K); R(b, x - 2, y, w + 4, 4, L); R(b, x - 2, y, w + 4, 1, '#e8b684'); R(b, x - 2, y + 3, w + 4, 1, '#8f573d'); // 頂板
    R(b, x - 1, y + 5, w + 2, 84, K); R(b, x, y + 5, w, 83, W); R(b, x, y + 5, w, 1, D); R(b, x, y + 5, 1, 83, '#a86a45'); R(b, x + w - 2, y + 5, 2, 83, D);
    for (const a of [2, w - 7]) { R(b, x + a - 1, y + 88, 7, 5, K); R(b, x + a, y + 88, 5, 4, D); } // 矮腳
    robeDoor(b, x + 3, 19, false); robeDoor(b, x + 25, 19, true);
    R(b, x + 2, y + 70, w - 4, 15, D); R(b, x + 3, y + 71, w - 6, 13, '#9c6040'); R(b, x + 3, y + 71, w - 6, 1, L); for (const a of [12, 33]) R(b, x + a, y + 77, 3, 2, '#e9c27c'); // 抽屜
  }
  function drawRobe() { // 打開的時候才蓋在背景上面畫
    if (!S.robe) return; const x = RX, y = RY, n = Math.round(19 - 15 * S.robe);
    R(g, x + 2, y + 7, 43, 60, '#2b1518'); R(g, x + 2, y + 11, 43, 1, '#c9a06c');
    for (const [a, h, c, d, l] of [[8, 30, '#c8443f', '#99303a', '#e4705f'], [15, 37, '#3f6f77', '#2f545c', '#5f97a0'], [22, 27, '#e3a548', '#bd7d35', '#f3c477'], [29, 34, '#7d4a6a', '#5c3450', '#a56c90'], [35, 29, '#f0dcc0', '#c9a98a', '#fff6e0']]) { R(g, x + a + 2, y + 12, 1, 2, '#c9a06c'); R(g, x + a + 1, y + 14, 4, 1, l); R(g, x + a, y + 15, 6, h, c); R(g, x + a, y + 15, 1, h, l); R(g, x + a + 5, y + 15, 1, h, d); R(g, x + a, y + 13 + h, 6, 1, d); }
    R(g, x + 10, y + 61, 11, 5, '#cfe6ee'); R(g, x + 10, y + 63, 11, 1, '#8fb0c4'); R(g, x + 25, y + 60, 11, 6, '#e08a63'); R(g, x + 25, y + 63, 11, 1, '#b4603f');
    robeDoor(g, x + 3, n, false); robeDoor(g, x + 44 - n, n, true);
  }
  function bakeAll() {
    seed = 7; bakeRoom(); bakeSides(); bakeWindow(); bakeNook(); bakeRug();
    for (const [k, f] of [['shelf', bakeShelf], ['fire', bakeFire], ['gram', bakeRight], ['desk', bakeDesk], ['jars', bakeJars], ['robe', bakeRobe]]) at(b, k, f);
  }
  bakeAll();

  /* ---------- 窗外 ---------- */
  // 日夜共用地形，只換配色；窗戶和門外用同一套，所以天色、天氣永遠同步
  const PAL = day => day ? { m: '#9dbbd6', cap: '#ffffff', snow: '#f4fafc', pine: '#4f7f78', land: '#e6f1f8', top: '#ffffff', wall: '#9a6650', roof: '#ffffff', pane: '#6b4a44', shade: '#c9dceb' } : { m: '#4b6b98', cap: '#a9c4de', snow: '#c5d9ea', pine: '#23405e', land: '#c3d6ea', top: '#eef6fb', wall: '#3c3346', roof: '#e4eef6', pane: '#ffd27a', shade: '#93afd0' };
  const pineTree = (c, P, x, base, h, k = 1) => { for (let i = 0; i < h; i++) { const ww = 1 + ((i % 7) * .7 + i / 5) * k; R(c, x - ww / 2, base - h + i, ww, 1, (i % 7) < 2 ? P.snow : P.pine); } };
  const mkFar = day => {
    const [cv2, c] = mk(WIN.w, WIN.h), w = WIN.w, P = PAL(day); if (TH.land) { TH.land(c, { w, h: WIN.h, day, door: false }); return cv2; }
    if (day) { disc(c, 50, 14, 9, 9, 'rgba(255,248,205,.45)'); disc(c, 50, 14, 6, 6, '#fff6c4'); } else { disc(c, 50, 14, 6, 6, '#fdf3d3'); disc(c, 48, 12, 1, 1, '#e8d9ae'); disc(c, 52, 16, 1, 1, '#e8d9ae'); }
    for (let x = 0; x < w; x++) { const h = 20 + Math.sin(x / 9) * 6 + Math.sin(x / 4) * 2; R(c, x, 60 - h, 1, h, P.m); R(c, x, 60 - h, 1, 3 + (x % 3), P.cap); }
    for (const [x, h] of [[4, 26], [14, 18], [27, 15], [57, 30], [45, 17]]) pineTree(c, P, x, 58, h);
    for (let x = 0; x < w; x++) { const h = 9 + Math.sin(x / 11) * 2; R(c, x, 66 - h, 1, h, P.land); R(c, x, 66 - h, 1, 1, P.top); }
    R(c, 31, 49, 11, 8, P.wall); for (let i = 0; i < 5; i++) R(c, 30 + i, 48 - i, 13 - i * 2, 1, P.roof); R(c, 35, 51, 3, 3, P.pane);
    return cv2;
  };
  const DOOR = { x: -107, y: 86, w: 48, h: 82 };
  const mkYard = day => { // 門外的院子：遠山、松樹、踩出腳印的小徑、郵筒與路燈
    const { w, h } = DOOR, [cv2, c] = mk(w, h), P = PAL(day); if (TH.land) { TH.land(c, { w, h, day, door: true }); return cv2; }
    for (let x = 0; x < w; x++) { const k = 17 + Math.sin(x / 8 + 2) * 6 + Math.sin(x / 3.5) * 2; R(c, x, 46 - k, 1, k, P.m); R(c, x, 46 - k, 1, 3 + (x % 3), P.cap); }
    for (const [x, k] of [[21, 13], [28, 16], [35, 12]]) pineTree(c, P, x, 47, k);
    for (let x = 0; x < w; x++) { const k = 37 + Math.sin(x / 9) * 1.5; R(c, x, h - k, 1, k, P.land); R(c, x, h - k, 1, 1, P.top); }
    pineTree(c, P, 5, 57, 38, 1.25); pineTree(c, P, 45, 55, 32, 1.2);
    for (let y = 48; y < h; y++) { const k = (y - 48) / 34, cx = 25 + Math.sin(k * 3) * 5, pw = 2 + k * 10; R(c, cx - pw, y, pw * 2, 1, P.shade); R(c, cx - pw, y, 1, 1, P.top); }
    for (let i = 0; i < 6; i++) { const k = i / 6; R(c, 25 + Math.sin(k * 3) * 5 + (i % 2 ? 1 + k * 3 : -3 - k * 3), 51 + i * 5, 2 + k * 2, 1 + k * 1.5, P.m); }
    R(c, 38, 40, 2, 27, '#4a3a3c'); R(c, 35, 33, 8, 2, '#4a3a3c'); R(c, 36, 35, 6, 6, day ? '#dfe8ea' : '#ffd27a'); R(c, 35, 32, 8, 1, P.top); if (!day) { c.globalAlpha = .22; disc(c, 39, 38, 9, 9, '#ffd27a'); c.globalAlpha = 1; } R(c, 34, 66, 10, 2, P.top);
    R(c, 16, 58, 2, 11, '#5e3428'); R(c, 13, 52, 9, 7, '#b8453f'); R(c, 13, 51, 9, 2, P.top); R(c, 15, 55, 4, 1, '#3a1f1f');
    return cv2;
  };
  let far = mkFar(false), farDay = mkFar(true), yard = mkYard(false), yardDay = mkYard(true);
  const stars = Array.from({ length: 22 }, () => [rnd() * 66, rnd() * 28, rnd() * 6]);
  const flakes = Array.from({ length: 90 }, () => [rnd() * 66, rnd() * 66, .25 + rnd() * .6, rnd() * 6]);
  function outside(x, y, w, h, night, dayImg) {
    const t = S.t, dy = S.day, st = Math.round(h * .14);
    const sky = cs => cs.forEach((c, i) => R(g, x, y + i * st, w, st + 3, c));
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (dy < 1) {
      sky(TH.skyN || TK.NIGHT);
      for (const s of stars) if (s[0] < w && Math.sin(t * 1.4 + s[2]) > -.6) R(g, x + s[0], y + s[1], 1, 1, '#e6effa');
      if (S.weather === 2 && !TH.out) for (let i = 0; i < w; i++) { const a = Math.sin(i / 8 + t * .5) * 5 + Math.sin(i / 3.3 - t * .3) * 2; g.globalAlpha = .55; R(g, x + i, y + 10 + a, 1, 9, '#5fe0b0'); g.globalAlpha = .3; R(g, x + i, y + 4 + a, 1, 6, '#8d8ff0'); R(g, x + i, y + 19 + a, 1, 6, '#5fe0b0'); g.globalAlpha = 1; }
      g.drawImage(night, x, y);
    }
    if (dy > 0) { g.globalAlpha = dy; sky(TH.skyD || ['#6fb3df', '#86c2e6', '#9dd0ea', '#b6deef', '#cfe9f3', '#e4f2f5']); if (S.weather !== 2 && !(TH.out && !S.weather)) { g.globalAlpha = dy * (S.weather ? TH.out ? .3 : .75 : .3); R(g, x, y, w, h, '#b9c8d4'); g.globalAlpha = dy; } g.drawImage(dayImg, x, y); g.globalAlpha = 1; }
    if (S.tw > 0) { const T = TWI[S.twK], k = S.weather === 1 ? .55 : 1; g.globalAlpha = S.tw * k; sky(T.sky); g.globalAlpha = S.tw; g.drawImage(dayImg, x, y); g.globalAlpha = S.tw * .3; R(g, x, y, w, h, T.tint); g.globalAlpha = 1; }
    if (S.weather === 1 || S.weather === 3) { const v = Math.max(dy, S.tw); if (v > 0) { g.globalAlpha = v * (TH.out ? .3 : .42); R(g, x, y, w, h, '#cfd8e0'); g.globalAlpha = 1; } } // 風雪（大雨）的白天：蓋一層霧，太陽就不會亮晃晃的
    scenery(x, y, w, h);
    if (S.party) fireworks(x, y, w); TH.sky?.(g, x, y, w, t, S); particles(x, y, w, h);
    g.restore();
  }
  const mod = (a, n) => (a % n + n) % n;
  function particles(x, y, w, h) { // 窗外飄的東西；天氣 0 是一般、1 是強、2 是沒有、3 是主題的另一種（冬天的雨）
    const t = still ? 3 : S.t; let k = S.weather; if (k === 2) return; let fx = TH.fx || 'snow'; if (k && TH.heavy) fx = TH.heavy; if (k && ['gull', 'firefly', 'none'].includes(fx)) fx = TH.sky ? 'none' : 'rain'; if (k === 3) { fx = TH.wet || fx; k = 0; }
    const f = i => flakes[i], put = (px, py, a, b, c) => R(g, x + px, y + py, a, b, c);
    if (fx === 'snow') { const v = k ? 2.1 : 1; for (let i = 0; i < (k ? 90 : 40); i++) { const q = f(i); put(mod(q[0] + Math.sin(t + q[3]) * 3 + (k ? t * 16 : 0), w), (q[1] * h / 66 + t * 22 * q[2] * v) % (h + 4) - 2, q[2] > .6 ? 2 : 1, q[2] > .6 ? 2 : 1, '#fff'); } }
    else if (fx === 'petal' || fx === 'leaf' || fx === 'wheat') { const cs = { petal: ['#ffe3ea', '#f7b6c9', '#fff'], leaf: ['#f59a45', '#d9552e', '#ffd46a'], wheat: ['#ffe9a0', '#f7c558', '#fff3c4'] }[fx], n = { petal: [22, 64], leaf: [13, 40], wheat: [12, 40] }[fx][k]; for (let i = 0; i < n; i++) { const q = f(i), fl = Math.sin(t * 3 + q[3]) > 0; put(mod(q[0] + Math.sin(t * .9 + q[3]) * 6 + t * (k ? 26 : 6), w), (q[1] * h / 66 + t * (fx === 'wheat' ? 4 : 10) * q[2] * (k ? 1.8 : 1)) % (h + 4) - 2, fl ? 2 : fx === 'leaf' ? 2 : 1, fl || fx !== 'leaf' ? 1 : 2, cs[i % 3]); } }
    else if (fx === 'rain') { const c = S.day > .5 ? 'rgba(235,246,250,.75)' : 'rgba(170,205,225,.6)'; for (let i = 0; i < (k ? 80 : 34); i++) { const q = f(i), py = (q[1] * h / 66 + t * (k ? 130 : 85) * (.6 + q[2] * .5)) % (h + 8) - 6; put(mod(q[0] - py * .14, w), py, 1, k ? 6 : 4, c); if (i % 5 === 0) { const u = (t * 2 + q[3]) % 1; put(q[0] - u * 2, h - 5 - q[2] * 10, 1 + u * 4, 1, c); } } }
    else if (fx === 'firefly') { if (S.day < .6 || S.tw > .5 && S.twK === 'dusk') for (let i = 0; i < 17; i++) { const q = f(i), a = Math.sin(t * 1.3 + q[3] * 3); if (a < 0) continue; const px = q[0] / 66 * w + Math.sin(t * .4 + q[3]) * 7, py = h * .55 + q[1] / 66 * h * .42 + Math.cos(t * .5 + q[3] * 2) * 5; g.globalAlpha = a * .35; put(px - 1, py - 1, 4, 4, '#d8ff7a'); g.globalAlpha = a; put(px, py, 2, 2, '#f4ffc0'); g.globalAlpha = 1; } }
    else if (fx === 'gull') { if (S.day > .4) for (let i = 0; i < 3; i++) { const px = mod(i * 27 + t * (3 + i), w + 20) - 10, py = 8 + i * 6 + Math.sin(t + i) * 2, u = Math.sin(t * 5 + i) > 0 ? 1 : 0; put(px - 3, py - u, 3, 1, '#fff'); put(px, py, 1, 1, '#5a6a78'); put(px + 1, py - u, 3, 1, '#fff'); } }
    else if (fx === 'bat') { for (let i = 0; i < (k ? 13 : 4); i++) { const q = f(i), px = mod(q[0] * 2 + t * (7 + q[2] * 9) * (i % 2 ? 1 : -1), w + 20) - 10, py = 5 + q[1] * .5 + Math.sin(t * 2 + q[3]) * 4, u = Math.sin(t * 13 + q[3]) > 0 ? 2 : 0; put(px - 4, py - u, 3, 2, '#1c1226'); put(px - 1, py - 1, 3, 3, '#1c1226'); put(px + 2, py - u, 3, 2, '#1c1226'); } }
    else if (fx === 'ghost') { for (let i = 0; i < (k ? 6 : 2); i++) { const q = f(i); TK.ghost(g, Math.round(x + mod(q[0] + t * (4 + i), w + 24) - 12), Math.round(y + h * .45 + q[1] * .3 + Math.sin(t * 1.4 + i) * 4), .35 + .3 * Math.sin(t * .8 + i * 2) ** 2, 1); } }
    else if (fx === 'skylantern') { if (S.day < .6 || S.tw > .5 && S.twK === 'dusk') for (let i = 0; i < (k ? 18 : 7); i++) { const q = f(i), py = mod(q[1] * 1.2 - t * (1.2 + q[2] * 2), h * .75), px = mod(q[0] + Math.sin(t * .2 + q[3]) * 6, w), z = q[2] > .55 ? 1 : 0; g.globalAlpha = .25; put(px - 2, py - 2, 7 + z, 8 + z, '#ffb545'); g.globalAlpha = 1; put(px, py, 3 + z, 3 + z, '#ffc56a'); put(px, py + 3 + z, 3 + z, 1, '#fff0b0'); } }
    else if (fx === 'cloud') { for (let i = 0; i < 5; i++) { const q = f(i), px = mod(q[0] + t * 2.4, w + 50) - 40, py = 8 + i * 6; g.globalAlpha = .5; put(px, py, 34, 4, '#8a9ab8'); put(px + 6, py - 2, 20, 2, '#a9b6cc'); g.globalAlpha = 1; } }
  }
  /* 跨年煙火：S.party 是 1（除夕夜只放煙火）或年份（元旦，另外排出數字） */
  const DIGIT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  const BOOM = [['#ffd36a', '#fff3c4'], ['#ff7a8a', '#ffd0d6'], ['#7fd8ff', '#e2f7ff'], ['#9be88a', '#e6ffd8'], ['#d59bff', '#f3e2ff'], ['#ffa552', '#ffe6c0']];
  function fireworks(x, y, w) {
    const t = still ? 1.1 : S.t, year = S.party > 1 ? String(S.party) : '', show = still ? 0 : t % 20 - 13, at = (a, b, n) => { const s = Math.sin(a * 91.7 + b * 47.3 + n * 13.1) * 9173.3; return s - Math.floor(s); };
    if (year && (still || show > 0 && show < 7)) { // 數字由一點一點的火花拼成，亮一陣子再往下落
      const z = w > 60 ? 3 : 2, k = still ? 3 : show, gone = Math.max(0, k - 5), X = z > 2 ? [4, 16, 39, 51] : [12, 20, 29, 37];
      const noon = S.day > .5 && S.tw < .5;
      [...year].forEach((n, i) => { for (let j = 0; j < 15; j++) if (DIGIT[n][j] === '1') { const r = at(i, j, 5), on = k * 1.6 - i * .35 - r * .5; if (on < 0) continue; g.globalAlpha = Math.max(0, Math.min(1, on * 3) * (1 - gone / 2 * (1 + r * .6))); const px = x + X[i] + j % 3 * z, py = y + 7 + Math.floor(j / 3) * z + gone * gone * (2 + r * 3); R(g, px, py, z, z, on < .3 ? '#ffffff' : noon && i === 2 ? '#4f9df0' : BOOM[i][0]); if (Math.sin(t * 9 + r * 40) > .5) R(g, px, py, 1, 1, '#ffffff'); } }); g.globalAlpha = 1; if (!still) return;
    }
    if (still && year) return;
    for (let i = 0; i < 4; i++) {
      const p = 2.7 + i * .55, u = (t + i * 1.3) / p, n = Math.floor(u), k = u - n, cx = x + 8 + at(n, i, 1) * (w - 16), cy = y + 9 + at(n, i, 2) * 15, [c, c2] = BOOM[Math.floor(at(n, i, 3) * 6)];
      if (k < .24) { const q = k / .24, ry = y + 42 + (cy - y - 42) * (1 - (1 - q) ** 2); for (let j = 0; j < 4; j++) { g.globalAlpha = 1 - j * .24; R(g, cx, ry + j * 2, 1, 2, j ? c : '#ffffff'); } g.globalAlpha = 1; continue; }
      const q = (k - .24) / .76, rad = (9 + at(n, i, 4) * 6) * (1 - (1 - q) ** 3), a = Math.min(1, (1 - q) * 1.6), m = 16, z = q < .55 ? 2 : 1;
      if (q < .1) { g.globalAlpha = .5; disc(g, cx, cy, 4, 4, '#ffffff'); }
      for (let j = 0; j < m * 2; j++) { const an = j / m * 6.283, rr = j < m ? rad : rad * .58, px = cx + Math.cos(an) * rr, py = cy + Math.sin(an) * rr * .92 + q * q * 7; g.globalAlpha = a * (q > .6 && Math.sin(t * 20 + j) > 0 ? .35 : 1); R(g, px, py, j < m ? z : 1, j < m ? z : 1, j < m ? c : c2); g.globalAlpha = a * .4; if (j < m) R(g, cx + Math.cos(an) * rr * .84, cy + Math.sin(an) * rr * .77 + q * q * 5, 1, 1, c); }
      g.globalAlpha = 1;
    }
  }
  function snowman(x, y, n) { // 累計 3、6、10 顆番茄各多一段
    if (n < 3) return; disc(g, x, y - 3, 4, 3, '#fff'); R(g, x - 4, y, 9, 1, '#9fb8d4'); if (n < 6) return; disc(g, x, y - 9, 3, 3, '#fff'); R(g, x, y - 9, 1, 1, '#3b1d20'); if (n < 10) return;
    disc(g, x, y - 14, 2, 2, '#fff'); R(g, x - 1, y - 15, 1, 1, '#3b1d20'); R(g, x + 1, y - 15, 1, 1, '#3b1d20'); R(g, x, y - 14, 3, 1, '#ff8a42'); R(g, x - 3, y - 12, 7, 1, '#c8443f'); R(g, x - 2, y - 19, 5, 3, '#3b1d20'); R(g, x - 3, y - 17, 7, 1, '#3b1d20');
  }
  const FOX = { fox: ['#e07a35', '#fff3e0'], deer: ['#9a6a45', '#f0dcc0'], rabbit: ['#f4ede4', '#e9b7b0'] };
  function critter(kind, x, y, f) { const [c, w] = FOX[kind], s1 = f % 2; if (kind === 'rabbit') { y -= s1 * 3; R(g, x, y - 5, 7, 4, c); R(g, x + 5, y - 8, 4, 4, c); R(g, x + 5, y - 12, 1, 4, c); R(g, x + 7, y - 12, 1, 4, w); R(g, x + 7, y - 7, 1, 1, '#2b1420'); R(g, x, y - 1, 2, 1, c); R(g, x + 5, y - 1, 2, 1, c); return; }
    const L = kind === 'deer' ? 7 : 3; R(g, x, y - L - 4, 10, 4, c); R(g, x + s1, y - L, 1, L, c); R(g, x + 3 - s1, y - L, 1, L, c); R(g, x + 7 + s1, y - L, 1, L, c); R(g, x + 9 - s1, y - L, 1, L, c); if (kind === 'deer') { R(g, x + 9, y - L - 9, 2, 6, c); R(g, x + 9, y - L - 11, 5, 3, c); R(g, x + 8, y - L - 15, 1, 4, w); R(g, x + 12, y - L - 15, 1, 4, w); R(g, x + 6, y - L - 15, 2, 1, w); R(g, x + 13, y - L - 15, 2, 1, w); R(g, x + 12, y - L - 10, 1, 1, '#2b1420'); } else { R(g, x + 9, y - L - 6, 5, 4, c); R(g, x + 9, y - L - 8, 1, 2, c); R(g, x + 12, y - L - 8, 1, 2, c); R(g, x + 13, y - L - 3, 2, 1, w); R(g, x + 12, y - L - 5, 1, 1, '#2b1420'); R(g, x - 5, y - L - 4, 5, 3, c); R(g, x - 6, y - L - 4, 2, 2, w); } }
  function scenery(x, y, w, h) { // 畫在窗外與門外的小插曲
    const door = h > 70, e = S.ev; if (!TH.out) snowman(x + (door ? 12 : 22), y + (door ? 78 : 63), S.total);
    if (e && FOX[e.k]) critter(e.k, x - 14 + e.t * 9, y + (door ? 60 : 61), Math.floor(e.t * 6));
    if (e && e.k === 'star' && S.day < .5) for (let i = 0; i < 3; i++) { const k = e.t / 1.1 - i * 1.3; if (k > 0 && k < 1) for (let j = 0; j < 12; j++) { g.globalAlpha = (1 - j / 12) * (1 - k * .5); R(g, x + 58 - i * 9 - k * 44 + j, y + 3 + i * 4 + k * 20 - j * .45, 1, 1, '#fff'); } g.globalAlpha = 1; }
    if (door && S.parcel) { R(g, x + 17, y + 67, 17, 12, '#2b1420'); R(g, x + 18, y + 68, 15, 10, '#c58a59'); R(g, x + 24, y + 68, 3, 10, '#b8453f'); R(g, x + 18, y + 72, 15, 2, '#b8453f'); }
  }
  function drawWindow() {
    const { x, y, w, h } = WIN; outside(x, y, w, h, far, farDay);
    R(g, x + 32, y, 2, h, '#b57a4e'); R(g, x, y + 31, w, 2, '#b57a4e'); R(g, x + 34, y, 1, h, '#5e3428'); R(g, x, y + 33, w, 1, '#5e3428');
    if (!TH.out || TH.fx === 'snow') for (const [a, c] of [[0, 9], [34, 7]]) { R(g, x + a, y + h - 3, 16, 3, '#eef6fb'); R(g, x + a, y + h - 5, c, 2, '#eef6fb'); R(g, x + a, y + 28, c + 3, 3, '#eef6fb'); }
  }
  const [leaf, lf] = mk(DOOR.w, DOOR.h);
  const bakeLeaf = () => { // 門扇：木板、橫條、花圈、門把
    const c = lf, { w, h } = DOOR; for (let i = 0; i < 4; i++) { R(c, i * 12, 0, 12, h, ['#8f4a3a', '#9c5340'][i % 2]); R(c, i * 12, 0, 1, h, '#b96a4e'); R(c, i * 12 + 11, 0, 1, h, '#5e3428'); }
    R(c, 0, 4, w, 4, '#5e3428'); R(c, 0, h - 16, w, 4, '#5e3428'); R(c, 0, h - 1, w, 1, '#4a2824');
    if (TH.wreath) TH.wreath(c); else { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; R(c, 22 + Math.cos(a) * 11, 23 + Math.sin(a) * 11, 5, 4, ['#3f7a58', '#2d5a4a', '#56976a'][i % 3]); } for (const [x, y] of [[14, 17], [33, 21], [17, 32], [30, 31]]) R(c, x, y, 3, 3, '#d2483f'); R(c, 20, 32, 9, 3, '#d2483f'); R(c, 19, 35, 3, 5, '#a83339'); R(c, 27, 35, 3, 5, '#a83339'); }
    R(c, 41, 42, 4, 4, '#ffd36a'); R(c, 41, 46, 4, 1, '#8a5a2a');
  }; bakeLeaf();
  const leafW = () => Math.max(9, Math.round(DOOR.w * Math.cos(S.door * 1.38))); // 往屋內開，越開看起來越窄
  function drawDoor() {
    const { x, y, w, h } = DOOR, o = S.door; if (o > 0) outside(x, y, w, h, yard, yardDay); if (o > 0) { R(g, x, y + h - 2, w, 2, TH.out && TH.fx !== 'snow' ? '#a86a45' : S.day > .5 ? '#ffffff' : '#d5e4f2'); R(g, x + w - 1, y, 1, h, '#5e3428'); }
    const lw = leafW(); for (let i = 0; i < lw; i++) { const u = i / lw, dn = Math.round(o * 7 * u); g.drawImage(leaf, Math.floor(u * w), 0, 1, h, x + i, y, 1, h + dn); }
    if (o > .02) { g.fillStyle = `rgba(40,16,24,${.3 * o})`; g.fillRect(x, y, lw, h); R(g, x + lw, y, 2, h + Math.round(o * 7), '#5e3428'); R(g, x + lw, y, 1, h + Math.round(o * 7), '#c58a59'); }
  }
  function drawDraft() { // 開門時飄進屋裡的雪
    if (S.door < .3 || S.weather >= 2) return; const dc = !TH.out || TH.fx === 'snow' ? '#fff' : { petal: '#f7b6c9', leaf: '#e0702e', wheat: '#ffe9a0' }[TH.fx]; if (!dc) return; const n = S.weather ? 26 : 9; for (let i = 0; i < n; i++) { const p = (S.t * (.22 + (i % 5) * .04) * (S.weather ? 1.6 : 1) + i * .137) % 1; g.globalAlpha = (1 - p) * S.door; R(g, DOOR.x + 14 + (i * 7) % 30 + p * (S.weather ? 70 : 26) + Math.sin(S.t * 2 + i) * 3, 100 + (i * 13) % 60 + p * 46, i % 3 ? 1 : 2, i % 3 ? 1 : 2, dc); } g.globalAlpha = 1;
  }

  /* ---------- 動態物件 ---------- */
  function drawFlame() {
    const { ox, oy, ow, oh } = FP, base = oy + oh - 9, cx = ox + ow / 2, k = (.45 + S.fire * .55) * TH.fire, t = still ? 1 : S.t, fc = TH.flame || ['#d8431f', '#ff7b2e', '#ffb545', '#fff0b0'];
    const inside = () => { g.save(); g.translate(cx, base + 4); TH.hearth(g, t); g.restore(); }; if (!TH.fire) return inside();
    R(g, ox + 6, base + 1, 36, 5, '#6a3b2b'); R(g, ox + 9, base - 3, 30, 5, '#8a5338'); R(g, ox + 6, base + 2, 4, 3, '#d29a66'); R(g, ox + 38, base - 2, 3, 3, '#d29a66');
    for (const [c, sw, sh, sp] of [[fc[0], 17, 31, 0], [fc[1], 13, 25, 2], [fc[2], 9, 17, 4], [fc[3], 4, 9, 6]])
      for (let i = -sw; i <= sw; i++) { const e = 1 - Math.abs(i) / (sw + 1); const h = sh * k * Math.pow(e, .75) * (.72 + .22 * Math.sin(t * 9 + i * .55 + sp) + .16 * Math.sin(t * 15 - i * .9)); R(g, cx + i, base - h, 1, h + 2, c); }
    for (let i = 0; i < 7; i++) { const p = ((t * .7 + i * .37) % 1); g.globalAlpha = 1 - p; R(g, cx + Math.sin(i * 9 + t * 2) * 15, base - 12 - p * 28, 1, 1, '#ffd98a'); } g.globalAlpha = 1;
    for (let i = 0; i < 9; i++) R(g, ox + 7 + i * 4, base + 5, 2, 1, Math.sin(t * 3 + i * 2) > 0 ? '#ff7b2e' : '#8c2c22');
    R(g, ox + 4, base + 6, 40, 1, '#1c0f14'); for (const x of [7, 15, 23, 31, 39]) R(g, ox + x, base + 1, 1, 7, '#1c0f14'); if (TH.hearth) inside();
  }
  function drawWood() { if (!TH.fire) return; const n = Math.min(10, 3 + S.logs); for (let i = 0; i < n; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, col = i - [0, 4, 7, 9][row], x = 319 + col * 7 + row * 3.5, y = 184 - row * 6; R(g, x, y, 7, 7, '#5e3428'); R(g, x + 1, y, 5, 6, '#d29a66'); R(g, x + 2, y + 2, 3, 2, '#a86a45'); } }
  function drawClock() { const d = new Date(), cx = 30, cy = 84; disc(g, cx, cy, 11, 11, '#4a2824'); disc(g, cx, cy, 10, 10, '#c58a59'); disc(g, cx, cy, 8, 8, '#f7ecd8'); for (let i = 0; i < 4; i++) R(g, cx + [0, 7, 0, -7][i], cy + [-7, 0, 7, 0][i], 1, 1, '#4a2824'); const m = d.getMinutes() / 60 * 6.283, h = (d.getHours() % 12 + d.getMinutes() / 60) / 12 * 6.283; line(g, cx, cy, cx + Math.sin(m) * 6, cy - Math.cos(m) * 6, '#4a2824'); line(g, cx, cy, cx + Math.sin(h) * 4, cy - Math.cos(h) * 4, '#b8453f'); }
  // 公告木牌：時鐘下方用麻繩吊著的深色小木牌，不寫字、貼一張小紙條（使用者選的）；下緣要高過坐在書桌前的帽子頂
  function drawNotice() {
    const x = 16, y = 106, w = 28, h = 16;
    line(g, x + 4, y, 30, 98, '#c9a06c'); line(g, x + w - 5, y, 30, 98, '#c9a06c'); R(g, 29, 97, 2, 2, '#e8c890');
    R(g, x + 1, y + 2, w, h, 'rgba(30,12,20,.4)'); R(g, x, y, w, h, '#1f0f16'); R(g, x + 1, y + 1, w - 2, h - 2, '#4a2824'); R(g, x + 1, y + 1, w - 2, 1, '#7a4a38'); R(g, x + 1, y + h - 2, w - 2, 1, '#351a1c');
    R(g, x + 1, y + 8, w - 2, 1, '#2b1518'); for (const [a, b, n] of [[4, 4, 8], [3, 11, 6], [10, 12, 4]]) R(g, x + a, y + b, n, 1, '#5e362c'); // 兩片木板和木紋
    R(g, x + 17, y + 4, 8, 9, 'rgba(20,8,14,.45)'); R(g, x + 16, y + 3, 8, 9, '#fff3cf'); R(g, x + 19, y + 2, 2, 2, '#d2483f'); for (let k = 0; k < 3; k++) R(g, x + 17, y + 6 + k * 2, [6, 5, 3][k], 1, '#b08a70'); // 小紙條
  }
  function drawBoard() { const cs = ['#fff3cf', '#ffd0b0', '#cfe6ee', '#f7ecd8', '#ffe08f', '#d9ecc8']; for (let i = 0; i < Math.min(6, S.papers); i++) { const x = 350 + (i % 3) * 14, y = 66 + Math.floor(i / 3) * 15 + (i % 2); R(g, x, y, 12, 12, 'rgba(40,16,24,.35)'); R(g, x, y, 11, 11, cs[i]); R(g, x + 5, y, 2, 2, '#b8453f'); for (let k = 0; k < 3; k++) R(g, x + 2, y + 4 + k * 2, 7 - k, 1, '#9a7c6c'); } }
  function drawGram() {
    g.save(); g.translate(0, 12);
    disc(g, 364, 130, 11, 2, '#1c1418'); const a = S.music ? S.t * 4 : 0; disc(g, 364, 129, 9, 1, '#322630'); R(g, 363 + Math.cos(a) * 7, 129 + Math.sin(a), 2, 1, '#e9c27c'); R(g, 363, 129, 3, 1, '#d2483f');
    line(g, 379, 130, 379, 118, '#c9964f', 2); line(g, 379, 118, 373, 113, '#c9964f', 2);
    for (let i = 0; i < 13; i++) { R(g, 373 - i, 113 - i * .9 - i * .8, 2, 3 + i * 1.7, i > 10 ? '#ffe3a0' : i % 3 ? '#d9a552' : '#b57c38'); }
    if (S.music) for (let i = 0; i < 3; i++) { const p = (S.t * .35 + i / 3) % 1, x = 352 - p * 10 + Math.sin(S.t * 2 + i * 2) * 4, y = 96 - p * 34; g.globalAlpha = 1 - p; R(g, x, y, 3, 2, '#fff0c0'); R(g, x + 2, y - 6, 1, 7, '#fff0c0'); R(g, x + 3, y - 6, 2, 1, '#fff0c0'); g.globalAlpha = 1; }
    g.restore();
  }
  const [treeC, tc] = mk(76, 150);
  const bulbs = [];
  (() => { // 聖誕樹
    const c = tc; R(c, 34, 130, 8, 12, '#5e3428'); R(c, 34, 130, 2, 12, '#8a5338');
    const tiers = [[14, 36, 13], [32, 64, 21], [56, 94, 28], [82, 132, 34]];
    for (const [y0, y1, mw] of tiers.reverse()) for (let y = y0; y < y1; y++) { const k = (y - y0) / (y1 - y0), w = 2 + k * mw + (y % 4 === 3 ? 2 : 0); R(c, 38 - w, y, w * 2, 1, '#2d5a4a'); R(c, 38 - w, y, w * .7, 1, '#3f7a58'); R(c, 38 + w * .55, y, w * .45, 1, '#1f4440'); if (y > y1 - 4) R(c, 38 - w, y, w * 2, 1, '#183835'); }
    for (let i = 0; i < 90; i++) { const y = 22 + rnd() * 106, w = (y - 12) * .24; R(c, 38 + (rnd() * 2 - 1) * w, y, 3, 1, rnd() > .5 ? '#56976a' : '#1f4440'); }
    for (let r = 0; r < 6; r++) { const y = 32 + r * 17, w = 6 + r * 4.6; for (let i = 0; i <= 4 + r; i++) { const k = i / (4 + r); bulbs.push([38 - w + k * w * 2, y + Math.sin(k * 3.14) * 5, (i + r) % 4]); } }
    for (const [x, y, q] of [[30, 48, '#d2483f'], [46, 66, '#e9c27c'], [24, 78, '#7ab8ba'], [44, 98, '#d2483f'], [18, 112, '#e9c27c'], [56, 118, '#d2483f'], [34, 120, '#7ab8ba']]) { R(c, x, y, 5, 5, q); R(c, x + 1, y + 1, 1, 1, '#fff'); R(c, x + 2, y - 1, 1, 1, '#f0dcc0'); }
    R(c, 36, 4, 5, 11, '#ffd36a'); R(c, 32, 8, 13, 3, '#ffd36a'); R(c, 34, 6, 9, 7, '#ffd36a'); R(c, 37, 7, 3, 3, '#fff6cf');
  })();
  const [slotC, sl] = mk(108, 150); // 主題的角落擺設，底部中心在 (54, 140)
  const bakeSlot = () => { sl.clearRect(0, 0, 108, 150); if (!TH.slot) return; const [t1, c1] = mk(108, 150); c1.translate(54, 140); TH.slot(c1); const [t2, c2] = mk(108, 150); c2.drawImage(t1, 0, 0); c2.globalCompositeOperation = 'source-in'; c2.fillStyle = '#2b1420'; c2.fillRect(0, 0, 108, 150); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) sl.drawImage(t2, x, y); sl.drawImage(t1, 0, 0); };
  const extra = [[38, 34], [31, 60], [45, 52], [26, 90], [50, 84], [36, 74], [20, 122], [48, 112], [30, 104], [58, 126], [40, 90], [28, 68], [52, 100], [14, 126], [44, 124], [36, 110]];
  function drawTree() { if (TH.slot) { g.drawImage(slotC, 378, 70); return; } disc(g, 432, 211, 34, 5, 'rgba(30,12,20,.38)'); g.drawImage(treeC, 394, 66); extra.slice(0, S.total).forEach(([x, y], i) => { const c = ['#f3c4ea', '#ffd36a', '#8fd6ef', '#ff8a6a'][i % 4]; R(g, 394 + x, 66 + y, 4, 4, c); R(g, 395 + x, 67 + y, 1, 1, '#fff'); R(g, 395 + x, 65 + y, 1, 1, '#f0dcc0'); });
    for (const [x, y, w, h, c, r] of [[398, 197, 17, 14, '#b8453f', '#f0dcc0'], [437, 194, 20, 17, '#35616b', '#ffd36a'], [417, 203, 12, 9, '#e9c27c', '#b8453f']]) { R(g, x, y, w, h, c); R(g, x, y, w, 2, 'rgba(255,240,210,.3)'); R(g, x + w / 2 - 1, y, 3, h, r); R(g, x, y + h / 2 - 1, w, 2, r); R(g, x + w / 2 - 3, y - 2, 3, 2, r); R(g, x + w / 2 + 1, y - 2, 3, 2, r); R(g, x, y + h - 1, w, 1, '#3a1f1f'); } }
  function drawBulbs() { const cs = ['#ff6a55', '#ffd36a', '#7fe0ff', '#9df08a']; if (TH.slot) { g.save(); g.translate(432, 210); TH.emit?.(g, S.t); g.restore(); return; } bulbs.forEach(([x, y, c], i) => { if (still || Math.sin(S.t * 2.2 + i * 1.7) > -.55) R(g, 394 + x, 66 + y, 2, 2, cs[c]); });
  }
  const wireY = x => 1 + Math.sin(((x + 1194) / 120 % 1) * 3.14) * 9, hidden = x => x > 318 && x < 392; // 煙囪前不掛
  const LIT = ['bulb', 'lantern', 'round', 'paper', 'pumpkin', 'ghost'];
  function drawString(lit) {
    const [kind, cs] = TH.string || ['bulb', ['#ff6a55', '#ffd36a', '#7fe0ff', '#9df08a']]; if (lit !== LIT.includes(kind)) return;
    const gap = { bulb: 12, flag: 12, lantern: 36, round: 24, paper: 28, pumpkin: 26, ghost: 30, sachet: 26 }[kind];
    for (let x = 6 - 12 * 16, i = 0; x < XR; x += gap, i++) {
      if (hidden(x)) continue; const y = Math.round(wireY(x)) + 1, c = cs[i % cs.length], on = S.string, sw = still ? 0 : Math.round(Math.sin(S.t * 1.1 + i) * .8);
      if (kind === 'bulb') R(g, x, y, 2, 3, on && (Math.sin(S.t * 1.6 + i * 2.1) > -.6 || still) ? c : on ? '#6a4a3a' : '#4a3230');
      else if (kind === 'flag') for (let k = 0; k < 9; k++) { const w = 9 - k; R(g, x - w / 2, y + k, w, 1, c); if (k > 6) break; }
      else if (kind === 'sachet') TK.sachet(g, x + sw, y + 4, c, '#ffe9b0');
      else { if (lit && on) { g.globalAlpha = .16; disc(g, x + sw, y + 9, 13, 11, kind === 'ghost' ? '#9af0b8' : '#ffc070'); g.globalAlpha = 1; } const dim = on ? 1 : .55; g.globalAlpha = dim;
        if (kind === 'lantern') TK.lantern(g, x + sw, y + 3, 14, 12, c, on ? '#ffc070' : '#c8504a', '#a02424');
        else if (kind === 'round') { disc(g, x + sw, y + 6, 6, 5, c); R(g, x + sw - 2, y + 2, 2, 8, on ? '#fff8e0' : c); R(g, x + sw + 3, y + 3, 1, 7, 'rgba(120,70,30,.3)'); }
        else if (kind === 'paper') { R(g, x + sw - 5, y + 2, 10, 14, '#4a2a28'); R(g, x + sw - 4, y + 3, 8, 12, c); R(g, x + sw - 1, y + 5, 3, 8, c === '#d8484a' ? '#ffd9a0' : '#fffbe8'); }
        else if (kind === 'pumpkin') TK.pumpkin(g, x + sw, y + 14, 5, on ? '#ffe98a' : '#5a1e14');
        else if (kind === 'ghost') TK.ghost(g, x + sw - 3, y + 14 + (still ? 0 : Math.round(Math.sin(S.t * 1.6 + i) * 1.4)), dim, 1); g.globalAlpha = 1; }
    }
  }
  function wires() { for (let x = -PAD; x < XR; x++) if (!hidden(x)) R(g, x, wireY(x), 1, 1, '#2a1a1c'); drawString(false); }
  const box = (x, y, w, h, c, hi) => { R(g, x + 1, y - 1, w - 2, h + 2, '#2b1420'); R(g, x - 1, y + 1, w + 2, h - 2, '#2b1420'); R(g, x, y, w, h, '#2b1420'); R(g, x + 1, y, w - 2, h, c); R(g, x, y + 1, w, h - 2, c); R(g, x + 1, y, w - 2, 2, hi); };
  function drawChairBack() { const x = 202, y = 240; // 扶手椅（面向爐火），後半
    R(g, x - 4, y - 2, 58, 4, 'rgba(30,12,20,.4)'); R(g, x + 2, y - 5, 4, 6, '#4a2824'); R(g, x + 43, y - 5, 4, 6, '#4a2824');
    box(x, y - 68, 19, 62, '#3f7a80', '#6fb0b0'); R(g, x, y - 65, 3, 56, '#5a989b'); R(g, x + 14, y - 64, 5, 50, '#2c5a63'); R(g, x + 6, y - 58, 2, 2, '#e9c27c'); for (let k = 0; k < 4; k++) { R(g, x + 6, y - 50 + k * 8, 2, 2, '#e9c27c'); R(g, x + 11, y - 46 + k * 8, 2, 2, '#234a54'); }
    box(x + 14, y - 23, 36, 10, '#4b8b8f', '#7dbcba'); }
  // 蓋被子讀書：椅背的條紋毯改蓋在腿上，越過扶手垂下來，隨呼吸微微起伏
  function drawLap() {
    const br = still ? 0 : (Math.sin(S.t * 2) > 0 ? 0 : 1), [q0, q1, q2] = TH.thr || ['#ecd3a8', '#b8453f', '#e09a55'], col = [q0, q0, q0, q1, q1, q0, q2, q0];
    for (let x = 207; x < 258; x++) {
      const k = x - 207, knee = 4 * Math.sin(Math.max(0, Math.min(1, (x - 234) / 18)) * 3.14), top = Math.round(206 + Math.max(0, 3 - k) + Math.min(4, k * .16) - knee * .8 + (x < 230 ? br : 0) + Math.max(0, x - 253)), bot = Math.round(231 + Math.sin(k * .55) * 1.6 + (x > 251 ? 3 : 0));
      R(g, x, top - 1, 1, bot - top + 2, '#2b1420'); if (x === 207 || x === 257) continue;
      for (let y = top; y < bot; y++) R(g, x, y, 1, 1, col[(y - top + (x > 251 ? 1 : 0)) % 8]);
      R(g, x, top, 1, 1, '#fff0d0'); if (Math.sin(k * .55) < -.75) R(g, x, top + 5, 1, bot - top - 5, 'rgba(90,40,40,.22)'); if (k % 2) R(g, x, bot + 1, 1, 2, q0);
    }
  }
  function drawChairFront() { const x = 202, y = 240;
    box(x + 9, y - 19, 39, 15, '#356b73', '#4b8b8f'); box(x + 7, y - 26, 44, 7, '#4b8b8f', '#8accc6'); R(g, x + 45, y - 24, 5, 4, '#2c5a63'); R(g, x + 12, y - 8, 34, 1, '#234a54');
    if (S.p.pose === 'read' && S.p.cozy) return drawLap();
    const [q0, q1, q2] = TH.thr || ['#ecd3a8', '#b8453f', '#e09a55'];
    R(g, x - 1, y - 69, 12, 24, q0); R(g, x - 1, y - 69, 12, 2, '#fff0d0'); for (const k of [6, 16]) R(g, x - 1, y - 69 + k, 12, 3, q1); R(g, x - 1, y - 58, 12, 2, q2); for (let i = 0; i < 6; i++) R(g, x - 1 + i * 2, y - 45, 1, 3, q0); }
  function drawTable() { const x = 172, y = 240; R(g, x - 2, y - 1, 28, 3, 'rgba(30,12,20,.4)'); R(g, x + 2, y - 20, 3, 21, '#8f5a3c'); R(g, x + 19, y - 20, 3, 21, '#6a3b2b'); R(g, x - 2, y - 24, 28, 4, '#c58a59'); R(g, x - 2, y - 24, 28, 1, '#e8b880'); R(g, x - 2, y - 20, 28, 1, '#4a2824');
    if (TH.pot) { g.save(); g.translate(x, y - 24); TH.pot(g); g.restore(); if (TH.fire < .8) return; } else {
    R(g, x + 3, y - 32, 9, 8, '#35616b'); R(g, x + 4, y - 34, 7, 2, '#4d8791'); R(g, x + 7, y - 35, 1, 1, '#e9c27c'); R(g, x + 12, y - 30, 2, 2, '#35616b'); R(g, x + 13, y - 32, 2, 2, '#35616b'); R(g, x + 1, y - 31, 2, 5, '#35616b'); R(g, x + 4, y - 31, 1, 5, '#7ab8ba'); }
    if (S.p.pose === 'drink' || ['read', 'warm'].includes(S.p.pose) && S.p.sip > 0) return;
    R(g, x + 18, y - 29, 6, 5, '#f7ecd8'); R(g, x + 24, y - 28, 1, 3, '#f7ecd8'); steam(x + 20, y - 32); }
  function steam(x, y) { for (let i = 0; i < 4; i++) { const p = (S.t * .5 + i / 4) % 1; g.globalAlpha = .6 * (1 - p); R(g, x + Math.sin(S.t * 2 + i * 2) * 2, y - p * 12, 2, 2, '#fff'); } g.globalAlpha = 1; }

  /* ---------- 帶描邊的角色 ---------- */
  const SW = 128, SH = 112, [sp, s] = mk(SW, SH), [ol, o] = mk(SW, SH); spr = s;
  function sprite(x, y, dir, draw, k = 1) {
    s.clearRect(0, 0, SW, SH); s.save(); s.translate(64, 100); if (dir < 0) s.scale(-1, 1); SK = k; draw(s); SK = 1; s.restore();
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, SW, SH); o.drawImage(sp, 0, 0); o.globalCompositeOperation = 'source-in'; o.fillStyle = '#2b1420'; o.fillRect(0, 0, SW, SH);
    const X = Math.round(x) - 64, Y = Math.round(y) - 100; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(ol, X + a, Y + c); g.drawImage(sp, X, Y);
  }
  const figure = (x, y, dir, draw) => sprite(x, y, dir, draw, PK);
  const C = { skin: '#f6c9a0', skinD: '#dd9f7c', hair: '#5a3226', hairL: '#7c4a34', hat: '#c8443f', hatD: '#99303a', cream: '#f7ecd8', creamD: '#d8c3ab', sw: '#e3a548', swD: '#bd7d35', pant: '#3f5570', pantD: '#2f4058', boot: '#6a3b2b', book: '#35616b' };
  // 兩種造型：boy 短髮、紅帽、芥末黃毛衣；girl 長髮、藍綠帽、莓紅毛衣與裙子
  const LOOK = { boy: { hat: '#c8443f', hatD: '#99303a', hatL: '#e4705f', sw: '#e3a548', swD: '#bd7d35', hair: '#5a3226', hairL: '#7c4a34' }, girl: { hat: '#3f8a90', hatD: '#2c666f', hatL: '#7cc0bd', sw: '#cf5f78', swD: '#a34360', hair: '#7a4128', hairL: '#a86238' } };
  // 睡衣：S.p.pj 為真時整套換掉（不戴毛帽、不圍圍巾），畫完換回來。存檔記的是順序，新款式只能加在最後面
  const PJS = [
    { name: '素面', sw: '#9fc0e6', swD: '#7698c6', girl: ['#f2b3c6', '#d489a2'] },
    { name: '星空', sw: '#4d5a9c', swD: '#38427a', cap: 'night', pat: (c, y, h) => { for (const [x, d] of [[-5, 3], [2, 2], [-2, 6], [4, 7], [-6, 9]]) if (d < h) R(c, x, y - h + d, 1, 1, '#ffe08a'); } },
    { name: '條紋', sw: '#f3ead8', swD: '#d8c8b0', pat: (c, y, h) => { for (const x of [-6, -3, 2, 5]) R(c, x, y - h, 1, h, '#6fa38c'); } },
    { name: '格子', sw: '#c4574f', swD: '#97403c', pat: (c, y, h) => { for (const x of [-5, 3]) R(c, x, y - h, 2, h, '#7d2f33'); for (let d = 2; d < h; d += 4) R(c, -7, y - h + d, 14, 1, '#f3c9a0'); } },
    { name: '小熊', sw: '#b98a60', swD: '#8f6645', cap: 'bear', pat: (c, y, h) => { R(c, -4, y - h + 3, 8, h - 3, '#f0dcc0'); } },
    { name: '草莓', sw: '#fdeef0', swD: '#e8c4cc', pat: (c, y, h) => { for (const [x, d] of [[-5, 3], [2, 3], [-2, 7], [4, 8]]) if (d + 1 < h) { R(c, x, y - h + d, 2, 2, '#dc4a55'); R(c, x, y - h + d - 1, 1, 1, '#5f9a55'); } } }
  ];
  let pjAt = 0; const pj = () => PJS[pjAt] || PJS[0];
  const dressed = f => { if (!S.p.pj) return f(); const k = { ...C }, q = pj(), [a, b] = girl && q.girl || [q.sw, q.swD]; Object.assign(C, { sw: a, swD: b, pant: a, pantD: b, boot: '#f7ecd8' }); f(); Object.assign(C, k); };
  const pjCap = (c, y) => {
    const k = pj().cap;
    if (k === 'night') { R(c, -7, y - 16, 14, 4, C.sw); R(c, -6, y - 18, 11, 2, C.sw); R(c, -9, y - 17, 5, 4, C.swD); R(c, -11, y - 14, 4, 6, C.swD); R(c, -12, y - 9, 4, 4, C.cream); R(c, -8, y - 13, 16, 3, C.cream); R(c, 1, y - 16, 1, 1, '#ffe08a'); R(c, -3, y - 17, 1, 1, '#ffe08a'); }
    if (k === 'bear') { for (const x of [-8, 3]) { R(c, x, y - 18, 5, 5, C.sw); R(c, x + 1, y - 17, 3, 3, '#f0dcc0'); } R(c, -7, y - 15, 14, 5, C.sw); R(c, -8, y - 13, 16, 3, C.sw); R(c, -8, y - 11, 4, 11, C.sw); R(c, -8, y - 11, 1, 11, C.swD); R(c, 4, y - 14, 3, 3, C.swD); }
  };
  let girl = false, worn = ['boy', {}]; const setLook = (k, wear = {}) => { worn = [k, wear]; pjAt = wear.pj || 0; girl = k === 'girl'; Object.assign(C, LOOK[k]); const ft = TH.fit; if (ft) { [C.hat, C.hatD, C.hatL] = ft.hat; [C.sw, C.swD] = ft.sw; if (girl) { [C.sw, C.swD, C.hat, C.hatD] = [ft.hat[0], ft.hat[1], ft.sw[0], ft.sw[1]]; C.hatL = C.cream; } } if (wear.hat) [C.hat, C.hatD, C.hatL] = wear.hat; if (wear.sw) [C.sw, C.swD] = wear.sw; }; setLook('boy');
  function head(c, y, back, blink, down = 0) {
    if (girl) { if (back) { R(c, -8, y - 8, 16, 18, C.hair); for (const i of [-5, 0, 4]) R(c, i, y - 6, 1, 14, C.hairL); } else { R(c, -10, y - 8, 6, 18, C.hair); R(c, -8, y - 5, 1, 13, C.hairL); } }
    R(c, -7, y - 11, 14, 11, C.hair); if (!back) { R(c, -5, y - 9, 12, 9, C.skin); R(c, -5, y - 9, 12, 2, C.hair); R(c, -5, y - 7, 2, 3, C.hair); R(c, -6, y - 5, 2, 2, C.skinD); if (blink) { R(c, 0, y - 4 + down, 2, 1, '#2b1420'); R(c, 4, y - 4 + down, 2, 1, '#2b1420'); } else { R(c, 0, y - 6 + down, 2, 3, '#2b1420'); R(c, 4, y - 6 + down, 2, 3, '#2b1420'); } R(c, -2, y - 3 + down, 2, 1, '#ee8f7c'); R(c, 5, y - 3 + down, 2, 1, '#ee8f7c'); } else { R(c, -5, y - 8, 3, 6, C.hairL); if (!girl) { R(c, -7, y, 14, 1, C.hair); R(c, -4, y - 3, 8, 4, C.skinD); } }
    if (girl && !back && !blink) { R(c, -1, y - 7 + down, 1, 1, '#2b1420'); R(c, 6, y - 7 + down, 1, 1, '#2b1420'); }
    const hk = S.p.pj ? 'none' : TH.hat; if (hk) {
      if (hk !== 'witch' && hk !== 'straw' && hk !== 'bucket') { R(c, -7, y - 14, 14, 4, C.hair); R(c, -5, y - 16, 10, 2, C.hair); R(c, -4, y - 15, 5, 1, C.hairL); if (!back) R(c, 4, y - 10, 3, 2, C.hair); }
      if (S.p.pj) return pjCap(c, y);
      if (hk === 'pin') { if (girl || TH.pin === '#a9dce4') { R(c, -7, y - 13, 4, 4, TH.pin); R(c, -6, y - 12, 2, 2, '#fff6d8'); } }
      else if (hk === 'band') { R(c, -8, y - 13, 16, 2, C.hat); R(c, 4, y - 13, 4, 2, C.hatD); R(c, -10, y - 13, 3, 4, C.hat); }
      else if (hk === 'straw') { R(c, -6, y - 17, 13, 6, '#ecca7c'); R(c, -5, y - 18, 11, 1, '#f7dfa0'); R(c, 3, y - 17, 4, 6, '#cfa552'); R(c, -6, y - 13, 13, 2, C.hat); R(c, -12, y - 11, 25, 2, '#ecca7c'); R(c, -12, y - 11, 25, 1, '#f7dfa0'); R(c, 6, y - 10, 7, 1, '#cfa552'); }
      else if (hk === 'bucket') { R(c, -6, y - 18, 12, 6, C.hat); R(c, -5, y - 19, 10, 1, C.hatL); R(c, 3, y - 18, 3, 6, C.hatD); R(c, -9, y - 12, 18, 3, C.hat); R(c, -9, y - 12, 18, 1, C.hatL); R(c, -8, y - 9, 17, 1, C.hatD); }
      else if (hk === 'witch') { for (let i = 0; i < 13; i++) { const w = 13 - i; R(c, -w / 2 + (i > 8 ? (i - 8) : 0), y - 13 - i, w, 1, '#3a2a4c'); R(c, w / 4 + (i > 8 ? i - 8 : 0), y - 13 - i, w / 4, 1, '#2a1e38'); } R(c, -7, y - 14, 14, 2, C.hat); R(c, -1, y - 14, 3, 2, '#ffd36a'); R(c, -12, y - 12, 24, 2, '#3a2a4c'); R(c, -12, y - 12, 24, 1, '#5a4470'); }
      return;
    }
    R(c, -7, y - 17, 14, 6, C.hat); R(c, -5, y - 19, 10, 2, C.hat); R(c, 3, y - 17, 4, 5, C.hatD); R(c, -4, y - 18, 3, 1, C.hatL); R(c, -8, y - 12, 16, 4, C.cream); for (let i = 0; i < 5; i++) R(c, -6 + i * 3, y - 12, 1, 4, C.creamD); R(c, -2, y - 23, 5, 5, C.cream); R(c, 1, y - 20, 2, 2, C.creamD);
  }
  function torso(c, y, h = 12) { R(c, -7, y - h, 14, h, C.sw); R(c, 3, y - h, 4, h, C.swD); if (S.p.pj) { R(c, -4, y - h, 8, 2, C.cream); for (let i = 3; i < h - 2; i += 3) R(c, 0, y - h + i, 1, 1, C.cream); pj().pat?.(c, y, h); return; } for (let i = -6; i < 6; i += 4) { R(c, i, y - h + 5, 2, 1, C.cream); R(c, i + 1, y - h + 6, 2, 1, C.hat); } R(c, -7, y - 2, 14, 2, C.swD); }
  const scarf = (c, y) => { if (S.p.pj || !TH.scarf) { R(c, -5, y, 10, 2, C.swD); return; } R(c, -7, y - 1, 14, 4, C.hat); R(c, 2, y - 1, 5, 4, C.hatD); R(c, -5, y + 3, 4, 6, C.hat); R(c, -5, y + 8, 4, 1, C.cream); };
  const arm = (c, d, y, o, col) => { const B = (x, y, w, h, k) => R(c, d < 0 ? x : -x - w, y, w, h, k); B(-10, y, 4, 7, col); for (let i = 1; i <= o; i++) B(-10 - i, y - i, 4, 5, col); B(-11 - o, y - o - 2, 3, 3, C.skin); }; // 伸懶腰：手短短地往斜上 45 度小伸一下，不舉高（使用者要求）
  const zed = (X, Y, z, a) => { g.globalAlpha = a; R(g, X, Y, z, 1, '#fff'); line(g, X + z - 1, Y + 1, X, Y + z - 1, '#fff'); R(g, X, Y + z, z, 1, '#fff'); g.globalAlpha = 1; }; // 睡著的 Z
  function drawPerson() {
    const p = S.p, t = S.t, blink = (t % 4.1) < .15, br = still ? 0 : (Math.sin(t * 2) > 0 ? 0 : 1);
    if (p.pose === 'walk' || p.pose === 'stand' || p.pose === 'reach' || p.pose === 'drink') {
      const w = p.pose === 'walk', f = Math.floor(p.f) % 4, a = w ? [3, 0, -3, 0][f] : 0, up = w ? (f % 2) : 0;
      g.fillStyle = 'rgba(30,12,20,.35)'; g.fillRect(Math.round(p.x) - 14, Math.round(p.y) - 1, 28, 4);
      figure(p.x, p.y, p.dir, c => { const bk = p.pose === 'reach';
        for (const [x, d, c1] of [[-5, a, C.pantD], [1, -a, C.pant]]) { R(c, x + d, -9, 4, 7, c1); R(c, x + d, -3, 6, 3, C.boot); }
        if (girl && !p.pj) { R(c, -8, -11 - up, 16, 5, C.swD); R(c, -8, -7 - up, 16, 1, C.cream); } torso(c, -8 - up); const ay = -19 - up;
        if (bk) { R(c, -9, ay - 7, 4, 10, C.sw); R(c, 6, ay - 7, 4, 10, C.swD); R(c, -9, ay - 9, 4, 3, C.skin); R(c, 6, ay - 9, 4, 3, C.skin); } else if (p.pose === 'drink') { R(c, 0, ay + 4, 8, 4, C.swD); R(c, 6, ay + 1 + br, 6, 6, C.cream); R(c, 12, ay + 3 + br, 1, 2, C.cream); R(c, 6, ay + 4 + br, 2, 3, C.skin); } else { R(c, -4 - a, ay + 2, 4, 6, C.swD); R(c, -4 - a, ay + 7, 4, 3, C.skin); }
        head(c, ay + 1, bk, blink); scarf(c, ay); });
      if (p.pose === 'drink') steam(p.x + 14 * p.dir, p.y - 34);
    } else if (p.pose === 'work') {
      const A = p.act, up = A === 'stretch' ? Math.round(Math.min(1, (3.6 - p.actT) * 2.5, p.actT * 2.5) * 4) : 0, side = A === 'look' && p.actT > .4 && p.actT < 4.6 ? S.cat.x < 130 ? -1 : 1 : 0;
      if (A) { figure(130, 202, 1, c => {
        torso(c, -12, 14); if (A === 'stretch') { arm(c, -1, -25, up, C.sw); arm(c, 1, -25, up, C.swD); } else { R(c, -10, -25, 4, 9, C.sw); R(c, -9, -28, 3, 3, C.skin); R(c, 6, -25, 4, 9, C.swD); if (A === 'sip') { R(c, 9, -29, 3, 5, C.swD); R(c, 7, -33 + br, 6, 6, C.cream); R(c, 13, -31 + br, 1, 2, C.cream); R(c, 9, -29 + br, 3, 3, C.skin); } else R(c, 6, -28, 3, 3, C.skin); }
        if (side) { c.save(); c.scale(side, 1); head(c, -26 + br, false, blink, 1); c.restore(); if (TH.scarf) R(c, -7, -26 + br, 14, 3, C.hat); return; }
        head(c, -26 + br, true, false); if (TH.scarf) R(c, -7, -26 + br, 14, 3, C.hat); if (girl) R(c, -6, -23 + br, 12, 7, C.hair);
      }); if (A === 'sip') steam(146, 148); return; }
      figure(130, 202, 1, c => { torso(c, -12, 14); const k = still ? 0 : Math.floor(t * 7) % 2; R(c, -10, -25, 4, 9, C.sw); R(c, 6, -25, 4, 9, C.swD); R(c, -9 + k, -28, 3, 3, C.skin); R(c, 6 - k, -28, 3, 3, C.skin); head(c, -26 + br, true, false); if (TH.scarf) R(c, -7, -26 + br, 14, 3, C.hat); if (girl) R(c, -6, -23 + br, 12, 7, C.hair); });
    } else if (p.pose === 'read' && p.nap) { // 坐著打瞌睡，頭低低的，手放在被子上
      figure(227, 243, 1, c => { R(c, -4, -18, 24, 5, C.pant); R(c, 16, -13, 7, 3, C.boot); torso(c, -14, 13); c.save(); c.translate(1, br); head(c, -26, false, true, 1); c.restore(); scarf(c, -27 + br); R(c, 0, -22, 8, 4, C.swD); R(c, 7, -21, 3, 3, C.skin); });
      for (let i = 0; i < 3; i++) { const q = (t * .3 + i / 3) % 1; zed(246 + q * 12, 184 - q * 22, 3 + Math.floor(q * 3), 1 - q); }
    } else if (p.pose === 'read') {
      if (p.act === 'stretch') { const up = Math.round(Math.min(1, (3.6 - p.actT) * 2.5, p.actT * 2.5) * 4); figure(227, 243, 1, c => { R(c, -4, -18, 24, 5, C.pant); R(c, 16, -15, 4, 3, C.pantD); R(c, 16, -13, 7, 3, C.boot); arm(c, -1, -24, up, C.swD); torso(c, -14, 13); head(c, -26 + br, false, true, 1); scarf(c, -27 + br); arm(c, 1, -24, up, C.sw); R(c, 2, -19, 12, 2, C.book); R(c, 3, -20, 10, 1, C.cream); }); return; }
      figure(227, 243, 1, c => { R(c, -4, -18, 24, 5, C.pant); R(c, 16, -15, 4, 3, C.pantD); R(c, 16, -13, 7, 3, C.boot); torso(c, -14, 13); head(c, -26 + br, false, blink, 1); scarf(c, -27 + br); if (p.sip > 0) { R(c, 0, -24, 9, 4, C.swD); R(c, 7, -27 + br, 6, 6, C.cream); R(c, 13, -25 + br, 1, 2, C.cream); R(c, 7, -24 + br, 2, 3, C.skin); R(c, 2, -19, 12, 2, C.book); R(c, 3, -20, 10, 1, C.cream); return; } R(c, 0, -23, 8, 4, C.swD); R(c, 7, -29, 3, 11, C.book); R(c, 10, -28, 6, 9, C.cream); R(c, 10, -28, 6, 1, '#fff'); R(c, 16, -29, 1, 11, C.book); if (t % 9 < .5) R(c, 8, -30, 6, 9, '#fff'); R(c, 7, -22, 3, 3, C.skin); });
      if (p.sip > 0) steam(242, 199);
    } else if (p.pose === 'pet') { // 蹲在貓旁邊摸臉頰，手上下動一格
      g.fillStyle = 'rgba(30,12,20,.35)'; g.fillRect(Math.round(p.x) - 14, Math.round(p.y) - 1, 28, 4); const k = still || Math.sin(t * 5) > 0 ? 0 : 1;
      figure(p.x, p.y, p.dir, c => { R(c, -7, -8, 15, 6, C.pant); R(c, -7, -4, 15, 2, C.pantD); R(c, -7, -3, 7, 3, C.boot); R(c, 3, -3, 7, 3, C.boot); if (girl) { R(c, -8, -9, 16, 5, C.swD); R(c, -8, -5, 16, 1, C.cream); } torso(c, -6, 12); head(c, -16 + br, false, blink, 1); scarf(c, -17 + br); R(c, 3, -14, 5, 4, C.swD); R(c, 8, -13 + k, 3, 3, C.skin); });
    } else if (p.pose === 'warm') {
      g.fillStyle = 'rgba(30,12,20,.4)'; g.fillRect(p.x - 20, p.y - 1, 41, 4);
      if (p.sip > 0) { // 坐在地毯上，轉向小桌喝
        figure(p.x, p.y, -1, c => { R(c, -8, -7, 17, 6, C.pant); R(c, -8, -3, 17, 2, C.pantD); R(c, 7, -5, 6, 4, C.boot); torso(c, -4, 14); head(c, -17 + br, false, true, 1); scarf(c, -18 + br); R(c, -1, -14, 9, 4, C.swD); R(c, 6, -18 + br, 6, 6, C.cream); R(c, 12, -16 + br, 1, 2, C.cream); R(c, 6, -15 + br, 2, 3, C.skin); });
        steam(p.x - 11, p.y - 22); return;
      }
      figure(p.x, p.y, 1, c => { R(c, -11, -7, 22, 6, C.pant); R(c, -11, -3, 22, 2, C.pantD); R(c, -12, -5, 5, 4, C.boot); R(c, 8, -5, 5, 4, C.boot); torso(c, -4, 14); R(c, -11, -17 + br, 5, 7, C.sw); R(c, 7, -17 + br, 5, 7, C.swD); R(c, -12, -20 + br, 4, 4, C.skin); R(c, 9, -20 + br, 4, 4, C.skin); head(c, -17 + br, true, false); if (TH.scarf) R(c, -7, -17 + br, 14, 4, C.hat); if (girl) R(c, -6, -13 + br, 12, 7, C.hair); else if (TH.scarf) R(c, 2, -13 + br, 4, 5, C.hat); });
    } else if (p.pose === 'sleep') {
      for (let i = 0; i < 3; i++) { const q = (t * .3 + i / 3) % 1, X = 557 + q * 14, Y = 142 - q * 24; zed(X, Y, 3 + Math.floor(q * 3), 1 - q); }
    }
  }
  /* 床：直放，床頭靠牆、床尾朝前。被子先烤成圖：平鋪一張，蓋著人的兩張（呼吸起伏） */
  const BED = { x: 512, w: 56, cx: 540, top: 176, foot: 219, bot: 232 };
  const quilt = lift => {
    const { x, w, top, foot, bot } = BED, [cv2, c] = mk(w + 4, 96), q6 = TH.quilt || ['#b8453f', '#e9c27c', '#3f6f77', '#f0dcc0', '#d9763f', '#58708f'];
    for (let i = 0; i < w + 4; i++) {
      const u = (i - (w + 3) / 2) / 17, body = lift && Math.abs(u) < 1 ? Math.cos(u * 1.57) : 0, y0 = Math.round(top - body * lift), edge = i < 1 || i > w + 2;
      for (let y = y0; y < bot - (edge ? 1 : 0); y++) {
        const Y = y - 140, drop = y >= foot, k = (y - y0) / (foot - y0), feet = lift && k > .74 && k < .96 ? Math.max(0, 1 - Math.abs(Math.abs(i - (w + 3) / 2) - 6) / 6) : 0;
        const v = drop ? 7 + Math.floor((y - foot) / 8) : Math.floor(k * 7), ey = drop ? (y - foot) % 8 : Math.floor(k * 7 % 1 * 7), a = Math.floor(i / 8), ex = i % 8;
        let col = q6[(a * 2 + v * 5) % 6]; if (ex > 2 && ex < 5 && ey > 2 && ey < 5) col = q6[(a + v + 3) % 6]; if (y - y0 < 6) col = '#f7ecd8'; if (y - y0 === 6) col = '#c4aa94';
        R(c, i, Y, 1, 1, col); if (y - y0 > 6 && (ex === 7 || ey === (drop ? 7 : 6))) R(c, i, Y, 1, 1, 'rgba(40,16,24,.25)');
        if (drop) R(c, i, Y, 1, 1, 'rgba(40,16,24,.24)'); else if (lift) { if (u > .5 && u < 1.15) R(c, i, Y, 1, 1, 'rgba(40,16,24,.26)'); else if (u < -.4 && u > -.95) R(c, i, Y, 1, 1, 'rgba(255,240,210,.2)'); if (feet > .3) R(c, i, Y, 1, 1, k < .84 ? 'rgba(255,240,210,.3)' : 'rgba(40,16,24,.28)'); }
        if (edge) R(c, i, Y, 1, 1, '#2b1420');
      }
      R(c, i, y0 - 141, 1, 1, '#2b1420'); if (!edge) { R(c, i, y0 - 140, 1, 1, '#fff8ea'); R(c, i, foot - 140, 1, 1, 'rgba(255,240,210,.45)'); R(c, i, bot - 142, 1, 2, '#7d2b32'); R(c, i, bot - 140, 1, 1, '#2b1420'); }
    }
    return cv2;
  };
  let quilts = [quilt(0), quilt(6), quilt(7)];
  function drawBed() {
    const { x, w, cx, top, bot } = BED, zz = S.p.pose === 'sleep', blow = still ? 0 : (Math.sin(S.t * 1.3) > 0 ? 1 : 0);
    R(g, x - 6, bot + 1, w + 12, 4, 'rgba(30,12,20,.4)'); for (const a of [x, x + w - 5]) R(g, a, bot - 2, 5, 6, '#4a2824');
    box(x - 4, 130, w + 8, 44, '#8f5a3c', '#d29a66'); for (let i = 0; i < 5; i++) R(g, x + 5 + i * 11, 136, 1, 34, '#6a3b2b'); // 床頭板
    for (const a of [x - 6, x + w + 1]) { box(a, 126, 5, 50, '#7a4632', '#d29a66'); R(g, a, 124, 5, 2, '#d29a66'); }
    R(g, x - 1, 154, w + 2, 64, '#2b1420'); R(g, x, 154, w, 62, '#ead9c0'); R(g, x, 154, 1, 62, '#fff8ea');
    box(cx - 20, 145, 40, 18, '#f7ecd8', '#fff8ea'); R(g, cx - 18, 159, 36, 4, '#d8c3ab');
    if (zz) dressed(() => figure(cx, 169, 1, c => { torso(c, 4, 8); head(c, -1, false, true, 1); }));
    g.drawImage(quilts[zz ? 1 + blow : 0], x - 2, 140);
  }
  function drawSeat() {
    R(g, 116, 200, 28, 3, 'rgba(30,12,20,.4)');
    if (S.p.pose === 'work') for (const x of [122, 131]) { R(g, x, 184, 7, 13, C.pantD); R(g, x - 1, 196, 8, 5, C.boot); }
    R(g, 118, 182, 24, 5, '#c58a59'); R(g, 118, 182, 24, 1, '#e8b880'); R(g, 119, 187, 3, 15, '#6a3b2b'); R(g, 138, 187, 3, 15, '#6a3b2b');
  }
  /* ---------- 貓跳台與貓 ---------- */
  const CT = { floor: [138, 216], mid: [152, 183], top: [171, 139] }; // 貓在跳台上的落腳點
  function drawCatTree() {
    const pl = '#ecd9b4', hi = '#fff3d6', dk = '#b99a6c';
    R(g, 372, 248, 50, 4, 'rgba(30,12,20,.4)');
    for (const [x, y0] of [[383, 222], [405, 178]]) { R(g, x - 1, y0, 8, 244 - y0, '#2b1420'); R(g, x, y0, 6, 244 - y0, '#c9a066'); for (let y = y0; y < 244; y += 3) R(g, x, y, 6, 1, '#a67c46'); R(g, x, y0, 1, 244 - y0, '#e4c48c'); }
    box(374, 242, 46, 6, pl, hi);
    box(374, 217, 26, 5, pl, hi); R(g, 375, 221, 24, 1, dk);
    box(391, 172, 32, 7, '#3f8a90', '#7cc0bd'); R(g, 393, 170, 28, 3, pl); R(g, 393, 170, 28, 1, hi); R(g, 392, 177, 30, 1, '#2c666f');
    box(396, 200, 24, 4, pl, hi);
    const sw = still ? 0 : Math.sin(S.t * (S.cat.pose === 'play' ? 7 : 1.3)) * (S.cat.pose === 'play' ? 4 : 1); line(g, 376, 222, 376 + sw, 233, '#5a3226'); R(g, 374 + sw, 233, 5, 5, '#d2483f'); R(g, 375 + sw, 234, 1, 1, '#ffb9a0');
  }
  /* ---------- 走路：整片地板都能走，遇到家具就繞過去 ----------
     SOLID：家具在地上佔的範圍 [左, 右, 上, 下]，已經留了身體的寬度。route 從家具轉角裡挑最短的路。 */
  const FLOOR = [-165, XR - 23, 204, 290], SOLID = { me: [[127, 199, 209, 219], [243, 367, 212, 258], [440, 506, 214, 239], [500, 588, 100, 241]], cat: [[128, 202, 209, 217], [240, 370, 212, 257], [436, 512, 214, 239], [496, 592, 100, 239]] };
  const inside = (x, y, [a, b, c, d]) => x > a && x < b && y > c && y < d, blocked = (x, y, who = 'me') => SOLID[who].some(r => inside(x, y, r));
  const cross = (x0, y0, x1, y1, [a, b, c, d]) => { let s = 0, e = 1; for (const [p, q, lo, hi] of [[x0, x1 - x0, a, b], [y0, y1 - y0, c, d]]) { if (Math.abs(q) < 1e-6) { if (p <= lo || p >= hi) return false; continue; } const u = (lo - p) / q, v = (hi - p) / q; s = Math.max(s, Math.min(u, v)); e = Math.min(e, Math.max(u, v)); } return e - s > 1e-6; };
  // 落在家具裡就移到最近的邊上
  function free(x, y, who = 'me') { x = Math.max(FLOOR[0], Math.min(FLOOR[1], x)); y = Math.max(FLOOR[2], Math.min(FLOOR[3], y)); for (let i = 0; i < 4; i++) { const r = SOLID[who].find(r => inside(x, y, r)); if (!r) break; [x, y] = [[r[0] - 1, y], [r[1] + 1, y], [x, r[2] - 1], [x, r[3] + 1]].filter(p => p[1] >= FLOOR[2] && !blocked(...p, who)).sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y))[0] || [x, r[3] + 1]; } return [x, y]; }
  // 座位、床邊這些點本來就貼著家具，從那裡直直進出
  const exits = (x, y, who) => { const r = SOLID[who].filter(r => inside(x, y, r)); if (!r.length) return [[x, y]]; return [Math.min(...r.map(q => q[2])) - 1, Math.max(...r.map(q => q[3])) + 1].filter(v => v >= FLOOR[2] && !blocked(x, v, who)).map(v => [x, v]); };
  function route(x0, y0, x1, y1, who = 'me') {
    const R0 = SOLID[who], A = exits(x0, y0, who), B = exits(x1, y1, who), N = [...A, ...B, ...R0.flatMap(([a, b, c, d]) => [[a - 1, c - 1], [b + 1, c - 1], [a - 1, d + 1], [b + 1, d + 1]]).filter(p => p[1] >= FLOOR[2] && !blocked(...p, who))], n = N.length;
    const cost = N.map((p, i) => i < A.length ? Math.hypot(p[0] - x0, p[1] - y0) : 1e9), from = Array(n).fill(-1), done = Array(n).fill(false), tail = i => i >= A.length && i < A.length + B.length ? Math.hypot(N[i][0] - x1, N[i][1] - y1) : 1e9;
    for (;;) { let k = -1; for (let i = 0; i < n; i++) if (!done[i] && cost[i] < 1e9 && (k < 0 || cost[i] < cost[k])) k = i; if (k < 0) break; done[k] = true; for (let i = 0; i < n; i++) if (!done[i] && !R0.some(r => cross(...N[k], ...N[i], r))) { const c = cost[k] + Math.hypot(N[k][0] - N[i][0], N[k][1] - N[i][1]); if (c < cost[i]) { cost[i] = c; from[i] = k; } } }
    let e = -1; for (let i = A.length; i < A.length + B.length; i++) if (cost[i] < 1e9 && (e < 0 || cost[i] + tail(i) < cost[e] + tail(e))) e = i; const out = [[x1, y1]]; for (let i = e; i >= 0; i = from[i]) out.unshift(N[i]); return out.filter((p, i) => Math.hypot(p[0] - (i ? out[i - 1][0] : x0), p[1] - (i ? out[i - 1][1] : y0)) > .5 || i === out.length - 1);
  }
  // 隨便挑一個走得到、不會太近也不會太遠的地方
  function spot(x, y, who = 'me', near = 70, reach = 280) { for (let i = 0; i < 40; i++) { const p = [-150 + Math.random() * 805, 210 + Math.random() * 76], d = Math.hypot(p[0] - x, p[1] - y); if (d > near && d < reach && !blocked(...p, who)) return p; } return free(x, y, who); }
  const cat = S.cat; Object.assign(cat, { x: 420, y: 252, dir: -1, pose: 'sleep', at: 'floor', path: [], cb: null, rest: 14, jump: null, f: 0, tour: 0 });
  const catPose = (p, sec, dir) => () => { cat.pose = p; cat.rest = sec; if (dir) cat.dir = dir; };
  // 規劃路線：先從跳台下來，繞過家具，再到目的地（where 是 floor 座標或跳台層）
  const PERCH = { desk: { from: [98, 214], pt: [68, 161], dir: -1 }, bed: { from: [500, 240], pt: [551, 224], dir: -1 }, nest: { from: [473, 250], pt: [473, 227], dir: -1 } }; // 不在跳台上的高處
  function catGo(where, cb) {
    S.carry = null;
    const p0 = PERCH[cat.jump ? cat.jump.at : cat.at], p1 = PERCH[where];
    if (p0 && p0 === p1) return cb && cb();
    if (p0) { if (cat.jump) { cat.x = p0.pt[0]; cat.y = p0.pt[1]; cat.at = cat.jump.at; cat.jump = null; } const [fx, fy] = p0.from; [cat.x, cat.y, cat.at] = [fx, fy, 'floor']; catGo(where, cb); cat.path.unshift([fx, fy, 'floor']); [cat.x, cat.y] = p0.pt; cat.at = Object.keys(PERCH).find(k => PERCH[k] === p0); return; }
    if (p1) { catGo(p1.from, cb); cat.path.push([...p1.pt, where]); return; }
    const q = []; let { x, y } = cat, onTree = Array.isArray(where) ? null : where;
    if (cat.jump) { const j = cat.jump; x = j.x1; y = j.y1; cat.at = j.at; }
    let at = cat.at; const hop = a => { q.push([...CT[a], a]); [x, y] = CT[a]; at = a; };
    if (onTree && at !== 'floor') { if (at !== onTree) hop(onTree); }
    else {
      if (at === 'top') hop('mid'); if (at === 'mid') hop('floor');
      const [tx, ty] = onTree ? CT.floor : where;
      q.push(...route(x, y, tx, ty, 'cat'));
      if (onTree) { q.push([...CT.mid, 'mid']); if (onTree === 'top') q.push([...CT.top, 'top']); }
    }
    cat.path = q; cat.cb = cb; cat.awake = 0; cat.pose = 'walk';
  }
  const rr = (a, b) => a + Math.random() * (b - a);
  function catDecide() {
    if (cat.tour > 0 && cat.at === 'floor') { cat.tour--; return catGo(spot(cat.x, cat.y, 'cat'), catPose(Math.random() < .75 ? 'sit' : 'lick', rr(1.2, 4))); } // 還沒逛完
    const n = Math.random(), old = cat.last;
    const acts = {
      nap: () => catGo([420, 252], catPose('sleep', rr(22, 40), -1)), fire: () => catGo([412, 212], catPose('sit', rr(7, 14), -1)),
      stroll: () => { cat.tour = 1 + Math.floor(Math.random() * 4); catGo(spot(cat.x, cat.y, 'cat'), catPose('sit', rr(1.5, 4))); }, door: () => catGo([-40, 206], catPose('sit', rr(5, 9), -1)), window: () => catGo([112, 222], catPose('lick', rr(5, 8), 1)),
      top: () => catGo('top', catPose(Math.random() < .6 ? 'sleep' : 'sit', rr(16, 30), -1)), mid: () => catGo('mid', catPose('lick', rr(5, 9), -1)),
      scratch: () => catGo([142, 216], catPose('scratch', rr(4, 6), 1)), play: () => catGo([128, 216], catPose('play', rr(6, 10), 1)),
      nest: () => catGo('nest', catPose('sleep', rr(40, 75), -1))
    };
    const near = { work: ['desk', () => catGo('desk', catPose(Math.random() < .5 ? 'sleep' : 'sit', rr(18, 35), -1))], sleep: ['bed', () => catGo('bed', catPose('sleep', rr(40, 80), -1))], read: ['lap', () => catGo([262, 272], catPose('sleep', rr(30, 55), 1))], warm: S.bond && S.dim < .1 && ['foot', () => catGo([412, 263], () => { cat.dir = -1; cat.awake = 5; })] }[S.p.pose]; // 你在哪，牠就想待在哪
    if (near && old !== near[0] && Math.random() < .35 + S.bond * .08) { cat.last = near[0]; return near[1](); }
    const w = [['nest', S.day < .5 ? .3 : .16], ['nap', .08], ['fire', .08], ['stroll', .4], ['door', .08], ['window', .08], ['top', .16], ['mid', .08], ['scratch', .08], ['play', .1]].filter(e => e[0] !== old);
    let k = n * w.reduce((a, e) => a + e[1], 0); const e = w.find(e => (k -= e[1]) <= 0) || w[0]; cat.last = e[0]; acts[e[0]]();
  }
  // 被叫住：在半空中就先落地，然後乖乖坐好
  function catHold(sec) { S.carry = null; if (cat.jump) { cat.x = cat.jump.x1; cat.y = cat.jump.y1; cat.at = cat.jump.at; cat.jump = null; } cat.path = []; cat.cb = null; if (cat.pose !== 'sleep') cat.pose = 'sit'; cat.rest = sec; return [cat.x, cat.y, cat.at]; }
  function catStep(dt) {
    if (cat.awake > 0) { cat.awake -= dt; if (cat.awake <= 0) { cat.pose = 'sit'; cat.rest = 4; } return; }
    if (cat.jump) { const j = cat.jump, n = j.at === 'nest' || cat.at === 'nest'; j.k = Math.min(1, j.k + dt / (n ? .6 : .42)); cat.x = j.x0 + (j.x1 - j.x0) * j.k; cat.y = j.y0 + (j.y1 - j.y0) * j.k - Math.sin(j.k * 3.14) * (n ? 18 : 13); if (j.k >= 1) { cat.x = j.x1; cat.y = j.y1; cat.at = j.at; cat.jump = null; } }
    else if (cat.pose === 'walk') {
      const n = cat.path[0];
      if (!n) { cat.pose = 'sit'; cat.rest = 5; const cb = cat.cb; cat.cb = null; if (cb) cb(); return; }
      const dx = n[0] - cat.x, dy = n[1] - cat.y; if (Math.abs(dx) > 1) cat.dir = Math.sign(dx);
      if (n[2]) { cat.path.shift(); cat.jump = { x0: cat.x, y0: cat.y, x1: n[0], y1: n[1], at: n[2], k: 0 }; }
      else { const d = Math.hypot(dx, dy), m = dt * 42; cat.f += dt * 9; if (d <= m) { cat.x = n[0]; cat.y = n[1]; cat.path.shift(); } else { cat.x += dx / d * m; cat.y += dy / d * m; } }
    } else if (!still && (cat.rest -= dt) <= 0) catDecide();
  }
  // 貓的毛色：a 身體、d 花紋與尾巴、w 肚子、z 嘴邊、ears 耳朵、marks 花紋（空的就沒有）、eye 眼睛、sock 腳掌、mask 臉上的深色
  const COATS = {
    orange: { name: '橘貓', a: '#ee9a4d', d: '#c96f35', w: '#fbeed8' },
    tabby: { name: '灰虎斑', a: '#a3a8ae', d: '#626a75', w: '#eceeea', eye: '#8fd06a' },
    calico: { name: '三花', a: '#fbf3e4', d: '#4a3c44', w: '#fffaf0', ears: ['#e98a3f', '#4a3c44'], marks: ['#e98a3f', '#4a3c44', '#e98a3f'], brow: null, patch: 1 },
    black: { name: '黑貓', a: '#4b4557', d: '#393444', w: '#4b4557', z: '#5a5367', marks: [], brow: null, eye: '#ffd24a' },
    tuxedo: { name: '賓士貓', a: '#4b4557', d: '#393444', w: '#fbf6ec', marks: [], brow: null, eye: '#9fe08a', sock: '#fbf6ec' },
    white: { name: '白貓', a: '#f8f3e8', d: '#e2d6c6', w: '#ffffff', marks: [], brow: null, ears: ['#f3c9c0', '#f3c9c0'], eye: '#62b4ea' },
    siamese: { name: '暹羅貓', a: '#f1e3ca', d: '#6e4c40', w: '#f8efdc', z: '#6e4c40', mask: '#8d6856', ears: ['#6e4c40', '#6e4c40'], marks: [], brow: null, sock: '#6e4c40', eye: '#7fd0ff' },
    blue: { name: '藍貓', a: '#8795aa', d: '#6d7a90', w: '#96a4b8', marks: [], brow: null, eye: '#ffb545' }
  };
  let coat = COATS.orange, neck = null;
  const setCat = (k, nk) => { coat = COATS[k] || COATS.orange; neck = nk || null; };
  function catArt(c, pose, K, nk, o) {
    const t = S.t, happy = pose === 'happy', { a, d, w } = K, z = K.z || w, [e1, e2] = K.ears || [a, a], m = K.brow === null ? null : d, k = K.eye || '#2b1420', k0 = K.eye && K.a < '#5' ? '#1c1622' : '#2b1420';
    const mark = (x, y, w2, h, i) => { const q = K.marks ? K.marks[i] : d; if (q && w2) R(c, x, y, w2, h, q); };
    const band = (x, y, n) => { if (nk) { R(c, x, y, n, 2, nk[0]); R(c, x, y + 1, n, 1, nk[1]); R(c, x + n - 4, y + 2, 2, 2, '#ffd36a'); } }; // 項圈加鈴鐺
      const head = (hx, hy, eye = 'open') => { R(c, hx, hy, 11, 9, a); R(c, hx, hy - 3, 3, 3, e1); R(c, hx + 8, hy - 3, 3, 3, e2); if (K.patch) { R(c, hx, hy, 4, 4, e1); R(c, hx + 8, hy, 3, 3, e2); } if (m) R(c, hx + 4, hy, 2, 3, m); if (K.mask) R(c, hx + 2, hy + 3, 9, 3, K.mask); R(c, hx + 3, hy + 6, 8, 3, z); if (eye === 'open') { R(c, hx + 3, hy + 3, 2, 2, k); R(c, hx + 8, hy + 3, 2, 2, k); if (K.eye) { R(c, hx + 4, hy + 3, 1, 2, '#2b1420'); R(c, hx + 9, hy + 3, 1, 2, '#2b1420'); } } else { R(c, hx + 2, hy + 4, 2, 1, k0); R(c, hx + 8, hy + 4, 2, 1, k0); } R(c, hx + 6, hy + 5, 2, 1, '#e56f6a'); o.hat?.(c, hx, hy); };
      if (pose === 'sleep') { const h = still ? 0 : (Math.sin(t * 1.6) > 0 ? 1 : 0); R(c, -11, -9 - h, 20, 9 + h, a); R(c, -9, -11 - h, 14, 2, a); [-7, -3, 1].forEach((q, i) => mark(q, -11 - h, 2, 4, i)); if (nk) { R(c, 1, -8, 2, 7, nk[0]); R(c, 1, -8, 1, 7, nk[1]); } R(c, 3, -10, 11, 9, a); R(c, 3, -13, 3, 3, e1); R(c, 11, -13, 3, 3, e2); if (K.patch) { R(c, 3, -10, 4, 3, e1); R(c, 11, -10, 3, 3, e2); } if (K.mask) R(c, 5, -7, 8, 2, K.mask); R(c, 6, -5, 7, 3, z); R(c, 5, -6, 2, 1, k0); R(c, 10, -6, 2, 1, k0); R(c, -12, -3, 14, 3, d); R(c, 0, -3, 3, 3, w); o.hat?.(c, 3, -10); }
      else if (pose === 'walk') { const air = o.jump, f = Math.floor(o.f) % 4, s1 = air ? 3 : [2, 0, -2, 0][f], b1 = air ? 0 : f % 2; R(c, -8 - s1, -5, 3, 5, d); R(c, 3 - s1, -5, 3, 5, d); R(c, -9, -12 - b1, 16, 8, a); [-6, -2, 2].forEach((q, i) => mark(q, -12 - b1, 2, 3, i)); R(c, -6, -5 - b1, 11, 1, w); R(c, -8 + s1, -5, 3, 5, a); R(c, 3 + s1, -5, 3, 5, a); R(c, -11, -15, 3, 6, d); R(c, -12, -20, 3, 6, d); if (K.sock) for (const q of [-8 - s1, 3 - s1, -8 + s1, 3 + s1]) R(c, q, -2, 3, 2, K.sock); head(4, -19 - b1); band(4, -10 - b1, 6); }
      else if (pose === 'scratch') { const u = still ? 0 : Math.floor(t * 8) % 2; R(c, -5, -5, 5, 5, a); R(c, -6, -19, 9, 15, a); R(c, 0, -17, 3, 12, w); [-16, -12, -8].forEach((q, i) => mark(-6, q, 3, 2, i)); R(c, 2, -22 + u * 3, 6, 3, a); R(c, 2, -18 - u * 3, 6, 3, a); if (K.sock) { R(c, 6, -22 + u * 3, 2, 3, K.sock); R(c, 6, -18 - u * 3, 2, 3, K.sock); } R(c, -11, -3, 7, 3, d); head(-5, -28); band(-4, -19, 8); }
      else { const lick = pose === 'lick' && !still && Math.sin(t * 6) > 0, sw = still ? 0 : Math.round(Math.sin(t * (happy ? 4 : 1.8)) * 2); R(c, -7, -12, 13, 12, a); R(c, 1, -10, 5, 10, w); R(c, -9, -8, 4, 8, a); mark(-7, K.patch ? -11 : -11, K.patch ? 5 : 3, K.patch ? 4 : 1, 0); mark(-7, -8, K.patch ? 0 : 3, 1, 1); R(c, -14, -3 + Math.min(0, sw), 7, 3, d); R(c, -15, -8 + sw, 3, 6, d);
        head(-2, -22 + (lick ? 2 : 0), happy || pose === 'lick' || t % 5 < .2 ? 'shut' : 'open'); band(-1, -13, 8); if (pose === 'lick') R(c, 5, -15 + (lick ? 1 : 0), 4, 6, K.sock || a); if (pose === 'play') { const u = Math.sin(t * 7) > 0; R(c, 5, u ? -16 : -9, 7, 3, a); R(c, 11, u ? -17 : -9, 3, 4, w); } }
  }
  /* 貓窩：藤編籃裡塞一圈厚被子，前面留開口。前後兩層先畫好，貓夾在中間 */
  const NEST = { x: 473, y: 233 }, nestArt = [0, 1].map(front => {
    const [cv2, c] = mk(60, 36), X = 30, Y = 30, o = '#2b1420', arc = k => Math.sqrt(Math.max(0, 1 - k * k));
    const cols = (w, top, bot, col) => { for (let i = -w; i <= w; i++) { const a = Math.round(top(i / w)), b = Math.round(bot(i / w)); for (let y = a; y < b; y++) R(c, X + i, y, 1, 1, col(i, y - a, y)); } };
    if (front) { // 籃子前緣
      const tp = k => Y - 13 + 7 * arc(k), bt = k => Y + 1 - 3 * k ** 4; cols(27, tp, bt, () => o);
      cols(26, tp, k => bt(k) - 1, (i, u, y) => u < 2 ? (((i + 60) >> 1) % 2 ? '#edbd7a' : '#d49a58') : (((i + 60) / 3 | 0) + ((y + 30) >> 1)) % 2 ? '#b87a42' : '#94592f'); return cv2;
    }
    R(c, X - 27, Y - 1, 54, 4, 'rgba(30,12,20,.4)'); disc(c, X, Y - 12, 27, 7, o); disc(c, X, Y - 12, 26, 6, '#c98d4e');
    const SEAM = [-19, -7, 7, 19], bump = i => { const m = Math.min(...SEAM.map(q => Math.abs(i - q))); return m < 1 ? 2 : m < 3 ? 1 : 0; }; // 縫線之間一格一格鼓起來
    const top = k => Y - 24 + 7 * Math.abs(k) ** 3.2 + bump(Math.round(k * 25)), bot = () => Y - 5;
    cols(26, k => top(Math.max(-1, Math.min(1, k * 1.04))) - 1, bot, () => o);
    cols(25, top, bot, (i, u) => u < 11 && SEAM.some(v => Math.abs(i - Math.round(v * (1 - u * .012))) < 1) ? (u < 1 ? '#dda56a' : '#e6b67c') : u < 4 ? '#fff6e0' : u < 8 ? '#fde6c0' : Math.abs(i) > 21 ? '#eebf86' : '#fbdcae');
    cols(16, k => Y - 5 - 10 * arc(k), bot, (i, u) => u < 1 ? '#a8703f' : u < 3 ? '#cf9558' : u < 5 ? '#eebf86' : '#ffe3ae'); return cv2; // 睡出來的凹窩
  });
  // 進出都要跳過前緣：在筐外那半段畫在前緣前面，越過之後才畫到後面
  const inNest = () => cat.jump ? cat.jump.at === 'nest' ? cat.jump.k > .55 : cat.at === 'nest' && cat.jump.k < .45 : cat.at === 'nest';
  function drawNest() { nestArt.forEach((a, front) => { if (front && inNest()) drawCat(); g.drawImage(a, NEST.x - 30, NEST.y - 30); }); }
  function drawCat() {
    const t = S.t, { x, y } = cat, happy = cat.awake > 0, pose = happy ? 'happy' : cat.pose;
    if (cat.at === 'floor' && !cat.jump) R(g, x - 13, y - 1, 26, 3, 'rgba(30,12,20,.4)');
    sprite(x, y, cat.dir, c => catArt(c, pose, coat, neck, { jump: !!cat.jump, f: cat.f, hat: TH.catHat }));
    if (S.carry) Story.paint(g, S.carry, Math.round(x + cat.dir * 17 - 4), Math.round(y - 15));
    if (happy) for (let i = 0; i < 3; i++) { const q = (t * .5 + i / 3) % 1; g.globalAlpha = 1 - q; const X = x - 8 + i * 7, Y = y - 28 - q * 16; R(g, X, Y, 2, 2, '#ff6f6a'); R(g, X + 3, Y, 2, 2, '#ff6f6a'); R(g, X, Y + 1, 5, 2, '#ff6f6a'); R(g, X + 1, Y + 3, 3, 1, '#ff6f6a'); R(g, X + 2, Y + 4, 1, 1, '#ff6f6a'); g.globalAlpha = 1; }
  }

  /* ---------- 光 ---------- */
  const [lc, l] = mk(CW, H); l.translate(PAD, TOP);
  function glow(x, y, rad, col, a, sq = 1) { if (focus && (x + rad * 1.3 < focus[0] || x - rad * 1.3 > focus[0] + focus[2])) return; l.fillStyle = col; const n = 20; for (let i = 0; i < n; i++) { l.globalAlpha = a * (1 - S.day * .6 * (1 - S.tw * .55)) * (1 - S.dim * .45) / n * 1.5; l.beginPath(); const r = rad * (1 - i / n) ** 1.1; l.ellipse(x, y, r, r * sq, 0, 0, 7); l.fill(); } l.globalAlpha = 1; }
  const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`;
  function light() {
    const t = S.t, fl = still ? 1 : 1 + Math.sin(t * 11) * .02 + Math.sin(t * 6.3) * .03; const f = (.5 + S.fire * .5) * S.glow * (TH.fire ? .55 + TH.fire * .45 : .42), [f1, f2] = TH.fireGlow || (TH.fire ? ['#ff9a4a', '#ffb868'] : ['#ffc890', '#ffdcae']);
    l.globalCompositeOperation = 'source-over'; l.fillStyle = S.tw ? mix(TH.ambD || [228, 214, 202], TWI[S.twK].amb, S.tw) : mix(TH.amb || [107, 98, 144], TH.ambD || [228, 214, 202], S.day); l.fillRect(-PAD, -TOP, CW, H); if (S.dim) { l.globalAlpha = S.dim * .5; l.fillStyle = '#0c0a1e'; l.fillRect(-PAD, -TOP, CW, H); l.globalAlpha = 1; } l.globalCompositeOperation = 'lighter';
    glow(355, 178, 250 * fl * (.75 + f * .25), f1, .62 * f, .8); glow(355, 170, 105 * fl, f2, .75 * f, .85);
    glow(NEST.x, NEST.y - 8, 40, '#ffb870', .42, .8);
    if (S.lamp) { glow(22, 148, 66, '#ffc878', .8); glow(56, 150, 32, '#a8c8e0', .4); }
    glow(228, 108, 82, TH.slotGlow || '#e89a78', .5, 1.1); if (!TH.slot) glow(228, 44, 24, '#ffd890', .6);
    glow(66, 128, 84, '#e0a070', .5); for (const x of [-120, -46]) { glow(x, 78, 78, '#f0b070', .72, 1.15); glow(x, 72, 30, '#ffe2ae', .7); } glow(-83, 128, 74, '#f0b070', .5, 1.1); glow(538, 84, 92, '#e8a468', .62); glow(540, 178, 74, '#e0a070', .5); glow(602, 118, 66, '#e0a070', .42); glow(324, 98, 30, '#ffc070', .4); glow(385, 98, 24, '#ffc070', .35);
    const beam = S.tw ? mix([255, 240, 205], TWI[S.twK].beam, S.tw) : mix([111, 143, 192], [255, 240, 205], S.day); l.fillStyle = beam; l.globalAlpha = .28 + S.day * (S.weather === 2 ? .3 : .08) + S.tw * .14; l.beginPath(); l.moveTo(130, 114); l.lineTo(196, 114); l.lineTo(232, 290); l.lineTo(120, 290); l.fill(); l.globalAlpha = 1;
    if (S.door > 0) { // 門外的光斜照進地板
      const lw = leafW() + 2; l.fillStyle = S.tw ? beam : mix([120, 150, 200], [255, 240, 205], S.day); l.globalAlpha = S.door * (.38 + S.day * .1); l.beginPath(); l.moveTo(DOOR.x + lw, 168); l.lineTo(-59, 168); l.lineTo(-22, 256); l.lineTo(-116 + lw, 256); l.fill(); l.globalAlpha = 1; l.fillStyle = '#fff'; l.fillRect(DOOR.x + lw, DOOR.y, DOOR.w - lw, DOOR.h);
    }
    l.fillStyle = '#fff'; l.fillRect(WIN.x, WIN.y, WIN.w, WIN.h); l.fillRect(FP.ox + 82, FP.oy + 8, FP.ow - 4, FP.oh - 6);
    g.globalCompositeOperation = 'multiply'; g.drawImage(lc, -PAD, -TOP); g.globalCompositeOperation = 'source-over';
  }
  function emissive() {
    const t = S.t; for (const [cx, i] of [[322, 0], [330, 1], [384, 2]]) { const k = still ? 0 : Math.round(Math.sin(t * 7 + i * 2)); const y = 93 + ((cx - 81) % 3); R(g, cx, y, 2, 4, '#ffb545'); R(g, cx, y + 1 - (k > 0 ? 2 : 0), 1, 3, '#fff0b0'); }
    if (S.lamp) { R(g, 17, 143, 11, 1, '#fff0b0'); }
    for (const x of [-120, -46]) { // 門口左右一對壁燈
      g.globalAlpha = .1 * (1 - S.day * .5); disc(g, x, 72, 15, 15, '#ffcf80'); disc(g, x, 72, 10, 10, '#ffcf80'); g.globalAlpha = 1;
      R(g, x, 58, 1, 3, '#2b1420'); R(g, x - 2, 61, 5, 1, '#2b1420'); R(g, x - 3, 62, 7, 1, '#6a4a3a'); R(g, x - 4, 63, 9, 2, '#2b1420');
      R(g, x - 4, 65, 9, 13, '#2b1420'); R(g, x - 3, 65, 7, 12, '#f2ad52'); R(g, x - 2, 66, 5, 10, '#ffd07a'); R(g, x - 1, 68, 3, 7, '#fff3c4'); R(g, x, 67 - (still || Math.sin(t * 5 + x) > 0 ? 0 : 1), 1, 2, '#fff3c4');
      R(g, x - 3, 78, 7, 1, '#6a4a3a'); R(g, x - 1, 79, 3, 2, '#2b1420');
    }
    for (const x of [536]) { R(g, x - 2, 58, 9, 2, '#3a1f1f'); R(g, x - 1, 60, 7, 9, '#e9a34f'); R(g, x + 1, 62, 3, 5, '#fff3c4'); R(g, x - 2, 69, 9, 2, '#3a1f1f'); }
    R(g, 60, 113, 5, 7, '#ffc266'); R(g, 61, 115 + (still || Math.sin(t * 5) > 0 ? 0 : 1), 3, 4, '#fff3c4'); drawString(true); g.save(); // 樹靠牆後，人會從前面走過，燈泡要讓開人的位置
    const P = S.p; if (P.pose !== 'read' && P.pose !== 'sleep' && P.pose !== 'work' && Math.abs(P.x - 228) < 55) { g.beginPath(); g.rect(-PAD, -TOP, CW, H); g.rect(Math.round(P.x) - 14, Math.round(P.y) - 58, 28, 58); g.clip('evenodd'); }
    at(g, 'tree', () => { drawBulbs(); if (!TH.slot) { R(g, 430, 70, 5, 11, '#ffe08a'); R(g, 426, 74, 13, 3, '#ffe08a'); R(g, 431, 73, 3, 3, '#fff'); } }); g.restore();
  }

  function drawMail() { // 門口地上的信
    if (!S.mail) return; const x = -78, y = 176 - (still ? 0 : Math.max(0, Math.round(Math.sin(S.t * 2.4) * 1.4)));
    R(g, x - 1, 185, 20, 2, 'rgba(30,12,20,.4)'); R(g, x - 1, y - 3, 20, 13, '#2b1420'); R(g, x, y - 2, 18, 11, '#fff6e0'); for (let i = 0; i < 7; i++) { R(g, x + 1 + i, y - 2 + i, 1, 1, '#d8b98a'); R(g, x + 16 - i, y - 2 + i, 1, 1, '#d8b98a'); } R(g, x + 7, y + 3, 4, 4, '#d2483f'); R(g, x + 8, y + 4, 1, 1, '#ff9d8a');
  }
  let focus = null; // [x, y, 寬, 高]：小視窗只看得到這塊，其他地方不畫
  function render() {
    g.drawImage(bg, -PAD, -TOP); drawWindow(); drawDoor(); wires(); drawClock(); drawNotice(); at(g, 'fire', () => { drawFlame(); drawWood(); }); at(g, 'gram', () => { drawBoard(); drawGram(); }); at(g, 'shelf', drawBooks); at(g, 'jars', drawStars); drawCalendar(); drawRobe();
    const p = S.p, q = [];
    q.push([200, () => at(g, 'desk', drawSeat)], [181, () => at(g, 'tree', drawTree)], [234, () => { drawBed(); if (p.pose === 'sleep') drawPerson(); }], [214, () => at(g, 'cattree', drawCatTree)], [NEST.y, drawNest], [180, drawMail], [cat.at === 'desk' || cat.jump && cat.jump.at === 'desk' ? 199 : cat.at === 'bed' || cat.jump && cat.jump.at === 'bed' ? 235 : cat.at === 'nest' || cat.jump && cat.jump.at === 'nest' ? NEST.y + 1 : cat.at !== 'floor' || cat.jump ? 215 : Math.max(cat.y, 214.5), () => inNest() || drawCat()], [255, () => at(g, 'table', drawTable)], [254, () => at(g, 'chair', () => { drawChairBack(); if (p.pose === 'read') drawPerson(); drawChairFront(); })]);
    if (p.pose === 'work') q.push([201, () => at(g, 'desk', drawPerson)]); else if (p.pose !== 'sleep' && p.pose !== 'read') q.push([p.y, () => dressed(drawPerson)]);
    q.sort((a, c) => a[0] - c[0]).forEach(e => e[1]()); light(); emissive(); drawDraft(); if (S.dim > 0) { g.globalAlpha = S.dim * .34; R(g, -PAD, -TOP, CW, H, '#0a0716'); g.globalAlpha = 1; }
  }

  /* ---------- 走動 ---------- */
  function go(x, y, cb) { // 座位和家具旁的點可以直接給；隨意的地點先用 free 移出家具
    const p = S.p;
    if (p.pose === 'sleep') { p.x = 492; p.y = 216; } else if (p.pose === 'work') { p.x = 44; p.y = LANE; } else if (p.pose === 'read') { p.x = 312; p.y = 238; }
    p.path = route(p.x, p.y, x, y); p.cb = cb || null; p.pose = 'walk'; p.pj = false;
  }
  function step(dt) {
    const p = S.p; S.t += dt; S.fire = Math.max(.3, S.fire - dt / 900); catStep(dt); if (S.ev && (S.ev.t += dt) > 10) S.ev = null; if (S.door !== S.doorTo) S.door = still ? S.doorTo : S.door < S.doorTo ? Math.min(1, S.door + dt * 1.3) : Math.max(0, S.door - dt * 1.6); if (S.robe !== S.robeTo) S.robe = still ? S.robeTo : S.robe < S.robeTo ? Math.min(1, S.robe + dt * 2.6) : Math.max(0, S.robe - dt * 2.6); if (S.day !== S.dayTo) S.day = S.day < S.dayTo ? Math.min(S.dayTo, S.day + dt * .7) : Math.max(S.dayTo, S.day - dt * .7);
    for (const [k, v] of [['tw', 1.2], ['dim', .35]]) { const to = S[k + 'To']; if (S[k] !== to) S[k] = S[k] < to ? Math.min(to, S[k] + dt * v) : Math.max(to, S[k] - dt * v); }
    if (p.pose !== 'read') p.nap = false; if (p.pose === 'read' && !p.nap && (p.swap -= dt) <= 0) { p.cozy = Math.random() < .5; p.swap = 45 + Math.random() * 75; }
    if (p.pose === 'warm') p.sip = Math.max(0, p.sip - dt); else if (p.pose !== 'read') p.sip = 0; else if (p.sip > 0) p.sip -= dt; else if (!p.nap && (p.thirst -= dt) <= 0) { p.sip = 4; p.thirst = 60 + Math.random() * 90; } // 伸手拿小桌上的可可喝一口
    // 讀書時偶爾蓋上或拿開被子
    if (p.act && ((p.actT -= dt) <= 0 || p.nap || p.sip > 0 || p.pose !== p.actIn)) { p.act = ''; p.gap = 80 + Math.random() * 100; }
    if (!still && !p.act && !p.nap && !(p.sip > 0) && ['work', 'read'].includes(p.pose) && (p.gap -= dt) <= 0) { const w = p.pose === 'work', k = w ? ['sip', 'stretch', 'look'].filter(x => x !== p.was) : ['stretch']; p.act = p.was = k[Math.floor(Math.random() * k.length)]; p.actIn = p.pose; p.actT = p.act === 'look' ? 5 : 3.6; } // 坐著時偶爾喝一口、伸懶腰、轉頭看貓
    if (p.pose !== 'walk') return; let left = dt * 88; p.f += dt * 8;
    while (left > 0 && p.path.length) { const [x, y] = p.path[0], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 1) p.dir = Math.sign(dx); if (d <= left) { p.x = x; p.y = y; p.path.shift(); left -= d; } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; } }
    if (!p.path.length) { p.pose = 'stand'; const cb = p.cb; p.cb = null; if (cb) cb(); }
  }
  // 換主題：重烤背景、窗外、門扇、角落擺設與棉被
  function setTheme(key) {
    const t = TK.T[key]; TH = t ? { ...WINTER, slotName: '', string: null, ...t } : WINTER; if (!TH.skyD) TH.skyD = null;
    b.clearRect(-PAD, -TOP, CW, H); bakeAll(); lf.clearRect(0, 0, DOOR.w, DOOR.h); bakeLeaf(); far = mkFar(false); farDay = mkFar(true); yard = mkYard(false); yardDay = mkYard(true); bakeSlot(); quilts = [quilt(0), quilt(6), quilt(7)]; setLook(...worn);
  }
  // 目前角色頭頂位置，給對話框與鏡頭用
  const anchor = () => { const p = S.p; return ({ sleep: [540, 126], work: [44, 132], read: [282, 182], warm: [p.x, p.y - 66], pet: [p.x, p.y - 64] })[p.pose] || [p.x, p.y - 72]; };
  let last = 0; const hooks = [];
  // view(w)：改由哪個視窗推動畫面。搬進置頂小視窗後，原本的分頁可能被蓋住而停格
  let loop = 0;
  function view(w) { const id = ++loop, f = () => { if (id !== loop) return; w.requestAnimationFrame(f); frame(performance.now()); }; w.requestAnimationFrame(f); }
  function frame(now) { if (now - last < (focus && S.p.pose !== 'walk' ? 96 : 48)) return; // 小視窗特寫時，坐著不動就一秒畫十格
    const dt = Math.min(.2, (now - last) / 1000); last = now; step(dt); if (focus) for (const c of [g, l]) { c.save(); c.beginPath(); c.rect(...focus); c.clip(); } render(); if (focus) { g.restore(); l.restore(); } hooks.forEach(f => f(dt)); }
  // 換裝視窗裡的貓：畫在傳進來的小畫布上
  const paintCat = (cv2, k, nk) => { const [t1, c1] = mk(34, 34), [t2, c2] = mk(34, 34), c = cv2.getContext('2d'); c1.translate(17, 31); const t = S.t; S.t = 1; catArt(c1, 'sit', COATS[k], nk, { f: 0 }); S.t = t; c2.drawImage(t1, 0, 0); c2.globalCompositeOperation = 'source-in'; c2.fillStyle = '#2b1420'; c2.fillRect(0, 0, 34, 34); c.clearRect(0, 0, 34, 34); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(t2, x, y); c.drawImage(t1, 0, 0); };
  const canLight = () => LIT.includes(TH.string?.[0] || 'bulb'); // 旗子和香包本來就不會亮
  // 換裝視窗裡的睡衣小圖：穿著第 i 款站著
  const paintPj = (cv2, i) => {
    const [t1, c1] = mk(34, 48), [t2, c2] = mk(34, 48), c = cv2.getContext('2d'), was = [S.p.pj, pjAt]; S.p.pj = true; pjAt = i; c1.translate(17, 46);
    dressed(() => { for (const x of [-5, 1]) { R(c1, x, -9, 4, 7, x < 0 ? C.pantD : C.pant); R(c1, x, -3, 6, 3, C.boot); } torso(c1, -8); R(c1, -4, -17, 4, 6, C.swD); R(c1, -4, -12, 4, 3, C.skin); head(c1, -18, false, false); scarf(c1, -19); }); [S.p.pj, pjAt] = was;
    c2.drawImage(t1, 0, 0); c2.globalCompositeOperation = 'source-in'; c2.fillStyle = '#2b1420'; c2.fillRect(0, 0, 34, 48); c.clearRect(0, 0, 34, 48); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.drawImage(t2, x, y); c.drawImage(t1, 0, 0);
  };
  return { S, canLight, paintPj, pajamas: () => PJS.map(q => q.name), setLook, setCat, paintCat, coats: () => Object.entries(COATS).map(([k, v]) => [k, v.name]), setTheme, theme: () => TH, themes: () => Object.entries(TK.T).map(([k, t]) => [k, t.name]), catGo, catHold, catPose, free, blocked, spot, FLOOR, PAD, TOP, XR, CW, H, LANE, go, anchor, onFrame: f => hooks.push(f), tick: step, view, start: () => view(window), set focus(r) { focus = r; } };
})();
