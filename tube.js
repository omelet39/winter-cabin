// 內嵌 YouTube 播放器（官方 IFrame API）。只在自己的網站上啟用；
// Claude artifact 會擋外部 iframe，file:// 沒有 referrer 會被 YouTube 拒絕，兩者都退回開新分頁。
const Tube = (() => {
  const on = /^https?:$/.test(location.protocol) && !window.claude && !/claude/.test(location.hostname);
  const $ = id => document.getElementById(id);
  let p = null, up = false, api = null, cur = null, playing = false, title = '', idx = 0, errs = 0, repeat = false, vol = 60, cb = () => { };
  // 把 YT Music / YouTube 連結拆成播放清單或單曲
  function parse(url) {
    try {
      const u = new URL(url), q = u.searchParams, id = s => /^[\w-]{11}$/.test(s || '') ? s : null; let list = q.get('list') || (u.pathname.match(/^\/browse\/VL([\w-]+)/) || [])[1];
      if (!/^[\w-]{10,}$/.test(list || '') || /^RD/.test(list)) list = null; // 自動合輯與個人清單（LM/WL/LL）無法嵌入
      const v = id(q.get('v')) || (u.hostname === 'youtu.be' ? id(u.pathname.slice(1)) : id((u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/) || [])[1]));
      return list ? { list, v } : v ? { v } : null;
    } catch { return null; }
  }
  const can = url => on && !!parse(url);
  function loadApi() {
    return api ||= new Promise((ok, no) => { const s = document.createElement('script'), t = setTimeout(no, 15000); window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(); }; s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { clearTimeout(t); no(); }; document.head.append(s); }).catch(e => { api = null; throw e; });
  }
  function start() {
    if (!cur || !up) return; const c = parse(cur.url); errs = 0; idx = 0; title = ''; p.setVolume(vol);
    if (c.list) p.loadPlaylist({ listType: 'playlist', list: c.list, index: 0 }); else p.loadVideoById(c.v);
  }
  function state(e) {
    if (!cur) return; const s = e.data;
    if (s === 1) { errs = 0; playing = true; idx = Math.max(0, p.getPlaylistIndex?.() ?? 0); title = p.getVideoData?.().title || ''; if (parse(cur.url).list) p.setLoop(true); }
    else if (s === 2) playing = false;
    else if (s === 0) { if (repeat) { if (parse(cur.url).list) p.playVideoAt(idx); else { p.seekTo(0); p.playVideo(); } } else if (!parse(cur.url).list) playing = false; }
    cb();
  }
  function error(e) { // 100 已移除、101/150 不開放嵌入：清單就跳下一首，連續失敗太多次才停
    if (!cur) return; if (parse(cur.url).list && ++errs < 6 && e.data !== 2) { cb('skip'); setTimeout(() => cur && p.nextVideo(), 600); } else { playing = false; cb('error'); }
  }
  async function open(y) {
    cur = y; playing = false; title = ''; $('tv').hidden = false; cb();
    try { await loadApi(); } catch { if (cur === y) { close(); cb('offline'); } return; }
    if (!cur) return; if (up) return start();
    if (!p) p = new YT.Player('tvBox', { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: () => { up = true; start(); }, onStateChange: state, onError: error } });
  }
  function close() { if (up) p.stopVideo(); cur = null; playing = false; $('tv').hidden = true; cb(); }
  // 目前這首在 YT Music 的連結；清單會從正在播的那首開始
  function link() { if (!cur) return ''; const c = parse(cur.url), v = up && p.getVideoData?.()?.video_id || c.v; return 'https://music.youtube.com/' + (v ? 'watch?v=' + v + (c.list ? '&list=' + c.list : '') : 'playlist?list=' + c.list); }
  return { on, can, link, parse, open, close, toggle() { if (up) playing ? p.pauseVideo() : p.playVideo(); }, next() { if (up && cur) parse(cur.url).list ? p.nextVideo() : p.seekTo(0); }, prev() { if (up && cur) parse(cur.url).list ? p.previousVideo() : p.seekTo(0); }, volume(v) { vol = Math.round(v * 100); if (up) p.setVolume(vol); }, onchange: f => cb = f, get cur() { return cur; }, get playing() { return playing; }, get title() { return title; }, get repeat() { return repeat; }, set repeat(v) { repeat = v; } };
})();
