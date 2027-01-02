// 上線前檢查：node tools/check.cjs
// 1 語法　2 ?v= 有沒有換　3 用瀏覽器實際打開（外部網路全部擋掉，不會碰到正式的 Firebase）
// 需要 Node 和 Playwright。「?v= 有沒有換」是和 origin/main 比，所以要在推送前跑。
const fs = require('fs'), path = require('path'), http = require('http');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
// '' 是一般人看到的樣子（依日期），winter 是手動選冬天
const THEMES = ['', 'winter', ...['spring', 'summer', 'autumn', 'newyear', 'dragon', 'moon', 'halloween'].flatMap(k => [`${k}-a`, `${k}-b`])];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const short = s => String(s).split('\n')[0].slice(0, 200);

let failed = 0;
const report = (name, problems) => {
  if (problems.length) failed++;
  console.log(`${problems.length ? '失敗' : '通過'}  ${name}`);
  for (const p of new Set(problems)) console.log(`      - ${p}`);
};

function syntax() {
  return fs.readdirSync(ROOT).filter(f => f.endsWith('.js')).flatMap(f => {
    const r = spawnSync(process.execPath, ['--check', path.join(ROOT, f)], { encoding: 'utf8' });
    if (!r.status) return [];
    const line = (r.stderr.match(/\.js:(\d+)/) || [])[1], msg = (r.stderr.match(/^\w*Error: .*/m) || ['語法錯誤'])[0];
    return [`${f} 第 ${line} 行：${msg}`];
  });
}

// index.html 裡自己的 js、css：[檔名, 版本]
const refs = html => [...html.matchAll(/(?:src|href)="(?!https?:)([^"?]+\.(?:js|css))(?:\?v=([^"]*))?"/g)].map(m => [m[1], m[2]]);

function versions() {
  const now = refs(read('index.html')), out = [];
  if (!now.length) return ['index.html 裡找不到任何 js、css'];
  for (const [f, v] of now) if (!v) out.push(`${f} 沒有 ?v=`);
  const all = [...new Set(now.map(x => x[1]).filter(Boolean))];
  if (all.length > 1) out.push(`?v= 不一致：${all.join('、')}`);
  let changed, old;
  try { changed = git('diff', '--name-only', 'origin/main').split('\n'); old = git('show', 'origin/main:index.html'); }
  catch { return [...out, '讀不到 origin/main，無法比對有沒有換版本（先跑 git fetch）']; }
  const before = new Map(refs(old));
  const touched = now.filter(([f]) => changed.includes(f)).map(([f]) => f);
  const stale = now.filter(([f, v]) => v && before.get(f) === v).map(([f]) => f);
  if (touched.length && stale.length) out.push(`改了 ${touched.join('、')}，但這些的 ?v= 還是舊的：${stale.join('、')}`);
  return out;
}

const serve = () => new Promise(ok => {
  const s = http.createServer((q, r) => {
    const p = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(ROOT, p === '/' ? 'index.html' : p);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0, '127.0.0.1', () => ok(s));
});

// 在網頁裡執行：看場景畫布是不是一片黑、或幾乎只有一種顏色
const look = () => {
  const c = document.getElementById('scene');
  if (!c || !c.width || !c.height) return null;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, colors = new Set(); let lit = 0, n = 0;
  for (let i = 0; i < d.length; i += 4 * 7) { n++; if (d[i + 3] && Math.max(d[i], d[i + 1], d[i + 2]) > 24) lit++; colors.add(d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3); }
  return { lit: lit / n, colors: colors.size, over: document.documentElement.scrollWidth - innerWidth };
};

async function open(browser, base, theme, viewport) {
  const out = [], ctx = await browser.newContext({ viewport }), page = await ctx.newPage();
  try {
    await ctx.route(u => u.origin !== base, r => r.abort());
    page.on('pageerror', e => out.push(`程式錯誤：${short(e.message)}`));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) out.push(`讀不到檔案：${new URL(r.url()).pathname}`); });
    await page.goto(`${base}/${theme && `?theme=${theme}`}`, { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    if (theme && await page.evaluate(() => document.getElementById('themeSel')?.value) !== (theme === 'winter' ? '' : theme)) out.push('沒有切到這個主題');
    const s = await page.evaluate(look);
    if (!s) out.push('找不到場景畫布');
    else {
      if (s.lit < 0.2 || s.colors < 40) out.push(`場景全黑或沒畫出來（亮的部分 ${Math.round(s.lit * 100)}%、${s.colors} 種顏色）`);
      if (s.over > 0) out.push(`畫面橫向超出 ${s.over} px`);
    }
  } catch (e) { out.push(`打不開：${short(e.message)}`); }
  await ctx.close();
  return out;
}

(async () => {
  report('程式語法', syntax());
  report('?v= 版本', versions());
  const server = await serve(), base = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    browser = await require('playwright').chromium.launch();
    const sizes = [['電腦', { width: 1280, height: 800 }], ['手機', { width: 390, height: 844 }]];
    const jobs = sizes.flatMap(([name, viewport]) => THEMES.map(t => ({ name, viewport, t })));
    const queue = [...jobs];
    await Promise.all(Array.from({ length: 4 }, async () => { // 同時開 4 頁
      for (let j; (j = queue.shift());) j.out = await open(browser, base, j.t, j.viewport);
    }));
    for (const [name] of sizes) report(`${name}大小，依日期＋${THEMES.length - 1} 個主題`, jobs.filter(j => j.name === name).flatMap(j => j.out.map(p => `${j.t || '依日期'}：${p}`)));
  } catch (e) { report('瀏覽器檢查', [`沒辦法跑：${short(e.message)}`]); }
  finally { await browser?.close(); server.close(); }
  console.log(failed ? '\n有項目失敗，先不要推上線' : '\n全部通過');
  process.exitCode = failed ? 1 : 0;
})();
