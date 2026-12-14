/* Recorded session points only; replaying the reveal never writes results. */
(() => {
  const copy={
    ca:{title:'El vostre resultat conjunt',total:'Puntuació final',breakdown:'Punts per prova',best:'Més punts',missing:'Sense registre',points:'Punts',loading:'Recollint els punts del vostre equip…',done:'Ho heu aconseguit junts.',error:'No s’ha pogut carregar la puntuació.'},
    es:{title:'Vuestro resultado conjunto',total:'Puntuación final',breakdown:'Puntos por prueba',best:'Más puntos',missing:'Sin registro',points:'Puntos',loading:'Recogiendo los puntos de vuestro equipo…',done:'Lo habéis conseguido juntos.',error:'No se ha podido cargar la puntuación.'},
    eng:{title:'Your shared result',total:'Final score',breakdown:'Points by challenge',best:'Most points',missing:'No score recorded',points:'Points',loading:'Collecting your team’s points…',done:'You achieved it together.',error:'The score could not be loaded.'}
  };
  const countMs=20000;
  const extraHold=500,beat=1700+extraHold,orbitMs=13600,impactMs=17800;
  function revealPlan(rows){
    rows=[...rows.filter(row=>row.puzzleId!==6),...rows.filter(row=>row.puzzleId===6)];
    return rows.map((row,index)=>{
      const start=orbitMs-(rows.length-index)*beat,angle=2*Math.PI*(index+.5)/rows.length-Math.PI/2;
      const launch=14600+index*1800/rows.length;
      const rightCount=Math.ceil(rows.length/2),right=index<rightCount;
      const slots=right?rightCount:rows.length-rightCount,slot=right?index:rows.length-index-1;
      return {...row,index,start,angle,launch,side:right?680:-680,slotTop:slots===1?0:710*(slot/(slots-1)-.5),
        reveal:start+306,charged:start+901,
        exit:start+1343+extraHold,end:start+1836+extraHold};
    });
  }
  const progress=(ms,start,end)=>Math.max(0,Math.min(1,(ms-start)/(end-start)));
  function valueAt(plan,ms){
    const total=plan.reduce((sum,row)=>sum+(row.points??0),0);
    return Math.floor(total*(1-(1-progress(ms,impactMs,countMs))**2));
  }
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
        <svg class="f-circuit" viewBox="-960 -540 1920 1080" aria-hidden="true"><path/></svg>
        <div class="f-reactor" aria-hidden="true"></div>
        <div class="f-score-route"></div>
        <section class="f-score-copy">
          <div class="f-score-aura" aria-hidden="true"></div>
          <div class="f-score-ring" aria-hidden="true"></div>
          <div class="f-score-particles" aria-hidden="true">${Array.from({length:36},(_,i)=>`<i style="--angle:${i*137.5}deg;--distance:${210+i%5*48}px;--delay:${i%6*35}ms"></i>`).join('')}</div>
          <h2>${t.total}</h2>
          <div class="f-score-tally"><img class="f-score-coin" src="/static/images/shared/gameplay/points-medallion.svg" alt="" width="112" height="112" aria-hidden="true"><p class="f-score-value" aria-live="off">—</p></div>
          <p class="f-score-unit">${t.points}</p>
          <p class="f-score-status" role="status">${t.loading}</p>
        </section>
      </div>
    </div>`;
  }
  let controller=null,frame=null,root=null,paused=false,elapsed=0,lastTime=null,issue='',audio=null;
  function accent(start,end,duration,volume){
    if(audio?.state!=='running')return;
    const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    oscillator.frequency.setValueAtTime(start,now);
    oscillator.frequency.exponentialRampToValueAtTime(end,now+duration);
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(volume,now+duration*.12);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);oscillator.stop(now+duration);
  }
  function buildRoute(current,plan,language,format){
    const route=current.querySelector('.f-score-route');
    route.replaceChildren();
    for(const row of plan){
      const item=document.createElement('div');item.className='f-contribution';item.dataset.puzzle=row.puzzleId;
      const art=document.createElement('div'),name=document.createElement('strong'),amount=document.createElement('span');
      art.className='e-recap-art';art.setAttribute('aria-hidden','true');
      art.innerHTML=window.PyramidClosing.resultArt(row.puzzleId);
      name.textContent=window.PyramidPuzzleNames.name(row.puzzleId,language);
      amount.textContent='—';item.append(art,name,amount);route.append(item);
      row.item=item;row.amount=amount;row.name=name;
      name.style.fontSize=`${Math.min(80,1170/name.textContent.length)}px`;
      row.label=row.points===null?copy[language].missing:(row.points>0?'+':'')+format.format(row.points);
      amount.style.fontSize=`${Math.min(row.points===null?60:152,850/row.label.length)}px`;
    }
  }
  const smooth=value=>value*value*(3-2*value);
  function bolt(from,to,seed){
    let path=`M${from.left} ${from.top}`;
    for(let step=1;step<12;step++){
      const fraction=step/12,noise=seed+step*47;
      path+=`L${from.left+(to.left-from.left)*fraction+13*Math.sin(noise)} ${from.top+(to.top-from.top)*fraction+15*Math.cos(noise*3)}`;
    }
    return path+`L${to.left} ${to.top}`;
  }
  function animateLevels(plan,clock,previous,format,circuit){
    const spin=progress(clock,orbitMs,17500),collapse=smooth(progress(clock,16600,17500));
    const turn=spin*spin*6.4,seed=Math.floor(clock/65),spread=smooth(progress(clock,orbitMs,14500));
    const dockScale=Math.min(.305,1.25/Math.ceil(plan.length/2));
    let path='';
    for(const row of plan){
      if(clock<row.start)continue;
      const enter=progress(clock,row.start,row.reveal),charge=progress(clock,row.reveal,row.charged);
      const leave=smooth(progress(clock,row.exit,row.end)),flight=progress(clock,row.launch,row.launch+700);
      const angle=row.angle+turn+(1-leave)*.45,reach=leave*(1-collapse);
      const bounce=Math.sin(enter*Math.PI)*enter*.36;
      const landing=progress(clock,row.reveal,row.reveal+230);
      const scale=(.06+.94*smooth(enter)+bounce+.09*charge)*(1-leave)+dockScale*reach;
      const left=reach*(row.side*(1-spread)+Math.cos(angle)*752*spread);
      const top=reach*(row.slotTop*(1-spread)+Math.sin(angle)*362*spread)-(1-leave)*75+10*Math.sin(landing*12)*(1-landing);
      row.left=left;row.top=top;
      const {item,amount,name}=row;
      item.style.transform=`translate(${left}px,${top}px) rotate(${(1-enter)*-26+Math.sin(leave*Math.PI)*14}deg) scale(${scale})`;
      item.style.opacity=enter*(1-collapse);
      item.style.zIndex=leave===1?1:2+row.index;
      item.style.setProperty('--charge',charge);
      name.style.opacity=1-leave;
      amount.style.opacity=progress(enter,.5,1)*(1-flight**4);
      if(flight>0&&scale>0){
        amount.style.transform=`translate(${(-left*flight+Math.sin(flight*Math.PI)*85)/scale}px,${(-top/scale-320)*flight}px) scale(${1+Math.sin(flight*Math.PI)*.85})`;
      }
      if(!row.chargedText){
        amount.textContent=charge===1||row.points===null?row.label:'+'+format.format(Math.floor(row.points*(1-(1-charge)**2)));
        row.chargedText=charge===1;
      }
      if(previous<row.start&&clock<row.start+240)accent(115,52,.29,.15);
      if(previous<row.reveal&&clock>=row.reveal&&clock<row.charged&&row.points>0){
        const pitch=196*2**(row.index/12);
        accent(pitch,pitch*3,.72,.065);
      }
      if(previous<row.launch&&clock>=row.launch&&clock<row.launch+200&&row.points>0)accent(740,220,.31,.08);
      if(flight>0&&flight<1&&row.points>0)path+=bolt(row,{left:0,top:0},seed+row.index);
    }
    if(spin>0&&collapse<1){
      for(const row of plan){
        if(clock>=orbitMs+180+row.index*700/plan.length)path+=bolt(row,plan[(row.index+1)%plan.length],seed+row.index);
      }
    }
    circuit.setAttribute('d',path);
  }
  function stop(){
    audio?.close();audio=null;
    controller?.abort();controller=null;
    if(frame!==null)cancelAnimationFrame(frame);
    frame=null;root=null;lastTime=null;
  }
  function pause(value){
    paused=value;lastTime=null;
    if(audio){if(value)audio.suspend();else audio.resume();}
    if(root)root.style.animationPlayState=value?'paused':'running';
    root?.classList.toggle('is-paused',value);
  }
  async function mount(element,id,tutorialId,language,notify,order,fallbackName){
    stop();root=element;paused=false;elapsed=0;issue='';
    const current=root,t=copy[language],request=new AbortController();
    controller=request;
    try{
      if(!Number.isSafeInteger(id)||id<=0)throw new Error('No hay una partida identificada para consultar sus puntos.');
      const response=await fetch(`/test/session/${id}`,{cache:'no-store',signal:request.signal});
      if(!response.ok)throw new Error(`No se pueden consultar los puntos de la partida #${id} (HTTP ${response.status}).`);
      const data=await response.json();
      const {total,rows}=resultsFor(data,id,tutorialId,order);
      if(request.signal.aborted)return;
      const number=current.querySelector('.f-score-value'),status=current.querySelector('.f-score-status');
      const format=new Intl.NumberFormat(language==='eng'?'en-GB':language,{maximumFractionDigits:0});
      const plan=revealPlan(rows),team=data.session.team_name?.trim()||fallbackName?.trim()||t.done;
      buildRoute(current,plan,language,format);
      const circuit=current.querySelector('.f-circuit path');
      const startClock=orbitMs-plan.length*beat;
      number.style.fontSize=`${Math.min(300,1050/format.format(total).length)}px`;
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(!reduced&&window.AudioContext){
        try{audio=new window.AudioContext();if(paused)audio.suspend();else audio.resume();}catch{audio=null;}
      }
      let previous=startClock-1;
      current.dataset.state='counting';status.textContent='';
      function tick(now){
        if(root!==current)return;
        if(!paused){
          if(lastTime!==null)elapsed+=now-lastTime;
          lastTime=now;
          const clock=reduced?countMs:elapsed+startClock;
          window.PyramidClosing.scoreMix?.(clock);
          animateLevels(plan,clock,previous,format,circuit);
          if(previous<orbitMs&&clock>=orbitMs&&clock<14600)accent(110,990,3.8,.13);
          if(previous<impactMs&&clock>=impactMs&&clock<18200)accent(240,45,1.2,.29);
          const burst=progress(clock,impactMs,impactMs+600);
          const energy=progress(clock,14600,17100);
          current.style.setProperty('--core',energy*(1-.86*smooth(progress(clock,17100,17500)))+3*burst);
          current.style.setProperty('--light',progress(clock,14600,15400)*(1-burst));
          current.style.setProperty('--burst',burst);
          current.style.setProperty('--zoom',smooth(burst)+.24*Math.sin(Math.PI*burst));
          number.style.filter=`blur(${Math.sin(Math.PI*progress(clock,impactMs,19700))*10}px)`;
          number.style.transform=`translateY(${Math.sin(clock/27)*14*(1-progress(clock,impactMs,19700))}px)`;
          number.textContent=format.format(valueAt(plan,clock));
          previous=clock;
          if(clock>=countMs){
            accent(196,65,.85,.18);accent(587,587,1.15,.085);accent(880,880,1.3,.055);
            number.textContent=format.format(total);
            current.dataset.state='complete';status.textContent=team;
            status.style.fontSize=`${Math.min(68,1350/Array.from(team).length)}px`;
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
    es:{title:'Vuestro recorrido.',lead:'Cada ensayo, una aportación al equipo.',loading:'Recogiendo los resultados…',missing:'Sin resultado registrado',points:'puntos',error:'No se han podido cargar los resultados.'},
    ca:{title:'El vostre recorregut.',lead:'Cada assaig, una aportació a l’equip.',loading:'Recollint els resultats…',missing:'Sense resultat registrat',points:'punts',error:'No s’han pogut carregar els resultats.'},
    eng:{title:'Your journey.',lead:'Every test, a contribution to the team.',loading:'Collecting results…',missing:'No recorded result',points:'points',error:'The results could not be loaded.'}
  };
  function summaryMarkup(language){const t=recapCopy[language];return `<div class="e-recap" data-state="loading"><h1>${t.title}</h1><p class="e-recap-intro">${t.lead}</p><p class="e-recap-status" role="status">${t.loading}</p><div class="e-recap-grid"></div></div>`;}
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
      grid.style.gridTemplateColumns=`repeat(${Math.min(4,Math.max(1,result.rows.length))},minmax(0,1fr))`;
      current.dataset.dense=String(result.rows.length>8);
      for(const row of result.rows){
        const article=document.createElement('article');article.className='e-recap-row';article.dataset.puzzle=row.puzzleId;
        const art=document.createElement('div'),name=document.createElement('h2'),value=document.createElement('div'),number=document.createElement('span'),unit=document.createElement('small');
        art.className='e-recap-art';art.setAttribute('aria-hidden','true');
        art.innerHTML=window.PyramidClosing.resultArt(row.puzzleId);
        name.textContent=window.PyramidPuzzleNames.name(row.puzzleId,language);
        value.className='e-recap-points';
        number.textContent=row.points===null?'—':new Intl.NumberFormat(language==='eng'?'en-GB':language).format(row.points);
        number.style.fontSize=`${Math.min(result.rows.length>8?50:68,500/number.textContent.length)}px`;
        unit.textContent=row.points===null?t.missing:t.points;
        value.append(number,unit);article.append(art,name,value);grid.append(article);
      }
      current.dataset.state='complete';current.querySelector('.e-recap-status').hidden=true;
      notify();
    }catch(error){if(request.signal.aborted)return;issue=error.message;current.dataset.state='error';current.querySelector('.e-recap-status').textContent=t.error;notify();}
  }
  window.PyramidScore={markup,mount,summaryMarkup,mountSummary,mountPhoto,resultsFor,revealPlan,actions,stop,pause,totalFor,valueAt,countMs,get issue(){return issue;}};
})();
