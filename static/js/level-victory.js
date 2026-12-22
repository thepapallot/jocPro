/* Final confirmations only. Game mechanics own the solved event and their cleanup. */
(() => {
  const game=window.PYRAMID_GAME;
  if(!game)return;
  const host=()=>{try{return window.parent!==window&&window.parent.location.origin===location.origin?window.parent:null;}catch{return null;}};
  // Keep one preloaded media element in the player across puzzle navigations.
  const owner=host()||window;
  const sound=game.puzzleId===game.tutorialId?'victory-celebration.wav':'prova-A-victoria.wav';
  const source=new URL('../audios/effects/'+sound,document.currentScript.src).href;
  const effect=owner.PyramidVictoryEffect||(owner.PyramidVictoryEffect=new (owner.Audio||Audio)(source));
  if(effect.src!==source)effect.src=source;
  effect.preload='auto';effect.volume=1;
  let active=false,ready=false,leaving=false,frame=0,serial=0,stage,view,progress,elapsed=0,issue='',blocked=false,earnedPoints=null;
  const bgm=()=>host()?.BGM||window.BGM;
  const lang=()=>window.PyramidLanguage?.normalize(game.language)||game.language||'es';
  const practice=()=>game.puzzleId===game.tutorialId;
  const final=()=>game.puzzleId===game.finalId;
  function destination(){
    if(final())return '/final?charge=1';
    if(practice())return '/videoTutorial?section=scoring';
    const index=game.order.indexOf(game.puzzleId);
    return index<0?null:'/presentacio/'+(game.order[index+1]||game.finalId);
  }
  const sessionId=host()?.PyramidRun?.snapshot().sessionId;
  function report(){
    if(!active)return;
    (host()||window.opener)?.postMessage({type:'pyramid-presentation-state',sessionId,realPage:true,phase:'slides',mode:'live',kind:'success',screen:'victory',step:0,labels:['Celebración'],puzzleId:game.puzzleId,language:lang(),name:game.name,canNext:ready&&!!destination(),nextLabel:final()?'Mostrar cierre y foto →':practice()?'Explicar la puntuación →':'Presentar siguiente reto →',automatic:false,
      note:issue||(ready?(destination()?'Celebradlo con el grupo. La pirámide espera; avanza cuando estén preparados.':'Prueba fuera del recorrido: celebrad el resultado y abrid la siguiente prueba desde el control del juego.'):'Celebración en curso. La música continúa; dejad que termine antes de avanzar.')},location.origin);
  }
  function advance(){
    const path=destination();if(!ready||!path||leaving)return;
    leaving=true;stop();const url=new URL(path,location.origin);url.searchParams.set('lang',lang());location.assign(url.href);
  }
  function stop(){serial++;cancelAnimationFrame(frame);effect.pause();bgm()?.setVolume(PyramidVictory.musicLevel(0),300);}
  function showAudioIssue(message){
    issue=message;report();
  }
  async function play(){
    stop();const token=serial;ready=false;elapsed=0;issue='';blocked=false;
    if(!final()&&!PyramidVictory.prepared){
      report();await PyramidVictory.prepare();
      if(token!==serial)return;
    }
    view=PyramidVictory.create(stage,{...progress,earnedPoints,puzzleId:game.puzzleId,language:lang(),practice:practice(),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches});
    stage.classList.add('v-awaiting-audio');
    report();
    const end=PyramidVictory.CUES.end;
    let silentStart=null;
    function continueSilently(message){
      silentStart=performance.now()-elapsed*1000;
      effect.pause();
      showAudioIssue(message);
    }
    const music=bgm();music?.setVolume(PyramidVictory.musicLevel(0),350);
    music?.play().catch(()=>{if(token===serial&&silentStart===null)showAudioIssue('Música de fondo bloqueada. Revisa el audio de la ventana de jugadores y usa Repetir desde este control.');});
    try{
      if(effect.error)effect.load();
      effect.currentTime=0;
      await effect.play();
    }catch(error){
      if(token!==serial)return;
      blocked=error.name==='NotAllowedError';
      continueSilently(blocked?'Audio bloqueado por el navegador. La celebración continúa sin el efecto. Activa la ventana de jugadores para recuperar el sonido.':'No se puede cargar el efecto de celebración. La celebración continúa sin el efecto.');
    }
    if(token!==serial)return;
    stage.classList.remove('v-awaiting-audio');
    const tick=()=>{
      if(token!==serial)return;
      if(silentStart===null&&effect.error){
        continueSilently('El efecto de celebración se ha interrumpido. La celebración continúa sin el efecto.');
      }
      if(silentStart!==null)elapsed=Math.min(end,(performance.now()-silentStart)/1000);
      else if(effect.ended)elapsed=end;
      else elapsed=Number.isFinite(effect.duration)&&effect.duration>0?effect.currentTime/effect.duration*end:0;
      view.render(elapsed);music?.setVolume(PyramidVictory.musicLevel(elapsed));
      if(silentStart===null?!effect.ended:elapsed<end){frame=requestAnimationFrame(tick);return;}
      ready=true;report();
    };tick();
  }
  function complete(id,result){
    if(id!==game.puzzleId||active)return;
    const run=host()?.PyramidRun,ids=[...new Set([...game.order,game.finalId])].filter(n=>n!==game.tutorialId);
    const snapshot=run?.snapshot();
    const before=snapshot?.completedIds||[];
    const accepted=run?run.complete(id,window):true;
    const after=run?run.snapshot().completedIds:(ids.includes(id)?[id]:[]);
    const failed=(run?.snapshot().failedIds||[]).filter(n=>ids.includes(n)&&!after.includes(n));
    progress={previous:before.filter(n=>ids.includes(n)).length,completed:after.filter(n=>ids.includes(n)).length,total:ids.length||1,order:ids,previousLitIds:[...before,...(snapshot?.failedIds||[])],previousIds:before,completedIds:after,failedIds:failed};
    if(!accepted){progress.previous=progress.completed;progress.previousIds=after;}
    earnedPoints=!practice()&&result?.puzzle_id===id&&Number.isSafeInteger(result.total_points)&&result.total_points>=0?result.total_points:null;
    active=true;
    document.body.classList.add('level-success-visible');
    document.querySelectorAll('[id$="-solved-banner"]').forEach(el=>el.classList.add('hidden'));
    const holder=document.createElement('div');holder.innerHTML=PyramidVictory.markup();stage=holder.firstElementChild;
    document.getElementById('game-stage').append(stage);play();
  }
  addEventListener('message',event=>{
    if(!active||event.origin!==location.origin||event.source!==(host()||window.opener)||event.data?.type!=='pyramid-presentation-command')return;
    const {action,value}=event.data;
    if(action==='sync')report();
    if(action==='next')advance();
    if(action==='restart')play();
    if(action==='language'){
      game.language=window.PyramidLanguage?.set(value)||value;
      view=PyramidVictory.create(stage,{...progress,earnedPoints,puzzleId:game.puzzleId,language:lang(),practice:practice(),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,elapsed});view.render(elapsed);report();
    }
  });
  const unlock=()=>{if(active&&blocked&&!ready&&!leaving)play();};
  const surfaces=host()?[window,host()]:[window];
  surfaces.forEach(surface=>['click','touchstart','keydown'].forEach(name=>surface.addEventListener(name,unlock,{passive:true})));
  addEventListener('pagehide',()=>{stop();surfaces.forEach(surface=>['click','touchstart','keydown'].forEach(name=>surface.removeEventListener(name,unlock)));});
  window.PyramidLevelVictory={complete,get active(){return active;}};
})();
