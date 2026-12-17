import fs from 'node:fs';
const preview=process.env.VERCEL_ENV==='preview'&&process.env.VERCEL_GIT_COMMIT_REF==='staging';
const local=process.env.VERCEL_ENV!=='production'&&process.env.KPMAP_ENV==='test'&&!process.env.VERCEL_ENV;
if(preview||local){
 const file='dist/index.html',html=fs.readFileSync(file,'utf8'),end='</body>';
 if(html.split(end).length!==2||html.includes('/ramp-menu.js'))throw Error('Expected unique Hiroshima East preview insertion');
 for(const name of ['ramp-catalogue.js','ramp-menu.js'])fs.copyFileSync(name,'dist/'+name,fs.constants.COPYFILE_EXCL);
 fs.writeFileSync(file,html.replace(end,'<script src="/ramp-catalogue.js"></script><script src="/ramp-menu.js"></script>'+end));
}