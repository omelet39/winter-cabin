{
  let pip = null; // 置頂小視窗
  const $ = id => document.getElementById(id) || pip && pip.document.getElementById(id), S = Scene.S;
  const seen = {}; let mute = false;
  const load = (k, d) => { try { const raw = localStorage.getItem('cabin.' + k); if (!(k in seen)) seen[k] = raw; return JSON.parse(raw) ?? d; } catch { return d; } };
  const save = (k, v) => { if (mute) return; try { const raw = JSON.stringify(v); localStorage.setItem('cabin.' + k, raw); seen[k] = raw; } catch { } touched(k); };
  let touched = () => { }; // 登入後會接上雲端同步
  const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let said = []; const vary = a => { const t = pick(a.filter(x => !said.includes(x)).length ? a.filter(x => !said.includes(x)) : a.filter(x => a.length < 2 || x !== said.at(-1))); said = [...said, t].slice(-14); return t; }; // 挑一句最近沒說過的

  /* ===== 角色與物品 ===== */
  let bubT = 0, idle = 0, act = load('act', 'work');
  const say = (t, sec = 4.5) => { $('bubble').textContent = t; $('bubble').hidden = false; bubT = sec; };
  const sit = (x, y, pose, fn) => { if (S.p.pose === pose) return fn && fn(true); Scene.go(x, y, () => { S.p.pose = pose; fn && fn(false); }); }; // 已經坐在那裡就不要站起來再走一次
  const seat = {
    work: () => sit(44, 205, 'work'),
    read: () => sit(312, 238, 'read', here => { S.p.nap = false; if (!here) { S.p.swap = 0; Sound.fx('page'); } }),
    nap: () => sit(312, 238, 'read', () => { S.p.nap = S.p.cozy = true; }), // 蓋著被子在扶手椅上打瞌睡
    rest: () => sit(380, 261, 'warm'),
    sleep: () => bed()
  };
  // 上床：走到床邊換好睡衣，站一下再躺。離開床就換回原本的衣服（Scene.go 裡）
  let lie = null; const bed = fn => { if (S.p.pose === 'sleep') return fn && fn(); Scene.go(492, 216, () => { S.p.pose = 'stand'; S.p.dir = 1; S.p.pj = true; idle = 1.4; lie = fn; }); };
  const tuck = () => { S.p.pose = 'sleep'; idle = 1e9; restless = STAY(); const f = lie; lie = null; if (f) f(); };
  const restAt = () => T.mode === 'long' ? 'sleep' : 'rest'; // 長休息去床上睡，短休息在地毯上
  const STAY = () => 270 + Math.random() * 60; // 待機時一件事做 5 分鐘左右
  let restless = STAY(), did = []; // restless：還要在這裡待多久；did：最近做過的，先不重複
  const tell = []; let night = null; // 睡前模式進行中才有值
  let home = 'rest';
  let errand = ''; // 使用者剛點了什麼、人正要過去；坐下或自己換事做就清掉
  const settle = h => { wake(); errand = ''; home = h; idle = 0; restless = STAY(); seat[h](); };
  // 時間到或別的分頁換了階段：人正要去使用者點的地方時，先讓他做完，再由 goHome 帶去新位子
  const call = h => { if (errand && (errand !== 'bed' || T.mode !== 'focus') && ['walk', 'stand', 'reach', 'drink', 'pet'].includes(S.p.pose)) { home = h; restless = STAY(); switched = false; } else settle(h); };
  const linger = () => { idle = 40; if (!focusing()) change(); }; // 被叫到地板上：站一下，再去做下一件事
  const visit = (x, y, pose, fn, stay = 5) => Scene.go(x, y, () => { S.p.pose = pose; idle = stay; fn(); });
  const POEMS = ['柴門聞犬吠，風雪夜歸人。\n劉長卿《逢雪宿芙蓉山主人》', '晚來天欲雪，能飲一杯無？\n白居易《問劉十九》', '夜深知雪重，時聞折竹聲。\n白居易《夜雪》', '寒夜客來茶當酒，竹爐湯沸火初紅。\n杜耒《寒夜》', '溪柴火軟蠻氈暖，我與狸奴不出門。\n陸游《十一月四日風雨大作》', '忽如一夜春風來，千樹萬樹梨花開。\n岑參《白雪歌送武判官歸京》', '孤舟蓑笠翁，獨釣寒江雪。\n柳宗元《江雪》', '梅須遜雪三分白，雪卻輸梅一段香。\n盧梅坡《雪梅》'];
  let cabin = load('name', '') || '小木屋'; if (cabin === '冬夜小木屋') cabin = '小木屋'; // 舊的預設名稱
  const units = s => [...s].reduce((n, c) => n + (/[\x20-\x7e]/.test(c) ? .62 : 1), 0);
  function drawPlate() { // 字數少一行，多就分兩行，字級自動縮到放得下
    const e = $('plate'), w = 53 * sc, h = 15 * sc; let lines = [cabin];
    if (units(cabin) > 6) { // 優先在最靠近中間的空格斷行，沒有空格就從中間切
      const cs = [...cabin], mid = cs.length / 2, sp = cs.map((c, k) => c === ' ' ? k : -1).filter(k => k > 0).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0], k = sp ?? Math.ceil(mid);
      lines = [cs.slice(0, k).join(''), cs.slice(k).join('').trim()];
    }
    const f = Math.min(h * (lines.length > 1 ? .47 : .8), w * .95 / Math.max(...lines.map(units)));
    e.style.cssText = `left:${(-110 + Scene.PAD) * sc}px;top:${(66.5 + Scene.TOP) * sc}px;width:${w}px;height:${h}px;font-size:${f}px`;
    e.firstElementChild.textContent = lines.join('\n'); $('title').textContent = cabin;
  }
  const items = [
    ['plate', '門牌：改名字', -113, 64, 59, 20, () => { $('doorName').value = cabin; $('door').showModal(); $('doorName').select(); }],
    ['gate', '門：打開', -112, 86, 58, 84, () => visit(-38, 206, 'stand', () => {
      S.p.dir = -1; S.doorTo = S.doorTo ? 0 : 1; Sound.fx('door'); Sound.draft = S.doorTo; $('spot-gate').firstElementChild.textContent = S.doorTo ? '門：關上' : '門：打開';
      if (S.doorTo && S.cat.awake <= 0 && Math.random() < .5) Scene.catGo([-82, 214], Scene.catPose('sit', 10, -1)); // 貓有時會好奇跑來看
      if (S.doorTo && S.parcel) { setTimeout(() => S.parcel = 0, 5000); return say(vary(['有包裹！裡面是一盒手工餅乾。', '有包裹！是朋友寄來的明信片。', '有包裹！裡面是一雙毛線襪。', '有包裹！是一包可可粉，剛好快喝完了。', '有包裹！寄件人寫著「過路的狐狸」。']), 7); }
      say(!S.doorTo ? Scene.theme().out ? '門關好了。' : '門關好了，暖和多了。' : Scene.theme().out ? wxText(Scene.theme().wsay) : (S.dayTo ? ['外面一片白茫茫。', '風雪灌進來了，快關上！', '陽光好亮，雪都在發光。', '雨打在雪地上，濕濕冷冷的。'] : ['雪落在門口，好安靜。', '風雪灌進來了，快關上！', '哇，極光就在門外！', '夜裡下著雨，快關門。'])[S.weather]);
    }, 7)], // id, 名稱, 熱區 x y w h, 動作
    ['bed', '床：小睡', 506, 124, 68, 110, () => bed(() => say(vary(['躺一下就好…', '床好軟。', '瞇一會兒。'])))],
    ['lamp', '檯燈：開關', 12, 134, 20, 26, () => visit(26, 204, 'reach', () => { S.lamp = !S.lamp; save('lamp', S.lamp); Sound.fx('click'); say(S.lamp ? '亮一點比較好讀。' : '只留爐火的光。'); })],
    ['desk', '書桌：工作', 33, 138, 58, 64, () => { setAct('work'); say(T.run ? '繼續工作。' : '坐好了，按「開始」就專心。'); }],
    ['notice', '木牌：看公告', 14, 96, 32, 28, () => showNews()], // 不用走過去，坐著的人才不會被叫起來
    ['shelf', '書櫃：抽一本書', 262, 60, 38, 130, () => visit(284, 204, 'reach', () => { Sound.fx('page'); say(vary(Scene.theme().poems || POEMS), 9); }, 9)],
    ['fire', '壁爐：添柴', 330, 122, 50, 68, () => visit(355, 204, 'reach', () => { S.fire = 1; S.glow = 1.18; if (Sound.warm === 'fire') Sound.fx('log'); say(vary(Scene.theme().log || ['添了柴，火又旺起來了。'])); })],
    ['robe', '衣櫃：換裝', 577, 94, 51, 94, () => { Sound.fx('door'); openWear(450); }], // 門先打開，再跳出換裝
    ['cal', '月曆：專注紀錄', 587, 50, 29, 37, () => openRec()],
    ['jars', '玻璃罐：星星和小禮物', 506, 72, 64, 24, () => openGift()],
    ['mail', '信：打開看看', -82, 168, 26, 20, () => visit(-50, 206, 'reach', () => { S.p.dir = -1; Sound.fx('page'); openMail(); }, 3)],
    ['chair', '扶手椅：讀書', 254, 186, 54, 70, () => { const p = S.p, here = p.pose === 'read', nap = p.nap; setAct('read'); if (here && !nap) { p.cozy = !p.cozy; p.swap = 90; return say(p.cozy ? '蓋上小毯子，暖暖的。' : '毯子先放旁邊。'); } say(nap ? '醒了，繼續看。' : T.run ? '翻到剛剛那一頁。' : '書翻開了，按「開始」就專心。'); }],
    ['pot', '茶壺：倒熱可可', 324, 218, 30, 38, () => { const sip = () => { Sound.fx('pour'); say(vary(Scene.theme().tea?.[1] || ['熱可可，加兩顆棉花糖。', '好燙，慢慢喝。', '手也暖起來了。'])); }; if (['read', 'warm'].includes(S.p.pose)) { S.p.sip = 7; S.p.nap = false; restless = Math.max(restless, 15); sip(); } else visit(376, 250, 'drink', () => { S.p.dir = -1; sip(); }, 7); }],
    ['rug', '地毯：烤火', 360, 226, 40, 38, () => { setAct('rest'); say(vary(Scene.theme().rest || ['把手伸近一點，好暖。'])); }],
    ['cattree', '貓跳台：叫貓來玩', 138, 132, 52, 84, () => { const top = Math.random() < .5; Scene.catGo(top ? 'top' : [128, 216], Scene.catPose(top ? 'sit' : 'play', 12, top ? -1 : 1)); visit(100, 218, 'stand', () => { S.p.dir = 1; say(top ? `${kitty.name || '喵喵'}，跳上去！` : '看，紅色的球球！', 4); }, 8); }],
    ['nest', '貓窩：叫貓回窩', 446, 209, 54, 27, () => { const at = S.cat.at === 'nest'; if (!at) Scene.catGo('nest', Scene.catPose('sleep', 60, -1)); visit(436, 226, 'stand', () => { S.p.dir = 1; say(at ? '噓…睡得正香。' : pick([`${kitty.name || '喵喵'}，回窩睡覺囉！`, '被子拍鬆了，快來躺。']), 4); }, 8); }],
    ['cat', '貓：摸摸', 296, 212, 34, 28, () => {
      const same = S.p.pose === 'pet', [x, y, at] = Scene.catHold(20), p = S.p, bed = at === 'nest' || at === 'bed', up = at !== 'floor' && !bed;
      const pet = () => { p.dir = S.cat.x < p.x ? -1 : 1; S.cat.dir = -p.dir; S.cat.awake = 10; Sound.fx('cat'); love(1, 'pet'); say(vary(bed ? ['睡眼惺忪地抬起頭，呼嚕呼嚕…', '暖呼呼的，剛睡醒。'] : up ? [kitty.name ? `${kitty.name}在上面當國王。` : '牠在上面當國王。', '伸手才摸得到，呼嚕呼嚕…'] : ['呼嚕呼嚕…', `${kitty.name || '牠'}把頭靠過來蹭了蹭。`, catName() + '說：喵。']), 4); };
      if (same) { idle = 10; return pet(); }
      if (bed || up) return visit(...at === 'bed' ? [492, 216] : bed ? [436, 226] : [100, 218], 'stand', pet, 10);
      // 蹲在貓旁邊；本來就離牠很近的話，從前面（或後面）繞到另一側，才不會只走一步
      const F = Scene.FLOOR, ok = (a, b) => a > F[0] && a < F[1] && b >= F[2] && b <= F[3] && !Scene.blocked(a, b), yy = Math.max(206, Math.min(288, y + 1)), my = p.x < x ? -1 : 1, near = Math.hypot(p.x - x, p.y - y) < 60;
      const w = p.y < y ? -18 : 18, via = [y + w, y - w].find(b => ok(x, b)), side = [near && via ? -my : my, near && via ? my : -my].find(k => ok(x + k * 25, yy));
      if (!side) return visit(...Scene.free(x + my * 31, yy), 'stand', pet, 10);
      const sit = () => visit(x + side * 25, yy, 'pet', pet, 10); via && side !== my ? Scene.go(x, via, sit) : sit();
    }],
    ['gram', '唱機：播放音樂', 436, 106, 50, 84, () => visit(460, 204, 'reach', () => { if (Tube.cur) { const was = Tube.playing; toggleMusic(); say(was ? '唱針抬起來了。' : '繼續放。'); return; } const y = ytOn; toggleMusic(); say(y && !Sound.playing ? '唱針抬起來了。YT Music 要到它的分頁暫停。' : Sound.playing ? `正在放〈${Sound.cur.name}〉` : '唱針抬起來了。'); })],
    ['board', '備忘板：寫便條', 436, 58, 52, 44, () => { openDock(); $('draft').focus({ preventScroll: innerWidth > 899 }); visit(462, 204, 'reach', () => { const n = notes.filter(x => !x.done).length; say(n ? `板子上還有 ${n} 張便條。` : '板子是空的，真清爽。'); }); }],
    ['string', '燈串：關燈', -187, -2, 880, 26, () => { S.string = !S.string; save('string', S.string); stringSpot(); Sound.fx('click'); say(S.string ? '燈串亮了，真漂亮。' : '燈串關了，先休息一下。'); }], // 只管天花板的燈串；不用走過去
    ['tree', '聖誕樹：看看', 196, 34, 64, 146, () => visit(207, 204, 'stand', () => say(vary(['今天也很漂亮。', '站在這裡看一下，心情就變好了。'])))] // 樹上的燈固定亮著，沒有開關（使用者要求）
  ];
  const stringSpot = () => { const b = $('spot-string'); b.hidden = !Scene.canLight(); b.style.display = b.hidden ? 'none' : ''; b.firstElementChild.textContent = S.string ? '燈串：關燈' : '燈串：開燈'; };
  const used = new Set(); // 這次點過的東西
  for (const [id, name, x, y, w, h, fn] of items) { const b = document.createElement('button'), s = document.createElement('span'); b.id = 'spot-' + id; s.textContent = name; b.append(s); b.style.cssText = `left:${(x + Scene.PAD) / Scene.CW * 100}%;top:${(y + Scene.TOP) / Scene.H * 100}%;width:${w / Scene.CW * 100}%;height:${h / Scene.H * 100}%`; if (id === 'tree') s.style.bottom = '80%'; if (id === 'string') s.style.cssText = 'bottom:auto;top:100%'; b.onclick = e => { e.stopPropagation(); if (!drag.moved) { pan = 0; used.add(id); b.classList.add('hit'); $('spots').classList.add('still'); wake(); errand = id; fn(); } }; b.onpointerleave = b.onblur = () => b.classList.remove('hit'); $('spots').append(b); }
  $('stage').addEventListener('pointermove', () => $('spots').classList.remove('still')); // 點完東西後滑鼠沒動，就別讓別的物品名稱冒出來蓋住對話框

  /* ===== 待機：沒在專注時，一件事做 5 分鐘左右再換下一件。每次起身都有目的，不在地板上亂逛 ===== */
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), focusing = () => T.run && T.mode === 'focus';
  const NEXT = {
    work: ['看看電腦。', '回個訊息好了。', '找部影片來看。', '整理一下桌面。', '查個東西。', '看看有沒有新消息。'], read: ['看一下書。', '接著上次那一頁。', '這章好像快看完了。', '換本輕鬆一點的。', '書籤放哪去了…'],
    nap: ['有點睏，瞇一下…', '眼睛休息一會兒。', '毯子借我蓋一下…', '十分鐘就好…'], rest: ['去地毯上坐坐。', '坐在地上比較舒服。', '休息一下。', '發個呆。']
  }; let switched = false; // switched：剛換了新的事，坐下時才說話；點完東西回到原位就不囉嗦
  const change = () => { did = [...did, home].slice(-2); home = pick(Object.keys(NEXT).filter(k => !did.includes(k))); restless = STAY(); switched = true; };
  const goHome = () => { errand = ''; if (home === 'nap' && focusing()) home = act; seat[home](); const fresh = switched; switched = false; if (fresh && !focusing() && bubT <= 0 && Math.random() < .5) say(vary(NEXT[home]), 3.5); };
  function wander() {
    errand = '';
    if (calm.matches || cam !== null && Math.abs(pan) > 8 && stage.clientWidth / sc < 480) { restless = 20; return; } // 手機上正拖著看別的地方，就別把鏡頭帶走
    const chair = S.p.pose === 'read'; change(); if (chair && ['read', 'nap'].includes(home) || Math.random() < .4) return goHome(); // 看書看到睡著，不用站起來
    const look = (x, y, dir, pose, sec, lines) => () => Scene.go(x, y, () => { S.p.pose = pose; if (dir) S.p.dir = dir; idle = sec; if (lines && bubT <= 0 && Math.random() < .5) say(vary(lines), 3.5); });
    pick([look(112, 224, 1, 'stand', 7, ['看看外面。', '發呆一下，眼睛休息休息。']), look(284, 204, 0, 'reach', 5, ['下一本要看什麼呢…']), look(376, 250, -1, 'drink', 7, ['先喝一口。']), look(462, 204, 0, 'stand', 5, ['看看板子上寫了什麼。'])])(); // 順路做一件事
    const c = S.cat, x = S.p.path.at(-1)?.[0]; if (x !== undefined && c.at === 'floor' && !c.jump && c.pose !== 'sleep' && !S.carry && Math.random() < .45 + S.bond * .1) { const [, y] = S.p.path.at(-1), dx = x > S.p.x ? -30 : 30; setTimeout(() => c.at === 'floor' && !c.jump && !S.carry && Scene.catGo(Scene.free(x + dx, y + 3, 'cat'), Scene.catPose('sit', 5, dx < 0 ? 1 : -1)), 500); } // 貓跟在後面
  }

  /* ===== 鏡頭 ===== */
  let sc = 1, cam = null, camY = null, pan = 0, drag = { on: false, moved: false };
  const stage = $('stage'), world = $('world');
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; sc = Math.max(w / Scene.CW, h / Scene.H, pip ? Math.min(w, h) / 132 : 0); camY = null; world.style.width = Scene.CW * sc + 'px'; world.style.height = Scene.H * sc + 'px'; cam = null; drawPlate(); };
  const ro = new ResizeObserver(fit); ro.observe(stage);
  stage.addEventListener('pointerdown', e => { drag = { on: true, moved: false, x: e.clientX, p: pan }; });
  const input = w => { // 主視窗和小視窗都要接滑鼠與鍵盤
  w.addEventListener('pointermove', e => { if (!drag.on) return; const d = e.clientX - drag.x; if (Math.abs(d) > 8) drag.moved = true; if (drag.moved) { pan = drag.p - d / sc; } });
  w.addEventListener('pointerup', () => { drag.on = false; }); w.addEventListener('pointercancel', () => { drag.on = false; });
  w.addEventListener('keydown', e => { if (typing(e)) return; if (/^Arrow(Left|Right)$/.test(e.key) || /^Arrow(Up|Down)$/.test(e.key) && innerWidth > 899) { keys[e.key] = 1; e.preventDefault(); } if (e.key === ' ') { e.preventDefault(); $('go').click(); } });
  w.addEventListener('keyup', e => { delete keys[e.key]; }); w.addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
  w.addEventListener('pointerdown', e => { if (!$('corner').contains(e.target)) menu(false); }); w.addEventListener('keydown', e => { if (e.key === 'Escape' && $('corner').classList.contains('open')) { menu(false); $('menuBtn').focus(); } });
  };
  world.addEventListener('click', e => { if (drag.moved) return; const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / sc - Scene.PAD, y = (e.clientY - r.top) / sc - Scene.TOP; if (y > 168) { pan = 0; wake(); errand = 'floor'; Scene.go(...Scene.free(x, y), linger); } });
  const keys = {};
  const typing = e => /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) || e.target.isContentEditable || $('set').open || $('yt').open || e.target.ownerDocument.querySelector('dialog[open]');
  const catSpot = $('spot-cat').style;
  Scene.onFrame(dt => {
    catSpot.left = (S.cat.x - 17 + Scene.PAD) / Scene.CW * 100 + '%'; catSpot.top = (S.cat.y - 26 + Scene.TOP) / Scene.H * 100 + '%'; // 熱區跟著貓走
    const kx = (keys.ArrowRight || 0) - (keys.ArrowLeft || 0), ky = (keys.ArrowDown || 0) - (keys.ArrowUp || 0);
    if (kx || ky) { pan = 0; wake(); const p = S.p, up = ['work', 'read', 'sleep'].includes(p.pose), F = Scene.FLOOR, ok = (x, y) => x > F[0] && x < F[1] && y > F[2] && y < F[3] && !Scene.blocked(x, y), t = up ? Scene.free(p.x + kx * 30, 262) : [[p.x + kx * 10, p.y + ky * 7], [p.x + kx * 10, p.y], [p.x, p.y + ky * 7]].find(q => (q[0] !== p.x || q[1] !== p.y) && ok(...q)); if (t) { errand = 'floor'; Scene.go(...t, linger); } } // 撞到家具就貼著邊滑過去
    if (S.glow > 1) S.glow = Math.max(1, S.glow - dt * .05);
    if (['stand', 'reach', 'drink', 'pet'].includes(S.p.pose)) { idle -= dt; if (idle <= 0) S.p.pj ? tuck() : goHome(); }
    else if (['warm', 'work', 'read'].includes(S.p.pose) && !night && !bringing && !focusing()) { if ((restless -= dt) <= 0) wander(); } // 專注中就好好坐著
    else if (S.p.pose === 'sleep' && !night && !(T.run && T.mode === 'long') && (restless -= dt) <= 0) { say(vary(['睡飽了。', '嗯…起床吧。', '精神好多了。']), 4); if (focusing()) { restless = STAY(); seat[home](); } else { did = []; wander(); } } // 小睡 5 分鐘左右自己起來；長休息睡到時間到
    if (bubT > 0 && (bubT -= dt) <= 0) $('bubble').hidden = true;
    if (tell.length && bubT <= 0 && !night && !bringing) tell.shift()(); // 排隊等著說的話
    // 鏡頭用畫布座標（含左右延伸）。寬螢幕整個房間置中；窄螢幕跟著角色走
    const [px, py] = Scene.anchor(), P = Scene.PAD, ay = py + Scene.TOP, ax = px + P, vw = stage.clientWidth / sc, vh = stage.clientHeight / sc;
    const my = Math.max(0, Scene.H - vh), wide = vw >= 480;
    // 夠寬時房間置中，但角色走到邊邊時一定要跟過去
    const mid = Math.max(ax + 60 - vw, Math.min(ax - 60, (Scene.CW - vw) / 2));
    const base = Math.max(0, Math.min(Scene.CW - vw, wide ? mid : ax - vw / 2));
    const tx = Math.max(0, Math.min(Scene.CW - vw, base + pan)); if (!drag.on) pan = tx - base;
    cam = cam === null ? tx : cam + (tx - cam) * (drag.on ? 1 : Math.min(1, dt * 5)); const ty = pip ? Math.max(0, Math.min(my, ay + 32 - vh / 2)) : my * .5; camY = camY === null || !pip ? ty : camY + (ty - camY) * Math.min(1, dt * 5); const cy = camY; // 小視窗是人物特寫
    Scene.focus = pip ? [Math.floor(cam) - P - 30, Math.floor(cy) - Scene.TOP - 30, Math.ceil(vw) + 60, Math.ceil(vh) + 60] : null;
    world.style.transform = `translate3d(${-Math.round(cam * sc)}px,${-Math.round(cy * sc)}px,0)`;
    const bub = $('bubble'); if (!bub.hidden) { const byDoor = S.p.pose === 'stand' && px < -30, half = bub.offsetWidth / 2 / sc + 4, warm = S.p.pose === 'warm' && ax - 26 - half * 2 >= cam; bub.style.left = Math.max(cam + half, Math.min(cam + vw - half, warm ? ax - 26 - half : byDoor ? ax + 20 + half : ax)) * sc + 'px'; bub.style.top = Math.max(cy + bub.offsetHeight / sc + 6, warm ? ay + 30 : byDoor ? ay + 44 : ay) * sc + 'px'; }
  });

  /* ===== 番茄鐘 ===== */
  const cfg = Object.assign({ focus: 25, short: 5, long: 15, every: 4, auto: true }, load('cfg', {}));
  const T = Object.assign({ mode: 'focus', left: cfg.focus * 60, total: cfg.focus * 60, end: 0, run: false, round: 0 }, load('timer', {}));
  let stat = load('stat', {}); 
  const log = load('log', {}), dkey = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if (stat.d && stat.n && !log[stat.d]) log[stat.d] = { n: stat.n, m: stat.m };
  const trace = () => { S.total = Object.values(log).reduce((a, r) => a + r.n, 0); const d = new Date(); S.days = {}; for (let i = 1; i < 32; i++) S.days[i] = log[`${d.getFullYear()}-${d.getMonth() + 1}-${i}`]?.n || 0; };
  const record = (m, at = new Date()) => { const s = today(), k = dkey(at), r = log[k] ||= { n: 0, m: 0 }; if (k === s.d) { s.n++; s.m += m; } r.n++; r.m += m; save('stat', stat); save('log', log); trace(); }; trace();
  const gain = () => (!Scene.theme().out && { 3: '院子裡有人開始堆雪人了。', 6: '雪人長高了！', 10: '雪人完成了，開門看看。' }[S.total]) || (S.total <= 25 ? '書櫃多了一本書。' : '罐子裡多了一顆星星。');
  const today = () => { if (stat.d !== day()) stat = { d: day(), n: 0, m: 0 }; return stat; };
  const keep = () => save('timer', T), NAME = { focus: '專注', short: '短休息', long: '長休息' };
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const remain = () => T.run ? (T.end - Date.now()) / 1000 : T.left;
  function setMode(m, run = false) { T.mode = m; T.total = T.left = cfg[m] * 60; T.run = run; if (run) T.end = Date.now() + T.left * 1000; keep(); draw(); }
  function setAct(a) { // 選活動：人物就位；休息會切到休息時段
    if (a !== 'rest') { act = a; save('act', a); if (T.mode !== 'focus') setMode('focus'); } else if (T.mode === 'focus') { if (!T.run) setMode('short'); }
    settle(a); draw();
  }
  let waiting = false; // 休息結束，等人按開始
  /* 時間到的系統通知：電腦才有（手機瀏覽器不支援這種寫法）。要不要開由使用者在設定裡勾，每台各自記 */
  const canPing = 'Notification' in window && matchMedia('(pointer: fine)').matches, pingOn = () => canPing && load('ping', false) && Notification.permission === 'granted';
  const ping = t => { if (!pingOn() || !document.hidden && document.hasFocus()) return; try { const n = new Notification(cabin, { body: t, tag: 'cabin' }); n.onclick = () => { window.focus(); n.close(); }; } catch { } };
  function finish(skipped) {
    const was = T.mode, run = cfg.auto && !(skipped && !T.run) && (was === 'focus' || skipped || !!cfg.loop); // 休息完預設等人按開始，離開座位才不會一直算番茄
    if (was === 'focus') { if (!skipped) { record(Math.round(T.total / 60)); T.round++; } setMode(!skipped && T.round % cfg.every === 0 ? 'long' : 'short', run); (skipped ? settle : call)(restAt()); if (!skipped) { Sound.bell(true); say('一顆番茄完成！\n' + gain(), 8); reward(); ping('一顆番茄完成！休息一下吧。'); } }
    else { setMode('focus', run); (skipped ? settle : call)(act); if (!skipped) { waiting = !run; Sound.bell(false); say(run ? '休息夠了，回到位子上。' : '休息夠了，準備好就按「開始」。', 8); ping(run ? '休息夠了，下一顆番茄開始了。' : '休息夠了，準備好就按「開始」。'); draw(); } }
  }
  function draw() {
    const r = remain(), t = fmt(r), s = today(), cur = notes.find(n => n.id === curId && !n.done);
    $('time').textContent = t; $('fill').style.width = (100 - Math.max(0, r) / T.total * 100) + '%'; $('go').textContent = T.run ? '暫停' : r < T.total ? '繼續' : '開始';
    $('phase').textContent = `${NAME[T.mode]}，今天完成 ${s.n} 顆`; $('now').textContent = cur ? cur.text : s.m ? `今天專注 ${s.m} 分鐘` : '還沒選要做的便條'; $('now').title = $('now').textContent;
    $('today').textContent = `再 ${cfg.every - T.round % cfg.every} 顆番茄就能長休息`;
    const a = T.mode === 'focus' ? act : 'rest'; document.querySelectorAll('[data-act]').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === a));
    $('mini').textContent = `${NAME[T.mode]} ${t}　${T.run ? '暫停' : '開始'}`; if (T.run || T.mode !== 'focus') waiting = false; document.title = T.run ? `${t} ${NAME[T.mode]}｜${cabin}` : waiting ? `休息結束｜${cabin}` : cabin; S.logs = s.n;
  }
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => setAct(b.dataset.act));
  $('go').onclick = $('mini').onclick = () => { if (T.run) { T.left = Math.max(1, remain()); T.run = false; } else { Sound.init(); T.end = Date.now() + T.left * 1000; T.run = true; settle(T.mode === 'focus' ? act : restAt()); say(T.mode === 'focus' ? `專心 ${Math.ceil(T.left / 60)} 分鐘，開始。` : T.mode === 'long' ? '去床上躺一下，時間到再起來。' : '放鬆一下，火正旺。'); } keep(); draw(); };
  $('reset').onclick = () => setMode(T.mode); $('skip').onclick = () => finish(true);
  $('setBtn').onclick = () => { for (const k of ['focus', 'short', 'long', 'every']) $('s-' + k).value = cfg[k]; $('s-auto').checked = cfg.auto; $('s-loop').checked = !!cfg.loop; $('s-loop').disabled = !cfg.auto; $('s-pingL').hidden = !canPing; $('s-ping').checked = pingOn(); $('s-pingNo').hidden = true; $('s-awake').checked = cfg.awake !== false; $('s-bg').checked = Sound.bg; $('set').showModal(); };
  $('s-auto').onchange = e => $('s-loop').disabled = !e.target.checked;
  $('s-ping').onchange = async e => { const on = e.target.checked; save('ping', on); $('s-pingNo').hidden = true; if (!on) return; let p = Notification.permission; if (p === 'default') try { p = await Notification.requestPermission(); } catch { } if (p !== 'granted') { e.target.checked = false; save('ping', false); $('s-pingNo').hidden = false; } };
  $('set').addEventListener('close', () => { for (const k of ['focus', 'short', 'long', 'every']) { const e = $('s-' + k), v = Math.round(+e.value); if (v) cfg[k] = Math.max(+e.min, Math.min(+e.max, v)); } cfg.auto = $('s-auto').checked; cfg.loop = $('s-loop').checked; cfg.awake = $('s-awake').checked; if ($('s-bg').checked !== Sound.bg) { cfg.bg = $('s-bg').checked; Sound.bg = cfg.bg; } save('cfg', cfg); if (!T.run && T.left === T.total) setMode(T.mode); draw(); });
  $('set').addEventListener('click', e => { if (e.target === $('set')) $('set').close(); });
  for (const k of ['focus', 'short', 'long', 'every']) { const e = $('s-' + k); e.addEventListener('change', () => { const v = Math.round(+e.value); e.value = v ? Math.max(+e.min, Math.min(+e.max, v)) : cfg[k]; }); } // 不用瀏覽器的英文錯誤訊息，直接調回範圍內

  /* ===== 音樂 ===== */
  const REP = { one: '單曲循環', group: '同類連播', all: '全部連播' };
  const rookie = load('track', null) === null; if (rookie) { Object.assign(Sound.vol, { fire: .3, wind: 0 }); save('vol', Sound.vol); save('amb', true); } // 第一次來：只放三成的爐火（夏天是海浪或蟬鳴）
  for (const [k, v] of Object.entries(load('vol', {}))) if (k in Sound.vol && v >= 0 && v <= 1) Sound.vol[k] = v; Sound.mode = ((v => v === true ? 'one' : v === false ? 'all' : REP[v] ? v : 'group'))(load('rep', 'group')); Sound.idx = Math.min(load('track', 0), Sound.builtin - 1); if (Sound.away(Sound.cur)) Sound.idx = 0;
  let ytOn = false; // 使用者剛從捷徑開了 YT Music；只影響唱機動畫，無法得知那邊的播放狀態
  const toggleMusic = () => { if (Tube.cur) Tube.toggle(); else if (ytOn && !Sound.playing) { ytOn = false; drawMusic(); } else if (Sound.playing) Sound.pause(); else Sound.play(); };
  let told = false;
  const trackGroups = () => { // 說明開頭是「風格，」的就歸到那一組
    const G = new Map(); Sound.list().forEach((t, i) => { if (Sound.away(t) && i !== Sound.idx) return; const [, k, n] = /^(聖誕|森林|動漫)，(.*)$/.exec(t.note || '') || [0, i < Sound.builtin ? '小木屋' : '自己的音檔', t.note]; if (!G.has(k)) { const g = document.createElement('optgroup'); g.label = k; G.set(k, g); } G.get(k).append(new Option(n ? `${t.name}（${n}）` : t.name, i)); }); return [...G.values()];
  };
  function drawMusic(err) {
    if (Sound.playing) { ytOn = false; if (Tube.cur) return Tube.close(); } if (!ytOn && !Tube.cur) document.querySelector('#ytBar [aria-current]')?.removeAttribute('aria-current'); S.music = Sound.playing || ytOn || Tube.playing; const tv = Tube.cur; $('play').textContent = Sound.playing || Tube.playing ? '暫停音樂' : '播放音樂'; const sel = $('track'); sel.replaceChildren(...trackGroups()); if (tv) { const o = new Option('YouTube：' + (Tube.title || tv.name), 'yt'); sel.prepend(o); sel.value = 'yt'; $('tvName').textContent = Tube.title || tv.name; $('tvPlay').textContent = Tube.playing ? '暫停' : '播放'; } else sel.value = Sound.idx; $('del').hidden = !!tv || Sound.idx < Sound.builtin;
    $('rep').textContent = tv ? '單曲循環' : REP[Sound.mode]; if (tv) $('rep').setAttribute('aria-pressed', Tube.repeat); else $('rep').removeAttribute('aria-pressed'); $('amb').setAttribute('aria-pressed', Sound.ambience); $('amb').textContent = '環境音：' + (Sound.ambience ? '開' : '關'); save('track', Sound.idx); if (err === 'error') say('這個檔案放不出來，換一首試試。'); if (err === 'loading') say('正在把樂器搬進來，等一下下…', 4); if (err === 'ready' && !told) { told = true; say('音樂準備好了，切到別的 App 也會繼續放。', 5); }
  }
  Sound.onchange(drawMusic); Sound.bg = cfg.bg ?? matchMedia('(pointer: coarse)').matches; // 手機預設開
  // 鎖定畫面上的說明：計時中就寫幾點結束，不用一直更新也會是對的
  let shown = ''; const cover = () => { const c = document.createElement('canvas'), k = 512; c.width = c.height = k; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage($('scene'), 420, 60, 256, 256, 0, 0, k, k); return c.toDataURL('image/png'); };
  const lockInfo = () => { if (!Sound.bg || !Sound.playing) return; const e = new Date(T.end), t = T.run ? `小木屋・${NAME[T.mode]}到 ${e.getHours()}:${String(e.getMinutes()).padStart(2, '0')}` : '小木屋', k = t + Sound.idx; if (k !== shown) { shown = k; Sound.setInfo(t, cover()); } };
  setInterval(lockInfo, 1000);
  $('play').onclick = () => Tube.cur ? Tube.toggle() : Sound.playing ? Sound.pause() : Sound.play(); $('prev').onclick = () => Tube.cur ? Tube.prev() : Sound.step(-1); $('next').onclick = () => Tube.cur ? Tube.next() : Sound.step(1); $('track').onchange = e => { if (e.target.value !== 'yt') Sound.play(+e.target.value); };
  $('rep').onclick = () => { if (Tube.cur) { Tube.repeat = !Tube.repeat; drawMusic(); return; } Sound.mode = { one: 'group', group: 'all', all: 'one' }[Sound.mode]; save('rep', Sound.mode); drawMusic(); }; $('amb').onclick = () => { Sound.ambience = !Sound.ambience; save('amb', Sound.ambience); drawMusic(); };
  const keepVol = () => save('vol', night ? { ...Sound.vol, ...night.mix } : Sound.vol); // 睡前模式的音量只是暫時的
  for (const k of ['music', 'fire', 'wind']) { const e = $('v-' + k); e.value = Sound.vol[k] * 100; e.oninput = () => { Sound.vol[k] = e.value / 100; if (k !== 'music' && !Sound.ambience) { Sound.ambience = true; drawMusic(); } Sound.applyVol(); if (k === 'music') Tube.volume(Sound.vol.music); keepVol(); }; }
  // 環境音調配：每種聲音各自調，也可以存成組合
  const MIXN = { fire: '爐火', wind: '風雪', rain: '雨聲', page: '翻書', purr: '貓呼嚕', chime: '風鈴', cricket: '蟲鳴' }, MIXK = Object.keys(MIXN);
  const MIX0 = [['讀書', { fire: .4, wind: .1, rain: .2, page: .5 }], ['睡前', { fire: .25, rain: .4, purr: .35 }], ['下雨天', { fire: .3, wind: .15, rain: .8 }], ['夏夜', { wind: .1, chime: .35, cricket: .4 }]];
  let mixes = load('mix', []), mix0 = load('mix0', {}), mixOn = -1, mixShown = ''; // mix0：改過的內建組合 { 第幾個: [名稱, 音量] }；mixOn：正在調的是哪一組
  const sameMix = m => MIXK.every(k => Math.abs((m[k] || 0) - Sound.vol[k]) < .006), nowMix = () => Object.fromEntries(MIXK.map(k => [k, Sound.vol[k]])), allMix = () => [...MIX0.map((m, i) => mix0[i] || m), ...mixes];
  const drawMix = () => {
    for (const k of MIXK) { $('m-' + k).value = Sound.vol[k] * 100; if ($('v-' + k)) $('v-' + k).value = Sound.vol[k] * 100; }
    const L = allMix(); if (!L[mixOn]) mixOn = L.findIndex(m => sameMix(m[1])); const on = L[mixOn];
    $('mixSet').replaceChildren(...L.map(([n, m], i) => { const s = document.createElement('span'), b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === mixOn); b.onclick = () => { mixOn = i; mixShown = ''; setMix(m); }; s.append(b); if (i >= MIX0.length) { const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', '刪除組合：' + n); x.onclick = () => { mixes.splice(i - MIX0.length, 1); mixOn = mixOn === i ? -1 : mixOn > i ? mixOn - 1 : mixOn; save('mix', mixes); drawMix(); }; s.append(x); } return s; }));
    $('mixEdit').hidden = !on; if (on) { const id = mixOn + on[0]; if (mixShown !== id) { mixShown = id; $('mixTitle').value = on[0]; } mixState(); } else mixShown = '';
    $('mixSave').disabled = mixes.length >= 8; $('nightMixT').textContent = `換成「${L[1][0]}」組合的聲音`;
  };
  const mixState = () => { const on = allMix()[mixOn]; if (!on) return; const n = $('mixTitle').value.trim(), dirty = !sameMix(on[1]) || n && n !== on[0]; $('mixKeep').disabled = !dirty; $('mixSay').textContent = dirty ? '調過了，還沒保存' : '已保存'; $('mixBack').hidden = !mix0[mixOn]; };
  $('mixTitle').oninput = mixState; $('mixTitle').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!$('mixKeep').disabled) $('mixKeep').click(); } };
  $('mixKeep').onclick = () => { const on = allMix()[mixOn]; if (!on) return; const v = [$('mixTitle').value.trim() || on[0], nowMix()]; if (mixOn < MIX0.length) { mix0[mixOn] = v; save('mix0', mix0); } else { mixes[mixOn - MIX0.length] = v; save('mix', mixes); } mixShown = ''; drawMix(); $('mixSet').children[mixOn].firstChild.focus(); };
  $('mixBack').onclick = () => { delete mix0[mixOn]; save('mix0', mix0); mixShown = ''; setMix(MIX0[mixOn][1]); $('mixSet').children[mixOn].firstChild.focus(); };
  const setMix = (m, keepIt = true) => { for (const k of MIXK) Sound.vol[k] = m[k] || 0; Sound.ambience = true; if (keepIt) keepVol(); drawMusic(); drawMix(); };
  for (const k of MIXK) { const l = document.createElement('label'), e = document.createElement('input'); l.htmlFor = e.id = 'm-' + k; l.textContent = MIXN[k]; e.type = 'range'; e.min = 0; e.max = 100; e.oninput = () => { Sound.vol[k] = e.value / 100; if (!Sound.ambience) Sound.ambience = true; Sound.applyVol(); keepVol(); drawMusic(); drawMix(); }; $('mixRows').append(l, e); }
  $('mixBtn').onclick = () => { $('mixRows').querySelector('label[for=m-wind]').textContent = document.querySelector('label[for=v-wind]').textContent; drawMix(); $('mixer').showModal(); };
  $('mixSave').onclick = () => { const n = $('mixName').value.trim() || '我的組合'; if (mixes.length >= 8) return; mixes.push([n, nowMix()]); save('mix', mixes); $('mixName').value = ''; mixOn = MIX0.length + mixes.length - 1; mixShown = ''; drawMix(); }; $('mixName').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('mixSave').click(); } };
  // 自己的音檔存在這個瀏覽器的 IndexedDB
  let idb = null; const store = m => idb && idb.transaction('songs', m).objectStore('songs');
  const addSong = (name, blob, key) => { const o = { name, url: URL.createObjectURL(blob), key }; Sound.own.push(o); return o; };
  try { const q = indexedDB.open('cabin', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs', { autoIncrement: true }); q.onsuccess = () => { idb = q.result; const c = store('readonly').openCursor(); c.onsuccess = () => { const r = c.result; if (r) { addSong(r.value.name, r.value.blob, r.key); r.continue(); } else drawMusic(); }; }; } catch { }
  $('file').onchange = e => { const fs = [...e.target.files], at = Sound.list().length; for (const f of fs) { const name = f.name.replace(/\.[^.]+$/, ''), o = addSong(name, f); try { const q = store('readwrite')?.add({ name, blob: f }); if (q) q.onsuccess = () => o.key = q.result; } catch { } } e.target.value = ''; if (fs.length) Sound.play(at); };
  $('del').onclick = () => { const i = Sound.idx, o = Sound.own[i - Sound.builtin]; if (o?.key !== undefined) try { store('readwrite').delete(o.key); } catch { } Sound.removeOwn(i); };

  /* ===== YT Music 捷徑 ===== */
  let yts = load('yt', []);
  const ytUrl = v => { try { const u = new URL(/^https?:/i.test(v.trim()) ? v.trim() : 'https://' + v.trim()); u.protocol = 'https:'; return /^(music\.|www\.|m\.)?youtube\.com$|^youtu\.be$/.test(u.hostname) ? u.href : null; } catch { return null; } };
  const ytOpened = () => { if (Sound.playing) Sound.pause(); ytOn = true; Sound.ambience = true; drawMusic(); $('yt').close(); say('YT Music 在新分頁開好了。\n這裡幫你留著環境音。', 6); };
  // 點捷徑：能內嵌就在木屋裡播，否則讓連結照常開新分頁
  const ytPick = (y, e) => {
    if (Tube.can(y.url)) { e.preventDefault(); if (Sound.playing) Sound.pause(); ytOn = false; ytCur = y.id; Sound.ambience = true; $('yt').close(); Tube.volume(Sound.vol.music); Tube.open(y); say(`唱機換上〈${y.name}〉。`); drawYt(); }
    else setTimeout(() => { if (Tube.cur) Tube.close(); ytCur = y.id; ytOpened(); drawYt(); });
  };
  Tube.onchange(why => { drawMusic(); drawYt(); if (why === 'skip') say('這首不開放嵌入，跳下一首。'); if (why === 'error') say('這個歌單沒辦法在這裡播。\n可能是私人歌單，或不開放嵌入。', 8); if (why === 'offline') say('連不上 YouTube，等一下再試。', 6); });
  $('tvClose').onclick = () => Tube.close(); $('tvSide').onclick = () => save('tvLeft', $('tv').classList.toggle('left')); $('tv').classList.toggle('left', load('tvLeft', false));
  // 播放器大小：拖角落調整；「縮小」只留播放列，影片仍在載入中所以聲音不斷
  let tvW = load('tvW', 300);
  const sizeTv = () => { const max = Math.max(208, Math.min(stage.clientWidth - 32, (stage.clientHeight - 120) * 16 / 9)), w = Math.round(Math.max(208, Math.min(max, tvW))); $('tv').style.setProperty('--tvw', w + 'px'); $('tv').style.setProperty('--tvh', Math.max(200, Math.round((w - 8) * 9 / 16)) + 'px'); return w; };
  const setTvW = w => { tvW = w; tvW = sizeTv(); };
  const tvo = new ResizeObserver(() => sizeTv()); tvo.observe(stage);
  const minTv = m => { $('tv').classList.toggle('mini', m); $('tvFrame').inert = m; $('tvMin').textContent = m ? '展開' : '縮小'; $('tvMin').setAttribute('aria-expanded', !m); save('tvMin', m); }; minTv(load('tvMin', false));
  $('tvMin').onclick = () => minTv(!$('tv').classList.contains('mini'));
  let grip = null; const gripEnd = () => { if (grip) { grip = null; $('tv').classList.remove('sizing'); save('tvW', tvW); } };
  $('tvGrip').onpointerdown = e => { grip = { x: e.clientX, y: e.clientY, w: sizeTv() }; $('tvGrip').setPointerCapture(e.pointerId); $('tv').classList.add('sizing'); e.preventDefault(); };
  $('tvGrip').onpointermove = e => { if (!grip) return; const dx = (e.clientX - grip.x) * ($('tv').classList.contains('left') ? 1 : -1), dy = (grip.y - e.clientY) * 16 / 9; setTvW(grip.w + (Math.abs(dx) > Math.abs(dy) ? dx : dy)); };
  $('tvGrip').onpointerup = $('tvGrip').onpointercancel = gripEnd;
  $('tvGrip').onkeydown = e => { const d = { ArrowUp: 24, ArrowLeft: 24, ArrowDown: -24, ArrowRight: -24 }[e.key]; if (d) { e.preventDefault(); setTvW(tvW + d); save('tvW', tvW); } };
  $('tvPlay').onclick = () => Tube.toggle(); $('tvPrev').onclick = () => Tube.prev(); $('tvNext').onclick = () => Tube.next();
  if (Tube.on) $('ytTip').textContent = '存好的歌單會在木屋裡播放，歌單要設為公開或不公開（有連結可看）。搜尋會開新分頁，找到後把連結貼回來。';
  let ytCur = null;
  function drawYt() {
    $('ytBar').replaceChildren(...yts.filter(y => ytUrl(y.url)).sort((a, b) => a.t - b.t).map(y => { const a = document.createElement('a'), s = document.createElement('span'); a.className = 'btn'; a.href = ytUrl(y.url); a.target = '_blank'; a.rel = 'noopener'; a.title = '在 YT Music 播放：' + y.name; s.textContent = y.name; a.append(s); if ((ytOn || Tube.cur) && ytCur === y.id) a.setAttribute('aria-current', 'true'); a.onclick = e => ytPick(y, e); return a; }));
    $('ytList').replaceChildren(...yts.filter(y => ytUrl(y.url)).sort((a, b) => a.t - b.t).map(y => { const li = document.createElement('li'), a = document.createElement('a'), d = document.createElement('button'); a.className = 'btn'; a.href = ytUrl(y.url); a.target = '_blank'; a.rel = 'noopener'; a.textContent = y.name; a.onclick = e => ytPick(y, e); d.type = 'button'; d.textContent = '刪除'; d.setAttribute('aria-label', '刪除捷徑：' + y.name); d.onclick = () => { yts = yts.filter(x => x.id !== y.id); save('yt', yts); drawYt(); }; li.append(a, d); return li; }));
  }
  $('ytBar').addEventListener('wheel', e => { const b = $('ytBar'); if (b.scrollWidth > b.clientWidth && e.deltaY) { b.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  drawYt(); $('ytBtn').onclick = () => { drawYt(); $('yt').showModal(); }; $('ytClose').onclick = () => $('yt').close(); $('yt').addEventListener('click', e => { if (e.target === $('yt')) $('yt').close(); });
  $('ytQ').oninput = () => { const q = $('ytQ').value.trim(); $('ytGo').href = 'https://music.youtube.com/' + (q ? 'search?q=' + encodeURIComponent(q) : ''); $('ytGo').textContent = q ? '搜尋' : '開啟'; };
  $('ytGo').onclick = () => { if (!Tube.on) setTimeout(ytOpened); }; $('ytFind').onsubmit = e => { e.preventDefault(); $('ytGo').click(); };
  $('ytAdd').onsubmit = e => { e.preventDefault(); const url = ytUrl($('ytUrl').value); $('ytErr').hidden = !!url; if (!url) return; const t = Date.now(); yts.push({ id: 'y' + t.toString(36) + Math.random().toString(36).slice(2, 6), name: $('ytName').value.trim() || '我的歌單', url, t }); $('ytAdd').reset(); save('yt', yts); drawYt(); };

  /* ===== 備忘錄 ===== */
  let notes = load('notes', []), curId = load('cur', null), trash = null;
  const hold = () => save('notes', notes), touch = () => { hold(); drawNotes(); };
  for (const k of ['dirty', 'ytGone']) try { localStorage.removeItem('cabin.' + k); } catch { } // 舊版留下的
  let press = false, late = false; $('list').addEventListener('pointerdown', () => press = true); // 按著的時候不重畫，不然按鈕被換掉，那一下就白按了
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { if (press) setTimeout(() => { press = false; if (late) { late = false; drawNotes(); } }, 80); });
  function drawNotes() {
    if (press) { late = true; return; }
    S.papers = notes.filter(n => !n.done).length; const ul = $('list'); if (ul.contains(document.activeElement) && document.activeElement.isContentEditable) return;
    const L = [...notes].sort((a, b) => a.done - b.done || b.t - a.t);
    ul.replaceChildren(...L.map(n => {
      const li = document.createElement('li'); li.className = (n.done ? 'done ' : '') + (n.id === curId && !n.done ? 'cur' : '');
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = n.done; c.setAttribute('aria-label', '完成：' + n.text); c.onchange = () => { const live = notes.find(x => x.id === n.id); if (!live) return drawNotes(); live.done = c.checked; touch(); draw(); if (live.done) say('又撕下一張便條！'); };
      const t = document.createElement('div'); t.className = 'txt'; t.textContent = n.text; t.contentEditable = 'true'; t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', '編輯便條'); t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); t.blur(); } if (e.key === 'Escape') { t.textContent = n.text; t.blur(); } }; t.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
      t.onblur = () => { const v = t.innerText.trim(); if (v && v !== n.text) { const live = notes.find(x => x.id === n.id); if (live) { live.text = v; touch(); draw(); } } else setTimeout(drawNotes); };
      li.append(c, t);
      if (!n.done) { const p = document.createElement('button'); p.className = 'pick1'; p.textContent = n.id === curId ? '進行中' : '做這件'; p.onclick = () => { curId = n.id === curId ? null : n.id; save('cur', curId); drawNotes(); draw(); }; li.append(p); }
      const d = document.createElement('button'); d.textContent = '刪除'; d.setAttribute('aria-label', '刪除：' + n.text); d.onclick = () => remove([n]); li.append(d); return li;
    }));
    if (!L.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = '板子是空的。寫下想完成的事。'; ul.append(li); }
    $('count').textContent = L.length ? `還有 ${S.papers} 張` : ''; $('clear').hidden = !L.some(n => n.done); $('undo').hidden = !trash;
  }
  let trashT; function remove(a) { trash = a; clearTimeout(trashT); trashT = setTimeout(() => { trash = null; drawNotes(); }, 12000); notes = notes.filter(n => !a.some(x => x.id === n.id)); hold(); drawNotes(); draw(); }
  $('undo').onclick = () => { if (!trash) return; notes.push(...trash); trash = null; hold(); drawNotes(); draw(); };
  $('clear').onclick = () => remove(notes.filter(n => n.done));
  $('draft').value = load('draft', ''); $('draft').oninput = e => save('draft', e.target.value);
  $('add').onsubmit = e => { e.preventDefault(); const v = $('draft').value.trim(); if (!v) return; const n = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: v, done: false, t: Date.now() }; notes.push(n); $('draft').value = ''; save('draft', ''); touch(); };

  /* ===== 門牌 ===== */
  $('door').querySelector('form').onsubmit = () => { cabin = $('doorName').value.trim() || '小木屋'; save('name', cabin); drawPlate(); draw(); say(`「${cabin}」，歡迎回家。`); };
  $('doorNo').onclick = () => $('door').close(); $('door').addEventListener('click', e => { if (e.target === $('door')) $('door').close(); });

  /* ===== 面板 ===== */
  const dock = open => { $('app').classList.toggle('closed', !open); $('dockBtn').textContent = open ? '收起面板' : '展開面板'; $('dockBtn').setAttribute('aria-expanded', open); $('mini').hidden = open; };
  const openDock = () => dock(true); $('dockBtn').onclick = () => dock($('app').classList.contains('closed'));

  // 換裝：帽子圍巾一組顏色、毛衣一組顏色，沒選就用角色原本的
  const HATS = [['紅', '#c8443f', '#99303a', '#e4705f'], ['湖綠', '#3f8a90', '#2c666f', '#7cc0bd'], ['芥黃', '#d99a35', '#a8702a', '#f3c468'], ['松綠', '#4f8a55', '#34643f', '#83b980'], ['靛藍', '#4b62a8', '#33437c', '#7f95d4'], ['薰衣草', '#9470b4', '#6a4d88', '#bd9bd6']];
  const TOPS = [['芥末黃', '#e3a548', '#bd7d35'], ['莓紅', '#cf5f78', '#a34360'], ['奶油白', '#efe0c4', '#cbb494'], ['霧藍', '#6f9fc0', '#4c7797'], ['抹茶', '#8fae62', '#688544'], ['可可', '#9a6a4e', '#704734']];
  let look = load('look', 'boy'), wear = load('wear', {});
  const setLook = () => { Scene.setLook(look, { hat: HATS[wear.hat]?.slice(1), sw: TOPS[wear.sw]?.slice(1), pj: wear.pj }); $('w-pj').querySelectorAll('.pj').forEach(b => { b.setAttribute('aria-pressed', (wear.pj || 0) === +b.dataset.i); Scene.paintPj(b.firstChild, +b.dataset.i); }); $('wear').querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === look)); $('wear').querySelectorAll('.sw').forEach(b => b.setAttribute('aria-pressed', wear[b.dataset.k] === +b.dataset.i)); save('look', look); save('wear', wear); };
  for (const [k, list] of [['hat', HATS], ['sw', TOPS]]) $('w-' + k).append(...list.map(([name, c, d], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.dataset.k = k; b.dataset.i = i; b.title = name; b.setAttribute('aria-label', name); b.style.background = `linear-gradient(90deg,${c} 65%,${d} 65%)`; b.onclick = () => { if (wear[k] === i) delete wear[k]; else wear[k] = i; setLook(); }; return b; }));
  $('w-pj').append(...Scene.pajamas().map((name, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = 34; c.height = 48; b.type = 'button'; b.className = 'pj'; b.dataset.i = i; b.append(c, name); b.onclick = () => { if (i) wear.pj = i; else delete wear.pj; setLook(); }; return b; })); // 睡衣：上床時穿的款式
  $('wear').querySelectorAll('[data-look]').forEach(b => b.onclick = () => { look = b.dataset.look; setLook(); }); setLook();
  // 貓咪：毛色八種，項圈沒選就不戴
  const kitty = load('kitty', { coat: 'orange' }), nk = () => HATS[kitty.neck]?.slice(1, 3);
  const setKitty = () => { Scene.setCat(kitty.coat, nk()); $('wear').querySelectorAll('.coat').forEach(b => { b.setAttribute('aria-pressed', b.dataset.c === kitty.coat); Scene.paintCat(b.firstChild, b.dataset.c, nk()); }); $('wear').querySelectorAll('#w-neck .nk').forEach(b => b.setAttribute('aria-pressed', kitty.neck === +b.dataset.i)); save('kitty', kitty); };
  $('w-coat').append(...Scene.coats().map(([k, name]) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 34; b.type = 'button'; b.className = 'coat'; b.dataset.c = k; b.append(c, name); b.onclick = () => { kitty.coat = k; setKitty(); Sound.fx('cat'); }; return b; }));
  $('w-neck').append(...HATS.map(([name, c, d], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nk'; b.dataset.i = i; b.title = name; b.setAttribute('aria-label', name); b.style.background = `linear-gradient(90deg,${c} 65%,${d} 65%)`; b.onclick = () => { if (kitty.neck === i) delete kitty.neck; else kitty.neck = i; setKitty(); }; return b; }));
  setKitty();
  const catName = () => kitty.name || '貓', nameCat = () => { $('spot-cat').firstElementChild.textContent = catName() + '：摸摸'; $('spot-cattree').firstElementChild.textContent = `貓跳台：叫${catName()}來玩`; };
  $('catName').value = kitty.name || ''; nameCat();
  $('catName').oninput = () => { kitty.name = $('catName').value.trim(); save('kitty', kitty); nameCat(); };
  $('catName').onchange = () => { if (kitty.name) { Sound.fx('cat'); say(`${kitty.name}，這是你的新名字。`); } };
  // 換裝：衣櫃的門會打開，關掉換裝就跟著關上
  const openWear = (ms = 0) => { S.robeTo = 1; setTimeout(() => { if (document.querySelector('dialog[open]')) { if (!$('wear').open) S.robeTo = 0; return; } $('wear').showModal(); }, ms); };
  $('wear').addEventListener('close', () => S.robeTo = 0); $('look').onclick = () => openWear(); for (const d of ['wear', 'rec', 'gift', 'mail', 'night', 'week', 'bak', 'mixer', 'acct']) $(d).addEventListener('click', e => { if (e.target === $(d)) $(d).close(); });

  /* ===== 專注紀錄 ===== */
  let month = 0, recDay = 0; // recDay：在月曆上點了哪一天（0 是沒點）
  function drawRec() {
    const n = new Date(), a = new Date(n.getFullYear(), n.getMonth() + month, 1), y = a.getFullYear(), m = a.getMonth(), len = new Date(y, m + 1, 0).getDate(), get = d => log[dkey(d)] || { n: 0, m: 0 };
    $('recM').textContent = `${y} 年 ${m + 1} 月`; $('recNext').disabled = month >= 0;
    const cells = [...'一二三四五六日'].map(t => Object.assign(document.createElement('b'), { textContent: t })); for (let i = 0; i < (a.getDay() + 6) % 7; i++) cells.push(document.createElement('i')); // 星期一開頭，和一週小結一樣
    for (let i = 1; i <= len; i++) { const r = get(new Date(y, m, i)), e = document.createElement('button'); e.type = 'button'; e.textContent = i; e.dataset.n = Math.min(4, r.n); if (!month && i === n.getDate()) e.className = 'now'; if (i === recDay) { e.classList.add('pick'); e.setAttribute('aria-pressed', 'true'); } e.onclick = () => { recDay = recDay === i ? 0 : i; drawRec(); $('recGrid').querySelectorAll('button')[i - 1]?.focus(); }; e.title = r.n ? `${r.n} 顆，${r.m} 分鐘` : '沒有紀錄'; e.setAttribute('aria-label', `${m + 1} 月 ${i} 日，${e.title}`); cells.push(e); }
    $('recGrid').replaceChildren(...cells);
    let wk = 0; for (let i = 0; i <= (n.getDay() + 6) % 7; i++) wk += get(new Date(n.getFullYear(), n.getMonth(), n.getDate() - i)).m;
    let st = 0; for (let i = get(n).n ? 0 : 1; get(new Date(n.getFullYear(), n.getMonth(), n.getDate() - i)).n; i++) st++;
    const hm = t => t < 60 ? `${t} 分鐘` : `${Math.floor(t / 60)} 小時${t % 60 ? ` ${t % 60} 分` : ''}`, all = Object.values(log).reduce((s, r) => s + r.m, 0);
    const pk = recDay && get(new Date(y, m, recDay)); $('recSum').textContent = (pk ? `${m + 1} 月 ${recDay} 日：${pk.n ? `${pk.n} 顆番茄，${hm(pk.m)}。` : '那天沒有專注紀錄。'}\n` : '') + (S.total ? `這週專注 ${hm(wk)}，連續 ${st} 天。\n累計 ${S.total} 顆番茄，${hm(all)}。` : '還沒有紀錄。完成一顆番茄，那天就會塗上顏色，書櫃也會多一本書。');
  }
  const openRec = () => { month = 0; recDay = 0; drawRec(); $('rec').showModal(); }; $('recBtn').onclick = openRec; $('recPrev').onclick = () => { month--; recDay = 0; drawRec(); }; $('recNext').onclick = () => { month++; recDay = 0; drawRec(); };
  // 從紀錄裡打開的一週小結、信件、備份，關掉後回到紀錄
  let backRec = false; const fromRec = () => { backRec = true; $('rec').close(); }; for (const d of ['week', 'mail', 'bak']) $(d).addEventListener('close', () => { if (!backRec) return; backRec = false; drawRec(); $('rec').showModal(); });

  /* ===== 貓咪的心情和小禮物 =====
     p 是親近程度，只會增加不會減少。摸摸一天最多算 5 次。 */
  const bond = Object.assign({ p: 0, d: '', pet: 0, wait: 0, gifts: {} }, load('bond', {})), LV = [[0, '剛認識'], [15, '熟悉了'], [45, '好朋友'], [100, '家人']];
  const lv = () => LV.filter(l => bond.p >= l[0]).length - 1; S.bond = lv();
  const petToday = () => { if (bond.d !== day()) { bond.d = day(); bond.pet = 0; } return bond.pet; };
  function love(n, why) {
    if (why === 'pet') { if (petToday() >= 5) return; bond.pet++; } const was = lv(); bond.p += n; S.bond = lv(); save('bond', bond);
    if (S.bond > was) tell.push(() => say([, `${catName()}開始會自己跑來蹭你了。`, `${catName()}把你當成好朋友了。`, `${catName()}決定了，這裡就是牠的家。`][S.bond], 7));
  }
  let bringing = null;
  function bring() { // 叼一個小禮物走到你旁邊。收藏先存好，走過來只是表演
    const k = themeKey.split('-')[0] || 'winter', all = Story.GIFTS.filter(q => !q.season || q.season === k || { newyear: 'winter', dragon: 'summer', moon: 'autumn', halloween: 'autumn' }[k] === q.season), fresh = all.filter(q => !bond.gifts[q.id]);
    const q = pick(fresh.length && Math.random() < .75 ? fresh : all), first = !bond.gifts[q.id]; (bond.gifts[q.id] ||= { n: 0, d: day() }).n++; bond.wait = 0; save('bond', bond);
    tell.push(() => {
      const p = S.p, at = { warm: [412, 263], read: [262, 272], work: [78, 214], sleep: [484, 250] }[p.pose] || [p.x + (p.x > 400 ? -30 : 30), Math.max(212, Math.min(272, p.y + 2))]; bringing = { q, first };
      Scene.catGo(at, () => { S.carry = null; S.cat.dir = p.x > S.cat.x ? 1 : -1; S.cat.awake = 6; }); S.carry = q.id;
    });
  }
  Scene.onFrame(() => { if (!bringing || S.carry) return; const { q, first } = bringing; bringing = null; say(`${catName()}叼來一個${q.name}。\n${first ? q.say : '又一個，牠好像很喜歡。'}`, 7); });
  function reward() { // 完成一顆番茄：貓更親近，有時帶禮物；當天第一顆會收到信
    love(3); const none = !Object.keys(bond.gifts).length; bond.wait++; if (none || bond.wait >= 4 || Math.random() < .3 + S.bond * .05) bring(); else save('bond', bond);
    if (post.d !== day()) { const id = Story.nextLetter(themeKey, post.box.map(x => x.i)); post.box = [...post.box.filter(x => x.i !== id), { i: id, d: day() }]; post.d = day(); post.fresh = 1; save('mail', post); tell.push(() => { mailSpot(); Sound.fx('knock'); say('有人從門縫塞了一封信進來。', 7); }); }
  }
  const openGift = () => {
    const c = S.cat, l = lv(), nx = LV[l + 1], got = Story.GIFTS.filter(q => bond.gifts[q.id]).length, mood = c.pose === 'sleep' ? '正在睡覺，別吵牠。' : petToday() >= 5 ? '今天被摸得很滿足。' : today().n ? '看你這麼認真，牠也很開心。' : '想要你摸摸牠。';
    $('bondTxt').textContent = `${S.total ? `紙星星 ${S.total} 顆，一顆番茄折一顆。` : '完成一顆番茄，就會折一顆紙星星放進來。'}\n${catName()}和你：${LV[l][1]}\n心情：${mood}`; $('bondFill').style.width = (nx ? (bond.p - LV[l][0]) / (nx[0] - LV[l][0]) * 100 : 100) + '%';
    $('giftGrid').replaceChildren(...Story.GIFTS.map(q => { const h = bond.gifts[q.id], b = document.createElement('button'), v = document.createElement('canvas'); b.type = 'button'; v.width = v.height = 8; if (h) Story.paint(v.getContext('2d'), q.id); else { b.className = 'no'; const x = v.getContext('2d'); x.fillStyle = '#5a2f2a'; for (const [a, c2, w] of [[2, 1, 4], [5, 2, 1], [4, 3, 2], [3, 4, 1], [3, 6, 1]]) x.fillRect(a, c2, w, 1); } b.append(v, h ? q.name : '還沒有'); b.onclick = () => { $('giftSay').textContent = h ? `${q.name}，${h.n} 個。第一次是 ${h.d.replace(/^\d+-(\d+)-(\d+)$/, '$1 月 $2 日')}。\n${q.say}` : q.season ? `要等${{ spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' }[q.season]}才找得到。` : '牠還沒找到這個。'; }; return b; }));
    $('giftSay').textContent = `${catName()}帶回來 ${got} 種小禮物，共有 ${Story.GIFTS.length} 種。\n專心的時候，牠會去找新的。`; $('gift').showModal();
  };

  /* ===== 信件 ===== */
  const post = Object.assign({ box: [], d: '', fresh: 0 }, load('mail', {})); post.box = post.box.filter(x => x && Story.letter(x.i)); let mailAt = 0;
  const demo = new URLSearchParams(location.search).has('fireworks'); // 預覽時門口也放一封新年信，但不存進紀錄
  const mailSpot = () => { S.mail = post.fresh || demo; $('spot-mail').hidden = !S.mail; }; mailSpot();
  const drawMail = () => { const n = post.box.length, x = post.box[mailAt], l = x && Story.letter(x.i); $('letText').textContent = l ? l.text : '還沒有信。\n每天完成第一顆番茄，就會有一封信塞進門縫。'; $('letFrom').textContent = l ? l.from : ''; $('mailN').textContent = l ? `${String(x.d).replace(/^\d+-(\d+)-(\d+)$/, '$1 月 $2 日')}，第 ${mailAt + 1}／${n} 封` : ''; $('mailPrev').disabled = mailAt <= 0; $('mailNext').disabled = mailAt >= n - 1; };
  function newYear() { // 1/1 到 1/7 第一次打開（或開著過零點），門口會有一封新年信
    const d = new Date(), id = 'eve' + d.getFullYear(); if (d.getMonth() || d.getDate() > 7 || post.box.some(x => x.i === id)) return;
    post.box.push({ i: id, d: day() }); post.fresh = 1; save('mail', post); mailSpot(); if (!night) setTimeout(() => { if (post.fresh && !night) { Sound.fx('knock'); say('門口有一封新年信。', 7); } }, 9000);
  }
  const showMail = () => { $('mail').showModal(); $('mail').scrollTop = 0; }; // 小螢幕從信的開頭看起
  const openMail = () => { if (demo && !backRec) { const l = Story.letter('eve' + S.party); $('letText').textContent = l.text; $('letFrom').textContent = l.from; $('mailN').textContent = '預覽'; $('mailPrev').disabled = $('mailNext').disabled = true; return showMail(); } mailAt = Math.max(0, post.box.length - 1); if (post.fresh) { post.fresh = 0; save('mail', post); mailSpot(); } drawMail(); showMail(); };
  $('mailPrev').onclick = () => { mailAt--; drawMail(); }; $('mailNext').onclick = () => { mailAt++; drawMail(); }; $('mailBtn').onclick = () => { fromRec(); openMail(); };

  /* ===== 睡前模式 ===== */
  let nightMin = load('nightMin', 30); if (![15, 30, 45, 60].includes(nightMin)) nightMin = 30;
  const drawNight = () => $('nightMin').replaceChildren(...[15, 30, 45, 60].map(n => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n + ' 分'; b.setAttribute('aria-pressed', n === nightMin); b.onclick = () => { nightMin = n; save('nightMin', n); drawNight(); }; return b; }));
  $('nightMix').checked = load('nightMix', true); $('nightMix').onchange = e => save('nightMix', e.target.checked); drawMix();
  $('nightBtn').onclick = () => { if (night) { settle('rest'); return; } menu(false); drawNight(); $('night').showModal(); };
  $('nightGo').onclick = () => {
    $('night').close(); if (T.run) { T.left = Math.max(1, remain()); T.run = false; keep(); draw(); }
    const mix = nowMix(), amb = Sound.ambience, ms = nightMin * 60000; Sound.init();
    errand = ''; bed(); if (S.cat.at !== 'nest') Scene.catGo('nest', Scene.catPose('sleep', nightMin * 60, -1)); else S.cat.rest = nightMin * 60;
    night = { at: Date.now(), ms, mix, amb, lamp: S.lamp }; if ($('nightMix').checked) { mixOn = 1; mixShown = ''; setMix(allMix()[1][1], false); } S.lamp = false; S.dimTo = .45; sky(); $('when').textContent = '時間：夜晚'; $('nightBtn').textContent = '起床'; say(`晚安。${nightMin} 分鐘後會全部安靜下來。`, 6);
  };
  function nightTick() {
    if (!night || night.done) return; const k = Math.min(1, (Date.now() - night.at) / night.ms); S.dimTo = .45 + k * .55; Sound.fade = 1 - k ** 1.6; if (Tube.cur) Tube.volume(Sound.vol.music * Sound.fade);
    if (k >= 1) { night.done = 1; if (Sound.playing) Sound.pause(); if (Tube.cur && Tube.playing) Tube.toggle(); Sound.ambience = false; drawMusic(); setTimeout(unfade, 2500); } // 等聲音收乾淨再把音量還原
  }
  const unfade = () => { if (night && !night.done) return; Sound.fade = 1; if (Tube.cur) Tube.volume(Sound.vol.music); };
  function wake() { // 點任何東西、走動或開始計時都會起床
    if (!night) return; const n = night; night = null; S.lamp = n.lamp; S.dimTo = 0; Object.assign(Sound.vol, n.mix); mixOn = -1; if (!n.done) { Sound.ambience = n.amb; unfade(); } drawMusic(); drawMix(); sky(); $('when').textContent = '時間：' + WHEN[when]; $('nightBtn').textContent = '睡前'; say(n.done ? '睡得好嗎？' : '起來走走。', 3);
  }
  setInterval(nightTick, 1000);

  /* ===== 存檔案：手機用分享選單，電腦直接下載 ===== */
  async function giveFile(blob, name) {
    const fl = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fl] })) try { await navigator.share({ files: [fl] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }

  /* ===== 一週小結 ===== */
  let weekAt = 0; const hmText = t => t < 60 ? `${t} 分鐘` : `${Math.floor(t / 60)} 小時${t % 60 ? ` ${t % 60} 分` : ''}`;
  const weekOf = k => { const n = new Date(), mon = n.getDate() - (n.getDay() + 6) % 7 + k * 7; return Array.from({ length: 7 }, (_, i) => { const d = new Date(n.getFullYear(), n.getMonth(), mon + i); return { d, ...(log[dkey(d)] || { n: 0, m: 0 }) }; }); };
  async function drawWeek() {
    try { await document.fonts.load('40px "Cubic 11"', '小木屋'); } catch { }
    const W = weekOf(weekAt), prev = weekOf(weekAt - 1).reduce((a, x) => a + x.m, 0), sum = W.reduce((a, x) => a + x.m, 0), cnt = W.reduce((a, x) => a + x.n, 0), top = Math.max(...W.map(x => x.m)), best = W.findIndex(x => x.m === top), c = $('card'), x = c.getContext('2d'), md = d => `${d.getMonth() + 1}/${d.getDate()}`, DAY = '一二三四五六日';
    const F = (s, px, py, size, col = '#fbead0', al = 'left', max) => { x.font = `${size}px "Cubic 11","PingFang TC","Microsoft JhengHei",sans-serif`; x.fillStyle = col; x.textAlign = al; x.fillText(s, px, py, max); }, B = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    x.imageSmoothingEnabled = false; B(0, 0, 720, 900, '#3b1d20'); x.drawImage($('scene'), 380, 48, 336, 148, 24, 24, 672, 296); for (const r of [[0, 0, 720, 8], [0, 892, 720, 8], [0, 0, 8, 900], [712, 0, 8, 900], [24, 320, 672, 6]]) B(...r, '#8f573d');
    F(cabin, 40, 384, 40, '#fff0cc', 'left', 420); F(`${md(W[0].d)} 到 ${md(W[6].d)}`, 680, 382, 28, '#dcb797', 'right');
    F(sum ? hmText(sum) : '還沒有紀錄', 40, 452, 52, '#ffb45e'); F(sum ? `${cnt} 顆番茄` : '', 680, 450, 32, '#fbead0', 'right');
    const y0 = 690; B(40, y0, 640, 4, '#8f573d'); W.forEach((w, i) => { const px = 52 + i * 91, h = top ? Math.round(w.m / top * 176 / 8) * 8 : 0, now = dkey(w.d) === dkey(new Date()); if (w.m) { B(px, y0 - Math.max(8, h), 64, Math.max(8, h), i === best ? '#ff8a42' : '#a9522c'); B(px, y0 - Math.max(8, h), 64, 5, i === best ? '#ffc085' : '#d96f35'); F(w.m, px + 32, y0 - Math.max(8, h) - 10, 22, '#dcb797', 'center'); } F(DAY[i], px + 32, y0 + 38, 28, now ? '#a9d3ea' : '#dcb797', 'center'); });
    const gifts = Story.GIFTS.filter(q => bond.gifts[q.id]).slice(-6), lines = sum ? [`最認真的是星期${DAY[best]}`, prev ? sum >= prev ? `比前一週多 ${hmText(sum - prev)}` : '比前一週悠閒一點' : `專心了 ${W.filter(w => w.n).length} 天`] : ['完成一顆番茄', '這裡就會長出一根柱子'];
    F(lines[0], 178, 794, 28); F(lines[1], 178, 836, 28, '#dcb797'); const k = document.createElement('canvas'); k.width = k.height = 34; Scene.paintCat(k, kitty.coat, nk()); x.drawImage(k, 34, 748, 136, 136); gifts.forEach((q, i) => Story.paint(x, q.id, 640 - (i % 3) * 52, 764 + Math.floor(i / 3) * 52, 5));
    c.setAttribute('aria-label', `${md(W[0].d)} 到 ${md(W[6].d)}，專注 ${hmText(sum)}，${cnt} 顆番茄。${lines.join('，')}。`); $('weekM').textContent = weekAt ? weekAt === -1 ? '上週' : `${-weekAt} 週前` : '這週'; $('weekNext').disabled = weekAt >= 0;
  }
  $('weekBtn').onclick = () => { weekAt = 0; fromRec(); drawWeek(); $('week').showModal(); }; $('weekPrev').onclick = () => { weekAt--; drawWeek(); }; $('weekNext').onclick = () => { weekAt++; drawWeek(); };
  $('weekSave').onclick = () => $('card').toBlob(b => b && giveFile(b, `小木屋-一週小結-${dkey(weekOf(weekAt)[0].d)}.png`), 'image/png');

  /* ===== 備份 ===== */
  const obj = v => v && typeof v === 'object' && !Array.isArray(v), str = v => typeof v === 'string', num = v => Number.isFinite(v), bool = v => typeof v === 'boolean', arr = Array.isArray;
  const KEEP = { // 每一項都要長得對才收
    name: str, act: v => ['work', 'read'].includes(v), look: v => ['boy', 'girl'].includes(v), when: v => v in WHEN, weather: v => [0, 1, 2, 3].includes(v), lamp: bool, tree: bool, string: bool, ping: bool, tips: num, news: str, rep: v => bool(v) || ['one', 'group', 'all'].includes(v), track: v => Number.isInteger(v) && v >= 0, cur: v => v === null || str(v), wear: obj, kitty: v => obj(v) && Scene.coats().some(c => c[0] === v.coat) && (v.name === undefined || str(v.name)),
    cfg: v => obj(v) && ['focus', 'short', 'long', 'every'].every(k => v[k] === undefined || num(v[k]) && v[k] > 0 && v[k] <= 180), stat: v => obj(v) && (v.n === undefined || num(v.n) && num(v.m)), log: v => obj(v) && Object.entries(v).every(([k, r]) => /^\d+-\d+-\d+$/.test(k) && obj(r) && num(r.n) && num(r.m)), vol: obj, mix: v => arr(v) && v.every(m => arr(m) && str(m[0]) && obj(m[1])), mix0: v => obj(v) && Object.entries(v).every(([k, m]) => k in MIX0 && arr(m) && str(m[0]) && obj(m[1]) && Object.values(m[1]).every(x => num(x) && x >= 0 && x <= 1)),
    notes: v => arr(v) && v.every(n => obj(n) && str(n.id) && str(n.text) && bool(n.done) && num(n.t)), yt: v => arr(v) && v.every(y => obj(y) && str(y.id) && str(y.name) && str(y.url)), bond: v => obj(v) && num(v.p) && obj(v.gifts) && Object.values(v.gifts).every(q => obj(q) && num(q.n) && str(q.d)), mail: v => obj(v) && arr(v.box) && v.box.every(q => obj(q) && str(q.i) && str(q.d)), nightMin: num, nightMix: bool, amb: bool, tvLeft: bool, tvW: num, tvMin: bool, fold: bool
  };
  const bakReset = () => { $('bakAsk').hidden = $('bakErr').hidden = true; back = null; }; let back = null;
  $('bakBtn').onclick = () => { fromRec(); bakReset(); $('bak').showModal(); };
  $('bakOut').onclick = () => { pull(); const data = {}; for (const k in KEEP) { const v = load(k, undefined); if (v !== undefined) data[k] = v; } giveFile(new Blob([JSON.stringify({ app: 'winter-cabin', v: 1, date: day(), data })], { type: 'application/json' }), `小木屋備份-${day()}.json`); };
  $('bakFile').onchange = async e => {
    const fl = e.target.files[0]; e.target.value = ''; bakReset(); if (!fl) return;
    try { if (fl.size > 5e6) throw 0; const j = JSON.parse(await fl.text()); if (j.app !== 'winter-cabin' || !obj(j.data)) throw 0; const d = Object.entries(j.data).filter(([k, v]) => Object.hasOwn(KEEP, k) && KEEP[k](v)); if (!d.length) throw 0; back = Object.fromEntries(d); const n = Object.values(back.log || {}).reduce((a, r) => a + r.n, 0); $('bakSay').textContent = `這份備份${str(j.date) ? `是 ${j.date.slice(0, 10)} 存的，` : ''}有 ${n} 顆番茄、${(back.notes || []).length} 張便條。現在這裡的 ${S.total} 顆番茄和 ${notes.length} 張便條會被換掉。`; $('bakAsk').hidden = false; $('bakYes').focus(); } catch { $('bakErr').textContent = '這個檔案不是小木屋的備份，或是內容壞了。原本的資料沒有動。'; $('bakErr').hidden = false; }
  };
  $('bakNo').onclick = bakReset;
  $('bakYes').onclick = () => { if (!back) return; const ks = [...Object.keys(KEEP), 'timer'].map(k => 'cabin.' + k), old = ks.map(k => localStorage.getItem(k)), put = vs => ks.forEach((k, i) => vs[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, vs[i])); try { put(ks.map(k => { const v = back[k.slice(6)]; return v === undefined ? null : JSON.stringify(v); })); } catch { put(old); $('bakErr').textContent = '這個瀏覽器存不下，原本的資料沒有動。'; $('bakErr').hidden = false; return; } if (pip) pip.close(); allReload(); };

  /* ===== 把整份資料換成新的（同步和多分頁共用） =====
     同一個瀏覽器開兩個分頁時，一邊存了什麼，另一邊馬上跟著換，才不會拿舊的內容蓋掉新的。 */
  const SYNC = ['log', 'bond', 'mail', 'notes', 'yt', 'mix', 'mix0', 'name', 'look', 'wear', 'kitty', 'cfg', 'nightMin', 'nightMix', 'cur'], clone = v => JSON.parse(JSON.stringify(v)); let applying = false;
  const gather = () => { const { bg, ...c } = cfg; return clone({ log, bond: { p: bond.p, d: bond.d, pet: bond.pet, gifts: bond.gifts }, mail: post, notes, yt: yts.map(({ id, name, url, t }) => ({ id, name, url, t })), mix: mixes, mix0, name: cabin, look, wear, kitty, cfg: c, nightMin, nightMix: $('nightMix').checked, cur: curId }); };
  const fill = (o, v) => { for (const k in o) delete o[k]; Object.assign(o, clone(v)); };
  function apply(d, quiet) { // 換成新的內容；長得不對的項目不收。quiet：別的分頁已經存好了，這裡不用再存
    applying = true; mute = quiet; const ok = k => d[k] !== undefined && KEEP[k](d[k]);
    try {
      const t = d.timer; if (obj(t) && NAME[t.mode] && num(t.left) && num(t.total) && num(t.end)) { const was = T.mode, rang = T.run && remain() <= 1 && t.mode !== was; Object.assign(T, t); if (t.mode !== was && !night) call(t.mode === 'focus' ? act : restAt()); if (rang) { Sound.bell(was === 'focus'); say(was === 'focus' ? '一顆番茄完成！' : '休息夠了，回到位子上。', 8); } }
      if (ok('log')) { fill(log, d.log); const r = log[day()]; stat = { d: day(), n: r?.n || 0, m: r?.m || 0 }; save('stat', stat); save('log', log); trace(); }
      if (ok('bond')) { Object.assign(bond, clone(d.bond)); S.bond = lv(); save('bond', bond); } if (ok('mail')) { Object.assign(post, clone(d.mail)); save('mail', post); mailSpot(); }
      if (ok('notes')) { notes = clone(d.notes); save('notes', notes); } if (ok('cur')) { curId = d.cur; save('cur', curId); } if (ok('yt')) { yts = clone(d.yt); save('yt', yts); drawYt(); } if (ok('mix')) { if (mixOn >= MIX0.length) mixOn = -1; mixes = clone(d.mix); save('mix', mixes); drawMix(); } if (ok('mix0')) { mix0 = clone(d.mix0); save('mix0', mix0); drawMix(); }
      if (ok('name')) { cabin = d.name.slice(0, 12) || '小木屋'; save('name', cabin); drawPlate(); } if (ok('look')) look = d.look; if (ok('wear')) wear = clone(d.wear); setLook();
      if (ok('kitty')) { fill(kitty, d.kitty); setKitty(); $('catName').value = kitty.name || ''; nameCat(); }
      if (ok('cfg')) { const fresh = !T.run && T.left === T.total; Object.assign(cfg, clone(d.cfg)); save('cfg', cfg); if (fresh && T.total !== cfg[T.mode] * 60) setMode(T.mode); }
      if ([15, 30, 45, 60].includes(d.nightMin)) { nightMin = d.nightMin; save('nightMin', nightMin); drawNight(); } if (ok('nightMix')) { $('nightMix').checked = d.nightMix; save('nightMix', d.nightMix); }
      drawNotes(); draw();
    } finally { applying = mute = false; }
  }
  function pull() { // 接過別的分頁存的東西。seen 是這一頁最後讀寫的內容，不一樣就是別人改過
    const d = {}; for (const k of [...SYNC, 'timer']) { let raw = null; try { raw = localStorage.getItem('cabin.' + k); } catch { } if (raw === null || raw === (seen[k] ?? null)) continue; seen[k] = raw; try { d[k] = JSON.parse(raw); } catch { } } if (Object.keys(d).length) apply(d, true);
  }
  const allReload = () => { try { localStorage.setItem('cabin.reload', Date.now()); } catch { } window.location.reload(); }; // 整份換掉時，其他分頁也要重新開
  addEventListener('storage', e => { if (e.key === 'cabin.reload') window.location.reload(); else if (e.newValue !== null) pull(); }); addEventListener('pageshow', e => { if (e.persisted) pull(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });

  /* ===== 帳號與雲端同步（合併規則在 cloud.js） =====
     base：上次同步完的樣子，跟這一頁的記憶體是一對。另一個分頁同步過，就從 storage 事件接過來。 */
  if (Cloud.on) {
    const stored = () => { const b = load('base', null); return b?.uid && obj(b.data) ? b : null; }; let base = stored(), timer = 0, busy = false, last = 0, held = false, stop = '', asked = false;
    const dev = load('dev', 0) || Math.random().toString(36).slice(2, 10); save('dev', dev); let sent = load('sent', []); // sent：送出去但還沒確認有沒有成功的
    const hold = data => { base = { uid: Cloud.user?.uid || base.uid, data }; try { localStorage.setItem('cabin.base', JSON.stringify(base)); } catch { localStorage.removeItem('cabin.base'); } sent = []; localStorage.removeItem('cabin.sent'); }; // 存不下就不要留舊的 base，不然會重複算
    const soon = (ms = 4000) => { clearTimeout(timer); timer = setTimeout(sync, ms); };
    touched = k => { if (!applying && Cloud.user && SYNC.includes(k)) { held = true; soon(); } };
    const WHY = { gone: '雲端的資料已經在別的裝置刪掉了。這台的資料還在，要重新同步就再登入一次。', newer: '雲端的資料是比較新的版本存的，重新整理網頁再試。', big: '資料太大，存不進雲端。清掉一些舊便條再試。' };
    // 同一個瀏覽器的分頁要輪流，不能同時上傳同一筆
    const inTurn = async f => { if (!navigator.locks) return f(); try { return await navigator.locks.request('cabin-sync', { signal: AbortSignal.timeout?.(15000) }, f); } catch (e) { if (e.name === 'TimeoutError' || e.name === 'AbortError') return f(); throw e; } };
    async function sync() {
      clearTimeout(timer); if (busy) { held = true; return false; } if (!Cloud.user || stop) return false; if (base && base.uid !== Cloud.user.uid) { swapAsk(); return false; }
      busy = true; held = false; paint('同步中…');
      try { return await inTurn(async () => {
        pull(); base = stored() || base; if (base && base.uid !== Cloud.user.uid) { swapAsk(); return false; } sent = load('sent', sent); if (!arr(sent)) sent = []; const was = gather(), first = !base;
        const out = await Cloud.sync(base?.data, was, dev, sent, x => { sent = [...sent.slice(-2), x]; save('sent', sent); }), now = gather(), end = Cloud.eq(now, was) ? out : Cloud.merge(was, now, out); // 等待的時候又改了什麼，也要算進去
        if (!Cloud.eq(end, now)) apply(end); hold(out); last = Date.now(); if (!Cloud.eq(end, out)) held = true; if (first) say('同步好了，換一台登入也看得到。', 5); paint(); return true; });
      } catch (e) {
        if (e.message === 'gone') { stop = WHY.gone; base = null; localStorage.removeItem('cabin.base'); await Cloud.logout().catch(() => { }); err(stop); say(stop, 9); stop = ''; } else { held = true; paint(WHY[e.message] || '現在連不上雲端，資料先存在這台，晚點會再試。'); if (!WHY[e.message]) soon(60000); }
        return false;
      } finally { busy = false; if (held && last && Date.now() - last < 2000) soon(); }
    }
    const err = t => { $('acctErr').textContent = t || ''; $('acctErr').hidden = !t; };
    function paint(t) { // 沒指定文字就顯示上次同步的時間
      const u = Cloud.user, d = new Date(last); $('loginBtn').textContent = u ? '帳號' : '登入'; $('acctT').textContent = u ? '帳號' : '登入'; $('acctOut').hidden = !!u; $('acctIn').hidden = !u; if (!u) return;
      $('acctWho').textContent = u.email || u.displayName || '已登入'; $('acctState').textContent = t || (last ? `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} 同步過了。` : '還沒同步。');
    }
    let yes = null; const ask = (t, f) => { yes = f; $('acctAskT').textContent = t; $('acctAsk').hidden = !t; }; $('acctNo').onclick = () => ask(''); $('acctYes').onclick = () => { const f = yes; ask(''); f?.(); };
    const clearHere = () => { applying = true; for (const k of [...Object.keys(KEEP), 'timer', 'draft', 'base', 'sent']) localStorage.removeItem('cabin.' + k); allReload(); };
    const swapAsk = () => { paint('先停在這裡，等你決定。'); ask('這台裝置上是另一個帳號的資料。要換成現在這個帳號的話，這台的資料會清空。', clearHere); if (!$('acct').open && !asked) $('acct').showModal(); asked = true; }; // 只主動跳出來問一次
    const prep = async () => { const b = $('acctGo'); b.disabled = true; try { await Cloud.ready(); b.disabled = false; } catch { err('登入需要的檔案載不到，檢查網路後再開一次。'); } };
    $('loginBtn').hidden = false; $('loginBtn').onclick = () => { menu(false); err(); ask(''); paint(); $('acct').showModal(); prep(); };
    $('acctGo').onclick = () => { err(); if (/\bLine\/|FBAN|FBAV|Instagram|MicroMessenger/.test(navigator.userAgent)) return err('這裡是 App 裡的網頁，Google 不讓人登入。請改用 Safari 或 Chrome 打開小木屋。'); $('acctGo').disabled = true; Cloud.login().catch(e => { if (!/popup-closed|cancelled-popup/.test(e.code)) err({ 'auth/popup-blocked': '登入視窗被瀏覽器擋住了。允許彈出視窗，再按一次。', 'auth/network-request-failed': '連不上 Google，檢查網路後再試。', 'auth/unauthorized-domain': '這個網址還沒加進登入的允許清單，請網站管理者設定。' }[e.code] || '登入沒有成功，再試一次。'); }).finally(() => $('acctGo').disabled = false); };
    $('acctSync').onclick = () => { err(); sync(); };
    $('acctBye').onclick = async () => { err(); if (base && base.uid !== Cloud.user.uid) { ask(''); await Cloud.logout(); return; } while (busy) await new Promise(r => setTimeout(r, 100)); if (!await sync() || held) return err('還有資料沒傳到雲端，連上網路後再登出，才不會弄丟。'); applying = true; await Cloud.logout(); clearHere(); }; // 確定都上傳了才清空
    $('acctDel').onclick = () => { err(); ask('雲端的資料和登入紀錄會永久刪除，救不回來。這台裝置上的資料會留著。', async () => { await erase(); }); };
    async function erase() { stop = 'del'; clearTimeout(timer); while (busy) await new Promise(r => setTimeout(r, 100)); try { await Cloud.wipe(); base = null; localStorage.removeItem('cabin.base'); say('雲端資料刪掉了，這台的還在。', 6); stop = ''; } catch (e) { if (e.code === 'auth/requires-recent-login') ask('資料刪掉了。要連登入紀錄一起刪，Google 需要再確認一次是你。', () => Cloud.again().then(erase, () => err('沒有確認成功，再按一次「刪除雲端資料」。'))); else { stop = ''; err('沒有刪成功，檢查網路後再按一次。'); } } paint(stop && '雲端資料刪掉了，還剩登入紀錄。'); }
    const wiping = Cloud.back?.why === 'wipe'; if (wiping) stop = 'del'; // 回來接著刪除，先別同步
    Cloud.onuser(u => { if (u) save('acct', 1); else localStorage.removeItem('cabin.acct'); paint(u ? '同步中…' : ''); if (u && !stop) sync(); });
    if (Cloud.back) { // 剛從 Google 跳回來
      const open = t => { paint(); if (!$('acct').open) $('acct').showModal(); prep(); err(t); };
      if (Cloud.back.error) open(Cloud.back.error === 'access_denied' ? '登入取消了，想登入再按一次就好。' : '登入沒有完成，再按一次「用 Google 帳號登入」。');
      else Cloud.land().then(same => { if (!wiping) return; if (same) { paint(); $('acct').showModal(); return erase(); } stop = ''; open('剛剛選的不是同一個帳號，所以沒有刪。'); }, () => { stop = ''; open('登入沒有成功，檢查網路後再試一次。'); });
    } else if (base || load('acct', 0)) setTimeout(() => Cloud.ready().then(() => { if (!Cloud.user) say('登入過期了，按上面的「登入」再登入一次。', 7); }, () => { }), 1500); // 登入過的才載入
    addEventListener('online', () => soon(1000)); document.addEventListener('visibilitychange', () => { if (document.hidden ? held : Date.now() - last > 60000) sync(); }); setInterval(() => { if (!document.hidden && Date.now() - last > 290000) sync(); }, 300000);
    addEventListener('storage', e => { // 別的分頁同步過了；內容由上面的 pull 接，這裡只換 base
      if (e.key !== 'cabin.base') return; if (!e.newValue) { if (base) window.location.reload(); return; } const n = stored(); if (!n) return;
      base = n; last = Date.now(); if (Cloud.user) paint(); else Cloud.ready().catch(() => { });
    });
  }

  /* ===== 螢幕不熄 ===== */
  let lock = null, asking = false;
  const awake = async () => { const want = T.run && cfg.awake !== false && document.visibilityState === 'visible'; if (!want) { lock?.release().catch(() => { }); lock = null; return; } if (lock || asking || !navigator.wakeLock) return; asking = true; try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } catch { } asking = false; };
  setInterval(awake, 3000); document.addEventListener('visibilitychange', awake);

  /* ===== 偶爾發生的小事 ===== */
  S.nextEv = 150 + Math.random() * 200;
  // 第一次來的人：前幾分鐘順口提三件事，點過的就不提；專注中、開著視窗、睡前模式時先不說
  const TIPS = [['cat', () => `點一下${kitty.name || '貓咪'}，可以摸摸牠。`], ['shelf', () => '書櫃、茶壺、窗邊的東西，都可以點點看。'], ['mix', () => '想聽雨聲或蟲鳴，按「調配」自己調。']];
  let tips = rookie ? 0 : load('tips', TIPS.length), tipIn = 40; if (rookie) save('tips', 0); $('mixBtn').addEventListener('click', () => used.add('mix'));
  Scene.onFrame(dt => { if (tips >= TIPS.length || night || focusing() || S.p.pose === 'sleep' || S.p.nap || (tipIn -= dt) > 0 || bubT > 0 || document.querySelector('dialog[open]')) return; const [k, t] = TIPS[tips]; save('tips', ++tips); if (k === 'shelf' ? used.size > 2 : used.has(k)) { tipIn = 5; return; } tipIn = 70; say(t(), 7); });
  const EVT = {
    fox: ['窗外有隻狐狸走過去了。', '狐狸回頭看了一眼。', '那條蓬蓬的尾巴，是狐狸。'], deer: ['噓…外面有一隻鹿。', '有隻鹿停在窗邊。', '鹿的耳朵動了一下。'],
    rabbit: ['有隻兔子跳過去了！', '兔子跑得好快。', '那團毛茸茸的是兔子！'], star: ['流星！快許願。', '又一顆流星。', '天上劃過一道光。']
  };
  const see = k => { S.ev = { k, t: 0 }; if (!focusing() && Math.random() < .6) say(vary(EVT[k])); }; // 專注時只有畫面，不跳對話
  const EV = {
    fox: () => see('fox'), deer: () => see('deer'), rabbit: () => see('rabbit'), star: () => see('star'),
    parcel: () => { if (S.doorTo || focusing()) return see('fox'); S.parcel = 1; Sound.fx('knock'); say(vary(['叩叩叩…門口好像有東西。', '有人敲了敲門。', '好像有包裹到了。']), 7); } // 敲門聲會打斷人，專注時不敲
  };
  Scene.onFrame(dt => { if (night || (S.nextEv -= dt) > 0) return; S.nextEv = 240 + Math.random() * 300; const k = Object.keys(EV).filter(k => k !== 'star' || (!S.dayTo && S.weather !== 1 && S.weather !== 3)).filter(k => k !== 'parcel' || !S.parcel); EV[S.forceEv || pick(k)](); S.forceEv = null; });

  // 時間：夜晚／清晨／白天／黃昏／自動（照裝置時鐘，5 到 7 點是清晨、17 到 19 點是黃昏）
  let when = load('when', 'auto'); const WHEN = { night: '夜晚', dawn: '清晨', day: '白天', dusk: '黃昏', auto: '自動' };
  const wxText = a => a[S.weather === 3 ? 4 : S.weather < 2 ? S.weather : S.dayTo ? 2 : 3];
  const drawWeather = () => { $('weather').textContent = '天氣：' + wxText(Scene.theme().wx); };
  $('weather').onclick = () => { S.weather = (S.weather + 1) % (Scene.theme().wx.length > 4 ? 4 : 3); save('weather', S.weather); drawWeather(); say(wxText(Scene.theme().wsay)); };
  // 窄螢幕：上方按鈕收進「選單」，點外面或按 Esc 收起
  // 寬螢幕：整排選項可以收起來，會記住；窄螢幕和小視窗是點開才出現的選單
  let folded = load('fold', false) === true; const roomy = () => (pip || window).innerWidth > 640;
  const menu = open => { const c = $('corner').classList, b = $('menuBtn'); c.toggle('open', open); c.toggle('folded', folded); const on = roomy() ? !folded : open; b.setAttribute('aria-expanded', on); b.textContent = on ? '收起選單' : '選單'; };
  menu(false); $('menuBtn').onclick = () => { if (roomy()) { folded = !folded; save('fold', folded); menu(false); } else menu(!$('corner').classList.contains('open')); };
  matchMedia('(max-width:640px)').addEventListener('change', () => menu(false));
  input(window);
  const nowIs = () => { if (night) return 'night'; if (when !== 'auto') return when; const h = new Date().getHours(); return h < 5 || h >= 19 ? 'night' : h < 7 ? 'dawn' : h < 17 ? 'day' : 'dusk'; };
  const sky = snap => { const k = nowIs(); S.dayTo = k === 'night' ? 0 : 1; S.twTo = k === 'dawn' || k === 'dusk' ? 1 : 0; if (S.twTo) { if (S.twK !== k && S.tw > .5) S.tw = .3; S.twK = k; } if (snap) { S.day = S.dayTo; S.tw = S.twTo; } drawWeather(); };
  const setWhen = (w, snap) => { when = w; save('when', w); $('when').textContent = '時間：' + WHEN[w]; sky(snap); };
  setWhen(WHEN[when] ? when : 'auto', true); setInterval(sky, 60000, false);
  $('when').onclick = () => { wake(); const ks = Object.keys(WHEN); setWhen(ks[(ks.indexOf(when) + 1) % ks.length]); const k = nowIs(); say(when === 'auto' ? `照現在的時間，是${k === 'night' ? '晚上' : WHEN[k]}。` : k === 'dawn' ? '天剛亮，還帶一點粉紅色。' : k === 'dusk' ? '夕陽照進來了，整間屋子都是橘色的。' : k === 'day' ? '太陽升高了，早安。' : Scene.theme().out ? '天黑了，晚安。' : '天黑了，把火生旺一點。'); };

  S.weather = load('weather', 0); S.lamp = load('lamp', true); S.string = load('string', load('tree', true)); // 以前樹和燈串共用 tree 這個開關
  if (T.run && remain() <= 0) { const m = T.mode; if (m === 'focus') { record(Math.round(T.total / 60), new Date(T.end)); T.round++; setTimeout(reward); } setMode(m !== 'focus' ? 'focus' : T.round % cfg.every ? 'short' : 'long'); } // 關著網頁時響的，記在響的那一天
  if (T.run && T.mode === 'focus') { home = act; const p = S.p; p.pose = act; if (act === 'read') p.x = 312; }
  if (T.run && T.mode === 'long') { home = 'sleep'; Object.assign(S.p, { pose: 'sleep', pj: true, x: 492, y: 216 }); idle = 1e9; } // 長休息中重新整理，人還在床上
  drawMusic(); drawNotes(); draw(); const beat = () => { if (T.run && remain() <= 0) pull(); if (T.run && remain() <= 0) finish(false); else draw(); }; // 先看別的分頁是不是已經記了這一顆
  setInterval(beat, 250);
  // 分頁切到背景時，瀏覽器會把計時器放慢到一分鐘一次；用 Worker 叫醒，鈴聲和通知才會準
  let ticker = null; document.addEventListener('visibilitychange', () => { if (!document.hidden) { ticker?.terminate(); ticker = null; return; } if (ticker) return; try { const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 1000)'])); ticker = new Worker(u); URL.revokeObjectURL(u); ticker.onmessage = () => { if (T.run) beat(); }; } catch { } });

  /* ===== 置頂小視窗（電腦版 Chrome / Edge 的 Document Picture-in-Picture） =====
     把整個場景搬過去，原網頁留下番茄鐘、音樂和便條；關掉就搬回來。YouTube 播放器不搬，搬了會重新載入。 */
  const PIP = window.documentPictureInPicture, away = $('away'), moved = ['door', 'wear', 'rec', 'gift', 'mail', 'night', 'week', 'bak'];
  if (PIP && matchMedia('(pointer: fine)').matches) {
    $('pipBtn').hidden = false; let since = 0;
    const home2 = () => { // 搬回原網頁
      if (!pip) return; const all = [stage, ...moved.map($)]; for (const d of all.slice(1)) if (d.open) d.close();
      const app = document.getElementById('app'); app.prepend(stage); app.after(...all.slice(1)); pip = null; away.hidden = true; $('pipBtn').textContent = '小視窗'; $('dockBtn').hidden = false; $('loginBtn').hidden = !Cloud.on; menu(false); Scene.view(window); fit();
    };
    const bar = d => { // 小視窗底下那一條
      const el = d.createElement('div'), mk = (id, label, fn) => { const b = d.createElement('button'); b.id = id; if (label) b.setAttribute('aria-label', label); b.onclick = fn; el.append(b); return b; }; el.id = 'pipBar';
      const o = d.createElement('output'); el.append(o); const go = mk('pipGo', '', () => $('go').click()), pl = mk('pipPlay', '', () => { $('play').click(); paint(); }); mk('pipNext', '下一首', () => $('next').click()).textContent = '▶▶'; go.className = 'main';
      const paint = () => { o.textContent = `${NAME[T.mode]} ${fmt(remain())}`; go.textContent = $('go').textContent; const on = Tube.cur ? Tube.playing : Sound.playing; pl.textContent = on ? '停音樂' : '放音樂'; d.title = document.title; }; paint(); return [el, paint];
    };
    let paint = null;
    const openPip = async () => {
      if (pip) { pip.close(); return; } let w; try { w = await PIP.requestWindow({ width: 300, height: 346 }); } catch { say('小視窗打不開，再按一次試試。'); return; }
      const d = w.document, app = d.createElement('main'), ds = moved.map($); d.documentElement.lang = 'zh-Hant'; app.id = 'app'; app.className = 'closed pip';
      const css = [...document.querySelectorAll('link[rel=stylesheet]')].map(l => new Promise(ok => { const c = d.createElement('link'); c.rel = 'stylesheet'; c.href = l.href; c.onload = c.onerror = ok; d.head.append(c); }));
      const [el, p] = bar(d); for (const x of ds) if (x.open) x.close(); app.append(stage, el); d.body.append(app, ...ds); pip = w; menu(false); paint = p; away.hidden = false; $('pipBtn').textContent = '收回小視窗'; $('dockBtn').hidden = $('loginBtn').hidden = true;
      w.addEventListener('pagehide', home2, { once: true }); w.addEventListener('resize', fit); input(w); Scene.view(w); fit(); await Promise.all(css); if (pip === w) fit();
    };
    $('pipBtn').onclick = openPip; $('awayBtn').onclick = () => pip && pip.close();
    Scene.onFrame(dt => { if (pip && (since += dt) > .25) { since = 0; beat(); paint(); } }); // 分頁在背景時計時器會變慢，改由小視窗帶著走
  }

  /* ===== 主題：照今天的日期換；網址帶 ?theme= 時改成手動預覽 ===== */
  // 跨年：12/31 晚上六點起窗外有煙火，元旦整天多了年份。網址帶 ?fireworks 可以先看
  const party = (d = new Date()) => demo ? d.getFullYear() + (d.getMonth() > 5) : d.getMonth() === 0 && d.getDate() === 1 ? d.getFullYear() : d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 18 ? 1 : 0;
  const cheer = () => { const was = S.party; S.party = party(); if (S.party !== was && S.party && !night) say(hi(), 8); newYear(); };
  const WINTER_HI = '外面好冷，先烤一下火。'; let themeKey = '';
  const hi = () => { if (S.party) return S.party > 1 ? `${S.party} 新年快樂！` : '外面在放煙火，一起跨年吧。'; const t = Scene.theme(); return (S.dayTo ? t.helloDay : t.helloNight) || t.hello || WINTER_HI; }; // 有些主題的招呼語分白天和晚上
  const WARM = { fire: ['爐火', '爐火的聲音'], waves: ['海浪', '外面的海浪聲'], cicada: ['蟬鳴', '外面的蟬鳴'] };
  const label = (id, t) => $('spot-' + id).firstElementChild.textContent = t;
  const applyTheme = k => { Scene.setTheme(themeKey = k); const t = Scene.theme(); if (S.weather === 3 && !(t.wx.length > 4)) { S.weather = 0; save('weather', 0); } label('tree', (t.slotName || '聖誕樹').split('：')[0] + '：看看'); stringSpot(); label('fire', t.fireName ? '壁爐：' + t.fireName : '壁爐：添柴'); label('pot', t.tea?.[0] || '茶壺：倒熱可可'); Sound.warm = t.warm || 'fire'; MIXN.fire = WARM[Sound.warm][0]; for (const k of ['v-fire', 'm-fire']) $(k).labels[0].textContent = MIXN.fire; label('rug', t.fire ? '地毯：烤火' : '地毯：吹風'); document.querySelector('label[for=v-wind]').textContent = t.out && t.fx !== 'snow' ? '風聲' : '風雪'; $('scene').setAttribute('aria-label', `小木屋裡，一個人和一隻貓。目前佈置：${t.name}`); drawWeather(); };
  const q = new URLSearchParams(location.search).get('theme');
  if (q !== null) {
    const e = $('themeSel'), go = () => { applyTheme(e.value); history.replaceState(null, '', '?theme=' + e.value); say(hi()); };
    e.append(new Option('冬天', ''), ...Scene.themes().map(([k, n]) => new Option(n, k))); e.value = q; if (e.selectedIndex < 0) e.selectedIndex = 0; $('themeBar').hidden = false; e.onchange = go;
    for (const [id, d] of [['themePrev', -1], ['themeNext', 1]]) $(id).onclick = () => { e.selectedIndex = (e.selectedIndex + d + e.length) % e.length; go(); };
    applyTheme(e.value);
  } else {
    applyTheme(themeOn());
    setInterval(() => { const k = themeOn(); if (k !== themeKey) { applyTheme(k); say(hi()); } }, 60000); // 開著過午夜也會換
  }
  S.party = party(); setInterval(cheer, 1000); // 每秒看一次，零點就會換
  Scene.start(); say(hi(), 8);
  /* 公告：每次打開都在左上角貼一張便條，按「收起」後同一則就不再出現（使用者選的樣式）。第一次來的人不貼，專注中也先不貼；「紀錄」裡可以重看 */
  const news = $('news'), newsAt = () => { if (news.hidden) return; const box = document.querySelector('#corner')?.getBoundingClientRect(), bar = $('themeBar'), low = !bar.hidden ? bar.getBoundingClientRect().bottom : 0; news.style.top = Math.max(16, box && box.left < 340 || innerWidth < 641 ? box ? $('menuBtn').offsetParent ? $('menuBtn').getBoundingClientRect().bottom + scrollY + 14 : box.bottom + scrollY + 14 : 16 : 16, low ? low + scrollY + 14 : 0) + 'px'; };
  const showNews = () => { const N = Story.NEWS; $('newsL').replaceChildren(...[N.first, ...N.items].map(t => { const li = document.createElement('li'), s = document.createElement('span'); s.textContent = t; li.append(s); return li; })); $('newsD').textContent = N.date; news.hidden = false; newsAt(); };
  $('newsOff').onclick = () => { news.hidden = true; save('news', Story.NEWS.id); }; $('newsBtn').onclick = () => { $('rec').close(); showNews(); $('newsOff').focus(); }; addEventListener('resize', newsAt);
  if (rookie) save('news', Story.NEWS.id); else if (load('news', '') !== Story.NEWS.id && !focusing()) showNews();
  /* 環境音自動播放：第一次來的人預設開，之後照上次按的。瀏覽器規定要先碰過網頁才能出聲，所以不行的話等第一次點擊 */
  if (load('amb', false)) {
    const on = () => { if (!Sound.ambience) { Sound.ambience = true; drawMusic(); } else Sound.init(); setTimeout(() => Sound.ready && off(), 200); };
    const tap = e => e.target.closest?.('#amb') ? off() : on(), EVS = ['click', 'touchend', 'keydown'], off = () => EVS.forEach(k => document.removeEventListener(k, tap, true));
    EVS.forEach(k => document.addEventListener(k, tap, true));
    let probe; try { probe = new (window.AudioContext || window.webkitAudioContext)(); } catch { }
    setTimeout(() => { const ok = probe?.state === 'running'; probe?.close(); if (Sound.ambience) return; if (ok) on(); else if (rookie) say(`${hi()}\n點一下畫面，就能聽到${WARM[Sound.warm][1]}。`, 10); }, 400);
  }
}
