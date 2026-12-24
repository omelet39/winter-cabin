{
  const $ = id => document.getElementById(id), S = Scene.S;
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('cabin.' + k)); return v ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem('cabin.' + k, JSON.stringify(v)); } catch { } };
  const day = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ===== 角色與物品 ===== */
  let bubT = 0, idle = 0, act = load('act', 'work');
  const say = (t, sec = 4.5) => { $('bubble').textContent = t; $('bubble').hidden = false; bubT = sec; };
  const seat = {
    work: () => Scene.go(44, 205, () => S.p.pose = 'work'),
    read: () => Scene.go(312, 238, () => { S.p.pose = 'read'; S.p.swap = 0; Sound.fx('page'); }),
    rest: () => Scene.go(380, 261, () => S.p.pose = 'warm')
  };
  let home = 'rest';
  const settle = h => { home = h; idle = 0; seat[h](); };
  const visit = (x, y, pose, fn, stay = 5) => Scene.go(x, y, () => { S.p.pose = pose; idle = stay; fn(); });
  const POEMS = ['柴門聞犬吠，風雪夜歸人。\n劉長卿《逢雪宿芙蓉山主人》', '晚來天欲雪，能飲一杯無？\n白居易《問劉十九》', '夜深知雪重，時聞折竹聲。\n白居易《夜雪》', '寒夜客來茶當酒，竹爐湯沸火初紅。\n杜耒《寒夜》', '溪柴火軟蠻氈暖，我與狸奴不出門。\n陸游《十一月四日風雨大作》', '忽如一夜春風來，千樹萬樹梨花開。\n岑參《白雪歌送武判官歸京》', '孤舟蓑笠翁，獨釣寒江雪。\n柳宗元《江雪》', '梅須遜雪三分白，雪卻輸梅一段香。\n盧梅坡《雪梅》'];
  let cabin = load('name', '') || '冬夜小木屋';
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
      say(!S.doorTo ? '門關好了，暖和多了。' : (S.dayTo ? ['外面一片白茫茫。', '風雪灌進來了，快關上！', '陽光好亮，雪都在發光。'] : ['雪落在門口，好安靜。', '風雪灌進來了，快關上！', '哇，極光就在門外！'])[S.weather]);
    }, 7)], // id, 名稱, 熱區 x y w h, 動作
    ['bed', '床：小睡', 506, 124, 68, 110, () => Scene.go(492, 216, () => { S.p.pose = 'sleep'; idle = 1e9; say('躺一下就好…'); })],
    ['lamp', '檯燈：開關', 12, 134, 20, 26, () => visit(26, 204, 'reach', () => { S.lamp = !S.lamp; save('lamp', S.lamp); Sound.fx('click'); say(S.lamp ? '亮一點比較好讀。' : '只留爐火的光。'); })],
    ['desk', '書桌：工作', 33, 138, 58, 64, () => { setAct('work'); say(T.run ? '繼續工作。' : '坐好了，按「開始」就專心。'); }],
    ['shelf', '書櫃：抽一本書', 262, 60, 38, 130, () => visit(284, 204, 'reach', () => { Sound.fx('page'); say(pick(POEMS), 9); }, 9)],
    ['fire', '壁爐：添柴', 330, 122, 50, 68, () => visit(355, 204, 'reach', () => { S.fire = 1; S.glow = 1.18; Sound.fx('log'); say('添了柴，火又旺起來了。'); })],
    ['chair', '扶手椅：讀書', 254, 186, 54, 70, () => { setAct('read'); say(T.run ? '翻到剛剛那一頁。' : '書翻開了，按「開始」就專心。'); }],
    ['pot', '茶壺：倒熱可可', 324, 218, 30, 38, () => { const sip = () => { Sound.fx('pour'); say(pick(['熱可可，加兩顆棉花糖。', '好燙，慢慢喝。', '手也暖起來了。'])); }; if (S.p.pose === 'read') { S.p.sip = 6; sip(); } else visit(376, 250, 'drink', () => { S.p.dir = -1; sip(); }, 7); }],
    ['rug', '地毯：烤火', 360, 226, 40, 38, () => { setAct('rest'); say('把手伸近一點，好暖。'); }],
    ['cattree', '貓跳台：叫貓來玩', 138, 132, 52, 84, () => { const top = Math.random() < .5; Scene.catGo(top ? 'top' : [128, 216], Scene.catPose(top ? 'sit' : 'play', 12, top ? -1 : 1)); visit(100, 218, 'stand', () => { S.p.dir = 1; say(top ? '喵喵，跳上去！' : '看，紅色的球球！', 4); }, 8); }],
    ['cat', '貓：摸摸', 296, 212, 34, 28, () => { const [x, y, at] = Scene.catHold(20), up = at !== 'floor', left = !up && x > 200; visit(up ? 100 : x + (left ? -31 : 31), up ? 218 : Math.max(206, Math.min(272, y - 2)), 'stand', () => { S.p.dir = up || left ? 1 : -1; S.cat.dir = -S.p.dir; S.cat.awake = 6; Sound.fx('cat'); say(pick(up ? ['牠在上面當國王。', '伸手才摸得到，呼嚕呼嚕…'] : ['呼嚕呼嚕…', '牠把頭靠過來蹭了蹭。', '貓說：喵。']), 4); }); }],
    ['gram', '唱機：播放音樂', 436, 106, 50, 84, () => visit(460, 204, 'reach', () => { if (Tube.cur) { const was = Tube.playing; toggleMusic(); say(was ? '唱針抬起來了。' : '繼續放。'); return; } const y = ytOn; toggleMusic(); say(y && !Sound.playing ? '唱針抬起來了。YT Music 要到它的分頁暫停。' : Sound.playing ? `正在放〈${Sound.cur.name}〉` : '唱針抬起來了。'); })],
    ['board', '備忘板：寫便條', 436, 58, 52, 44, () => { openDock(); $('draft').focus({ preventScroll: innerWidth > 899 }); visit(462, 204, 'reach', () => { const n = notes.filter(x => !x.done).length; say(n ? `板子上還有 ${n} 張便條。` : '板子是空的，真清爽。'); }); }],
    ['tree', '聖誕樹：燈飾', 196, 66, 64, 146, () => visit(192, 226, 'stand', () => { S.p.dir = 1; S.tree = !S.tree; save('tree', S.tree); Sound.fx('click'); say(S.tree ? S.dayTo ? '白天點燈也很漂亮。' : '燈亮了，冬夜快樂。' : '先讓樹休息一下。'); })]
  ];
  for (const [id, name, x, y, w, h, fn] of items) { const b = document.createElement('button'), s = document.createElement('span'); b.id = 'spot-' + id; s.textContent = name; b.append(s); b.style.cssText = `left:${(x + Scene.PAD) / Scene.CW * 100}%;top:${(y + Scene.TOP) / Scene.H * 100}%;width:${w / Scene.CW * 100}%;height:${h / Scene.H * 100}%`; if (id === 'tree') s.style.bottom = '80%'; b.onclick = e => { e.stopPropagation(); if (!drag.moved) { pan = 0; b.classList.add('hit'); fn(); } }; b.onpointerleave = b.onblur = () => b.classList.remove('hit'); $('spots').append(b); }

  /* ===== 鏡頭 ===== */
  let sc = 1, cam = null, pan = 0, drag = { on: false, moved: false };
  const stage = $('stage'), world = $('world');
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; sc = Math.max(w / Scene.CW, h / Scene.H); world.style.width = Scene.CW * sc + 'px'; world.style.height = Scene.H * sc + 'px'; cam = null; drawPlate(); };
  const ro = new ResizeObserver(fit); ro.observe(stage);
  stage.addEventListener('pointerdown', e => { drag = { on: true, moved: false, x: e.clientX, p: pan }; });
  addEventListener('pointermove', e => { if (!drag.on) return; const d = e.clientX - drag.x; if (Math.abs(d) > 8) drag.moved = true; if (drag.moved) { pan = drag.p - d / sc; } });
  addEventListener('pointerup', () => { drag.on = false; }); addEventListener('pointercancel', () => { drag.on = false; });
  world.addEventListener('click', e => { if (drag.moved) return; const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / sc - Scene.PAD, y = (e.clientY - r.top) / sc - Scene.TOP; if (y > 168) { pan = 0; Scene.go(Math.max(-160, Math.min(Scene.XR - 25, x)), Scene.LANE, () => idle = 40); } });
  const keys = {};
  const typing = e => /INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName) || e.target.isContentEditable || $('set').open || $('yt').open || $('door').open;
  addEventListener('keydown', e => { if (typing(e)) return; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { keys[e.key] = 1; e.preventDefault(); } if (e.key === ' ') { e.preventDefault(); $('go').click(); } });
  addEventListener('keyup', e => { delete keys[e.key]; }); addEventListener('blur', () => { delete keys.ArrowLeft; delete keys.ArrowRight; });
  const catSpot = $('spot-cat').style;
  Scene.onFrame(dt => {
    catSpot.left = (S.cat.x - 17 + Scene.PAD) / Scene.CW * 100 + '%'; catSpot.top = (S.cat.y - 26 + Scene.TOP) / Scene.H * 100 + '%'; // 熱區跟著貓走
    if (keys.ArrowLeft || keys.ArrowRight) { const d = keys.ArrowLeft ? -1 : 1, x = Math.max(-160, Math.min(Scene.XR - 25, S.p.x + d * 10)); pan = 0; Scene.go(x, Scene.LANE, () => idle = 40); }
    if (S.glow > 1) S.glow = Math.max(1, S.glow - dt * .05);
    if (['stand', 'reach', 'drink'].includes(S.p.pose)) { idle -= dt; if (idle <= 0) seat[home](); }
    if (bubT > 0 && (bubT -= dt) <= 0) $('bubble').hidden = true;
    // 鏡頭用畫布座標（含左右延伸）。寬螢幕整個房間置中；窄螢幕跟著角色走
    const [px, py] = Scene.anchor(), P = Scene.PAD, ay = py + Scene.TOP, ax = px + P, vw = stage.clientWidth / sc, vh = stage.clientHeight / sc;
    const my = Math.max(0, Scene.H - vh), wide = vw >= 480;
    // 夠寬時房間置中，但角色走到邊邊時一定要跟過去
    const mid = Math.max(ax + 60 - vw, Math.min(ax - 60, (Scene.CW - vw) / 2));
    const base = Math.max(0, Math.min(Scene.CW - vw, wide ? mid : ax - vw / 2));
    const tx = Math.max(0, Math.min(Scene.CW - vw, base + pan)); if (!drag.on) pan = tx - base;
    cam = cam === null ? tx : cam + (tx - cam) * (drag.on ? 1 : Math.min(1, dt * 5)); const cy = my * .5;
    world.style.transform = `translate3d(${-Math.round(cam * sc)}px,${-Math.round(cy * sc)}px,0)`;
    const bub = $('bubble'); if (!bub.hidden) { const byDoor = S.p.pose === 'stand' && px < -30, half = bub.offsetWidth / 2 / sc + 4, warm = S.p.pose === 'warm' && ax - 26 - half * 2 >= cam; bub.style.left = Math.max(cam + half, Math.min(cam + vw - half, warm ? ax - 26 - half : byDoor ? ax + 20 + half : ax)) * sc + 'px'; bub.style.top = Math.max(cy + bub.offsetHeight / sc + 6, warm ? ay + 30 : byDoor ? ay + 44 : ay) * sc + 'px'; }
  });

  /* ===== 番茄鐘 ===== */
  const cfg = Object.assign({ focus: 25, short: 5, long: 15, every: 4, auto: true }, load('cfg', {}));
  const T = Object.assign({ mode: 'focus', left: cfg.focus * 60, total: cfg.focus * 60, end: 0, run: false, round: 0 }, load('timer', {}));
  let stat = load('stat', {}); const today = () => { if (stat.d !== day()) stat = { d: day(), n: 0, m: 0 }; return stat; };
  const keep = () => save('timer', T), NAME = { focus: '專注', short: '短休息', long: '長休息' };
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const remain = () => T.run ? (T.end - Date.now()) / 1000 : T.left;
  function setMode(m, run = false) { T.mode = m; T.total = T.left = cfg[m] * 60; T.run = run; if (run) T.end = Date.now() + T.left * 1000; keep(); draw(); }
  function setAct(a) { // 選活動：人物就位；休息會切到休息時段
    if (a !== 'rest') { act = a; save('act', a); if (T.mode !== 'focus') setMode('focus'); } else if (T.mode === 'focus') { if (!T.run) setMode('short'); }
    settle(a); draw();
  }
  function finish(skipped) {
    const was = T.mode, run = cfg.auto && !(skipped && !T.run);
    if (was === 'focus') { if (!skipped) { const s = today(); s.n++; s.m += Math.round(T.total / 60); save('stat', s); T.round++; S.logs = s.n; } setMode(!skipped && T.round % cfg.every === 0 ? 'long' : 'short', run); settle('rest'); if (!skipped) { Sound.bell(true); say('一顆番茄完成！來烤火吧。', 8); } }
    else { setMode('focus', run); settle(act); if (!skipped) { Sound.bell(false); say('休息夠了，回到位子上。', 8); } }
  }
  function draw() {
    const r = remain(), t = fmt(r), s = today(), cur = notes.find(n => n.id === curId && !n.done);
    $('time').textContent = t; $('fill').style.width = (100 - Math.max(0, r) / T.total * 100) + '%'; $('go').textContent = T.run ? '暫停' : r < T.total ? '繼續' : '開始';
    $('phase').textContent = `${NAME[T.mode]}，今天完成 ${s.n} 顆`; $('now').textContent = cur ? cur.text : s.m ? `累計專注 ${s.m} 分鐘` : '還沒選要做的便條'; $('now').title = $('now').textContent;
    $('today').textContent = `再 ${cfg.every - T.round % cfg.every} 顆番茄就能長休息`;
    const a = T.mode === 'focus' ? act : 'rest'; document.querySelectorAll('[data-act]').forEach(b => b.setAttribute('aria-pressed', b.dataset.act === a));
    $('mini').textContent = `${NAME[T.mode]} ${t}　${T.run ? '暫停' : '開始'}`; document.title = T.run ? `${t} ${NAME[T.mode]}｜${cabin}` : cabin; S.logs = s.n;
  }
  document.querySelectorAll('[data-act]').forEach(b => b.onclick = () => setAct(b.dataset.act));
  $('go').onclick = $('mini').onclick = () => { if (T.run) { T.left = Math.max(1, remain()); T.run = false; } else { Sound.init(); T.end = Date.now() + T.left * 1000; T.run = true; settle(T.mode === 'focus' ? act : 'rest'); say(T.mode === 'focus' ? `專心 ${Math.ceil(T.left / 60)} 分鐘，開始。` : '放鬆一下，火正旺。'); } keep(); draw(); };
  $('reset').onclick = () => setMode(T.mode); $('skip').onclick = () => finish(true);
  $('setBtn').onclick = () => { for (const k of ['focus', 'short', 'long', 'every']) $('s-' + k).value = cfg[k]; $('s-auto').checked = cfg.auto; $('set').showModal(); };
  $('set').addEventListener('close', () => { for (const k of ['focus', 'short', 'long', 'every']) { const e = $('s-' + k), v = Math.round(+e.value); if (v) cfg[k] = Math.max(+e.min, Math.min(+e.max, v)); } cfg.auto = $('s-auto').checked; save('cfg', cfg); if (!T.run && T.left === T.total) setMode(T.mode); draw(); });
  $('set').addEventListener('click', e => { if (e.target === $('set')) $('set').close(); });

  /* ===== 音樂 ===== */
  Object.assign(Sound.vol, load('vol', {})); Sound.repeat = load('rep', true); Sound.idx = Math.min(load('track', 0), Sound.builtin - 1);
  let ytOn = false; // 使用者剛從捷徑開了 YT Music；只影響唱機動畫，無法得知那邊的播放狀態
  const toggleMusic = () => { if (Tube.cur) Tube.toggle(); else if (ytOn && !Sound.playing) { ytOn = false; drawMusic(); } else if (Sound.playing) Sound.pause(); else Sound.play(); };
  function drawMusic(err) {
    if (Sound.playing) { ytOn = false; if (Tube.cur) return Tube.close(); } if (!ytOn && !Tube.cur) document.querySelector('#ytBar [aria-current]')?.removeAttribute('aria-current'); S.music = Sound.playing || ytOn || Tube.playing; const tv = Tube.cur; $('play').textContent = Sound.playing || Tube.playing ? '暫停' : '播放'; const sel = $('track'); sel.replaceChildren(...Sound.list().map((t, i) => new Option(t.note ? `${t.name}（${t.note}）` : t.name, i))); if (tv) { const o = new Option('YouTube：' + (Tube.title || tv.name), 'yt'); sel.prepend(o); sel.value = 'yt'; $('tvName').textContent = Tube.title || tv.name; $('tvPlay').textContent = Tube.playing ? '暫停' : '播放'; } else sel.value = Sound.idx; $('del').hidden = !!tv || Sound.idx < Sound.builtin;
    $('rep').setAttribute('aria-pressed', tv ? Tube.repeat : Sound.repeat); $('amb').setAttribute('aria-pressed', Sound.ambience); $('amb').textContent = '環境音：' + (Sound.ambience ? '開' : '關'); save('track', Sound.idx); if (err === 'error') say('這個檔案放不出來，換一首試試。');
  }
  Sound.onchange(drawMusic);
  $('play').onclick = () => Tube.cur ? Tube.toggle() : Sound.playing ? Sound.pause() : Sound.play(); $('prev').onclick = () => Tube.cur ? Tube.prev() : Sound.play(Sound.idx - 1); $('next').onclick = () => Tube.cur ? Tube.next() : Sound.play(Sound.idx + 1); $('track').onchange = e => { if (e.target.value !== 'yt') Sound.play(+e.target.value); };
  $('rep').onclick = () => { if (Tube.cur) { Tube.repeat = !Tube.repeat; drawMusic(); return; } Sound.repeat = !Sound.repeat; save('rep', Sound.repeat); drawMusic(); }; $('amb').onclick = () => { Sound.ambience = !Sound.ambience; drawMusic(); };
  for (const k of ['music', 'fire', 'wind']) { const e = $('v-' + k); e.value = Sound.vol[k] * 100; e.oninput = () => { Sound.vol[k] = e.value / 100; if (k !== 'music' && !Sound.ambience) { Sound.ambience = true; drawMusic(); } Sound.applyVol(); if (k === 'music') Tube.volume(Sound.vol.music); save('vol', Sound.vol); }; }
  // 自己的音檔存在這個瀏覽器的 IndexedDB
  let idb = null; const store = m => idb && idb.transaction('songs', m).objectStore('songs');
  const addSong = (name, blob, key) => { const o = { name, url: URL.createObjectURL(blob), key }; Sound.own.push(o); return o; };
  try { const q = indexedDB.open('cabin', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs', { autoIncrement: true }); q.onsuccess = () => { idb = q.result; const c = store('readonly').openCursor(); c.onsuccess = () => { const r = c.result; if (r) { addSong(r.value.name, r.value.blob, r.key); r.continue(); } else drawMusic(); }; }; } catch { }
  $('file').onchange = e => { const fs = [...e.target.files], at = Sound.list().length; for (const f of fs) { const name = f.name.replace(/\.[^.]+$/, ''), o = addSong(name, f); try { const q = store('readwrite')?.add({ name, blob: f }); if (q) q.onsuccess = () => o.key = q.result; } catch { } } e.target.value = ''; if (fs.length) Sound.play(at); };
  $('del').onclick = () => { const i = Sound.idx, o = Sound.own[i - Sound.builtin]; if (o?.key !== undefined) try { store('readwrite').delete(o.key); } catch { } Sound.removeOwn(i); };

  /* ===== YT Music 捷徑 ===== */
  let yts = load('yt', []), ytGone = load('ytGone', []), ytCol = null;
  const ytUrl = v => { try { const u = new URL(/^https?:/i.test(v.trim()) ? v.trim() : 'https://' + v.trim()); u.protocol = 'https:'; return /^(music\.|www\.|m\.)?youtube\.com$|^youtu\.be$/.test(u.hostname) ? u.href : null; } catch { return null; } };
  const ytOpened = () => { if (Sound.playing) Sound.pause(); ytOn = true; Sound.ambience = true; drawMusic(); $('yt').close(); say('YT Music 在新分頁開好了。\n這裡幫你留著爐火聲。', 6); };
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
  const ytHold = () => { save('yt', yts); save('ytGone', ytGone); };
  let ytCur = null;
  function drawYt() {
    $('ytBar').replaceChildren(...yts.filter(y => ytUrl(y.url)).sort((a, b) => a.t - b.t).map(y => { const a = document.createElement('a'), s = document.createElement('span'); a.className = 'btn'; a.href = ytUrl(y.url); a.target = '_blank'; a.rel = 'noopener'; a.title = '在 YT Music 播放：' + y.name; s.textContent = y.name; a.append(s); if ((ytOn || Tube.cur) && ytCur === y.id) a.setAttribute('aria-current', 'true'); a.onclick = e => ytPick(y, e); return a; }));
    $('ytList').replaceChildren(...yts.filter(y => ytUrl(y.url)).sort((a, b) => a.t - b.t).map(y => { const li = document.createElement('li'), a = document.createElement('a'), d = document.createElement('button'); a.className = 'btn'; a.href = ytUrl(y.url); a.target = '_blank'; a.rel = 'noopener'; a.textContent = y.name; a.onclick = e => ytPick(y, e); d.type = 'button'; d.textContent = '刪除'; d.setAttribute('aria-label', '刪除捷徑：' + y.name); d.onclick = () => { yts = yts.filter(x => x.id !== y.id); ytGone.push(y.id); ytHold(); drawYt(); ytFlush(); }; li.append(a, d); return li; }));
  }
  let ytBusy = false; async function ytFlush() {
    if (!ytCol || ytBusy) return; ytBusy = true;
    try { for (let id; id = ytGone[0];) { await ytCol.doc(id).delete(); ytGone.shift(); ytHold(); } for (let y; y = yts.find(x => x.fresh);) { await ytCol.doc(y.id).set({ name: y.name, url: y.url, t: y.t }); delete y.fresh; ytHold(); } } catch { setTimeout(ytFlush, 30000); }
    ytBusy = false;
  }
  $('ytBar').addEventListener('wheel', e => { const b = $('ytBar'); if (b.scrollWidth > b.clientWidth && e.deltaY) { b.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  drawYt(); $('ytBtn').onclick = () => { drawYt(); $('yt').showModal(); }; $('ytClose').onclick = () => $('yt').close(); $('yt').addEventListener('click', e => { if (e.target === $('yt')) $('yt').close(); });
  $('ytQ').oninput = () => { const q = $('ytQ').value.trim(); $('ytGo').href = 'https://music.youtube.com/' + (q ? 'search?q=' + encodeURIComponent(q) : ''); $('ytGo').textContent = q ? '搜尋' : '開啟'; };
  $('ytGo').onclick = () => { if (!Tube.on) setTimeout(ytOpened); }; $('ytFind').onsubmit = e => { e.preventDefault(); $('ytGo').click(); };
  $('ytAdd').onsubmit = e => { e.preventDefault(); const url = ytUrl($('ytUrl').value); $('ytErr').hidden = !!url; if (!url) return; const t = Date.now(); yts.push({ id: 'y' + t.toString(36) + Math.random().toString(36).slice(2, 6), name: $('ytName').value.trim() || '我的歌單', url, t, fresh: true }); $('ytAdd').reset(); ytHold(); drawYt(); ytFlush(); };

  /* ===== 備忘錄：先存本機，登入時同步到自己的私人資料 ===== */
  let notes = load('notes', []), dirty = load('dirty', {}), curId = load('cur', null), trash = null, col = null, busy = false;
  const hold = () => { save('notes', notes); save('dirty', dirty); };
  const touch = (n, del) => { dirty[n.id] = del ? 'del' : 'set'; hold(); drawNotes(); flush(); };
  async function flush() {
    if (!col || busy) return; busy = true;
    try { for (let id; id = Object.keys(dirty)[0];) { const n = notes.find(x => x.id === id), sent = JSON.stringify(n); if (n) await col.doc(id).set(JSON.parse(sent)); else await col.doc(id).delete(); if (JSON.stringify(notes.find(x => x.id === id)) === sent) delete dirty[id]; hold(); } } catch { setTimeout(flush, 30000); }
    busy = false;
  }
  function drawNotes() {
    S.papers = notes.filter(n => !n.done).length; const ul = $('list'); if (ul.contains(document.activeElement) && document.activeElement.isContentEditable) return;
    const L = [...notes].sort((a, b) => a.done - b.done || b.t - a.t);
    ul.replaceChildren(...L.map(n => {
      const li = document.createElement('li'); li.className = (n.done ? 'done ' : '') + (n.id === curId && !n.done ? 'cur' : '');
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = n.done; c.setAttribute('aria-label', '完成：' + n.text); c.onchange = () => { n.done = c.checked; touch(n); draw(); if (n.done) say('又撕下一張便條！'); };
      const t = document.createElement('div'); t.className = 'txt'; t.textContent = n.text; t.contentEditable = 'true'; t.setAttribute('role', 'textbox'); t.setAttribute('aria-label', '編輯便條'); t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); t.blur(); } if (e.key === 'Escape') { t.textContent = n.text; t.blur(); } }; t.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
      t.onblur = () => { const v = t.innerText.trim(); if (v && v !== n.text) { const live = notes.find(x => x.id === n.id); if (live) { live.text = v; touch(live); draw(); } } else setTimeout(drawNotes); };
      li.append(c, t);
      if (!n.done) { const p = document.createElement('button'); p.className = 'pick1'; p.textContent = n.id === curId ? '進行中' : '做這件'; p.onclick = () => { curId = n.id === curId ? null : n.id; save('cur', curId); drawNotes(); draw(); }; li.append(p); }
      const d = document.createElement('button'); d.textContent = '刪除'; d.setAttribute('aria-label', '刪除：' + n.text); d.onclick = () => remove([n]); li.append(d); return li;
    }));
    if (!L.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = '板子是空的。寫下今晚想完成的事。'; ul.append(li); }
    $('count').textContent = L.length ? `還有 ${S.papers} 張` : ''; $('clear').hidden = !L.some(n => n.done); $('undo').hidden = !trash;
  }
  let trashT; function remove(a) { trash = a; clearTimeout(trashT); trashT = setTimeout(() => { trash = null; drawNotes(); }, 12000); notes = notes.filter(n => !a.some(x => x.id === n.id)); a.forEach(n => dirty[n.id] = 'del'); hold(); drawNotes(); draw(); flush(); }
  $('undo').onclick = () => { if (!trash) return; for (const n of trash) { notes.push(n); dirty[n.id] = 'set'; } trash = null; hold(); drawNotes(); draw(); flush(); };
  $('clear').onclick = () => remove(notes.filter(n => n.done));
  $('draft').value = load('draft', ''); $('draft').oninput = e => save('draft', e.target.value);
  $('add').onsubmit = e => { e.preventDefault(); const v = $('draft').value.trim(); if (!v) return; const n = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), text: v, done: false, t: Date.now() }; notes.push(n); $('draft').value = ''; save('draft', ''); touch(n); };
  (async () => {
    try {
      const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); const id = user && await user.id(); if (!db || !id) return;
      ytCol = db.collection('data/users/' + id + '/lists/yt');
      ytCol.onSnapshot(s => { if (s.metadata?.fromCache) return; const mine = yts.filter(y => y.fresh); yts = [...s.docs.map(d => ({ ...d.data(), id: d.id })).filter(y => !ytGone.includes(y.id) && !mine.some(m => m.id === y.id)), ...mine]; ytHold(); drawYt(); ytFlush(); }, () => { });
      col = db.collection('data/users/' + id);
      col.onSnapshot(s => { if (s.metadata?.fromCache) return; const remote = s.docs.map(d => ({ done: false, t: 0, text: '', ...d.data(), id: d.id })).filter(n => !dirty[n.id]); notes = [...remote, ...notes.filter(n => dirty[n.id] === 'set')]; hold(); drawNotes(); draw(); flush(); }, () => { });
    } catch { }
  })();

  /* ===== 門牌 ===== */
  $('door').querySelector('form').onsubmit = () => { cabin = $('doorName').value.trim() || '冬夜小木屋'; save('name', cabin); drawPlate(); draw(); say(`「${cabin}」，歡迎回家。`); };
  $('doorNo').onclick = () => $('door').close(); $('door').addEventListener('click', e => { if (e.target === $('door')) $('door').close(); });

  /* ===== 面板 ===== */
  const dock = open => { $('app').classList.toggle('closed', !open); $('dockBtn').textContent = open ? '收起面板' : '展開面板'; $('dockBtn').setAttribute('aria-expanded', open); $('mini').hidden = open; };
  const openDock = () => dock(true); $('dockBtn').onclick = () => dock($('app').classList.contains('closed'));

  let look = load('look', 'boy'); const setLook = k => { look = k; Scene.setLook(k); $('look').textContent = '角色：' + (k === 'girl' ? '女生' : '男生'); save('look', k); };
  setLook(look); $('look').onclick = () => setLook(look === 'girl' ? 'boy' : 'girl');

  // 時間：夜晚／白天／自動（照裝置時鐘，6 點到 18 點算白天）
  let when = load('when', 'night'); const WHEN = { night: '夜晚', day: '白天', auto: '自動' };
  const drawWeather = () => { $('weather').textContent = '天氣：' + ['小雪', '風雪', S.dayTo ? '放晴' : '極光'][S.weather]; };
  $('weather').onclick = () => { S.weather = (S.weather + 1) % 3; save('weather', S.weather); drawWeather(); say(['雪慢慢地下。', '風雪變大了，還好在屋裡。', S.dayTo ? '雪停了，太陽出來了！' : '雪停了，是極光！'][S.weather]); };
  // 窄螢幕：上方按鈕收進「選單」，點外面或按 Esc 收起
  const menu = open => { $('corner').classList.toggle('open', open); $('menuBtn').setAttribute('aria-expanded', open); $('menuBtn').textContent = open ? '收起選單' : '選單'; };
  menu(false); $('menuBtn').onclick = () => menu(!$('corner').classList.contains('open'));
  addEventListener('pointerdown', e => { if (!$('corner').contains(e.target)) menu(false); }); addEventListener('keydown', e => { if (e.key === 'Escape' && $('corner').classList.contains('open')) { menu(false); $('menuBtn').focus(); } });
  const sky = snap => { const h = new Date().getHours(); S.dayTo = when === 'day' || (when === 'auto' && h >= 6 && h < 18) ? 1 : 0; if (snap) S.day = S.dayTo; drawWeather(); };
  const setWhen = (w, snap) => { when = w; save('when', w); $('when').textContent = '時間：' + WHEN[w]; sky(snap); };
  setWhen(WHEN[when] ? when : 'night', true); setInterval(sky, 60000, false);
  $('when').onclick = () => { setWhen({ night: 'day', day: 'auto', auto: 'night' }[when]); say(when === 'auto' ? '照現在的時間，' + (S.dayTo ? '是白天。' : '是晚上。') : S.dayTo ? '天亮了，早安。' : '天黑了，把火生旺一點。'); };

  S.weather = load('weather', 0); S.lamp = load('lamp', true); S.tree = load('tree', true);
  if (T.run && remain() <= 0) { const m = T.mode; if (m === 'focus' && today()) { stat.n++; stat.m += Math.round(T.total / 60); save('stat', stat); T.round++; } setMode(m === 'focus' ? 'short' : 'focus'); }
  if (T.run && T.mode === 'focus') { home = act; const p = S.p; p.pose = act; if (act === 'read') p.x = 312; }
  drawMusic(); drawNotes(); draw(); setInterval(() => { if (T.run && remain() <= 0) finish(false); else draw(); }, 250);
  Scene.start(); say('外面好冷，先烤一下火。\n點房間裡的東西試試看。', 8);
}
