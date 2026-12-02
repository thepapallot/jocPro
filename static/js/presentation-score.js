/* Recorded session points only; replaying the reveal never writes results. */
(() => {
  const copy={
    ca:{title:'El vostre resultat conjunt',total:'Puntuació final',breakdown:'Punts per prova',best:'Més punts',missing:'Sense registre',points:'Punts',loading:'Recollint els punts del vostre equip…',done:'Ho heu aconseguit junts.',error:'No s’ha pogut carregar la puntuació.'},
    es:{title:'Vuestro resultado conjunto',total:'Puntuación final',breakdown:'Puntos por prueba',best:'Más puntos',missing:'Sin registro',points:'Puntos',loading:'Recogiendo los puntos de vuestro equipo…',done:'Lo habéis conseguido juntos.',error:'No se ha podido cargar la puntuación.'},
    eng:{title:'Your shared result',total:'Final score',breakdown:'Points by challenge',best:'Most points',missing:'No score recorded',points:'Points',loading:'Collecting your team’s points…',done:'You achieved it together.',error:'The score could not be loaded.'}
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
          <div class="f-score-tally"><img class="f-score-coin" src="/static/images/shared/gameplay/points-medallion.svg" alt="" width="112" height="112" aria-hidden="true"><p class="f-score-value" aria-live="off">—</p></div>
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
      issue=`${error.message} Vuelve a seleccionar «Puntuación final» para reintentar.`;
      console.error('[presentation-score]',error);
      current.dataset.state='error';current.querySelector('.f-score-status').textContent=t.error;
      notify();
    }
  }
  const actions={
    2:{es:'Avisaros cuando cambian las señales.',ca:'Avisar-vos quan canvien els senyals.',eng:'Alert each other when signals change.'},
    1:{es:'Compartir las combinaciones que encontráis.',ca:'Compartir les combinacions que trobeu.',eng:'Share the combinations you find.'},
    8:{es:'Recordar y localizar señales entre todos.',ca:'Recordar i localitzar senyals entre tots.',eng:'Remember and locate signals together.'},
    3:{es:'Poner en común lo que sabéis antes de responder.',ca:'Posar en comú el que sabeu abans de respondre.',eng:'Share what you know before answering.'},
    5:{es:'Aportar precisión al resultado común.',ca:'Aportar precisió al resultat comú.',eng:'Contribute accuracy to the shared result.'},
    12:{es:'Repartiros las acciones y mantenerlas a la vez.',ca:'Repartir-vos les accions i mantenir-les alhora.',eng:'Divide the actions and hold them together.'},
    4:{es:'Escuchar y acordar el orden de los fragmentos.',ca:'Escoltar i acordar l’ordre dels fragments.',eng:'Listen and agree on the order of fragments.'},
    6:{es:'Avisaros y sostener el esfuerzo hasta el final.',ca:'Avisar-vos i mantenir l’esforç fins al final.',eng:'Alert each other and keep going to the end.'}
  };
  const recapCopy={
    es:{title:'Vuestro recorrido.',lead:'El resultado de cada ensayo y vuestra forma de colaborar.',loading:'Recogiendo los resultados…',missing:'Sin resultado registrado',points:'puntos',total:'Total registrado',error:'No se han podido cargar los resultados.'},
    ca:{title:'El vostre recorregut.',lead:'El resultat de cada assaig i la vostra manera de col·laborar.',loading:'Recollint els resultats…',missing:'Sense resultat registrat',points:'punts',total:'Total registrat',error:'No s’han pogut carregar els resultats.'},
    eng:{title:'Your journey.',lead:'The result of each test and how you worked together.',loading:'Collecting results…',missing:'No recorded result',points:'points',total:'Recorded total',error:'The results could not be loaded.'}
  };
  function summaryMarkup(language){const t=recapCopy[language];return `<div class="e-recap" data-state="loading"><h1>${t.title}</h1><p class="e-recap-intro">${t.lead}</p><p class="e-recap-status" role="status">${t.loading}</p><div class="e-recap-grid"></div><div class="e-recap-foot"></div></div>`;}
  const totalFor=(data,id,tutorialId)=>resultsFor(data,id,tutorialId).total;
  async function mountPhoto(element,id,tutorialId,language,fallbackName,notify){
    stop();root=element;issue='';
    const request=new AbortController(),t=copy[language];
    controller=request;
    const name=element.querySelector('.f-photo-team'),number=element.querySelector('.f-photo-total');
    const status=element.querySelector('.f-photo-status');
    function showName(value){
      if(typeof value==='string'&&value.trim())name.textContent=value.trim();
      name.style.setProperty('--photo-name-size',`${Math.max(34,Math.min(126,2900/Array.from(name.textContent).length))}px`);
    }
    showName(fallbackName);
    status.textContent=t.loading;
    try{
      if(!Number.isSafeInteger(id)||id<=0)throw new Error('No hay una sesión identificada para la foto.');
      const response=await fetch(`/test/session/${id}`,{cache:'no-store',signal:request.signal});
      if(!response.ok)throw new Error(`No se puede cargar el resultado de la foto (HTTP ${response.status}).`);
      const data=await response.json();
      const total=totalFor(data,id,tutorialId);
      if(request.signal.aborted||root!==element)return;
      showName(data.session.team_name);
      const value=new Intl.NumberFormat(language==='eng'?'en-GB':language).format(total);
      number.textContent=value;
      number.style.fontSize=`${Math.min(164,960/value.length)}px`;
      status.textContent='';
      element.dataset.state='complete';
    }catch(error){
      if(request.signal.aborted)return;
      issue=error.message;
      element.dataset.state='error';
      status.textContent=t.error;
    }
    notify();
  }
  async function mountSummary(element,id,tutorialId,order,language,notify){
    stop();root=element;issue='';const current=root,t=recapCopy[language],request=new AbortController();controller=request;
    try{
      if(!Number.isSafeInteger(id)||id<=0)throw new Error('No hay una sesión identificada para consultar sus resultados.');
      const response=await fetch(`/test/session/${id}`,{cache:'no-store',signal:request.signal});
      if(!response.ok)throw new Error(`No se pueden consultar los resultados (HTTP ${response.status}).`);
      const result=resultsFor(await response.json(),id,tutorialId,order);
      if(request.signal.aborted||root!==current)return;
      const grid=current.querySelector('.e-recap-grid');
      grid.style.gridTemplateColumns=`repeat(${result.rows.length>8?3:2},1fr)`;
      for(const row of result.rows){
        const article=document.createElement('article');article.className='e-recap-row';
        const content=document.createElement('div'),name=document.createElement('h2'),action=document.createElement('p'),value=document.createElement('div'),unit=document.createElement('small');
        name.textContent=PyramidPuzzleNames.name(row.puzzleId,language);
        action.textContent=actions[row.puzzleId]?.[language]||'';
        value.className='e-recap-points';value.textContent=row.points===null?'—':new Intl.NumberFormat(language==='eng'?'en-GB':language).format(row.points);
        unit.textContent=row.points===null?t.missing:t.points;value.append(unit);content.append(name,action);article.append(content,value);grid.append(article);
      }
      current.dataset.state='complete';current.querySelector('.e-recap-status').hidden=true;
      current.querySelector('.e-recap-foot').textContent=`${t.total}: ${new Intl.NumberFormat(language==='eng'?'en-GB':language).format(result.total)} ${t.points}`;
      notify();
    }catch(error){if(request.signal.aborted)return;issue=error.message;current.dataset.state='error';current.querySelector('.e-recap-status').textContent=t.error;notify();}
  }
  window.PyramidScore={markup,mount,summaryMarkup,mountSummary,mountPhoto,resultsFor,actions,stop,pause,totalFor,valueAt,countMs,get issue(){return issue;}};
})();
