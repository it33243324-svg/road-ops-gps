const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const html=fs.readFileSync('dist/index.html','utf8');
const scripts=[...html.matchAll(/<script src="(\/[^" ]+)"/g)].map(m=>m[1]);
assert(scripts.length>15);
for(const url of scripts){
  assert(url.startsWith('/assets/cache/'),'Every local runtime script must use the immutable content-addressed directory');
  const content=fs.readFileSync(path.join('dist',url));
  const hash=crypto.createHash('sha256').update(content).digest('hex').slice(0,16);
  assert(url.endsWith('.'+hash+'.js'),'Cache address must match file contents');
  assert(html.includes('<link rel="preload" as="script" href="'+url+'">'),'Versioned data should be fetched before parser reaches its execution point');
}
const names=scripts.map(url=>path.basename(url).split('.')[0]);
const styles=[...html.matchAll(/<link rel="stylesheet" href="(\/[^" ]+)"/g)].map(m=>m[1]);
assert(styles.length>0,'Local effect stylesheets must be checked as well');
for(const url of styles){
 assert(url.startsWith('/assets/cache/'),'A changed effect stylesheet must receive a fresh cache address');
 const content=fs.readFileSync(path.join('dist',url));
 const hash=crypto.createHash('sha256').update(content).digest('hex').slice(0,16);
 assert(url.endsWith('.'+hash+'.css'),'Stylesheet cache address must match its contents and CSS extension');
}
assert(names.indexOf('map-spatial')<names.indexOf('location-client'));
assert(names.indexOf('map-tile-continuity')<names.indexOf('map-tile-recovery'),'Retain loaded imagery before registering image-retry observers');
assert(names.indexOf('routes-data')<names.indexOf('traffic-client'));
assert(names.indexOf('traffic-landmarks')<names.indexOf('traffic-client'));
const includesLog=process.env.VERCEL_ENV!=='production';
assert.equal(names.includes('traffic-log'),includesLog,'Only preview/local builds run the traffic log');
assert.equal(styles.some(url=>path.basename(url).startsWith('traffic-log.')),includesLog);
for(const file of ['traffic-log.js','traffic-log.css'])
  assert.equal(fs.existsSync('dist/'+file),includesLog);

assert(!html.includes('const D={'),'KP data is reusable independently of HTML');
const policy=require('../vercel.json').headers;
assert.deepEqual(policy,[{source:'/assets/cache/:path*',headers:[{key:'Cache-Control',value:'public, max-age=31536000, immutable'}]}],
  'Cache only hashed static assets; keep live traffic and mutable assets outside the policy');
console.log('PASS: '+scripts.length+' content-addressed/preloaded assets, script order, narrowly scoped cache headers');
