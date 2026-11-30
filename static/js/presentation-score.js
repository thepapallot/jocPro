/* Recorded session points only; replaying the reveal never writes results. */
(() => {
  const copy={
    ca:{title:'Resum de la partida',total:'Puntuació final',breakdown:'Punts per prova',best:'Més punts',missing:'Sense registre',points:'Punts',loading:'Recollint els punts del vostre equip…',done:'Ho heu aconseguit junts.',error:'No s’ha pogut carregar la puntuació.'},
    es:{title:'Resumen de la partida',total:'Puntuación final',breakdown:'Puntos por prueba',best:'Más puntos',missing:'Sin registro',points:'Puntos',loading:'Recogiendo los puntos de vuestro equipo…',done:'Lo habéis conseguido juntos.',error:'No se ha podido cargar la puntuación.'},
    eng:{title:'Game summary',total:'Final score',breakdown:'Points by challenge',best:'Most points',missing:'No score recorded',points:'Points',loading:'Collecting your team’s points…',done:'You achieved it together.',error:'The score could not be loaded.'}
  };
  const countMs=4200;
  const valueAt=(total,ms)=>Math.floor(total*(1-Math.pow(1-Math.max(0,Math.min(1,ms/countMs)),3)));
  function resultsFor(data,id,tutorialId,order=[]){
    if(data?.session?.session_id!==id||!Array.isArray(data.puzzles))throw new Error('Los resultados no corresponden a esta partida.');
    const scores=new Map(order.filter(puzzleId=>puzzleId!==tutorialId).map(puzzleId=>[puzzleId,null]));
    let total=0;
    for(const puzzle of data.puzzles){
      if(puzzle.session_id!==id)throw new Error('Se han recibido puntos de otra partida.');
      const {puzzle_num:puzzleId,total_points:points}=puzzle;
      if(puzzleId===tutorialId)continue;
      if(!Number.isSafeInteger(puzzleId)||puzzleId<=0)throw new Error('Hay una prueba registrada no válida.');
      if(!scores.has(puzzleId))scores.set(puzzleId,null);
      if(points===null)continue;
      if(!Number.isSafeInteger(points)||points<0)throw new Error('Hay una puntuación registrada no válida.');
      total+=points;
      if(!Number.isSafeInteger(total))throw new Error('El total de puntos no es válido.');
      scores.set(puzzleId,(scores.get(puzzleId)??0)+points);
    }
    const highest=Math.max(0,...scores.values());
    return {total,rows:Array.from(scores,([puzzleId,points])=>({puzzleId,points,best:highest>0&&points===highest}))};
  }
  function markup(language){
    const t=copy[language];
    return `<div class="f-score" data-state="loading">
      <h1>${t.title}</h1>
      <div class="f-score-layout">
        <section class="f-score-copy">
          <div class="f-score-aura" aria-hidden="true"></div>
          <div class="f-score-ring" aria-hidden="true"></div>
          <div class="f-score-particles" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="--angle:${i*137.5}deg;--distance:${210+i%5*48}px;--delay:${i%6*35}ms"></i>`).join('')}</div>
          <h2>${t.total}</h2>
          <div class="f-score-tally"><img class="f-score-coin" src="/static/images/redesign-v2/objects/points-medallion.svg" alt="" width="112" height="112" aria-hidden="true"><p class="f-score-value" aria-live="off">—</p></div>
          <p class="f-score-unit">${t.points}</p>
          <p class="f-score-status" role="status">${t.loading}</p>
        </section>
        <section class="f-score-breakdown" hidden>
          <h2>${t.breakdown}</h2>
          <ul class="f-score-list"></ul>
        </section>
      </div>
    </div>`;
  }
  let controller=null,frame=null,root=null,paused=false,elapsed=0,lastTime=null,issue='';
  function stop(){
    controller?.abort();controller=null;
    if(frame!==null)cancelAnimationFrame(frame);
    frame=null;root=null;lastTime=null;
  }
  function pause(value){
    paused=value;lastTime=null;
    if(root)root.style.animationPlayState=value?'paused':'running';
    root?.classList.toggle('is-paused',value);
  }
  async function mount(element,id,tutorialId,language,notify,order){
    stop();root=element;paused=false;elapsed=0;issue='';
    const current=root,t=copy[language],request=new AbortController();
    controller=request;
    try{
      if(!Number.isSafeInteger(id)||id<=0)throw new Error('No hay una partida identificada para consultar sus puntos.');
      const response=await fetch(`/test/session/${id}`,{cache:'no-store',signal:request.signal});
      if(!response.ok)throw new Error(`No se pueden consultar los puntos de la partida #${id} (HTTP ${response.status}).`);
      const {total,rows}=resultsFor(await response.json(),id,tutorialId,order);
      if(request.signal.aborted)return;
      const number=current.querySelector('.f-score-value'),status=current.querySelector('.f-score-status');
      const format=new Intl.NumberFormat(language==='eng'?'en-GB':language,{maximumFractionDigits:0});
      number.style.fontSize=`${Math.min(175,620/format.format(total).length)}px`;
      const breakdown=current.querySelector('.f-score-breakdown');
      const list=current.querySelector('.f-score-list');
      list.innerHTML=rows.map(({puzzleId,points,best})=>{
        const name=window.PyramidPuzzleNames.name(puzzleId,language);
        return `<li class="f-score-row" data-puzzle="${puzzleId}" data-best="${best}">
          <div><span class="f-score-row-name">${name}</span>${best?'<span class="f-score-best">'+t.best+'</span>':''}</div>
          <span class="f-score-row-points${points===null?' f-score-missing':''}">${points===null?t.missing:format.format(points)}</span>
        </li>`;
      }).join('');
      breakdown.hidden=rows.length===0;
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      current.dataset.state='counting';status.textContent='';
      function tick(now){
        if(root!==current)return;
        if(!paused){
          if(lastTime!==null)elapsed+=now-lastTime;
          lastTime=now;
          const value=reduced?total:valueAt(total,elapsed);
          number.textContent=format.format(value);
          if(reduced||elapsed>=countMs){
            number.textContent=format.format(total);
            current.dataset.state='complete';status.textContent=t.done;
            frame=null;notify();return;
          }
        }
        frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);notify();
    }catch(error){
      if(request.signal.aborted)return;
      issue=`${error.message} Vuelve a seleccionar el resumen de la partida para reintentar.`;
      console.error('[presentation-score]',error);
      current.dataset.state='error';current.querySelector('.f-score-status').textContent=t.error;
      notify();
    }
  }
  window.PyramidScore={markup,mount,stop,pause,resultsFor,valueAt,countMs,get issue(){return issue;}};
})();
