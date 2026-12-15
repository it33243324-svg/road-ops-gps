const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {JSDOM} = require('jsdom');
const script = path.resolve('environment_patch.mjs');
const html = '<!doctype html><html><head><title>KPMAP</title><meta name="apple-mobile-web-app-title" content="KPMAP"></head><body class="page"><main>Map</main></body></html>';
const manifest = '{"name":"KPMAP","short_name":"KPMAP","start_url":"/"}\n';
for (const [name, env, expected] of [
  ['production', {VERCEL_ENV:'production'}, false],
  ['production with an inherited test override', {VERCEL_ENV:'production',KPMAP_ENV:'test'}, false],
  ['local', {}, false],
  ['preview', {VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'staging',VERCEL_GIT_COMMIT_SHA:'abc123'}, true],
  ['local test', {KPMAP_ENV:'test'}, true]
]) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kpmap-environment-'));
  try {
    fs.mkdirSync(path.join(root, 'dist'));
    const output = file => path.join(root, 'dist', file);
    fs.writeFileSync(output('index.html'), html);
    fs.writeFileSync(output('site.webmanifest'), manifest);
    for (const name of ['tile-reveal-preview.html','tn-selection-lab.html','facility-data.html'])
      fs.writeFileSync(output(name), html);
    fs.mkdirSync(output('assets/jct-maps'), {recursive:true});
    fs.writeFileSync(output('assets/jct-maps/hiroshima.webp'), 'diagram');
    const cleanEnv = {...process.env};
    for (const key of ['VERCEL_ENV','KPMAP_ENV','VERCEL_GIT_COMMIT_REF','VERCEL_GIT_COMMIT_SHA']) delete cleanEnv[key];
    const run = () => execFileSync(process.execPath, [script], {cwd:root,env:{...cleanEnv,...env}});
    run();
    const built = fs.readFileSync(output('index.html'), 'utf8');
    for (const name of ['tile-reveal-preview.html','tn-selection-lab.html'])
      assert.equal(fs.existsSync(output(name)), env.VERCEL_ENV !== 'production', name + ' is omitted only in production');
    assert(fs.existsSync(output('facility-data.html')));
    assert(fs.existsSync(output('assets/jct-maps/hiroshima.webp')));
    if (!expected) {
      assert.equal(built, html, name + ' HTML is byte-for-byte unchanged');
      assert.equal(fs.readFileSync(output('site.webmanifest'), 'utf8'), manifest);
      assert(!fs.existsSync(output('robots.txt')));
      assert(!fs.existsSync(output('environment.json')));
    } else {
      assert(built.includes('<title>[TEST] KPMAP</title>'));
      assert(built.includes('content="noindex, nofollow, noarchive"'));
      assert(built.includes('<body class="page"><aside id="kpmap-environment"'));
      assert(built.includes('content="KPMAP TEST"'));
      assert.equal(JSON.parse(fs.readFileSync(output('site.webmanifest'))).short_name, 'KPMAP TEST');
      assert.equal(fs.readFileSync(output('robots.txt'), 'utf8'), 'User-agent: *\nDisallow: /\n');
      const info = JSON.parse(fs.readFileSync(output('environment.json')));
      assert.equal(info.environment, 'test');
      assert.equal(info.commit, env.VERCEL_GIT_COMMIT_SHA || null);
      const dom = new JSDOM(built, {runScripts:'dangerously'});
      const doc = dom.window.document, badge = doc.getElementById('kpmap-environment');
      const style = dom.window.getComputedStyle(badge);
      assert.equal(badge.textContent, 'テスト環境');
      assert.equal(style.position, 'fixed', 'Badge remains in the viewport while scrolling');
      assert.equal(style.pointerEvents, 'none', 'Gestures pass through the badge');
      assert.equal(style.fontSize, '44px');
      const map = doc.createElement('div');
      doc.body.appendChild(map);
      let fullscreen = null;
      Object.defineProperty(doc, 'fullscreenElement', {get:()=>fullscreen});
      fullscreen = map;
      doc.dispatchEvent(new dom.window.Event('fullscreenchange'));
      assert.equal(badge.parentElement, map, 'Native fullscreen retains the badge in its top layer');
      fullscreen = null;
      doc.dispatchEvent(new dom.window.Event('fullscreenchange'));
      assert.equal(badge.parentElement, doc.body, 'Exiting fullscreen restores the same badge');
      assert.equal(doc.querySelectorAll('#kpmap-environment').length, 1);
      dom.window.close();
      run();
      assert.equal(fs.readFileSync(output('index.html'), 'utf8'), built, 'Rerunning does not duplicate the test banner');
    }
  } finally { fs.rmSync(root, {recursive:true,force:true}); }
}
console.log('PASS: preview identification, noindex, installed title, idempotence, and unchanged production output');
