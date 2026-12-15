import fs from 'node:fs';

// The same source can be released to production without retaining test branding.
const isProduction = process.env.VERCEL_ENV === 'production';
const isTest = !isProduction && (process.env.VERCEL_ENV === 'preview' || process.env.KPMAP_ENV === 'test');
if (isTest) {
  const file = 'dist/index.html';
  let html = fs.readFileSync(file, 'utf8');
  if (!html.includes('id="kpmap-environment"')) {
    if (!/<title>[^<]*<\/title>/.test(html) || !/<body\b[^>]*>/.test(html) || !html.includes('</head>'))
      throw Error('Missing document anchors for test environment identification');
    html = html.replace(/<title>([^<]*)<\/title>/, '<title>[TEST] $1</title>');
    const badgeStyle = `
.kpmap-environment{position:fixed;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:10000;box-sizing:border-box;width:max-content;max-width:calc(100% - 24px);padding:6px 22px;border:2px solid #ff6433;border-radius:10px;background:linear-gradient(115deg,rgba(255,247,176,.94),rgba(255,209,65,.94) 48%,rgba(255,170,70,.94));color:#92220d;box-shadow:0 2px 12px rgba(187,73,13,.2);font:900 44px/1.2 system-ui,sans-serif;letter-spacing:.06em;text-shadow:0 1px 0 rgba(255,255,255,.65);pointer-events:none;user-select:none;white-space:nowrap}
.kpmap-environment span{position:relative;z-index:1}
.kpmap-environment::before{content:"";position:absolute;inset:-5px;border:2px solid rgba(255,105,35,.55);border-radius:14px;box-shadow:0 0 14px rgba(255,140,25,.3);opacity:.3;animation:kpmap-test-halo 3.6s ease-in-out infinite;pointer-events:none}
.kpmap-environment-shine{position:absolute;inset:0;overflow:hidden;border-radius:8px;pointer-events:none}.kpmap-environment-shine::after{content:"";position:absolute;top:0;bottom:0;left:-70%;width:70%;background:linear-gradient(110deg,transparent 20%,rgba(255,255,255,.72) 50%,transparent 80%);transform:translateX(-20%);will-change:transform;animation:kpmap-test-sheen 5.2s ease-in-out infinite;pointer-events:none}
@keyframes kpmap-test-halo{0%,100%{opacity:.22}50%{opacity:.78}}
@keyframes kpmap-test-sheen{0%,18%{transform:translateX(-20%)}56%,100%{transform:translateX(260%)}}
@media(max-width:700px){.kpmap-environment{font-size:32px;padding:5px 16px}}
@media(max-width:350px){.kpmap-environment{font-size:28px;padding:5px 14px}}
@media(prefers-reduced-motion:reduce){.kpmap-environment::before,.kpmap-environment-shine::after{animation:none}.kpmap-environment::before{opacity:.35}.kpmap-environment-shine{display:none}}
`;
    html = html.replace('</head>', '<meta name="robots" content="noindex, nofollow, noarchive"><style id="kpmap-environment-style">' + badgeStyle + '</style></head>');
    html = html.replace(/<body\b[^>]*>/, '$&<aside id="kpmap-environment" class="kpmap-environment" aria-label="テスト環境"><i class="kpmap-environment-shine" aria-hidden="true"></i><span>テスト環境</span></aside>');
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
} else if (isProduction) {
  // The main app and official diagrams stay public; comparison pages are for staging.
  for (const entry of fs.readdirSync('dist', { withFileTypes: true })) {
    if (entry.isFile() && /-(?:preview|lab)\.html$/.test(entry.name))
      fs.unlinkSync('dist/' + entry.name);
  }
  console.log('Omitted comparison pages and test identity from the production output');
} else {
  console.log('Local output unchanged by environment identification');
}
