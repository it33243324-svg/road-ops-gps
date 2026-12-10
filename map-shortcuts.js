(()=>{
  let lastArrowAt=-Infinity;
  function shortcuts(event){
    if(event.defaultPrevented||event.isComposing||event.keyCode===229||event.ctrlKey||event.altKey||event.metaKey)return;
    const target=event.target;
    if(target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),.kp-pin-window'))return;
    if(document.body.classList.contains('kp-pin-modal-open'))return;
    const focusId=event.key==='/'?'facilitySearch':event.key.toLowerCase()==='k'?'q':null;
    if(focusId){const input=document.getElementById(focusId);if(!input)return;event.preventDefault();event.stopPropagation();input.focus({preventScroll:true});input.select();return;}
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      const now=performance.now(),repeating=event.repeat||now-lastArrowAt<180;
      if(window.KPMAPKpRuler?.moveSelected(event.key==='ArrowRight'?1:-1,repeating)){lastArrowAt=now;event.preventDefault();event.stopPropagation();}
    }
  }
  const released=event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight')window.KPMAPKpRuler?.finishKeyMove();};
  document.addEventListener('keydown',shortcuts,true);document.addEventListener('keyup',released,true);
  map.on('unload',()=>{document.removeEventListener('keydown',shortcuts,true);document.removeEventListener('keyup',released,true);});
})();
