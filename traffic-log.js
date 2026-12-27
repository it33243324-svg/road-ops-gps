(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.KPMAPTrafficLog=api.mount(root);}})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';
  const storageKey='kpmap.traffic.log.v1',limit=500;
  const key=e=>JSON.stringify([e.road,e.category,e.title,e.direction]);
  const fields=['road','category','categoryLabel','title','direction','reason','detail','jamLengthKm'];
  const snapshot=e=>Object.fromEntries(fields.filter(k=>e[k]!==undefined).map(k=>[k,typeof e[k]==='number'?e[k]:String(e[k]||'')]));
  function create(saved){
    let baseline=null,failed=false,entries=saved?.version===1&&Array.isArray(saved.entries)?saved.entries.filter(x=>x&&typeof x.at==='string'&&['initial','new','change','clear','error','recovery'].includes(x.action)).slice(-limit):[];
    function add(action,event,at,previous){entries.push({action,at,event:event?snapshot(event):null,...previous?{previous:snapshot(previous)}:{}});if(entries.length>limit)entries=entries.slice(-limit);}
    function record(events,at=new Date().toISOString()){
      const current=new Map(events.filter(e=>e&&typeof e==='object').map(e=>[key(e),snapshot(e)]));let count=0;
      if(failed){add('recovery',null,at);failed=false;count++;}
      for(const [id,event]of current){const previous=baseline?.get(id);if(!baseline){add('initial',event,at);count++;}else if(!previous){add('new',event,at);count++;}else if(JSON.stringify(previous)!==JSON.stringify(event)){add('change',event,at,previous);count++;}}
      if(baseline)for(const [id,event]of baseline)if(!current.has(id)){add('clear',event,at);count++;}
      baseline=current;return count;
    }
    return {record,failure(at=new Date().toISOString()){if(failed)return false;failed=true;add('error',null,at);return true;},
      clear(){entries=[];},entries:()=>entries.slice(),save:()=>({version:1,entries})};
  }
  function mount(root){
    const doc=root.document,head=doc.querySelector('.traffic-head');if(!head)return null;
    let saved,storageIssue=false;try{saved=JSON.parse(root.localStorage.getItem(storageKey)||'null');}catch(_){storageIssue=true;}
    const state=create(saved),toggle=doc.createElement('button');toggle.id='trafficLogToggle';toggle.type='button';toggle.className='traffic-log-toggle';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','trafficLogPanel');
    const panel=doc.createElement('section');panel.id='trafficLogPanel';panel.className='traffic-log-panel';panel.hidden=true;panel.setAttribute('aria-label','交通情報ログ');
    panel.innerHTML='<div class="traffic-log-tools"><strong>交通情報ログ</strong><select aria-label="ログの種類"><option value="all">すべて</option><option value="new">新規</option><option value="change">変更</option><option value="clear">解除</option></select><button type="button">ログを消す</button></div><p class="traffic-log-note"></p><div class="traffic-log-entries" role="log" aria-live="off"></div>';
    head.querySelector('.traffic-radius')?.before(toggle);if(!toggle.parentElement)head.append(toggle);head.after(panel);
    const list=panel.querySelector('.traffic-log-entries'),note=panel.querySelector('.traffic-log-note'),filter=panel.querySelector('select');
    const actionNames={initial:'開始時',new:'新規',change:'変更',clear:'解除',error:'取得失敗',recovery:'取得再開'};
    let lastSaved='',lastRender='',lastFetch='',collecting=false;
    function save(){const value=JSON.stringify(state.save());if(value===lastSaved)return;try{root.localStorage.setItem(storageKey,value);lastSaved=value;storageIssue=false;}catch(_){storageIssue=true;}}
    function update(){
      const all=state.entries(),label='ログ '+all.length;if(toggle.textContent!==label)toggle.textContent=label;
      if(panel.hidden)return;
      note.textContent=(storageIssue?'このブラウザでは保存できないため、開いている間のみ記録。':'この端末に最大500件を保存。')+' 時刻は取得・記録時刻です。閉じた間の情報は収集しません。'+(lastFetch?' 最終取得 '+new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',hour:'2-digit',minute:'2-digit'}).format(new Date(lastFetch)):'');
      const key=JSON.stringify([all,filter.value]);if(key===lastRender)return;lastRender=key;list.replaceChildren();
      const visible=all.slice().reverse().filter(x=>filter.value==='all'||x.action===filter.value);
      if(!visible.length){const empty=doc.createElement('p');empty.textContent='まだ該当するログはありません';list.append(empty);return;}
      for(const item of visible){
        const row=doc.createElement('article');row.className='traffic-log-row';row.dataset.action=item.action;
        const stamp=doc.createElement('time');stamp.dateTime=item.at;const time=Date.parse(item.at);stamp.textContent=Number.isFinite(time)?new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(new Date(time)):'時刻不明';
        const badge=doc.createElement('b');badge.className='traffic-log-action';badge.textContent=actionNames[item.action];
        const text=doc.createElement('div');text.className='traffic-log-content';
        if(item.event){const lines=root.KPMAPTrafficPresentation.popupLines(item.event);for(const [i,line]of lines.entries()){const child=doc.createElement(i===0?'strong':'span');child.textContent=line;text.append(child);}if(item.previous){const before=doc.createElement('small');before.textContent='変更前：'+root.KPMAPTrafficPresentation.popupLines(item.previous)[0];text.append(before);}}
        else text.textContent=item.action==='error'?'更新に失敗しました。解除とは判定していません。':'交通情報の取得を再開しました。';
        row.append(stamp,badge,text);list.append(row);
      }
    }
    function record(events,at){const time=Number.isFinite(Date.parse(at))?at:new Date().toISOString();const changed=state.record(events,time);lastFetch=time;if(changed)save();update();}
    function failure(){if(state.failure())save();update();}
    toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));update();};filter.onchange=update;
    panel.querySelector('button').onclick=()=>{state.clear();lastRender='';save();update();};
    async function collect(signal){
      if(collecting||signal?.aborted)return;
      collecting=true;
      const abort=new root.AbortController(),cancel=()=>abort.abort(),timeout=root.setTimeout(cancel,20000);
      signal?.addEventListener('abort',cancel,{once:true});
      try{
        const response=await root.fetch('/api/traffic?ts='+Date.now(),{cache:'no-store',signal:abort.signal}),data=await response.json();
        if(signal?.aborted)return;
        if(!response.ok)throw Error('Invalid traffic feed');
        record(root.KPMAPTrafficPresentation.readFeed(data,lastFetch),data.fetchedAt);
      }
      catch(_){if(!signal?.aborted)failure();}
      finally{signal?.removeEventListener('abort',cancel);root.clearTimeout(timeout);collecting=false;}
    }
    update();return {record,failure,collect,getEntries:state.entries,storageKey,get lastFetch(){return lastFetch;}};
  }
  return {create,mount,storageKey,limit};
});
