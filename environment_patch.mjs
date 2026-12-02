import fs from 'node:fs';

// The same source can be released to production without retaining test branding.
const isTest = process.env.VERCEL_ENV === 'preview' || process.env.KPMAP_ENV === 'test';
if (isTest) {
  const file = 'dist/index.html';
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('id="kpmap-environment"')) {
    if (!/<title>[^<]*<\/title>/.test(html) || !/<body\b[^>]*>/.test(html) || !html.includes('</head>'))
      throw Error('Missing document anchors for test environment identification');
    html = html.replace(/<title>([^<]*)<\/title>/, '<title>[TEST] $1</title>');
    html = html.replace('</head>', '<meta name="robots" content="noindex, nofollow, noarchive"><style id="kpmap-environment-style">.kpmap-environment{position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:10000;box-sizing:border-box;width:max-content;max-width:calc(100% - 24px);padding:5px 18px;border:1px solid rgba(112,142,167,.32);border-radius:7px;background:rgba(244,249,253,.78);color:rgba(44,77,102,.78);font:800 24px/1.3 system-ui,sans-serif;letter-spacing:.08em;pointer-events:none;user-select:none;white-space:nowrap}@media(max-width:700px){.kpmap-environment{font-size:20px;padding:4px 14px}}</style></head>');
    html = html.replace(/<body\b[^>]*>/, '$&<aside id="kpmap-environment" class="kpmap-environment" aria-label="テスト環境">テスト環境</aside>');
    html = html.replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*(">)/, '$1KPMAP TEST$2');
    html = html.replace('</body>', '<script id="kpmap-environment-runtime">(()=>{const badge=document.getElementById("kpmap-environment");const sync=()=>{const parent=document.fullscreenElement||document.webkitFullscreenElement||document.body;if(badge.parentElement!==parent)parent.appendChild(badge);};document.addEventListener("fullscreenchange",sync);document.addEventListener("webkitfullscreenchange",sync);sync();})();</script></body>');
    fs.writeFileSync(file, html);
  }
  const manifestFile = 'dist/site.webmanifest';
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  manifest.name = 'KPMAP テスト環境';
  manifest.short_name = 'KPMAP TEST';
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync('dist/robots.txt', 'User-agent: *\nDisallow: /\n');
  fs.writeFileSync('dist/environment.json', JSON.stringify({
    environment: 'test',
    branch: process.env.VERCEL_GIT_COMMIT_REF || null,
    commit: process.env.VERCEL_GIT_COMMIT_SHA || null
  }) + '\n');
  console.log('Identified KPMAP test environment; search indexing disabled');
} else {
  console.log('Production/local output unchanged by environment identification');
}
