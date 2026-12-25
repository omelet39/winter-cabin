// 所有內建音樂與環境音都即時合成（Web Audio），沒有外部音檔。
const Sound = (() => {
  let ac, bus = {}, verb, trackGain, timer = 0, next = 0, bar = 0, cur = null, el, noise;
  const vol = { music: .6, fire: .5, wind: .25 }; let ambience = false, draft = 0;
  const f = m => 440 * 2 ** ((m - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    for (const k of ['music', 'fire', 'wind', 'fx']) { bus[k] = ac.createGain(); bus[k].gain.value = 0; bus[k].connect(comp); }
    bus.fx.gain.value = .5; bus.music.gain.value = vol.music;
    const sr = ac.sampleRate, ir = ac.createBuffer(2, sr * 2.6, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .5; verb.connect(vg); vg.connect(bus.music);
    noise = ac.createBuffer(1, sr * 2, sr); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // 爐火：低頻呼呼聲 + 隨機劈啪
    const fb = ac.createBuffer(1, sr * 11, sr), fd = fb.getChannelData(0); let br = 0;
    for (let i = 0; i < fd.length; i++) { br = (br + .02 * (Math.random() * 2 - 1)) / 1.02; fd[i] = br * .9; }
    for (let k = 0; k < 150; k++) { const at = Math.floor(Math.random() * (fd.length - 3000)), amp = .1 + Math.random() ** 4 * .8, len = 60 + Math.random() * 700; for (let i = 0; i < len; i++) fd[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / len * 6); }
    loop(fb).connect(bus.fire);
    // 風
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 1.4; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .07; lg.gain.value = 220; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const wg = ac.createGain(); wg.gain.value = .6; const l2 = ac.createOscillator(), g2 = ac.createGain(); l2.frequency.value = .11; g2.gain.value = .3; l2.connect(g2); g2.connect(wg.gain); l2.start();
    loop(noise).connect(wf); wf.connect(wg); wg.connect(bus.wind); applyVol();
  }
  const loop = b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  function applyVol() { if (!ac) return; if (file) fileVol(); const t = ac.currentTime; bus.music.gain.setTargetAtTime(vol.music, t, .05); bus.fire.gain.setTargetAtTime(ambience ? vol.fire * 1.3 : 0, t, .2); bus.wind.gain.setTargetAtTime(ambience ? vol.wind * (1 + draft * 1.4) : 0, t, .2); }

  /* 樂器 */
  function tone(type, freq, t, dur, v, { a = .005, wet = .3, lp = 0, to = trackGain, det = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, dur / 3.2);
    let n = o; if (lp) { const q = ac.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = lp; o.connect(q); n = q; } n.connect(g); g.connect(to); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w); w.connect(to === trackGain ? to.verb : verb); } o.start(t); o.stop(t + a + dur * 1.7);
  }
  const I = {
    piano: (m, t, d, v) => { tone('triangle', f(m), t, d, v, { wet: .5, lp: 2200 }); tone('sine', f(m) * 2, t, d * .5, v * .25, { wet: .4 }); },
    ep: (m, t, d, v) => { tone('sine', f(m), t, d, v, { a: .012, det: -4 }); tone('triangle', f(m), t, d * .7, v * .35, { a: .01, lp: 900, det: 5 }); tone('sine', f(m) * 4, t, .25, v * .08); },
    box: (m, t, d, v) => { tone('sine', f(m), t, d, v, { a: .002, wet: .6 }); tone('sine', f(m) * 3.01, t, d * .35, v * .28, { a: .001 }); tone('sine', f(m) * 6.8, t, .12, v * .1, { a: .001 }); },
    pad: (m, t, d, v) => { for (const x of [-7, 6]) tone('sawtooth', f(m), t, d, v, { a: d * .35, lp: 520, det: x, wet: .6 }); },
    bass: (m, t, d, v) => tone('triangle', f(m), t, d, v, { a: .01, wet: 0, lp: 420 }),
    kick: (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + .1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(trackGain); o.start(t); o.stop(t + .3); },
    ns: (t, d, v, hz, type = 'bandpass') => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(trackGain); s.start(t, Math.random()); s.stop(t + d); }
  };
  const lofi = (chords, bpm, scale) => (n, t) => {
    const b = 60 / bpm, c = chords[n % chords.length], sw = b * .12;
    c.slice(1).forEach((m, i) => { I.ep(m, t + i * .018, b * 3, .075); I.ep(m, t + b * 2.5 + sw + i * .012, b * 1.2, .045); }); I.bass(c[0], t, b * 1.6, .26); I.bass(c[0] + (n % 2 ? 7 : 0), t + b * 2.5 + sw, b, .18);
    if (n > 1) { I.kick(t, .42); I.kick(t + b * 2.5 + sw, .3); for (const k of [1, 3]) I.ns(t + b * k, .16, .14, 1700); for (let i = 0; i < 8; i++) I.ns(t + b * i / 2 + (i % 2 ? sw : 0), .04, i % 2 ? .035 : .055, 8000, 'highpass'); }
    if (n % 8 > 3) for (let i = 0; i < 4; i++) if (Math.random() < .55) I.piano(pick(scale), t + b * i + (Math.random() < .4 ? b / 2 + sw : 0), b * 1.6, .07);
    I.ns(t, b * 4, .004, 5200, 'highpass'); return b * 4;
  };
  const SILENT = '67:3 69:1 67:2|64:6|67:3 69:1 67:2|64:6|74:4 74:2|71:6|72:4 72:2|67:6|69:4 69:2|72:3 71:1 69:2|67:3 69:1 67:2|64:6|69:4 69:2|72:3 71:1 69:2|67:3 69:1 67:2|64:6|74:4 74:2|77:3 74:1 71:2|72:6|76:6|72:2 67:2 64:2|67:3 65:1 62:2|60:6|0:6'.split('|').map(s => s.split(' ').map(x => x.split(':').map(Number)));
  const SCH = 'CCCCGGCCFFCCFFCCGGCCCGCC', CH = { C: [48, 55, 60, 64], G: [43, 55, 59, 65], F: [41, 57, 60, 65] };
  /* 聖誕歌：都是公有領域的老歌，旋律寫成「音高:八分音符數」，| 分小節；和弦一小節一個，兩個字母就是前後半小節 */
  Object.assign(CH, { D: [50, 57, 60, 66], E: [52, 56, 59, 62], A: [45, 57, 60, 64] });
  const J1 = '67:2 76:2 74:2 72:2|67:6 67:1 67:1|67:2 76:2 74:2 72:2|69:8|69:2 77:2 76:2 74:2|71:8|79:2 79:2 77:2 74:2|76:8|67:2 76:2 74:2 72:2|67:8|67:2 76:2 74:2 72:2|69:6 69:2|69:2 77:2 76:2 74:2|79:2 79:2 79:2 79:2|81:2 79:2 77:2 74:2|72:4 79:4', J2 = '76:2 76:2 76:4|76:2 76:2 76:4|76:2 79:2 72:3 74:1|76:8|77:2 77:2 77:3 77:1|77:2 76:2 76:2 76:1 76:1|';
  const W1 = '72:2 72:1 74:1 72:1 71:1|69:2 69:2 69:2|74:2 74:1 76:1 74:1 72:1|71:2 67:2 67:2|76:2 76:1 77:1 76:1 74:1|72:2 69:2 67:1 67:1|69:2 74:2 71:2|', W2 = '72:2 72:2 72:2|71:4 71:2|72:2 71:2 69:2|67:4 74:2|76:2 74:2 72:2|79:2 67:2 67:1 67:1|69:2 74:2 71:2|72:4 67:2|';
  const D1 = '79:3 77:1 76:2 74:2|72:2 74:2 76:2 72:2|', D2 = D1 + '74:1 76:1 77:1 74:1 76:3 74:1|72:2 71:2 72:4|', T1 = '72:1.5 72:.5 72:3 74:1|76:1.5 76:.5 76:3 76:1|74:1 76:1 77:2 71:2|';
  const carol = (mel, ch, e, lead, style) => {
    const M = mel.split('|').map(b => b.split(' ').map(x => x.split(':').map(Number))), C = ch.split(' ');
    const fn = (n, t) => {
      const k = n % M.length, len = M[k].reduce((a, x) => a + x[1], 0), c = C[k]; let at = 0;
      for (const [m, d] of M[k]) { if (m) { I[lead](m, t + at * e, d * e + .7, lead === 'box' ? .12 : .13); if (style === 'bells') I.box(m + 12, t + at * e, d * e * .8, .035); } at += d; }
      const h = len / c.length; [...c].forEach((q, j) => { const v = CH[q], T = t + j * h * e; I.bass(v[0] - (v[0] > 47 ? 12 : 0), T, h * e * .9, .2); if (style === 'waltz') for (const x of [2, 4]) v.slice(1).forEach(m => I.ep(m, T + x * e, e * 2.2, .035)); else if (style === 'soft') [1, 2, 3, 2, 3, 2].forEach((z, i) => I.piano(v[z], T + i * e, 1.4, .04)); else for (let x = 0; x < h; x += 2) v.slice(1).forEach((m, i) => I.ep(m, T + (x + (x % 4 ? 0 : .04)) * e + i * .01, e * 1.7, x % 4 ? .045 : .03)); });
      if (style === 'sleigh' || style === 'bells') for (let x = 0; x < len; x += style === 'sleigh' ? 1 : 2) I.ns(t + x * e, .07, x % 2 ? .022 : .045, 7600, 'highpass'); // 雪橇鈴
      return len * e;
    }; fn.len = M.length; return fn;
  };
  const jingle = carol(J1 + '|' + J2 + '76:2 74:2 74:2 76:2|74:4 79:4|' + J2 + '79:2 79:2 77:2 74:2|72:8', 'C C C F F G G C C C C F F G G C C C C C F C D G C C C C F C G C', .27, 'ep', 'sleigh');
  const wish = carol('0:4 67:2|' + W1 + '72:4 67:2|' + W2 + W1 + '72:6|0:6', 'C C F D G E A G C C G D G C C G C C F D G E A G C C', .25, 'box', 'waltz');
  const deck = carol(D2 + D2 + '74:3 76:1 77:2 74:2|76:3 77:1 79:2 74:2|76:1 78:1 79:2 81:1 83:1 84:2|83:2 81:2 79:4|' + D1 + '81:1 81:1 81:1 81:1 79:3 77:1|76:2 74:2 72:4', 'C C GC GC C C GC GC G C CG DG C C FC GC', .24, 'piano', 'bells');
  const tannen = carol('0:5 67:1|' + T1 + '74:2 72:2 0:1 67:1|' + T1 + '74:2 72:2 0:1 79:1|79:1 76:1 81:3 79:1|79:1 77:1 77:3 77:1|77:1 74:1 79:3 77:1|77:1 76:1 76:2 0:1 67:1|' + T1 + '74:2 72:4', 'C C C G C C C G C C G G C C C G C', .36, 'piano', 'soft');

  const tracks = [
    { name: '爐邊慢板', note: 'Lo-fi 節拍', bar: lofi([[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62]], 70, [72, 74, 76, 79, 81, 84]) },
    { name: '雪夜鋼琴', note: '緩慢的琶音', bar: (n, t) => { const c = [[45, 52, 57, 60, 64], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]][n % 4], b = .52; I.piano(c[0], t, 4, .13); [1, 2, 3, 4, 3, 2].forEach((k, i) => I.piano(c[k], t + i * b + Math.random() * .02, 2.2, .07 + Math.random() * .02)); if (n % 2 || Math.random() < .5) { I.piano(pick([76, 79, 81, 84, 72]), t + b * pick([0, 2, 3]), 3, .1); if (Math.random() < .5) I.piano(pick([74, 76, 79]), t + b * 5, 2.5, .075); } return b * 6; } },
    { name: '平安夜', note: '音樂盒', bar: (n, t) => { const e = .36, k = n % 24; let at = 0; for (const [m, d] of SILENT[k]) { if (m) I.box(m + 12, t + at * e, d * e + 1, .13); at += d; } const c = CH[SCH[k]]; [0, 1, 2, 3, 2, 1].forEach((j, i) => I.box(c[j] + 12, t + i * e, 1.2, .045)); return e * 6; } },
    { name: '深夜電台', note: '爵士三重奏', bar: (n, t) => { const b = 60 / 84, c = [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 55, 60, 61, 67]][n % 4], sw = b * .66; [0, 7, 12, 11].forEach((k, i) => I.bass(c[0] + (i ? k : 0) - (i === 3 && n % 2 ? 1 : 0), t + b * i, b * .9, .22)); const h = pick([[0], [0, 2.66], [.66, 3], [1, 2.66]]); h.forEach(x => c.slice(1).forEach((m, i) => I.ep(m, t + b * x + i * .01, b * 1.4, .06))); for (let i = 0; i < 4; i++) { I.ns(t + b * i, .12, .035, 6500, 'highpass'); if (i % 2) { I.ns(t + b * i + sw, .06, .025, 6500, 'highpass'); I.ns(t + b * i, .22, .035, 2400); } } if (n % 4 > 0) { let m = pick([72, 74, 76, 79]); for (let i = 0; i < 6; i++) if (Math.random() < .55) { m += pick([-3, -2, 2, 3, 0]); m = Math.max(69, Math.min(84, m)); const s = [69, 71, 72, 74, 76, 77, 79, 81, 83, 84]; m = s.reduce((a, x) => Math.abs(x - m) < Math.abs(a - m) ? x : a); I.piano(m, t + b * Math.floor(i / 2 + 1) + (i % 2 ? sw : 0), .9, .075); } } return b * 4; } },
    { name: '極光', note: '無節拍長音', bar: (n, t) => { const c = [[45, 57, 64, 71], [41, 60, 64, 69], [48, 55, 64, 71], [40, 59, 62, 67]][n % 4]; c.forEach(m => I.pad(m, t, 8, .03)); for (let i = 0; i < 3; i++) if (Math.random() < .7) I.box(pick([76, 79, 83, 84, 88]), t + 1 + Math.random() * 6, 4, .035); return 8; } },
    { name: '聖誕組曲', note: '五首連播' }, { name: 'Jingle Bells', note: '聖誕，雪橇鈴', bar: jingle }, { name: 'We Wish You a Merry Christmas', note: '聖誕，音樂盒', bar: wish }, { name: 'Deck the Halls', note: '聖誕，鋼琴', bar: deck }, { name: 'O Christmas Tree', note: '聖誕，鋼琴', bar: tannen }
  ];
  { const silent = tracks.find(t => t.name === '平安夜').bar; silent.len = 24; const set = [jingle, silent, wish, tannen, deck], all = set.reduce((a, x) => a + x.len, 0); tracks.find(t => t.name === '聖誕組曲').bar = Object.assign((n, t) => { let k = n % all; for (const x of set) { if (k < x.len) return x(k, t) + (k === x.len - 1 ? 1.6 : 0); k -= x.len; } }, { len: all }); } // 每首之間停一下
  const own = []; let idx = 0, playing = false, startAt = 0, repeat = true, cb = () => { };
  const list = () => [...tracks, ...own];
  /* ---------- 背景續播 ----------
     手機切到別的 App 時，即時合成的聲音會被系統停掉，一般音檔不會。
     所以開啟 bg 時：先即時播放，同時把整首算成 WAV，算好後從同一個位置換成 <audio> 播放，也才會出現在鎖定畫面。 */
  const SR = 32000, GAIN = 1.44; // GAIN：補上即時播放時壓縮器多出來的音量
  let bg = false, file = null, song = null, seq = 0, live0 = 0, info = '小木屋', artUrl = '', volTimer = 0;
  const settable = (() => { const a = document.createElement('audio'); a.volume = .5; return a.volume === .5; })(); // iPhone 不能用程式調 <audio> 音量，只能算進檔案裡
  const wav = (pcm, k) => {
    const h = new DataView(new ArrayBuffer(44)), n = pcm.length * 2, w = (o, t) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); h.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true); h.setUint32(24, SR, true); h.setUint32(28, SR * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, n, true);
    const o = new Int16Array(pcm.length); for (let i = 0; i < o.length; i++) { let x = pcm[i] / 32768 * k; const a = Math.abs(x); if (a > .7) x = Math.sign(x) * (.7 + .3 * Math.tanh((a - .7) / .3)); o[i] = x * 32767; }
    return URL.createObjectURL(new Blob([h, o], { type: 'audio/wav' }));
  };
  // 先一段一段算出乾聲和要送進殘響的聲音，再整首只算一次殘響（殘響最耗時，用一半取樣率）。超出結尾的餘音疊回開頭，循環才接得起來
  const add = (a, i, v) => { v = a[i] + v * 32767; a[i] = v > 32767 ? 32767 : v < -32768 ? -32768 : v; };
  async function render(tr, ok) {
    const SPAN = 6, LEN = tr.name === '極光' ? 28 : 17, N = LEN * SR, parts = []; let bar = 0, total = 0, done = false;
    while (!done) {
      const off = new OfflineAudioContext(2, N, SR), tg = off.createGain(), mix = off.createChannelMerger(2), keep = [ac, trackGain]; let t = 0;
      tg.verb = off.createGain(); for (const [n, c] of [[tg, 0], [tg.verb, 1]]) { n.channelCount = 1; n.channelCountMode = 'explicit'; n.connect(mix, 0, c); } mix.connect(off.destination); ac = off; trackGain = tg;
      try { while (t < SPAN && !done) { t += tr.bar(bar++, t); done = tr.bar.len ? bar >= tr.bar.len : total + t >= 90 && bar % 8 === 0; } } finally { [ac, trackGain] = keep; }
      const b = await off.startRendering(); if (!ok()) return null; const o = [0, 1].map(c => { const x = b.getChannelData(c), y = new Int16Array(N); for (let i = 0; i < N; i++) y[i] = Math.max(-1, Math.min(1, x[i])) * 32767; return y; });
      parts.push([Math.round(total * SR), o]); total += t;
    }
    const n = Math.round(total * SR), pcm = new Int16Array(n * 2), wet = new Int16Array(n);
    for (const [at, [d, w]] of parts) for (let i = 0; i < N; i++) { const p = (at + i) % n, v = d[i] / 32767; if (v) { add(pcm, p * 2, v); add(pcm, p * 2 + 1, v); } if (w[i]) add(wet, p, w[i] / 32767); }
    parts.length = 0; const SEC = 20, jobs = []; for (let at = 0; at < n; at += SEC * SR) jobs.push(at);
    const work = async () => { // 兩段同時算
      while (jobs.length) {
        const at = jobs.shift(), m = Math.min(SEC * SR, n - at), rate = SR / 2, off = new OfflineAudioContext(2, Math.ceil(m / 2) + 2.8 * rate, rate), src = off.createBufferSource(), cv = off.createConvolver(), g = off.createGain(), buf = off.createBuffer(1, m, SR), x = buf.getChannelData(0);
        for (let i = 0; i < m; i++) x[i] = wet[at + i] / 32767; src.buffer = buf; cv.buffer = await halfIr(); g.gain.value = .5; src.connect(cv); cv.connect(g); g.connect(off.destination); src.start();
        const b = await off.startRendering(); if (!ok()) return; const l = b.getChannelData(0), r = b.getChannelData(1);
        for (let i = 0; i < l.length - 1; i++) { const p = (at + i * 2) % n, q = (p + 1) % n; add(pcm, p * 2, l[i]); add(pcm, p * 2 + 1, r[i]); add(pcm, q * 2, (l[i] + l[i + 1]) / 2); add(pcm, q * 2 + 1, (r[i] + r[i + 1]) / 2); }
      }
    }; await Promise.all([work(), work()]); return ok() ? pcm : null;
  }
  let ir2 = null; const halfIr = () => ir2 ||= (async () => { const r = SR / 2, o = new OfflineAudioContext(2, Math.ceil(2.6 * r), r), q = o.createBufferSource(); q.buffer = verb.buffer; q.connect(o.destination); q.start(); return o.startRendering(); })();
  const fileVol = () => { if (settable) { file.volume = Math.min(1, vol.music); return; } if (!song || !song.pcm) return; clearTimeout(volTimer); volTimer = setTimeout(() => { if (!song || !song.pcm || song.k === vol.music) return; song.k = vol.music; swap(wav(song.pcm, GAIN * song.k), file.currentTime); }, 250); };
  function swap(url, at) { // 換檔案但接著同一個位置
    const old = file.dataset.url; file.dataset.url = url; file.src = url; file.onloadedmetadata = () => { if (at) try { file.currentTime = at % (file.duration || 1e9); } catch { } }; if (old && old !== cur?.url && old.startsWith('blob:') && file.dataset.own !== '1') URL.revokeObjectURL(old); file.dataset.own = '';
    return playing ? file.play() : Promise.resolve();
  }
  function meta() {
    const M = navigator.mediaSession; if (!M || !file || !cur) return;
    try { M.metadata = new MediaMetadata({ title: cur.name, artist: info, album: '小木屋', artwork: artUrl ? [{ src: artUrl, sizes: '512x512', type: 'image/png' }] : [] }); M.playbackState = playing ? 'playing' : 'paused'; for (const [k, f] of [['play', () => play()], ['pause', () => pause()], ['nexttrack', () => play(idx + 1)], ['previoustrack', () => play(idx - 1)]]) M.setActionHandler(k, f); } catch { }
  }
  const quiet = () => { const n = SR / 2; return wav(new Int16Array(n * 2), 1); };
  function mkFile() {
    if (file) return; file = new Audio(); file.preload = 'auto'; file.setAttribute('playsinline', '');
    file.onended = () => { if (playing && cur?.url) play(idx + 1); };
    file.ontimeupdate = () => { if (playing && song && !cur?.url && !repeat && Date.now() - startAt > 240000) play(idx + 1); };
    file.onpause = () => setTimeout(() => { if (playing && song && song.tr === cur && file.paused && !file.ended) { playing = false; cb(); meta(); } }, 400); // 來電或系統按了暫停
  }
  function playFile() {
    const id = ++seq, tr = cur, hidden = document.hidden; mkFile();
    const mine = () => id === seq && playing && cur === tr;
    if (tr.url) { song = { tr }; file.loop = repeat; if (settable) file.volume = vol.music; if (file.dataset.url !== tr.url) { swap(tr.url).catch(() => { }); file.dataset.own = '1'; } else file.play().catch(() => { }); file.onerror = () => { if (mine()) { playing = false; cb('error'); } }; return meta(); }
    file.onerror = null; file.loop = true;
    if (song && song.tr === tr && song.pcm) { fileVol(); file.play().catch(() => { }); return meta(); }
    if (!hidden) { if (!song || !song.quiet) { song = { tr: null, quiet: 1 }; swap(quiet()).catch(() => { }); } live(); } // 先放無聲檔取得播放權，同時即時演奏
    meta();
    render(tr, mine).then(async pcm => {
      if (!pcm || !mine()) return; const k = vol.music, url = wav(pcm, settable ? GAIN : GAIN * k); song = { tr, pcm, k }; if (settable) file.volume = k;
      const at = trackGain ? Math.max(0, ac.currentTime - live0) : 0;
      try { await swap(url, at); if (!mine()) return; if (trackGain) { const d = ac.currentTime - live0; if (tr.bar.len && Math.abs(d % file.duration - file.currentTime) > .06) file.currentTime = d % file.duration; } stopLive(); cb('ready'); } catch { song = null; } // 換不過去就維持即時演奏
      meta();
    }).catch(() => { if (mine()) song = null; });
  }
  function stopLive() { clearInterval(timer); timer = 0; if (trackGain) { const g = trackGain; g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { g.disconnect(); g.verb.disconnect(); }, 1500); trackGain = null; } }
  function stopTrack() { stopLive(); if (el) el.pause(); }
  function live() {
    stopLive(); trackGain = ac.createGain(); trackGain.verb = ac.createGain(); trackGain.connect(bus.music); trackGain.verb.connect(verb); bar = 0; live0 = next = ac.currentTime + .12;
    const tick = () => { if (!repeat && !file && Date.now() - startAt > 240000) return play(idx + 1); if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + 2.5) next += cur.bar(bar++, next); }; tick(); timer = setInterval(tick, 300);
  }
  function play(i = idx) {
    init(); stopTrack(); const L = list(); idx = (i + L.length) % L.length; cur = L[idx]; playing = true; startAt = Date.now(); if (!ambience) { ambience = true; applyVol(); }
    if (bg) playFile();
    else if (cur.url) {
      if (!el) { el = new Audio(); ac.createMediaElementSource(el).connect(bus.music); el.onended = () => playing && play(idx + 1); el.onerror = () => { if (cur && cur.url && playing) { playing = false; cb('error'); } }; }
      el.loop = repeat; if (el.src !== cur.url) el.src = cur.url; el.play().catch(() => { });
    } else live();
    cb();
  }
  function pause() { playing = false; seq++; if (ac) stopTrack(); if (file) { file.pause(); meta(); } cb(); }
  const setBg = v => { if (v === bg) return; const was = playing; if (was) pause(); bg = v; if (!v && file) { file.removeAttribute('src'); file.load(); file = null; song = null; } if (was) play(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ac && ac.state !== 'running') ac.resume().catch(() => { }); }); // 切回來時把爐火聲接回來
  const bell = up => { init(); (up ? [72, 76, 79, 84] : [84, 79, 76, 72]).forEach((m, i) => { for (const o of [0, .9]) { const t = ac.currentTime + i * .22 + o * 1.6; tone('sine', f(m), t, 1.6, .3, { to: bus.fx, wet: .3 }); tone('sine', f(m) * 2.76, t, .6, .08, { to: bus.fx, wet: 0 }); } }); };
  function fx(k) { // 小音效只在使用者已開聲音時播放
    if (!ac) return; const t = ac.currentTime, tg = bus.fx, n = (at, d, v, hz, ty) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = ty || 'bandpass'; q.frequency.value = hz; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.001, at + d); s.connect(q); q.connect(g); g.connect(tg); s.start(at); s.stop(at + d); };
    if (k === 'log') { n(t, .2, .9, 300); for (let i = 0; i < 9; i++) n(t + .15 + Math.random() * .8, .04, .6, 2600); }
    if (k === 'cat') for (let i = 0; i < 44; i++) n(t + i * .045, .035, .35 * (.6 + .4 * Math.sin(i / 5)), 110);
    if (k === 'door') { for (let i = 0; i < 7; i++) tone('sawtooth', 150 + Math.sin(i * 1.7) * 40 + i * 9, t + i * .075, .07, .035, { to: tg, wet: 0, lp: 900 }); n(t + .6, .16, .5, 170); }
    if (k === 'knock') for (const d of [0, .22, .44]) { tone('sine', 150, t + d, .09, .3, { to: tg, wet: 0, lp: 700 }); n(t + d, .03, .5, 260); }
    if (k === 'page') n(t, .22, .25, 3800, 'highpass'); if (k === 'pour') for (let i = 0; i < 12; i++) tone('sine', 420 + i * 28 + Math.random() * 90, t + i * .07, .08, .08, { to: tg, wet: 0 });
    if (k === 'click') tone('square', 880, t, .04, .04, { to: tg, wet: 0 });
  }
  return { init, play, pause, bell, fx, vol, applyVol, list, own, get idx() { return idx; }, set idx(v) { idx = v; }, get playing() { return playing; }, get cur() { return list()[idx]; }, get ambience() { return ambience; }, set ambience(v) { if (v) init(); ambience = v; applyVol(); }, set draft(v) { draft = v; applyVol(); }, get repeat() { return repeat; }, set repeat(v) { repeat = v; if (el) el.loop = v; if (file && cur?.url) file.loop = v; }, set bg(v) { setBg(v); }, get bg() { return bg; }, get bgReady() { return !!(song && song.tr === cur && file && !file.paused); }, setInfo(t, art) { info = t; if (art) artUrl = art; meta(); }, onchange: h => cb = h, removeOwn(i) { const o = own[i - tracks.length]; if (!o) return; if (idx === i) { pause(); idx = 0; } else if (idx > i) idx--; own.splice(i - tracks.length, 1); URL.revokeObjectURL(o.url); cb(); }, builtin: tracks.length };
})();
