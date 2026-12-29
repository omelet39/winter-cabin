// 雲端同步：Google 登入（Firebase Auth）＋每人一份資料（Firestore 的 cabins/{uid}）。
// 沒填 CONFIG 就整個關閉，畫面上也不會出現登入按鈕。這組設定本來就是公開的，保護資料的是 firestore.rules。
const Cloud = (() => {
  const CONFIG = { apiKey: 'AIzaSyBzdxqTIJWnOvJonJEfbIhEtcKgzwq2NBE', authDomain: 'winter-cabin-36e97.firebaseapp.com', projectId: 'winter-cabin-36e97', appId: '1:41221768567:web:491ff1871b60c26af54d72' };

  /* ---------- 合併 ----------
     base 是上次同步完的樣子。兩邊各自跟 base 比，就知道是誰改了什麼：
     數字把兩邊增加的加起來；清單逐項比對，刪掉的不會又跑回來；其他設定以有改的那邊為準。
     第一次登入沒有 base：數字取大的（避免用備份搬過的資料被算兩次），清單合在一起，設定以雲端為準。 */
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join() + '}' : JSON.stringify(v) ?? 'null';
  const eq = (a, b) => canon(a) === canon(b), own = (o, k) => !!o && Object.hasOwn(o, k);
  const num = (b, l, r) => b === undefined ? Math.max(l || 0, r || 0) : Math.max(0, (r || 0) + (l || 0) - b);
  const map = (has, b, l, r, both) => {
    const o = {}; b ||= {}; l ||= {}; r ||= {};
    for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
      const L = own(l, k), R = own(r, k), B = has && own(b, k);
      if (L && R) o[k] = both ? both(B ? b[k] : undefined, l[k], r[k]) : B ? eq(l[k], b[k]) ? r[k] : l[k] : has ? l[k] : r[k];
      else if (!B || !eq(L ? l[k] : r[k], b[k])) o[k] = L ? l[k] : r[k]; // 只有一邊有：新加的留著；另一邊刪掉而這邊沒動過，就是刪掉了
    }
    return o;
  };
  const byId = (a, f = x => x.id) => Object.fromEntries((a || []).map(x => ['#' + f(x), x]));
  const late = (a, b) => { const n = d => String(d || '0-0-0').split('-').reduce((s, x) => s * 100 + +x, 0); return n(a) >= n(b) ? a : b; };
  const DEF = { name: '小木屋', look: 'boy', wear: {}, kitty: { coat: 'orange' }, cfg: { focus: 25, short: 5, long: 15, every: 4, auto: true }, nightMin: 30, nightMix: true, cur: null };
  function merge(base, l, r) {
    const has = !!base, b = base || {}, o = {}, z = v => has ? v || 0 : undefined;
    const list = (k, id, sort) => { const a = Object.values(map(has, byId(b[k], id), byId(l[k], id), byId(r[k], id))); return sort ? a.sort(sort) : a; };
    o.log = map(has, b.log, l.log, r.log, (B, L, R) => ({ n: num(z(B?.n), L.n, R.n), m: num(z(B?.m), L.m, R.m) })); for (const k in o.log) if (!o.log[k].n) delete o.log[k];
    const lb = l.bond || {}, rb = r.bond || {}, bb = b.bond || {}, d = late(lb.d, rb.d);
    o.bond = { p: num(has ? bb.p || 0 : undefined, lb.p, rb.p), d: d || '', pet: Math.max(lb.d === d ? lb.pet || 0 : 0, rb.d === d ? rb.pet || 0 : 0), gifts: map(has, bb.gifts, lb.gifts, rb.gifts, (B, L, R) => ({ n: num(z(B?.n), L.n, R.n), d: late(L.d, R.d) === L.d ? R.d : L.d })) };
    const lm = l.mail || {}, rm = r.mail || {}, bm = b.mail || {}, seen = byId([...(rm.box || []), ...(lm.box || [])], x => x.i);
    o.mail = { box: Object.values(seen).sort((x, y) => x.d === y.d ? 0 : late(x.d, y.d) === x.d ? 1 : -1), d: late(lm.d, rm.d) || '', fresh: has ? (lm.fresh === bm.fresh ? rm.fresh : lm.fresh) || 0 : Math.max(lm.fresh || 0, rm.fresh || 0) };
    o.notes = list('notes', undefined, (x, y) => x.t - y.t); o.yt = list('yt', undefined, (x, y) => x.t - y.t); o.mix = list('mix', canon).slice(0, 8); o.mix0 = l.mix0 && r.mix0 ? map(has && !!b.mix0, b.mix0, l.mix0, r.mix0) : l.mix0 || r.mix0;
    for (const k of ['name', 'look', 'nightMin', 'nightMix', 'cur']) o[k] = l[k] === undefined ? r[k] : r[k] === undefined ? l[k] : has ? eq(l[k], b[k]) ? r[k] : l[k] : eq(r[k], DEF[k]) ? l[k] : r[k];
    for (const k of ['wear', 'kitty', 'cfg']) o[k] = has ? map(true, b[k], l[k], r[k]) : !r[k] || eq(r[k], DEF[k]) ? l[k] || r[k] || DEF[k] : r[k];
    return JSON.parse(JSON.stringify(o));
  }

  /* ---------- 連線 ---------- */
  const here = document.currentScript?.src;
  let F, auth, db, loading, user = null, hook = () => { };
  const ready = () => loading ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = new URL('vendor/firebase.min.js?v=1', here || location.href); s.onload = ok; s.onerror = () => { loading = null; s.remove(); no(new Error('offline')); }; document.head.append(s);
  }).then(() => {
    F = Firebase; const { emulator, ...conf } = CONFIG, app = F.initializeApp(conf);
    auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence], popupRedirectResolver: F.browserPopupRedirectResolver }); auth.languageCode = 'zh-TW'; db = F.getFirestore(app);
    if (emulator) { F.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(db, '127.0.0.1', 8080); }
    return new Promise(ok => F.onAuthStateChanged(auth, u => { user = u; hook(u); ok(); }));
  });
  /* 手機：整頁跳到 Google，登入完跳回來。iPhone 會擋掉登入視窗那個中繼網域的暫存資料，所以不能用視窗。
     網址要先加進 Google Cloud 的 OAuth 用戶端「已授權的重新導向 URI」。 */
  const CLIENT = '41221768567-gpa86ehpdg0e1524568m4j20k1htnfba.apps.googleusercontent.com', phone = matchMedia('(pointer: coarse)').matches;
  const jump = why => { // why：login 或 wipe（刪除前確認身分，uid 要對得上才刪）
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem('cabin.auth', JSON.stringify({ state, why, uid: user?.uid, at: Date.now() }));
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: CLIENT, redirect_uri: new URL('.', here).href, response_type: 'token', scope: 'openid email profile', state, prompt: 'select_account', hl: 'zh-TW' })); return new Promise(() => { });
  };
  const back = (() => { // 從 Google 回來：先把網址上的憑證清掉，state 對得上才收
    const h = new URLSearchParams(location.hash.slice(1)); if (!CONFIG || !h.get('state') || !h.get('access_token') && !h.get('error')) return null; history.replaceState(null, '', location.pathname + location.search);
    let w = null; try { w = JSON.parse(localStorage.getItem('cabin.auth')); localStorage.removeItem('cabin.auth'); } catch { } if (!w || w.state !== h.get('state') || Date.now() - w.at > 6e5) return { error: 'state' }; return h.get('error') ? { error: h.get('error') } : { token: h.get('access_token'), why: w.why, uid: w.uid };
  })();
  const land = async () => { await ready(); const r = await F.signInWithCredential(auth, F.GoogleAuthProvider.credential(null, back.token)); back.token = ''; return back.why === 'wipe' && r.user.uid === back.uid; };
  const google = () => { const p = new F.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; };
  const login = () => phone ? jump('login') : F.signInWithPopup(auth, google()); // 要直接接在點擊後面，不然會被當成彈出視窗擋掉
  const ref = () => F.doc(db, 'cabins', user.uid);
  // 讀雲端、合併、有變才寫回去。整段是一個交易，兩台同時存也不會互相蓋掉
  // 每次寫入都留一個記號 _s[這台]，並先用 keep 記在本機。寫成功卻沒收到回應時（斷線、網頁被關），下次看到記號就知道那筆算過了，不會重複加
  const sync = (base0, local0, dev, sent, keep) => Promise.race([new Promise((_, no) => setTimeout(() => no(new Error('slow')), 25000)), F.runTransaction(db, async tx => {
    let base = base0, local = local0;
    const s = await tx.get(ref()); if (!s.exists() && base) throw new Error('gone'); // 在別台刪掉了雲端資料，不要自動傳回去
    let r = {}; if (s.exists()) { const v = s.data(); if (v.v !== 1) throw new Error('newer'); r = JSON.parse(v.data); }
    const { _s: marks = {}, ...plain } = r, hit = sent.find(x => x.id === marks[dev]); if (hit) { local = merge(hit.was, local, hit.out); base = hit.out; } r = plain;
    const out = merge(base, local, r), id = Math.random().toString(36).slice(2, 10), { [dev]: _, ...rest } = marks, text = JSON.stringify({ ...out, _s: { ...Object.fromEntries(Object.entries(rest).slice(-11)), [dev]: id } }); if (new TextEncoder().encode(text).length > 880000) throw new Error('big');
    if (!s.exists() || !eq(out, r)) { const x = { id, was: local0, out }; sent = [...sent, x]; keep(x); tx.set(ref(), { v: 1, data: text, at: F.serverTimestamp() }); } return out;
  })]);
  const wipe = async () => { await F.deleteDoc(ref()); await F.deleteUser(user); }; // 刪掉雲端資料和登入紀錄；太久沒登入會丟出 auth/requires-recent-login
  const again = () => phone ? jump('wipe') : F.reauthenticateWithPopup(user, google());
  return { on: !!CONFIG, merge, eq, ready, login, logout: () => F.signOut(auth), sync, wipe, again, back, land, get user() { return user; }, onuser: f => hook = f, get sdk() { return [F, auth]; } };
})();
if (typeof module !== 'undefined') module.exports = Cloud;
