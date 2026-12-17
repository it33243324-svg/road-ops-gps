(()=>{'use strict';
const box=document.createElement('section');box.id='kpmap-ramp-choice';const g=document.getElementById('gmap'),api=window.KPMAPRampCatalogue;if(!g||!api)return;
const names={E2_UP:'山陽道 上り',E2_DOWN:'山陽道 下り',LOCAL_EXIT:'一般道への出口',LOCAL_ENTRANCE:'一般道からの入口',EXP1_IN:'広島高速1号から',EXP1_OUT:'広島高速1号へ'};
const items=['E2_UP','E2_DOWN'].flatMap(d=>[[d,'LOCAL_EXIT'],['LOCAL_ENTRANCE',d],[d,'EXP1_OUT'],['EXP1_IN',d]]).map(([from,to])=>({connectionId:'HIROSHIMA-EAST-DOC:'+from+'>'+to,from,to,interchange:'HIROSHIMA-EAST',topologyEvidence:'NEXCO-WEST-DIAGRAM-1',status:'topology-confirmed'}));
const byId=new Map(api.load(items).connections.map(x=>[x.connectionId,x]));let selected=null;
const label=document.createElement('label'),list=document.createElement('select'),out=document.createElement('p');list.id='kpmap-ramp-selector';label.htmlFor=list.id;label.textContent='広島東ICのランプ接続（試験版） ';out.setAttribute('role','status');
const option=(id,title)=>{const o=document.createElement('option');o.value=id;o.textContent=title;list.append(o);};option('','本線（通常のKP）');
for(const x of byId.values())option(x.connectionId,names[x.from]+' → '+names[x.to]);
function pick(id){const x=byId.get(id);selected=x?Object.freeze({namespace:'ramp',segmentId:x.connectionId,direction:[x.from,x.to].includes('E2_UP')?'up':'down',from:x.from,to:x.to}):null;const preview=document.getElementById('kpmap-street-view-preview');if(preview)preview.hidden=!!selected;out.textContent=selected?names[selected.from]+' → '+names[selected.to]+'｜公式接続図で確認。位置・KP・写真は未確認。':'';if(!selected)list.value='';window.dispatchEvent(new CustomEvent('kpmap-ramp-selection-change',{detail:selected}));}
list.addEventListener('change',()=>pick(list.value));window.addEventListener('kpmap-kp-selected',()=>{if(selected)pick('');});
window.KPMAPRampSelection=Object.freeze({current:()=>selected});box.append(label,list,out);g.insertAdjacentElement('afterend',box);
})();