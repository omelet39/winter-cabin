// 內建音樂由程式即時演奏，樂器用 samples/ 裡的真實取樣（出處見 samples/CREDITS.md）；雨、風、爐火、蟲鳴是實地錄音，貓呼嚕、翻書、風鈴和音效是程式做的。
const Sound = (() => {
  let ac, bus = {}, verb, trackGain, timer = 0, next = 0, bar = 0, cur = null, el, noise;
  const vol = { music: .6, fire: .5, wind: .25, rain: 0, page: 0, purr: 0, chime: 0, cricket: 0 }; let ambience = false, draft = 0, fade = 1; // fade：睡前模式整體慢慢變小
  const EXTRA = ['rain', 'page', 'purr', 'chime', 'cricket'], LEVEL = { rain: .9, page: 1.7, purr: .7, chime: 2, cricket: 1 };
  const f = m => 440 * 2 ** ((m - 69) / 12), pick = a => a[Math.floor(Math.random() * a.length)];
  function init() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    for (const k of ['music', 'fire', 'wind', 'fx', ...EXTRA]) { bus[k] = ac.createGain(); bus[k].gain.value = 0; bus[k].connect(comp); }
    bus.fx.gain.value = .5; bus.music.gain.value = vol.music;
    const sr = ac.sampleRate, ir = ac.createBuffer(2, sr * 2.6, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const x = i / d.length; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .4 * x); d[i] = lp * 1.7 * (1 - x) ** 3; } } // 越後面高音越少，像木造房間的殘響
    verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = .5; verb.connect(vg); vg.connect(bus.music);
    noise = ac.createBuffer(1, sr * 2, sr); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    setWarm(warm); make.wind(); applyVol();
  }
  const loop = b => { const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  function applyVol() {
    if (!ac) return; if (file) fileVol(); const t = ac.currentTime, A = ambience ? fade : 0;
    bus.music.gain.setTargetAtTime(vol.music * fade, t, .05); bus.fire.gain.setTargetAtTime(vol.fire * 1.3 * A, t, .2); bus.wind.gain.setTargetAtTime(vol.wind * (1 + draft * 1.4) * A, t, .2);
    for (const k of EXTRA) { if (vol[k] && ambience && !made[k]) { made[k] = 1; make[k](); } bus[k].gain.setTargetAtTime(vol[k] * LEVEL[k] * A, t, .2); }
  }
  // 環境音第一次用到才載入或計算。翻書和風鈴隔一陣子響一次，其他是循環的
  const made = {}, buf = (sec, fill) => { const n = Math.round(ac.sampleRate * sec), b = ac.createBuffer(1, n, ac.sampleRate); fill(b.getChannelData(0), ac.sampleRate, n); return b; };
  const filt = (type, hz, q = .7) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = hz; x.Q.value = q; return x; }, chain = (...a) => { a.reduce((p, c) => (p.connect(c), c)); };
  const now = k => ambience && vol[k] && fade > .02 && ac.state === 'running', every = (a, b, f) => { const go = () => setTimeout(() => { f(); go(); }, (a + Math.random() * (b - a)) * 1000); go(); };
  /* 實地錄音。檔案是「一整圈再多接半秒」，所以從 .2 秒起取剛好一圈，頭尾一定接得上。
     同一段再疊一層速度、位置不同的，兩層要很久才會重合，聽不出在重複。載不到（離線、file://）才用 synth。 */
  // 「爐火」這一條的聲音跟著佈置換：fire 爐火、waves 海浪、cicada 蟬鳴
  const warmG = { fire: null, waves: null, cicada: null }; let warm = 'fire';
  const setWarm = k => { warm = k in warmG ? k : 'fire'; if (!ac) return; if (!warmG[warm]) { warmG[warm] = ac.createGain(); warmG[warm].gain.value = 0; warmG[warm].connect(bus.fire); make[warm](); } for (const q in warmG) warmG[q]?.gain.setTargetAtTime(q === warm ? 1 : 0, ac.currentTime, .4); };
  const real = async (k, sec, vol, layers, fallback) => {
    try {
      const q = await fetch(`samples/${k}.mp3?v=4`); if (!q.ok) throw 0; const b = await ac.decodeAudioData(await q.arrayBuffer());
      const out = ac.createGain(); out.gain.setValueAtTime(0, ac.currentTime); out.gain.linearRampToValueAtTime(vol, ac.currentTime + 1.5); out.connect(k in warmG ? warmG[k] : bus[k === 'night' ? 'cricket' : k]);
      layers.forEach(([rate, at, v], i) => {
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + sec; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); s.start(0, .2 + at);
        if (i) { const sp = ac.createChannelSplitter(2), mg = ac.createChannelMerger(2); g.connect(sp); sp.connect(mg, 0, 1); sp.connect(mg, 1, 0); mg.connect(out); } else g.connect(out); // 第二層左右對調，空間感比較寬
      });
    } catch { fallback(); }
  };
  // 貓呼嚕：喉嚨每秒抖 24 到 27 下，經過身體共鳴；吸氣高一點、吐氣低一點，中間換氣
  let purrs = null; const purrBuf = () => purrs ||= (() => {
    const br = []; let len = 0; for (let i = 0; i < 8; i++) { const d = (i % 2 ? 1.75 : 1.4) + Math.random() * .3; br.push([len, d, (i % 2 ? 23.6 : 26.4) + Math.random(), i % 2 ? .8 : 1]); len += d; }
    return buf(len, (d, sr, n) => {
      const R = [[95, 26, .5], [185, 45, 1], [340, 80, 1], [620, 160, .8], [1150, 380, .5]].map(([hz, bw, g]) => { const r = Math.exp(-Math.PI * bw / sr); return [2 * r * Math.cos(6.2832 * hz / sr), -r * r, g * (1 - r) * 2 * Math.sin(6.2832 * hz / sr), 0, 0]; });
      let ph = 0, hz = 25, amp = 1, b = 0, air = 0; for (let i = 0; i < n; i++) {
        const t = i / sr; while (b < 7 && t >= br[b + 1][0]) b++; const [t0, dur, f0, v] = br[b], k = (t - t0) / dur, env = Math.min(1, k * 7, (1 - k) * 5); ph += hz / sr; if (ph >= 1) { ph -= 1; hz = f0 * (.97 + Math.random() * .06); amp = .75 + Math.random() * .5; }
        const w = Math.random() * 2 - 1; air += (w - air) * .12; const x = (w * .9 + .22) * Math.exp(-ph * 9) * amp * Math.min(1, ph * 30) + air * .1; let y = 0; for (const q of R) { const z = q[0] * q[3] + q[1] * q[4] + x * q[2]; q[4] = q[3]; q[3] = z; y += z; } d[i] = y * Math.max(0, env) ** .7 * v;
      } let e = 0; for (const y of d) e += y * y; e = .11 / Math.sqrt(e / n); for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * e * 1.2) / 1.2;
    });
  })();
  // 翻書：紙拿起來、劃過空氣、落下。做五種輪流用，細碎的沙沙聲是很多小摩擦疊起來的
  let leaves = null; const leaf = (to, v) => {
    leaves ||= Array.from({ length: 5 }, () => buf(.95, (d, sr, n) => {
      const T = .42 + Math.random() * .14; let l1 = 0, b1 = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = t / T, hz = 500 + 1500 * Math.sin(Math.min(1, k) * 2.6), c = 2 * Math.sin(Math.PI * hz / sr), w = Math.random() * 2 - 1; l1 += c * b1; b1 += c * (w - l1 - 1.1 * b1); if (k < 1) d[i] = b1 * Math.sin(k * Math.PI) ** 2 * .16; }
      for (let g = 0; g < 190; g++) { const u = Math.random(), at = u < .35 ? Math.random() ** 1.5 * .16 : u < .6 ? .1 + Math.random() * T * .8 : T * .85 + Math.random() ** 1.6 * .25, len = sr * (.0015 + Math.random() * .007), a = (.02 + Math.random() ** 4 * .3) * (u < .35 ? .7 : 1), s = .25 + Math.random() * .45; let lp = 0, hp = 0; for (let i = 0; i < len; i++) { const p = Math.floor(at * sr + i); if (p >= n) break; lp += (Math.random() * 2 - 1 - lp) * s; hp += (lp - hp) * .12; d[p] += (lp - hp) * a * Math.sin(i / len * Math.PI); } }
      let l2 = 0; for (let i = 0; i < sr * .09; i++) { const p = Math.floor((T + .03) * sr) + i; l2 += (Math.random() * 2 - 1 - l2) * .035; if (p < n) d[p] += l2 * .5 * Math.exp(-i / sr * 45) * Math.min(1, i / sr * 400); }
    }));
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = pick(leaves); s.playbackRate.value = .88 + Math.random() * .22; g.gain.value = v; chain(s, g, to); s.start();
  };
  const synth = { // 錄音載不到時的替代
    fire() {
      const sr = ac.sampleRate;
    const fb = ac.createBuffer(1, sr * 11, sr), fd = fb.getChannelData(0); let br = 0;
    for (let i = 0; i < fd.length; i++) { br = (br + .02 * (Math.random() * 2 - 1)) / 1.02; fd[i] = br * .9; }
    for (let k = 0; k < 150; k++) { const at = Math.floor(Math.random() * (fd.length - 3000)), amp = .1 + Math.random() ** 4 * .8, len = 60 + Math.random() * 700; for (let i = 0; i < len; i++) fd[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / len * 6); }
    loop(fb).connect(warmG.fire);
    },
    waves() { const g = ac.createGain(), o = ac.createOscillator(), m = ac.createGain(); g.gain.value = .17; o.frequency.value = .14; m.gain.value = .11; o.connect(m); m.connect(g.gain); o.start(); chain(loop(noise), filt('lowpass', 1100), g, warmG.waves); },
    cicada() { const g = ac.createGain(), o = ac.createOscillator(), m = ac.createGain(); g.gain.value = .32; o.frequency.value = 4; m.gain.value = .13; o.connect(m); m.connect(g.gain); o.start(); chain(loop(noise), filt('bandpass', 4600, 9), g, warmG.cicada); },
    wind() {
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = 1.4; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .07; lg.gain.value = 220; lfo.connect(lg); lg.connect(wf.frequency); lfo.start();
    const wg = ac.createGain(); wg.gain.value = .6; const l2 = ac.createOscillator(), g2 = ac.createGain(); l2.frequency.value = .11; g2.gain.value = .3; l2.connect(g2); g2.connect(wg.gain); l2.start();
    loop(noise).connect(wf); wf.connect(wg); wg.connect(bus.wind);
    },
    rain() {
      const g = ac.createGain(); g.gain.value = .16; chain(loop(noise), filt('highpass', 900), filt('lowpass', 5200), g, bus.rain); // 遠處的沙沙聲
      loop(buf(9, (d, sr, n) => { for (let k = 0; k < 420; k++) { const at = Math.floor(Math.random() * n), hz = 900 + Math.random() * 2400, amp = .02 + Math.random() ** 3 * .16, len = sr * (.012 + Math.random() * .03); for (let i = 0; i < len; i++) d[(at + i) % n] += Math.sin(i / sr * hz * 6.283) * amp * Math.exp(-i / len * 5); } })).connect(bus.rain); // 打在窗上的雨滴
    },
    cricket() { loop(buf(7, (d, sr, n) => { for (const [hz, gap, amp, off] of [[4300, .5, .16, 0], [3700, .875, .1, .21], [4900, 1.4, .06, .5]]) for (let t0 = off; t0 < 7 - .2; t0 += gap) for (let c = 0; c < 4; c++) { const at = Math.floor((t0 + c * .036) * sr), len = Math.floor(.024 * sr); for (let i = 0; i < len; i++) d[(at + i) % n] += Math.sin(i / sr * hz * 6.283) * Math.sin(i / len * Math.PI) * amp; } })).connect(bus.cricket); }
  };
  const make = {
    fire: () => real('fire', 23.4922449, .9, [[1, 0, 1], [.93, 11, .4]], synth.fire),
    waves: () => real('waves', 37.5, 1, [[1, 0, 1]], synth.waves),
    cicada: () => real('cicada', 36, 1, [[1, 0, 1]], synth.cicada),
    wind: () => real('wind', 12.2946032, .5, [[1, 0, .75], [.79, 6, .7]], synth.wind),
    rain: () => real('rain', 35, .78, [[1, 0, .75], [.91, 17, .6]], synth.rain),
    cricket: () => real('night', 28, .6, [[1, 0, 1]], synth.cricket),
    purr() { loop(purrBuf()).connect(bus.purr); },
    page() { const f1 = () => now('page') && leaf(bus.page, .8); setTimeout(f1, 400); every(14, 34, f1); },
    chime() { // 一陣風吹過，相鄰的幾根管子輕輕相碰
      const tube = [72, 74, 76, 79, 81, 84], hit = (i, t, v) => { const p = ac.createStereoPanner?.() || ac.createGain(); if (p.pan) p.pan.value = (i - 2.5) * .22; p.connect(bus.chime); for (const [r, a, d] of [[1, 1, 6.5], [2.756, .38, 3], [5.404, .1, 1.1]]) for (const c of [-.4 - Math.random() * .5, .3 + Math.random() * .5]) tone('sine', f(tube[i]) * r, t, d, v * a / 2, { to: p, wet: 0, a: .003, det: c }); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = noise; g.gain.setValueAtTime(v * .5, t); g.gain.exponentialRampToValueAtTime(.0001, t + .03); chain(s, filt('bandpass', 1900, 1.2), g, p); s.start(t, Math.random()); s.stop(t + .04); setTimeout(() => p.disconnect(), (t - ac.currentTime + 14) * 1000); };
      const f1 = () => { if (!now('chime')) return; let t = ac.currentTime + .05, i = Math.floor(Math.random() * 6); const n = 2 + Math.floor(Math.random() * 5); for (let k = 0; k < n; k++) { hit(i, t, (.05 + Math.random() * .07) * (1 - k / n * .5)); i = Math.max(0, Math.min(5, i + pick([-2, -1, 1, 1, 2]))); t += .09 + Math.random() ** 2 * .9; } }; setTimeout(f1, 300); every(7, 20, f1);
    }
  };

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
    flute: (m, t, d, v) => { // 吹奏類：音會持續到放開，帶一點抖音和氣音
      const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(), w = ac.createGain(), lf = ac.createOscillator(), lg = ac.createGain(), e = Math.max(t + .1, t + d * .92);
      o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = o2.frequency.value = f(m); g2.gain.value = .3; lf.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(d > .5 ? 9 : 0, t + .5); lf.connect(lg); lg.connect(o.detune); lg.connect(o2.detune);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.linearRampToValueAtTime(v * .75, e); g.gain.setTargetAtTime(0, e, .07); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(trackGain); w.gain.value = .6; g.connect(w); w.connect(trackGain.verb);
      for (const x of [o, o2, lf]) { x.start(t); x.stop(e + .5); } I.ns(t, .09, v * .12, f(m) * 2);
    },
    pluck: (m, t, d, v) => { tone('sawtooth', f(m), t, d * .8, v * .55, { a: .002, lp: 1700, wet: .3 }); tone('triangle', f(m), t, d, v * .7, { a: .002, wet: .3 }); },
    harp: (m, t, d, v) => { tone('triangle', f(m), t, d, v, { a: .003, wet: .6, lp: 3000 }); tone('sine', f(m) * 2, t, d * .4, v * .3, { a: .002, wet: .5 }); },
    kalimba: (m, t, d, v) => { tone('sine', f(m), t, d * .8, v, { a: .002, wet: .4 }); tone('sine', f(m) * 5.4, t, .09, v * .16, { a: .001 }); },
    drum: (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(82, t + .08); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g); g.connect(trackGain); o.start(t); o.stop(t + .24); },
    bird: t => { const n = 2 + Math.floor(Math.random() * 3), h = 2600 + Math.random() * 1400; for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), w = ac.createGain(), T = t + i * .15; o.frequency.setValueAtTime(h, T); o.frequency.exponentialRampToValueAtTime(h * (i % 2 ? .8 : 1.25), T + .08); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(.012, T + .02); g.gain.linearRampToValueAtTime(0, T + .1); w.gain.value = .8; o.connect(g); g.connect(trackGain); g.connect(w); w.connect(trackGain.verb); o.start(T); o.stop(T + .12); } },
    kick: (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + .1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g); g.connect(trackGain); o.start(t); o.stop(t + .3); },
    ns: (t, d, v, hz, type = 'bandpass') => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(trackGain); s.start(t, Math.random()); s.stop(t + d); }
  };
  /* 真實樂器取樣：載入後蓋過上面的合成音；載不到（離線、file://）就維持合成音 */
  const SMP = {}, waiting = {}, KIT = { piano: [1.75, .3], ep: [.9, .2], box: [2, .5], pad: [2.6, .5], bass: [1.3, .12], flute: [1.35, .12], pluck: [1.2, .3], harp: [1.25, .5], kalimba: [2, .4] }, WET = { bass: 0, flute: .55, pad: .6, harp: .5, box: .5, piano: .4, ep: .25, pluck: .3, kalimba: .45 }; // KIT：[音量倍率, 放開後的餘音秒數]
  const loadKit = k => waiting[k] ||= (async () => {
    const r = await fetch(`samples/${k}.bin?v=1`); if (!r.ok) throw 0; const buf = await r.arrayBuffer(), h = new DataView(buf).getUint32(0, true), idx = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, h))); let at = 4 + h, peak = 0;
    const notes = await Promise.all(idx.map(async ([m, n]) => {
      const a = await ac.decodeAudioData(buf.slice(at, at += n)), R = a.sampleRate, c = [...Array(a.numberOfChannels)].map((_, i) => a.getChannelData(i)), x = new Float32Array(a.length); for (const y of c) for (let i = 0; i < x.length; i++) x[i] += y[i] / c.length;
      let s = 0, e = x.length, p = 0; for (const y of x) p = Math.max(p, Math.abs(y)); while (s < e && Math.abs(x[s]) < p * .02) s++; while (e > s && Math.abs(x[e - 1]) < p * .003) e--; s = Math.max(0, s - 40); peak += p / idx.length;
      let o = x.subarray(s, e);
      if (k === 'pad') { // 弦樂要能拉很長：中段反覆交疊接成 10 秒
        const S0 = Math.floor(.6 * R), F = Math.floor(.7 * R), E = Math.min(o.length, Math.floor(2.9 * R)), y = new Float32Array(10 * R); y.set(o.subarray(0, E)); let w = E;
        while (w < y.length) { const from = w - F; for (let i = 0; i < E - S0 && from + i < y.length; i++) { const q = o[S0 + i]; if (i < F) { const z = i / F * Math.PI / 2; y[from + i] = y[from + i] * Math.cos(z) + q * Math.sin(z); } else y[from + i] = q; } w = from + E - S0; } o = y;
      }
      const b = ac.createBuffer(1, o.length, R); b.getChannelData(0).set(o); return [m, b];
    }));
    SMP[k] = { notes, k: KIT[k][0] / peak };
  })().catch(() => { delete waiting[k]; });
  const need = tr => Promise.all((tr.use || '').split(' ').filter(k => k && !SMP[k]).map(loadKit));
  for (const k of Object.keys(KIT)) {
    const synth = I[k]; I[k] = (m, t, d, v) => {
      const S = SMP[k]; if (!S) return synth(m, t, d, v); let q = S.notes[0]; for (const x of S.notes) if (Math.abs(x[0] - m) < Math.abs(q[0] - m)) q = x;
      const s = ac.createBufferSource(), g = ac.createGain(), T = Math.max(0, t + Math.random() * .012), G = v * S.k * (.9 + Math.random() * .2), rate = 2 ** ((m - q[0]) / 12), A = k === 'pad' ? d * .3 : k === 'flute' ? .03 : .002, end = T + Math.max(A + .02, d); // 每個音的時間和力道都差一點點，才像人彈的
      s.buffer = q[1]; s.playbackRate.value = rate; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(G, T + A); g.gain.setValueAtTime(G, end); g.gain.setTargetAtTime(0, end, KIT[k][1] / 2); s.connect(g); g.connect(trackGain); if (WET[k]) { const w = ac.createGain(); w.gain.value = WET[k]; g.connect(w); w.connect(trackGain.verb); }
      s.start(T); s.stop(end + KIT[k][1] * 2.5);
    };
  }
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

  /* 原創曲：森林系、異世界、動漫休閒。旋律寫法同上；和弦寫名稱（Am、F7M…），一小節一個，用 / 分開就是前後半小節 */
  const KIND = { '': [0, 4, 7], m: [0, 3, 7], '7M': [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10] }, ROOT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const chord = x => { const [, a, b, k] = x.match(/^([A-G])([#b]?)(.*)$/), r = (ROOT[a] + (b === '#' ? 1 : b ? 11 : 0)) % 12; return [36 + r, ...KIND[k].map(i => 55 + (r + i + 5) % 12).sort((p, q) => p - q)]; };
  // parts：每段 [旋律, 和弦, 主奏]；back(和弦音, 開始, 長度(拍格), 每格秒數, 第幾小節)：伴奏
  const tune = (e, parts, back, parse = chord) => {
    const B = parts.flatMap(([mel, ch, lead]) => { const C = ch.split(' '); return mel.split('|').map((b, i) => [b.split(' ').map(x => x.split(':').map(Number)), C[i].split('/').map(parse), lead]); });
    const fn = (n, t) => { const [m, c, lead] = B[n % B.length], len = m.reduce((a, x) => a + x[1], 0); let at = 0; for (const [p, d] of m) { if (p) lead(p, t + at * e, d * e); at += d; } c.forEach((v, j) => back(v, t + j * len / c.length * e, len / c.length, e, n % B.length, c[j + 1] || B[(n + 1) % B.length][1][0])); return len * e; };
    fn.len = B.length; fn.bars = B; return fn;
  };
  const L = { flute: (m, t, d) => I.flute(m, t, d, .085), low: (m, t, d) => I.flute(m, t, d, .1), kal: (m, t, d) => I.kalimba(m, t, d + 1, .14), box: (m, t, d) => I.box(m, t, d + 1, .1), lute: (m, t, d) => I.pluck(m, t, d + .35, .13), harp: (m, t, d) => I.harp(m, t, d + 1.2, .13), piano: (m, t, d) => I.piano(m, t, d + .5, .13), duo: (m, t, d) => { I.piano(m, t, d + .5, .11); I.box(m + 12, t, d + .4, .03); }, guitar: (m, t, d) => I.pluck(m, t, d + .7, .12) };
  const dawn = (() => { // 森林晨光
    const A = '78:3 76:1 74:4|71:2 74:2 79:4|78:3 81:1 78:4|76:6 0:2|78:3 76:1 74:4|71:2 74:2 79:3 78:1|76:4 79:2 78:2|76:6 0:2', a = 'D G D A Bm G Em A', B = '83:4 81:2 79:2|81:6 76:2|78:3 81:1 85:4|83:2 81:2 78:4|79:2 78:2 76:2 74:2|78:6 74:2|76:2 79:2 76:2 73:2|74:6 0:2', b = 'G A F#m Bm G D Em/A D';
    return tune(.38, [[A, a, L.flute], [B, b, L.flute], [A, a, L.kal], [B, b, L.flute]], (c, t, n, e, k) => { I.bass(c[0], t, n * e, .2); const s = [1, 2, 3, 2, 1, 3, 2, 3]; for (let i = 0; i < n; i++) I.kalimba(c[s[i]] + (i % 4 === 2 ? 12 : 0), t + i * e, 1.1, i % 4 ? .04 : .055); if (k % 2) I.bird(t + Math.random() * 2); });
  })();
  const moss = (() => { // 苔蘚小徑
    const A = '69:2 72:2 76:2|74:4 71:2|69:2 72:2 77:2|76:6|77:2 76:2 72:2|74:4 79:2|76:3 74:1 72:2|69:6', a = 'F7M Em7 Dm7 C F7M G Am Am7', B = '77:3 76:1 74:2|71:2 74:2 77:2|76:3 79:1 76:2|72:6|69:2 72:2 77:2|76:2 74:2 71:2|74:2 72:2 69:2|67:2 71:2 74:2', b = 'Dm7 G7 C Am F7M Em7 Dm7 G', end = '69:2 72:2 76:2|74:4 71:2|69:2 72:2 77:2|76:6|77:2 76:2 72:2|74:4 71:2|72:6|0:6';
    return tune(.31, [[A, a, L.harp], [B, b, L.low], [A, a, L.low], [B, b, L.box], [end, 'F7M Em7 Dm7 C F7M G C C', L.low]], (c, t, n, e, k) => { I.bass(c[0], t, n * e, .2); [1, 2, 3, 2].forEach((j, i) => I.harp(c[j], t + (i + 1) * e, 1.3, .045)); if (k % 4 === 0) c.slice(1).forEach(m => I.pad(m, t, 5, .012)); if (Math.random() < .3) I.kalimba(pick([84, 88, 91]), t + e * pick([1, 3, 5]), .5, .025); }); // 偶爾滴下來的水珠
  })();
  const tavern = (() => { // 異世界酒館
    const A = '74:2 69:1 74:1 76:1 77:1|81:2 79:1 77:1 76:1 74:1|76:2 72:1 67:1 72:1 76:1|79:2 77:1 76:1 74:1 72:1|74:2 69:1 74:1 76:1 77:1|81:2 84:1 81:1 79:1 77:1|76:1 77:1 79:1 76:1 74:1 72:1|74:3 74:3', a = 'Dm Dm C C Dm F C Dm', B = '81:2 81:1 84:2 81:1|79:2 79:1 84:2 79:1|77:1 79:1 81:1 77:2 74:1|76:3 69:3|77:2 77:1 82:2 77:1|81:2 79:1 77:2 72:1|76:1 77:1 79:1 76:1 74:1 72:1|74:6', b = 'F C Dm Am Bb F C Dm';
    return tune(.19, [[A, a, L.lute], [A, a, L.flute], [B, b, L.flute], [B, b, L.flute], [A, a, L.lute], [A, a, L.flute], [B, b, L.lute], [B, b, L.flute]], (c, t, n, e, k) => { I.bass(c[0], t, e * 2.6, .22); I.bass(c[0] + 7, t + 3 * e, e * 2.4, .16); for (const x of [2, 5]) c.slice(1).forEach((m, i) => I.pluck(m, t + x * e + i * .008, .3, .035)); if (k > 7) { I.drum(t, .26); I.drum(t + 3 * e, .17); for (const x of [2, 5]) I.ns(t + x * e, .05, .04, 6500, 'highpass'); } });
  })();
  const lake = (() => { // 精靈之湖
    const A = '79:4 78:2 76:2|74:6 69:2|71:2 74:2 78:4|76:8|79:4 83:4|81:3 79:1 78:4|79:6 74:2|71:8|72:2 76:2 81:4|78:6 74:2|76:2 79:2 83:4|81:8|83:3 81:1 79:4|76:4 79:4|78:2 76:2 74:2 78:2|76:8', a = 'C7M D Bm7 Em C7M D G G7M Am7 Bm7 C7M D Em C7M D Em';
    return tune(.4, [[A, a, L.flute], [A, a, L.box]], (c, t, n, e, k) => { I.bass(c[0], t, n * e, .17); c.slice(1).forEach(m => I.pad(m, t, n * e, .014)); const u = [...c.slice(1, 4), ...c.slice(1, 4).map(m => m + 12)]; [0, 1, 2, 3, 4, 5, 4, 2].forEach((j, i) => I.harp(u[j], t + i * e, 1.8, .045)); if (k % 4 === 3) [0, 1, 2, 3].forEach(i => I.box(u[i + 2] + 12, t + (4 + i * .5) * e, 1.5, .02)); });
  })();
  const pop = (c, t, n, e, k, soft) => { I.bass(c[0], t, e * 2.4, .22); I.bass(c[0] + (k % 2 ? 7 : 12), t + 5 * e, e * 2, .14); for (const [x, d] of [[0, 2], [3, 1.4], [6, 1.6]]) c.slice(1).forEach((m, i) => I.ep(m, t + x * e + i * .008, d * e, x ? .038 : .05)); I.kick(t, soft ? .22 : .34); I.kick(t + 5 * e, .2); for (const x of [2, 6]) I.ns(t + x * e, .12, soft ? .05 : .09, 1900); for (let i = 1; i < 8; i += 2) I.ns(t + i * e, .04, .03, 8000, 'highpass'); };
  const club = (() => { // 放學後的社團教室
    const A = '72:1 74:1 76:2 72:1 69:3|74:1 76:1 77:2 76:1 74:3|79:2 76:1 74:1 71:2 74:2|72:6 0:1 71:1|72:1 74:1 76:2 72:1 69:3|74:2 79:2 77:1 76:1 74:2|76:6 0:2|0:4 79:1 77:1 76:1 74:1', a = 'F7M G Em7 Am F7M G C C', B = '72:1 74:1 76:2 81:2 79:2|79:1 77:1 76:1 74:1 74:4|76:1 79:1 83:2 79:1 76:3|81:2 79:1 76:1 72:4|74:1 76:1 77:2 81:2 77:2|79:1 77:1 76:1 74:1 71:2 74:2|72:6 0:2|0:8', b = 'F7M G Em7 Am Dm7 G7 C C';
    return tune(.3, [[A, a, L.piano], [B, b, L.duo], [A, a, L.flute], [B, b, L.duo]], (c, t, n, e, k) => pop(c, t, n, e, k, k < 8));
  })();
  const porch = (() => { // 夏日緣廊
    const A = '74:2 76:1 79:3 76:2|74:4 69:2 71:2|71:2 74:1 76:3 74:2|76:4 74:2 72:2|74:2 76:1 79:3 83:2|81:6 78:2|79:2 76:2 74:2 72:2|74:8', a = 'G D Em C G D C D', B = '79:3 78:1 76:4|74:3 76:1 78:4|76:2 79:2 84:2 83:2|83:4 79:4|76:2 79:1 76:3 74:2|74:2 76:1 78:3 81:2|79:6 0:2|0:8', b = 'Em Bm C G C D G G';
    return tune(.36, [[A, a, L.guitar], [B, b, L.low], [A, a, L.piano], [B, b, L.low]], (c, t, n, e, k) => { I.bass(c[0], t, 4 * e, .2); const s = [0, 1, 3, 2, 1, 2, 3, 2]; for (let i = 1; i < n; i++) I.pluck(c[s[i]], t + i * e + (i % 2 ? e * .1 : 0), .7, .045); if (k % 4 === 2) I.box(pick([91, 95, 98]), t + e * pick([1, 3, 5]), 2.5, .025); I.ns(t + 4 * e, .1, .02, 5000, 'highpass'); }); // 高音是風鈴
  })();

  /* 咖啡館和讀書用的曲子：原創，寫法同上。和弦用爵士配法：低音彈根音，上面彈三、五、七、九音。
     有搖擺感的曲子一拍切三格（一小節 12 或 9 格），其他一格是八分音符 */
  const JZ = { '7M': [4, 7, 11, 14], m7: [3, 7, 10, 14], '7': [4, 7, 10, 14], m6: [3, 7, 9, 14], 'm7b5': [3, 6, 10, 12] };
  const jazz = x => { const [, a, b, k] = x.match(/^([A-G])([#b]?)(.*)$/), r = (ROOT[a] + (b === '#' ? 1 : b ? 11 : 0)) % 12, q = JZ[k]; return Object.assign([36 + r, ...q.map(i => 53 + (r + i + 7) % 12).sort((p, z) => p - z)], { th: q[0], fi: q[1] }); };
  const low = (c, i) => { const m = c[0] + i; return m > 50 ? m - 12 : m; }; // 貝斯別彈太高
  const walk = (c, t, n, e, nx, v = .2) => { const to = nx[0] + (nx[0] > c[0] ? -1 : 1), b = n > 6 ? [c[0], low(c, c.th), low(c, c.fi), to] : [c[0], to]; b.forEach((m, i) => I.bass(m, t + i * 3 * e, 2.7 * e, i ? v * .85 : v)); };
  const brush = (t, n, e, v = 1) => { for (let i = 0; i < n; i += 3) { const two = i % 6 === 3; I.ns(t + i * e, two ? .2 : .13, (two ? .026 : .016) * v, two ? 3800 : 5600); if (two) I.ns(t + (i + 2) * e, .07, .012 * v, 6200); } }; // 鼓刷
  const comp = (k, c, t, at, d, v) => c.slice(1).forEach((m, i) => I[k](m, t + at + i * .012, d, v));
  const Q = { piano: (m, t, d) => I.piano(m, t, d + .35, .125), soft: (m, t, d) => I.piano(m, t, d + 1.1, .105), ep: (m, t, d) => I.ep(m, t, d + .3, .12), guitar: (m, t, d) => I.pluck(m, t, d + .5, .13), flute: (m, t, d) => I.flute(m, t, d, .078), kal: (m, t, d) => I.kalimba(m, t, d + .8, .125), harp: (m, t, d) => I.harp(m, t, d + 1, .13) };
  const corner = (() => { // 街角咖啡館：搖擺鋼琴三重奏
    const h = '72:3 69:2 72:1 76:6|74:2 72:1 69:3 65:6|70:3 74:2 70:1 77:6|76:2 74:1 70:3 67:6|72:3 76:2 79:1 76:6|78:2 76:1 74:3 72:6|', A = h + '70:3 74:2 77:1 74:3 70:3|72:2 74:1 76:3 67:3 0:3', a = 'F7M Dm7 Gm7 C7 Am7 D7 Gm7 C7', E = h + '74:3 70:3 76:3 74:3|69:9 0:3', z = 'F7M Dm7 Gm7 C7 Am7 D7 Gm7/C7 F7M';
    const B = '74:3 77:3 81:6|79:3 77:3 73:6|76:3 72:3 79:6|78:2 79:1 78:3 72:6|74:3 77:2 74:1 70:6|76:2 77:1 76:3 70:3 67:3|69:3 72:3 78:3 74:3|70:3 74:3 76:3 72:3', b = 'Bb7M Bbm6 Am7 D7 Gm7 C7 F7M/D7 Gm7/C7';
    return tune(.19, [[A, a, Q.piano], [E, z, Q.piano], [B, b, Q.piano], [E, z, Q.piano], [A, a, Q.guitar], [E, z, Q.guitar], [B, b, Q.piano], [E, z, Q.piano]], (c, t, n, e, k, nx) => { walk(c, t, n, e, nx); brush(t, n, e); const g = k > 31 && k < 48 ? 'piano' : 'pluck'; for (const x of n < 12 ? [2] : [[0, 5], [2, 9], [0, 8], [5]][k % 4]) comp(g, c, t, x * e, .4, .036); }, jazz);
  })();
  const latte = (() => { // 拿鐵拉花：慢巴薩諾瓦
    const A = '78:3 76:1 73:4|74:1 76:1 78:2 81:4|79:3 78:1 74:4|76:1 78:1 79:2 73:4|71:2 74:2 79:3 78:1|76:3 78:1 76:2 73:2|78:6 0:2|75:2 78:2 81:2 0:2', a = 'D7M D7M Em7 A7 Em7 A7 D7M B7', B = '83:3 81:1 78:4|82:3 79:1 76:4|81:3 78:1 76:4|75:1 76:1 78:2 81:4|79:3 78:1 74:4|73:1 74:1 76:2 79:4|78:4 76:2 73:2|74:6 0:2', b = 'G7M Gm6 F#m7 B7 Em7 A7 D7M D7M';
    return tune(.25, [[A, a, Q.flute], [A, a, Q.piano], [B, b, Q.flute], [A, a, Q.piano], [B, b, Q.piano], [A, a, Q.flute], [B, b, Q.flute]], (c, t, n, e, k) => { [[0, 0, 2.7], [3, 1, .9], [4, 1, 2.7], [7, 0, .8]].forEach(([x, f, d]) => I.bass(f ? low(c, c.fi) : c[0], t + x * e, d * e, x % 4 ? .13 : .2)); for (const x of k % 2 ? [2, 5] : [0, 3, 6]) comp('pluck', c, t, x * e, e * 1.7, .05); for (let i = 0; i < n; i++) I.ns(t + i * e, .05, i % 2 ? .009 : .015, 7000, 'highpass'); }, jazz);
  })();
  const window3 = (() => { // 雨天靠窗的位子：慢圓舞曲
    const A = '76:6 72:3|74:6 71:3|69:3 72:3 76:3|79:7 0:2|77:6 74:3|76:3 72:3 69:3|71:3 74:3 77:3|76:3 71:3 68:3', a = 'Am7 Em7 F7M C7M Dm7 Am7 Bm7b5 E7', E = '76:6 72:3|74:6 71:3|69:3 72:3 76:3|79:7 0:2|77:6 74:3|76:3 71:3 74:3|72:6 71:3|69:7 0:2', z = 'Am7 Em7 F7M C7M Dm7 E7 Am7 Am7', B = '81:6 79:3|77:3 74:3 71:3|79:6 76:3|76:6 72:3|74:3 77:3 81:3|79:3 77:3 71:3|76:6 74:3|71:3 74:3 80:3', b = 'F7M G7 Em7 Am7 Dm7 G7 C7M E7';
    return tune(.215, [[A, a, Q.piano], [E, z, Q.piano], [B, b, Q.piano], [E, z, Q.piano], [A, a, Q.ep], [E, z, Q.ep], [B, b, Q.piano], [E, z, Q.piano]], (c, t, n, e, k) => { I.bass(c[0], t, 5.5 * e, .2); if (k % 2) I.bass(low(c, c.fi), t + 6 * e, 2.6 * e, .14); const g = k > 31 && k < 48 ? 'piano' : 'ep'; comp(g, c, t, 3 * e, e * 2.2, .036); comp(g, c, t, (k % 4 === 3 ? 5 : 6) * e, e * 2.2, .03); for (const x of [0, 3, 6]) I.ns(t + x * e, .16, x ? .017 : .01, 4400); }, jazz);
  })();
  const second = (() => { // 午後第二杯：慵懶的電鋼琴
    const A = '74:5 70:1 67:6|69:3 72:3 66:6|70:5 74:1 77:6|75:3 72:3 74:3 70:3|79:5 77:1 74:6|72:3 69:3 66:3 69:3|70:9 0:3|0:12', a = 'Eb7M D7 Gm7 Fm7/Bb7 Eb7M D7 Gm7 Gm7', B = '75:6 79:6|77:3 75:3 72:6|74:9 72:3|70:6 74:6|75:3 74:3 72:3 70:3|69:6 72:6|74:9 0:3|72:6 74:6', b = 'Cm7 F7 Bb7M Gm7 Cm7 D7 Gm7 Fm7/Bb7';
    return tune(.26, [[A, a, Q.ep], [A, a, Q.guitar], [B, b, Q.ep], [A, a, Q.piano]], (c, t, n, e, k, nx) => { I.bass(c[0], t, Math.min(5, n) * e, .21); if (n > 6) { I.bass(low(c, c.fi), t + 8 * e, 2.6 * e, .15); I.bass(nx[0] + (nx[0] > c[0] ? -1 : 1), t + 11 * e, e, .1); } const g = k > 15 && k < 24 ? 'piano' : k < 8 ? 'pluck' : 'ep'; comp(g, c, t, 0, e * 4.5, .04); if (n > 6) comp(g, c, t, 8 * e, e * 3, .032); for (let x = 0; x < n; x += 6) { I.kick(t + x * e, .17); I.ns(t + (x + 3) * e, .16, .04, 2300); } for (let x = 0; x < n; x += 3) { I.ns(t + x * e, .05, .013, 7600, 'highpass'); I.ns(t + (x + 2) * e, .04, .008, 7600, 'highpass'); } }, jazz);
  })();
  const closing = (() => { // 打烊前的吉他：吉他和低音提琴
    const h = '74:3 76:1 78:4|78:2 76:2 74:4|76:3 74:1 71:4|72:2 74:2 78:4|79:3 78:1 76:4|', A = h + '74:2 76:2 79:4|76:4 72:4|74:6 0:2', a = 'G7M Bm7 C7M D7 Em7 C7M Am7 D7', E = h + '76:2 74:2 72:4|66:2 69:2 72:4|71:6 0:2', z = 'G7M Bm7 C7M D7 Em7 Am7 D7 G7M', B = '83:4 79:4|81:2 78:2 74:4|79:3 78:1 76:4|74:6 71:2|72:2 76:2 79:4|78:4 74:4|76:2 79:2 83:4|81:6 0:2', b = 'Em7 Bm7 C7M G7M Am7 Bm7 C7M D7';
    return tune(.41, [[A, a, Q.guitar], [E, z, Q.guitar], [B, b, Q.guitar], [E, z, Q.guitar]], (c, t, n, e, k) => { I.bass(c[0], t, 3.8 * e, .18); I.bass(low(c, c.fi), t + 4 * e, 3.4 * e, .12); (k % 2 ? [2, 3, 1, 4, 2, 3] : [1, 2, 3, 2, 4, 3]).forEach((j, i) => I.pluck(c[j], t + [1, 2, 3, 5, 6, 7][i] * e, 1.3, .05)); }, jazz);
  })();
  const pages = (() => { // 翻頁之間：安靜的鋼琴
    const A = '81:6 79:2|76:8|74:6 77:2|72:8|77:6 76:2|72:4 76:4|74:4 70:4|67:8', a = 'F7M Am7 Bb7M F7M Dm7 Am7 Bb7M C7', B = '82:6 81:2|79:8|76:6 72:2|77:8|74:4 82:4|84:6 79:2|81:4 77:4|76:8', b = 'Gm7 C7 F7M Dm7 Gm7 Am7 Bb7M C7';
    return tune(.37, [[A, a, Q.soft], [B, b, Q.soft], [A.replace(/\d+(?=:)/g, x => x - 12), a, Q.soft], [B, b, Q.soft], [A, a, Q.soft]], (c, t, n, e, k) => { I.piano(c[0], t, n * e, .1); const o = k > 15 && k < 24 ? 12 : 0; [0, 2, 3, 4, 3, 2, 3, 2].forEach((j, i) => { if (j) I.piano(c[j] + o, t + i * e, 1.9, i === 4 ? .046 : .038); }); }, jazz);
  })();
  const library = (() => { // 圖書館的下午：弦樂墊底，沒有鼓
    const A = '79:4 77:4|75:8|72:2 75:2 79:4|77:8|82:4 77:4|79:4 75:4|80:4 72:4|74:6 0:2', a = 'Eb7M Cm7 Ab7M Bb7 Gm7 Cm7 Fm7 Bb7', B = '75:4 72:4|74:4 70:4|72:2 75:2 80:4|79:8|84:4 79:4|82:4 77:4|80:2 79:2 77:4|75:6 0:2', b = 'Ab7M Gm7 Fm7 Eb7M Ab7M Gm7 Fm7/Bb7 Eb7M';
    return tune(.42, [[A, a, Q.ep], [B, b, Q.flute], [A, a, Q.piano], [B, b, Q.ep]], (c, t, n, e, k) => { I.bass(c[0], t, n * e * .95, .16); c.slice(1).forEach(m => I.pad(m, t, n * e * 1.05, .0115)); [1, 3, 2, 4].slice(0, n / 2).forEach((j, i) => I[k > 7 && k < 24 ? 'ep' : 'harp'](c[j], t + (i * 2 + 1) * e, 1.6, .036)); }, jazz);
  })();
  const slow = (() => { // 慢慢寫：木吉他慢節拍
    const A = '72:3 76:3 79:6|78:5 76:1 74:6|72:3 69:3 76:6|74:3 71:3 68:6|69:3 72:3 76:6|81:5 78:1 74:6|72:6 71:6|69:9 0:3', a = 'Am7 D7 F7M E7 Am7 D7 F7M/E7 Am7', B = '77:6 74:6|71:3 74:3 77:6|76:9 74:3|72:6 69:6|74:3 77:3 81:6|80:6 76:6|79:3 76:3 72:6|76:9 0:3', b = 'Dm7 G7 C7M F7M Bm7b5 E7 Am7 Am7';
    return tune(.25, [[A, a, Q.guitar], [B, b, Q.piano], [A, a, Q.ep], [B, b, Q.guitar], [A, a, Q.guitar]], (c, t, n, e, k) => { I.bass(c[0], t, Math.min(6, n) * e, .21); if (n > 6) I.bass(low(c, c.fi), t + 8 * e, 3 * e, .14); comp(k > 15 && k < 24 ? 'piano' : 'ep', c, t, 0, e * 5, .036); if (n > 6) comp('ep', c, t, 8 * e, e * 3, .026); I.kick(t, .2); if (n > 6) I.kick(t + 8 * e, .13); for (let x = 3; x < n; x += 6) I.ns(t + x * e, .13, .045, 2000); for (let x = 0; x < n; x += 3) I.ns(t + (x + (x % 6 ? 2 : 0)) * e, .04, .011, 7600, 'highpass'); }, jazz);
  })();
  const lamp = (() => { // 檯燈下：鋼琴和豎琴
    const h = '78:4 76:2|74:6|71:2 74:2 78:2|76:6|', A = h + '81:4 78:2|74:4 78:2|79:4 78:2|76:6', a = 'D7M Bm7 G7M A7 F#m7 Bm7 Em7 A7', E = h + '79:4 78:2|76:4 74:2|74:6|0:6', z = 'D7M Bm7 G7M A7 G7M Gm6 D7M D7M', B = '79:2 83:2 86:2|85:4 81:2|81:2 78:2 76:2|78:6|83:4 81:2|79:4 76:2|78:4 76:2|74:6', b = 'Em7 A7 F#m7 Bm7 G7M A7 D7M D7M';
    return tune(.32, [[A, a, Q.soft], [E, z, Q.soft], [B, b, Q.harp], [E, z, Q.soft], [A, a, Q.harp], [E, z, Q.harp], [B, b, Q.soft], [E, z, Q.soft]], (c, t, n, e, k) => { const g = k > 15 && k < 24 || k > 31 && k < 48 ? 'piano' : 'harp'; I.bass(c[0], t, n * e, .15); [1, 2, 3, 4, 3, 2].forEach((j, i) => I[g](c[j], t + i * e, 1.5, i % 3 ? .036 : .046)); }, jazz);
  })();
  const chapter = (() => { // 讀完這一章：拇指琴，明亮一點
    const A = '76:1 79:1 83:2 79:4|74:1 76:1 79:2 71:4|72:1 76:1 81:2 79:4|77:2 74:2 71:4|72:1 76:1 79:2 76:4|74:1 79:1 83:4 79:2|81:2 79:2 76:2 72:2|74:6 0:2', a = 'C7M Em7 F7M G7 Am7 Em7 F7M G7', B = '84:4 81:4|83:4 79:4|81:2 77:2 74:4|76:8|81:2 84:2 79:4|83:2 79:2 74:4|77:2 74:2 71:2 74:2|72:6 0:2', b = 'F7M Em7 Dm7 C7M F7M Em7 Dm7/G7 C7M';
    return tune(.33, [[A, a, Q.kal], [B, b, Q.piano], [A, a, Q.guitar], [B, b, Q.kal], [A, a, Q.piano], [B, b, Q.kal]], (c, t, n, e, k) => { I.bass(c[0], t, Math.min(3.6, n) * e, .19); if (n > 4) I.bass(low(c, c.fi), t + 4 * e, 3 * e, .13); [0, 1, 3, 2, 4, 2, 3, 2].slice(0, n).forEach((j, i) => { if (j) I.pluck(c[j], t + i * e, .8, .042); }); for (let i = 2; i < n; i += 4) I.ns(t + i * e, .09, .02, 5200, 'highpass'); }, jazz);
  })();

  const tracks = [
    { name: '爐邊慢板', use: 'ep bass piano', note: 'Lo-fi 節拍', bar: lofi([[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62]], 70, [72, 74, 76, 79, 81, 84]) },
    { name: '雪夜鋼琴', use: 'piano', note: '緩慢的琶音', bar: (n, t) => { const c = [[45, 52, 57, 60, 64], [41, 53, 57, 60, 65], [48, 55, 60, 64, 67], [43, 55, 59, 62, 67]][n % 4], b = .52; I.piano(c[0], t, 4, .13); [1, 2, 3, 4, 3, 2].forEach((k, i) => I.piano(c[k], t + i * b + Math.random() * .02, 2.2, .07 + Math.random() * .02)); if (n % 2 || Math.random() < .5) { I.piano(pick([76, 79, 81, 84, 72]), t + b * pick([0, 2, 3]), 3, .1); if (Math.random() < .5) I.piano(pick([74, 76, 79]), t + b * 5, 2.5, .075); } return b * 6; } },
    { name: '平安夜', use: 'box', note: '聖誕，音樂盒', bar: (n, t) => { const e = .36, k = n % 24; let at = 0; for (const [m, d] of SILENT[k]) { if (m) I.box(m + 12, t + at * e, d * e + 1, .13); at += d; } const c = CH[SCH[k]]; [0, 1, 2, 3, 2, 1].forEach((j, i) => I.box(c[j] + 12, t + i * e, 1.2, .045)); return e * 6; } },
    { name: '深夜電台', use: 'ep bass piano', note: '爵士三重奏', bar: (n, t) => { const b = 60 / 84, c = [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 55, 60, 61, 67]][n % 4], sw = b * .66; [0, 7, 12, 11].forEach((k, i) => I.bass(c[0] + (i ? k : 0) - (i === 3 && n % 2 ? 1 : 0), t + b * i, b * .9, .22)); const h = pick([[0], [0, 2.66], [.66, 3], [1, 2.66]]); h.forEach(x => c.slice(1).forEach((m, i) => I.ep(m, t + b * x + i * .01, b * 1.4, .06))); for (let i = 0; i < 4; i++) { I.ns(t + b * i, .12, .035, 6500, 'highpass'); if (i % 2) { I.ns(t + b * i + sw, .06, .025, 6500, 'highpass'); I.ns(t + b * i, .22, .035, 2400); } } if (n % 4 > 0) { let m = pick([72, 74, 76, 79]); for (let i = 0; i < 6; i++) if (Math.random() < .55) { m += pick([-3, -2, 2, 3, 0]); m = Math.max(69, Math.min(84, m)); const s = [69, 71, 72, 74, 76, 77, 79, 81, 83, 84]; m = s.reduce((a, x) => Math.abs(x - m) < Math.abs(a - m) ? x : a); I.piano(m, t + b * Math.floor(i / 2 + 1) + (i % 2 ? sw : 0), .9, .075); } } return b * 4; } },
    { name: '極光', use: 'pad box', note: '無節拍長音', bar: (n, t) => { const c = [[45, 57, 64, 71], [41, 60, 64, 69], [48, 55, 64, 71], [40, 59, 62, 67]][n % 4]; c.forEach(m => I.pad(m, t, 8, .03)); for (let i = 0; i < 3; i++) if (Math.random() < .7) I.box(pick([76, 79, 83, 84, 88]), t + 1 + Math.random() * 6, 4, .035); return 8; } },
    { name: '聖誕組曲', use: 'ep bass box piano', note: '聖誕，五首連播' }, { name: 'Jingle Bells', use: 'ep bass', note: '聖誕，雪橇鈴', bar: jingle }, { name: 'We Wish You a Merry Christmas', use: 'box bass ep', note: '聖誕，音樂盒', bar: wish }, { name: 'Deck the Halls', use: 'piano box bass ep', note: '聖誕，鋼琴', bar: deck }, { name: 'O Christmas Tree', use: 'piano bass', note: '聖誕，鋼琴', bar: tannen },
    { name: '森林晨光', use: 'flute kalimba bass', note: '森林，長笛與鳥鳴', bar: dawn }, { name: '苔蘚小徑', use: 'harp flute box pad kalimba bass', note: '森林，豎琴圓舞曲', bar: moss },
    { name: '異世界酒館', use: 'pluck flute bass', note: '異世界，魯特琴舞曲', bar: tavern }, { name: '精靈之湖', use: 'flute box pad harp bass', note: '異世界，豎琴', bar: lake },
    { name: '放學後的社團教室', use: 'piano box flute ep bass', note: '動漫，輕快', bar: club }, { name: '夏日緣廊', use: 'pluck flute piano box bass', note: '動漫，吉他與風鈴', bar: porch },
    { name: '街角咖啡館', use: 'piano pluck bass', note: '咖啡館，搖擺鋼琴', lv: 0.9, bar: corner }, { name: '拿鐵拉花', use: 'flute piano pluck bass', note: '咖啡館，巴薩諾瓦', lv: 0.9, bar: latte }, { name: '雨天靠窗的位子', use: 'piano ep bass', note: '咖啡館，慢圓舞曲', bar: window3 }, { name: '午後第二杯', use: 'ep pluck piano bass', note: '咖啡館，慵懶電鋼琴', bar: second }, { name: '打烊前的吉他', use: 'pluck bass', note: '咖啡館，吉他與低音提琴', lv: 1.4, bar: closing },
    { name: '翻頁之間', use: 'piano', note: '讀書，安靜鋼琴', lv: 1.3, bar: pages }, { name: '圖書館的下午', use: 'ep flute piano pad harp bass', note: '讀書，弦樂與電鋼琴', lv: 1.15, bar: library }, { name: '慢慢寫', use: 'pluck piano ep bass', note: '讀書，木吉他慢節拍', bar: slow }, { name: '檯燈下', use: 'piano harp bass', note: '讀書，鋼琴與豎琴', lv: 1.35, bar: lamp }, { name: '讀完這一章', use: 'kalimba piano pluck bass', note: '讀書，拇指琴', lv: 1.08, bar: chapter }
  ];
  { const silent = tracks.find(t => t.name === '平安夜').bar; silent.len = 24; const set = [jingle, silent, wish, tannen, deck], all = set.reduce((a, x) => a + x.len, 0); tracks.find(t => t.name === '聖誕組曲').bar = Object.assign((n, t) => { let k = n % all; for (const x of set) { if (k < x.len) return x(k, t) + (k === x.len - 1 ? 1.6 : 0); k -= x.len; } }, { len: all }); } // 每首之間停一下
  const own = []; let idx = 0, playing = false, startAt = 0, repeat = true, cb = () => { };
  const list = () => [...tracks, ...own];
  // 聖誕曲只在冬天（12 到 2 月）出現，其他月份收起來，切歌時也跳過
  const away = t => /^聖誕/.test(t.note || '') && ![11, 0, 1].includes(new Date().getMonth());
  const step = d => { const L = list(); let i = idx; do i = (i + d + L.length) % L.length; while (away(L[i])); play(i); };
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
      tg.verb = off.createGain(); tg.gain.value = tg.verb.gain.value = tr.lv || 1; for (const [n, c] of [[tg, 0], [tg.verb, 1]]) { n.channelCount = 1; n.channelCountMode = 'explicit'; n.connect(mix, 0, c); } mix.connect(off.destination); ac = off; trackGain = tg;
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
  const loud = () => vol.music * (settable ? fade : fade > .8 ? 1 : fade > .5 ? .6 : fade > .25 ? .3 : .12); // iPhone 要重做檔案才能變小聲，所以只分四段
  const fileVol = () => { if (settable) { file.volume = Math.min(1, loud()); return; } if (!song || !song.pcm || song.k === loud()) return; clearTimeout(volTimer); volTimer = setTimeout(() => { if (!song || !song.pcm || song.k === loud()) return; song.k = loud(); swap(wav(song.pcm, GAIN * song.k), file.currentTime); }, 250); };
  function swap(url, at) { // 換檔案但接著同一個位置
    const old = file.dataset.url; file.dataset.url = url; file.src = url; file.onloadedmetadata = () => { if (at) try { file.currentTime = at % (file.duration || 1e9); } catch { } }; if (old && old !== cur?.url && old.startsWith('blob:') && file.dataset.own !== '1') URL.revokeObjectURL(old); file.dataset.own = '';
    return playing ? file.play() : Promise.resolve();
  }
  function meta() {
    const M = navigator.mediaSession; if (!M || !file || !cur) return;
    try { M.metadata = new MediaMetadata({ title: cur.name, artist: info, album: '小木屋', artwork: artUrl ? [{ src: artUrl, sizes: '512x512', type: 'image/png' }] : [] }); M.playbackState = playing ? 'playing' : 'paused'; for (const [k, f] of [['play', () => play()], ['pause', () => pause()], ['nexttrack', () => step(1)], ['previoustrack', () => step(-1)]]) M.setActionHandler(k, f); } catch { }
  }
  const quiet = () => { const n = SR / 2; return wav(new Int16Array(n * 2), 1); };
  function mkFile() {
    if (file) return; file = new Audio(); file.preload = 'auto'; file.setAttribute('playsinline', '');
    file.onended = () => { if (playing && cur?.url) step(1); };
    file.ontimeupdate = () => { if (playing && song && !cur?.url && !repeat && Date.now() - startAt > 240000) step(1); };
    file.onpause = () => setTimeout(() => { if (playing && song && song.tr === cur && file.paused && !file.ended) { playing = false; cb(); meta(); } }, 400); // 來電或系統按了暫停
  }
  function playFile() {
    const id = ++seq, tr = cur, hidden = document.hidden; mkFile();
    const mine = () => id === seq && playing && cur === tr;
    if (tr.url) { song = { tr }; file.loop = repeat; if (settable) file.volume = loud(); if (file.dataset.url !== tr.url) { swap(tr.url).catch(() => { }); file.dataset.own = '1'; } else file.play().catch(() => { }); file.onerror = () => { if (mine()) { playing = false; cb('error'); } }; return meta(); }
    file.onerror = null; file.loop = true;
    if (song && song.tr === tr && song.pcm) { fileVol(); file.play().catch(() => { }); return meta(); }
    if (!hidden) { if (!song || !song.quiet) { song = { tr: null, quiet: 1 }; swap(quiet()).catch(() => { }); } live(); } // 先放無聲檔取得播放權，同時即時演奏
    meta();
    need(tr).then(() => mine() ? render(tr, mine) : null).then(async pcm => {
      if (!pcm || !mine()) return; const k = loud(), url = wav(pcm, settable ? GAIN : GAIN * k); song = { tr, pcm, k }; if (settable) file.volume = k;
      const at = trackGain ? Math.max(0, ac.currentTime - live0) : 0;
      try { await swap(url, at); if (!mine()) return; if (trackGain) { const d = ac.currentTime - live0; if (tr.bar.len && Math.abs(d % file.duration - file.currentTime) > .06) file.currentTime = d % file.duration; } stopLive(); cb('ready'); } catch { song = null; } // 換不過去就維持即時演奏
      meta();
    }).catch(() => { if (mine()) song = null; });
  }
  function stopLive() { liveId++; clearInterval(timer); timer = 0; if (trackGain) { const g = trackGain; g.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { g.disconnect(); g.verb.disconnect(); }, 1500); trackGain = null; } }
  function stopTrack() { stopLive(); if (el) el.pause(); }
  function live() {
    stopLive(); const tr = cur, id = ++liveId, go = () => { if (id === liveId && playing && cur === tr) begin(); }; if (!(tr.use || '').split(' ').some(k => k && !SMP[k])) return go();
    const slow = setTimeout(() => id === liveId && playing && cb('loading'), 700); Promise.race([need(tr), new Promise(q => setTimeout(q, 12000))]).then(() => { clearTimeout(slow); go(); }); // 先等樂器載好；太久就先用合成音
  }
  let liveId = 0;
  function begin() {
    trackGain = ac.createGain(); trackGain.verb = ac.createGain(); trackGain.gain.value = trackGain.verb.gain.value = cur.lv || 1; trackGain.connect(bus.music); trackGain.verb.connect(verb); bar = 0; live0 = next = ac.currentTime + .12;
    const tick = () => { if (!repeat && !file && Date.now() - startAt > 240000) return step(1); if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + 2.5) next += cur.bar(bar++, next); }; tick(); timer = setInterval(tick, 300);
  }
  function play(i = idx) {
    init(); stopTrack(); const L = list(); idx = (i + L.length) % L.length; cur = L[idx]; playing = true; startAt = Date.now(); if (!ambience) { ambience = true; applyVol(); }
    if (bg) playFile();
    else if (cur.url) {
      if (!el) { el = new Audio(); ac.createMediaElementSource(el).connect(bus.music); el.onended = () => playing && step(1); el.onerror = () => { if (cur && cur.url && playing) { playing = false; cb('error'); } }; }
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
    if (k === 'cat') { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = purrBuf(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1, t + .15); g.gain.setValueAtTime(1.1, t + 2); g.gain.linearRampToValueAtTime(0, t + 2.8); chain(s, g, tg); s.start(t); s.stop(t + 2.9); }
    if (k === 'door') { for (let i = 0; i < 7; i++) tone('sawtooth', 150 + Math.sin(i * 1.7) * 40 + i * 9, t + i * .075, .07, .035, { to: tg, wet: 0, lp: 900 }); n(t + .6, .16, .5, 170); }
    if (k === 'knock') for (const d of [0, .22, .44]) { tone('sine', 150, t + d, .09, .3, { to: tg, wet: 0, lp: 700 }); n(t + d, .03, .5, 260); }
    if (k === 'page') leaf(tg, 1); if (k === 'pour') for (let i = 0; i < 12; i++) tone('sine', 420 + i * 28 + Math.random() * 90, t + i * .07, .08, .08, { to: tg, wet: 0 });
    if (k === 'click') tone('square', 880, t, .04, .04, { to: tg, wet: 0 });
  }
  return { init, get ready() { return !!ac && ac.state === 'running'; }, get warm() { return warm; }, set warm(k) { setWarm(k); }, play, step, away, get fade() { return fade; }, set fade(v) { fade = v; applyVol(); }, pause, bell, fx, vol, applyVol, list, own, get idx() { return idx; }, set idx(v) { idx = v; }, get playing() { return playing; }, get cur() { return list()[idx]; }, get ambience() { return ambience; }, set ambience(v) { if (v) init(); ambience = v; applyVol(); }, set draft(v) { draft = v; applyVol(); }, get repeat() { return repeat; }, set repeat(v) { repeat = v; if (el) el.loop = v; if (file && cur?.url) file.loop = v; }, set bg(v) { setBg(v); }, get bg() { return bg; }, get bgReady() { return !!(song && song.tr === cur && file && !file.paused); }, setInfo(t, art) { info = t; if (art) artUrl = art; meta(); }, onchange: h => cb = h, removeOwn(i) { const o = own[i - tracks.length]; if (!o) return; if (idx === i) { pause(); idx = 0; } else if (idx > i) idx--; own.splice(i - tracks.length, 1); URL.revokeObjectURL(o.url); cb(); }, builtin: tracks.length };
})();
