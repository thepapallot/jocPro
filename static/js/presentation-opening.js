/* Field-test opening. All cues follow the presentation clock, never run state. */
(() => {
  const L=(lang,ca,es,en)=>lang==='ca'?ca:lang==='es'?es:en;
  const asset=name=>new URL('../images/'+name,scriptURL).href;
  const scriptURL=document.currentScript.src;
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  let score=null,scoreLevel=.14;
  function persistentScore(){try{return window.top!==window?window.top.BGM:null;}catch{return null;}}
  function sound(c,step,paused,reset=false,language,held=false){
    const persistent=persistentScore();
    const narratedOpening=c.kind==='opening'&&c.autoAdvanceMs[step]>0&&!held;
    if(persistent){
      score?.pause();
      if(!narratedOpening){
        persistent.setMode(c.kind==='opening'?'low':c.puzzleId===4?'mute':'medium',500);
        persistent.play().catch(()=>{});return;
      }
      scoreLevel=window.PyramidOpeningStory?.recording(language,c.journey)? .06 : .14;
      persistent.setVolume(scoreLevel);
      if(paused)persistent.pause();else persistent.play().catch(()=>{});
      return;
    }
    if(!narratedOpening){score?.pause();return;}
    if(!score){score=new Audio('/static/audios/musica_ambient/musica_piramide.mp3');score.preload='auto';score.volume=.14;score.loop=true;}
    scoreLevel=window.PyramidOpeningStory?.recording(language,c.journey) ? .06 : .14;score.volume=scoreLevel;
    if(reset)score.currentTime=c.autoAdvanceMs.slice(0,step).reduce((sum,ms)=>sum+ms,0)/1000;
    if(paused)score.pause();else score.play().catch(()=>{});
  }
  const timelineScreens=['journey','points','finale','call'];
  function electricCrown(){
    const arcs=['M48 18 86 50 72 70 116 102 104 122 150 150','M245 5 211 39 227 59 186 94 198 111 150 150','M166 18 146 54 161 86 145 110 150 150'];
    return `<svg class="e-timeline-electric" viewBox="0 0 300 300" aria-hidden="true"><defs><filter id="timeline-electric-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter></defs><g class="e-electric-halo" fill="none" stroke="#79ccfb" stroke-width="12" filter="url(#timeline-electric-glow)">${arcs.map(d=>`<path d="${d}" pathLength="1"/>`).join('')}</g><g class="e-electric-core" fill="none" stroke="#d7f0ff" stroke-width="3" stroke-linejoin="bevel">${arcs.map(d=>`<path d="${d}" pathLength="1"/>`).join('')}</g><g class="e-electric-branches" fill="none" stroke="#bc9cef" stroke-width="2"><path d="M86 50 106 39 116 50M211 39 192 23M161 86 181 69" pathLength="1"/></g></svg>`;
  }
  function timelineNodes(c,lang){
    const nodes=[{id:'practice',label:L(lang,'Simulacre<br>Inicial','Simulacro<br>Inicial','Initial<br>Simulation'),detail:L(lang,'Coneixeu els controls','Conoced los controles','Learn the controls')}];
    if(c.journey?.pre?.length)nodes.push({id:'pre',label:L(lang,'Primeres<br>proves','Primeras<br>pruebas','First<br>tests'),detail:L(lang,'Punts per a l’equip','Puntos para el equipo','Points for the team')});
    if(c.journey?.trivialId){
      nodes.push({id:'quiz',label:'QUIZ',detail:L(lang,'Decidiu junts','Decidid juntos','Decide together')});
      if(c.journey.post.length)nodes.push({id:'post',label:L(lang,'Nous<br>reptes','Nuevos<br>retos','New<br>challenges'),detail:L(lang,'Continueu avançant','Seguid avanzando','Keep moving forward')});
    }
    nodes.push({id:'final',label:L(lang,'Empenta<br>final','Empujón<br>final','Final<br>push'),detail:L(lang,'Tot l’equip','Todo el equipo','The whole team')},
      {id:'result',label:L(lang,'Resultat','Resultado','Result'),detail:L(lang,'El vostre resultat','Vuestro resultado','Your shared result')});
    return nodes;
  }
  function timeline(c,screen,lang){
    const nodes=timelineNodes(c,lang);
    const illustrations={practice:'redesign-v2/objects/terminal_box.png',pre:'narrativa-electricidad/cronologia/primeras-pruebas.svg',quiz:'narrativa-electricidad/cronologia/quiz.svg',post:'narrativa-electricidad/cronologia/nuevos-retos.svg',final:'shared/piramide/token-principal.webp',result:'shared/gameplay/points-medallion.svg'};
    return `<div class="o-cinema e-cinema e-timeline" data-beat="${screen}"><div class="e-timeline-heading"><p class="e-label">${L(lang,'EL VOSTRE RECORREGUT','VUESTRO RECORRIDO','YOUR JOURNEY')}</p><h1></h1></div><ol class="e-timeline-route" style="--node-count:${nodes.length}" aria-label="${L(lang,'Ordre de les proves','Orden de las pruebas','Order of the tests')}"><li class="e-timeline-track" role="presentation" aria-hidden="true"><i></i></li>${nodes.map(n=>`<li data-node="${n.id}"><div class="e-timeline-art" aria-hidden="true"><img src="${asset(illustrations[n.id])}" alt="">${n.id==='final'?electricCrown():''}${['pre','post'].includes(n.id)?`<div class="e-timeline-points" aria-hidden="true">${Array.from({length:7},()=>'<span class="e-point-coin"></span>').join('')}</div>`:''}</div><h2>${n.label}</h2><p>${n.detail}</p></li>`).join('')}</ol><div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div></div>`;
  }
  // Decorative distribution, driven by the narration clock so pause/seek/replay
  // never leave an independent particle timer running or award actual points.
  function updatePointCoins(root,active,elapsedMs){
    root.querySelectorAll('.e-timeline-points').forEach(group=>{
      const current=group.closest('[data-node]').dataset.node===active;
      group.querySelectorAll('.e-point-coin').forEach((coin,i)=>{
        const t=(elapsedMs-120-i*130)/1450;
        const p=Math.max(0,Math.min(1,t)),spread=(i-3)/3;
        const x=spread*100*(1-Math.pow(1-p,2));
        const y=-120*Math.sin(Math.PI*p)-55*p;
        coin.style.opacity=current&&t>0&&t<1?String(Math.min(1,p/.16,(1-p)/.25)):'0';
        coin.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${(spread*18*p).toFixed(2)}deg) rotateY(${(65*Math.sin(p*Math.PI*2)).toFixed(2)}deg) scale(${(.55+.45*Math.min(1,p/.25)).toFixed(3)})`;
      });
    });
  }
  function updateTimeline(c,screen,lang,elapsedMs){
    const root=document.querySelector('.p-screen:not(.j-leaving) .e-timeline');
    if(!root)return;
    let active='practice',heading=L(lang,'Primer, els controls','Primero, los controles','First, the controls');
    if(screen==='points'){
      const beat=c.story.find(b=>b.id==='points'),quiz=beat.quizAtMs!=null&&elapsedMs>=beat.quizAtMs;
      active=quiz?'quiz':c.journey?.pre?.length?'pre':'quiz';
      heading=quiz?L(lang,'Un canvi de ritme: QUIZ','Un cambio de ritmo: QUIZ','A change of pace: QUIZ'):L(lang,'Un únic marcador','Un único marcador','One shared score');
    }else if(screen==='finale'){
      active=c.journey?.trivialId&&c.journey.post.length&&elapsedMs<3680?'post':'final';
      heading=active==='post'?L(lang,'Nous reptes per endavant','Nuevos retos por delante','New challenges ahead'):L(lang,'L’empenta final','El empujón final','The final push');
    }else if(screen==='call'){
      active='result';heading=elapsedMs<3640?L(lang,'El vostre resultat','Vuestro resultado','Your result'):L(lang,'Ara us toca actuar','Ahora os toca actuar','Now it is time to act');
    }
    const items=[...root.querySelectorAll('[data-node]')];
    let index=items.findIndex(n=>n.dataset.node===active);
    if(index<0)index=Math.min(1,items.length-1);
    root.dataset.beat=screen;root.dataset.current=items[index].dataset.node;
    root.style.setProperty('--timeline-progress',`${100*index/(items.length-1)}%`);
    // A single discharge draws over the summit, on the same clock as the voice.
    const electricElapsed=Math.max(0,elapsedMs-(c.journey?.trivialId&&c.journey.post.length?3680:0));
    root.style.setProperty('--electric-dash',String(1-Math.min(1,electricElapsed/1100)));
    root.style.setProperty('--electric-opacity',String(.4+.6*Math.min(1,electricElapsed/700)));
    root.querySelector('h1').textContent=heading;
    updatePointCoins(root,root.dataset.current,elapsedMs);
    items.forEach((node,i)=>{
      node.classList.toggle('is-current',i===index);node.classList.toggle('is-past',i<index);
      if(i===index)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
    });
  }
  function markup(c,screen,lang){
    const beat=c.story.find(b=>b.id===screen),label=beat?.label[lang]||'';
    if(timelineScreens.includes(screen))return timeline(c,screen,lang);
      if(screen==='team-name'){
        const [action,subject]=L(lang,
          ["Heu d'escollir","un nom per l'equip"],
          ['Tenéis que elegir','un nombre para el equipo'],
          ['Choose a name','for your team']);
        return `<div class="o-cinema o-team-name o-team-name--prompt" data-beat="team-name">
          <div class="o-team-facets" aria-hidden="true"></div>
          <div class="o-team-prompt-copy"><h1>${action} <strong>${subject}</strong></h1></div>
          <div class="o-team-mark" aria-hidden="true">${PyramidLogo.markup({className:'o-team-emblem',progress:0})}</div>
          <div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div>
        </div>`;
      }
      if(screen==='team-name-shown')return `<div class="o-cinema o-team-name o-team-name--reveal" data-beat="team-name-shown">
        <div class="o-team-facets" aria-hidden="true"></div>
        <div class="o-team-nameplate">
          <p>${L(lang,'Equip','Equipo','Team')}</p>
          <h1 dir="auto"></h1>
        </div>
      </div>`;
    let art='',heading=label,lead='',background='',center=false;
    if(['need','finale'].includes(screen))background='bombilla-apagada';
    if(screen==='prototype')background='laboratorio';
    if(screen==='terminals')art=`<div class="e-terminals">${Array.from({length:10},()=>`<img src="${c.assets.terminal}" alt="">`).join('')}</div>`;
    if(screen==='mission'){heading=L(lang,'Poseu en marxa<br>La Piràmide.','Poned en marcha<br>La Pirámide.','Start<br>the Pyramid.');center=true;}
    const industrial={'cooperation':'bobina-industrial','cooperation-share':'conductores-industriales','cooperation-alert':'conector-industrial'};
    if(industrial[screen])background=industrial[screen];
    return `<div class="o-cinema e-cinema ${center?'e-center':''} ${background?'e-background':''}" data-beat="${screen}">${background?`<img class="e-backdrop" src="${asset('narrativa-electricidad/'+background+'.png')}" alt=""><div class="e-shade"></div>`:''}<div class="e-copy"><h1>${heading}</h1>${lead?`<p class="e-lead">${lead}</p>`:''}</div>${art}<div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div></div>`;
  }
  window.PyramidOpening={sound,markup,timelineScreens,
    fade(progress){const level=scoreLevel*Math.pow(Math.max(0,1-progress),1.5);const persistent=persistentScore();if(persistent)persistent.setVolume(level);else if(score)score.volume=level;},
    stop(){score?.pause();},
    updateSubtitle(c,step,language,elapsedMs){
      const beat=c.story?.find(b=>b.id===c.steps[step]);
      if(timelineScreens.includes(c.steps[step]))updateTimeline(c,c.steps[step],language,elapsedMs);
      this.setSubtitle(window.PyramidOpeningStory.subtitleAt(beat,language,elapsedMs));
    },
    setSubtitle(text){const node=document.querySelector('.p-screen:not(.j-leaving) .o-subtitle');if(node)node.textContent=text||'';}
  };
})();
