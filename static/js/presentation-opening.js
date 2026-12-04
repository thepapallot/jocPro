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
  const materialScreens=['cooperation','cooperation-share','cooperation-alert'];
  const materialImages=['bobina-industrial','conductores-industriales','conector-industrial'];
  const continuousGroup=screen=>['terminals','mission'].includes(screen)?'system':materialScreens.includes(screen)?'materials':null;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const mix=(a,b,p)=>a+(b-a)*p;
  const ease=(ms,start,end)=>{const p=clamp((ms-start)/(end-start));return p*p*(3-2*p);};
  const subtitleZone=()=>'<div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div>';
  function systemScene(c,screen,lang){
    const mission=L(lang,['Poseu en marxa','La Piràmide.'],['Poned en marcha','La Pirámide.'],['Start','the Pyramid.']);
    return `<div class="o-cinema e-cinema e-opening-system" data-opening-group="system" data-beat="${screen}">
      <div class="e-system-floor" aria-hidden="true"></div>
      <h1 class="e-system-heading e-system-intro">${c.story.find(b=>b.id==='terminals').label[lang]}</h1>
      <h1 class="e-system-heading e-system-mission">${mission.map(t=>`<span>${t}</span>`).join(' ')}</h1>
      <div class="e-system-objects" aria-hidden="true">${Array.from({length:10},()=>`<img class="e-system-terminal" src="${esc(c.assets.terminal)}" alt="">`).join('')}
      <img class="e-system-token" src="${asset('shared/piramide/token-principal.webp')}" alt=""></div>
      ${subtitleZone()}</div>`;
  }
  function materialScene(c,screen,lang){
    return `<div class="o-cinema e-cinema e-opening-materials" data-opening-group="materials" data-beat="${screen}">
      ${materialScreens.map((id,i)=>`<div class="e-material-shot" data-material="${id}"><img class="e-backdrop" src="${asset('narrativa-electricidad/'+materialImages[i]+'.png')}" alt=""><div class="e-shade"></div><div class="e-copy"><h1>${c.story.find(b=>b.id===id).label[lang]}</h1></div></div>`).join('')}
      ${subtitleZone()}</div>`;
  }
  // Every pose is a pure function of the media clock. No independent animations,
  // game state, random particles or accumulated transforms survive a seek/replay.
  function updateSystem(root,screen,ms,reduced){
    const mission=screen==='mission';
    const unfold=reduced||mission?1:ease(ms,250,3300);
    const assemble=reduced||mission?1:ease(ms,3840,7600);
    const depart=mission?(reduced?1:ease(ms,0,2400)):0;
    const scattered=[[360,440],[650,380],[960,460],[1260,390],[1600,450],[290,700],[620,730],[960,680],[1320,730],[1630,690]];
    const edges=[[210,410],[440,410],[210,750],[1480,410],[1710,410],[210,580],[440,580],[1710,750],[1480,580],[1710,580]];
    root.querySelectorAll('.e-system-terminal').forEach((node,i)=>{
      const col=i%5,row=Math.floor(i/5);
      const grid=[320+col*320,450+row*255];
      const grouped=[mix(scattered[i][0],grid[0],assemble),mix(scattered[i][1],grid[1],assemble)];
      const spread=i===0?unfold:.88+.12*unfold;
      const x=mix(mix(960,grouped[0],spread),edges[i][0],depart);
      const y=mix(mix(530,grouped[1],spread),edges[i][1],depart);
      const size=mix(i===0?mix(700,270,reduced||mission?1:ease(ms,250,1600)):mix(220,270,unfold),210,depart);
      node.style.transform=`translate(${x.toFixed(2)}px,${y.toFixed(2)}px) translate(-50%,-50%) scale(${(size/300).toFixed(4)})`;
      const reveal=reduced||mission||i===0?1:ease(ms,900+i*120,1500+i*120);
      node.style.opacity=String(reveal*mix(1,.48,depart));
    });
    const intro=root.querySelector('.e-system-intro'),heading=root.querySelector('.e-system-mission');
    intro.style.opacity=mission?(reduced?'0':String(1-ease(ms,0,450))):'1';
    intro.setAttribute('aria-hidden',String(mission));heading.setAttribute('aria-hidden',String(!mission));
    heading.querySelectorAll('span').forEach((node,i)=>{
      const p=mission?(reduced?1:ease(ms,350+i*1000,1100+i*1000)):0;
      node.style.opacity=String(p);node.style.transform=`translateY(${(1-p)*20}px)`;
    });
    const token=root.querySelector('.e-system-token');
    token.style.opacity=mission?(reduced?'1':String(ease(ms,650,2450))):'0';
    const approach=mission&&!reduced?ease(ms,1000,11150):1;
    token.style.transform=`translateY(${(1-approach)*18}px) scale(${reduced?1:mix(.91,1.04,approach)})`;
  }
  function updateMaterials(root,c,screen,ms,reduced){
    const index=materialScreens.indexOf(screen);
    const duration=i=>c.autoAdvanceMs[c.steps.indexOf(materialScreens[i])];
    root.querySelectorAll('.e-material-shot').forEach((shot,i)=>{
      const current=i===index,previous=i===index-1;
      const cross=reduced?1:ease(ms,0,1000);
      const visible=current||(previous&&cross<1);
      shot.style.visibility=visible?'visible':'hidden';
      // The outgoing image stays opaque underneath the incoming image: no dip
      // through black between the three views of the industrial materials.
      shot.style.opacity=current?String(index===0?1:cross):previous?'1':'0';
      shot.setAttribute('aria-hidden',String(!current));
      const t=reduced ? .5 : clamp((previous?duration(i)+ms:ms)/(duration(i)+1000));
      const img=shot.querySelector('img');
      img.style.transform=reduced?'none':`translate(${mix(34,-34,t)}px,${mix(12,-12,t)}px) scale(${i===2?mix(1.09,1.18,t):mix(1.16,1.09,t)})`;
      const copy=shot.querySelector('.e-copy');
      const reveal=reduced?1:current?ease(ms,index===0?150:250,950):1-ease(ms,0,250);
      copy.style.opacity=String(reveal);
      copy.style.transform=`translateX(${reduced?0:(1-reveal)*-20}px)`;
    });
  }
  function updateCinema(c,screen,ms){
    const root=document.querySelector('.p-screen:not(.j-leaving) .e-cinema');
    if(!root)return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.dataset.beat=screen;
    if(root.dataset.openingGroup==='system')updateSystem(root,screen,ms,reduced);
    else if(root.dataset.openingGroup==='materials')updateMaterials(root,c,screen,ms,reduced);
    else if(['need','prototype'].includes(screen)){
      const p=clamp(ms/c.autoAdvanceMs[c.steps.indexOf(screen)]);
      const image=root.querySelector('.e-backdrop'),copy=root.querySelector('.e-copy');
      // Zoom around the existing focal object; the image always covers the frame.
      image.style.transform=reduced?'none':`scale(${screen==='need'?mix(1,1.065,p):mix(1.16,1,p)})`;
      const reveal=reduced?1:ease(ms,screen==='need'?650:200,screen==='need'?1900:1300);
      copy.style.opacity=String(reveal);copy.style.transform=`translateY(${(1-reveal)*16}px)`;
    }
  }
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
  function timeline(c,screen,lang,quizBriefing=false){
    const nodes=timelineNodes(c,lang),currentIndex=quizBriefing?nodes.findIndex(n=>n.id==='quiz'):-1;
    const illustrations={practice:'redesign-v2/objects/terminal_box.png',pre:'narrativa-electricidad/cronologia/primeras-pruebas.svg',quiz:'narrativa-electricidad/cronologia/quiz.svg',post:'narrativa-electricidad/cronologia/nuevos-retos.svg',final:'shared/piramide/token-principal.webp',result:'shared/gameplay/points-medallion.svg'};
    const heading=quizBriefing?L(lang,'Ara, el QUIZ.','Ahora, el QUIZ.','Now, the QUIZ.'):'';
    const lead=quizBriefing?`<p class="e-timeline-lead">${L(lang,'Compartiu el que sabeu. Decidiu junts.','Compartid lo que sabéis. Decidid juntos.','Share what you know. Decide together.')}</p>`:'';
    return `<div class="o-cinema e-cinema e-timeline${quizBriefing?' e-timeline--quiz':''}" data-beat="${screen}"${quizBriefing?` data-current="quiz" style="--timeline-progress:${100*Math.max(0,currentIndex)/(nodes.length-1)}%"`:''}>
      <div class="e-timeline-heading"><p class="e-label">${L(lang,'EL VOSTRE RECORREGUT','VUESTRO RECORRIDO','YOUR JOURNEY')}</p><h1>${heading}</h1>${lead}</div>
      <ol class="e-timeline-route" style="--node-count:${nodes.length}" aria-label="${L(lang,'Ordre de les proves','Orden de las pruebas','Order of the tests')}">
        <li class="e-timeline-track" role="presentation" aria-hidden="true"><i></i></li>
        ${nodes.map((n,i)=>`<li data-node="${n.id}"${quizBriefing?` class="${i===currentIndex?'is-current':i<currentIndex?'is-past':''}"${i===currentIndex?' aria-current="step"':''}`:''}>
          ${quizBriefing&&i===currentIndex?`<span class="e-timeline-current">${L(lang,'Sou aquí','Estáis aquí','You are here')}</span>`:''}
          <div class="e-timeline-art" aria-hidden="true"><img src="${asset(illustrations[n.id])}" alt="">${!quizBriefing&&n.id==='final'?electricCrown():''}${!quizBriefing&&['pre','post'].includes(n.id)?`<div class="e-timeline-points" aria-hidden="true">${Array.from({length:7},()=>'<span class="e-point-coin"></span>').join('')}</div>`:''}</div>
          <h2>${n.label}</h2><p>${n.detail}</p></li>`).join('')}
      </ol>${quizBriefing?'':subtitleZone()}</div>`;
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
    if(continuousGroup(screen)==='system')return systemScene(c,screen,lang);
    if(continuousGroup(screen)==='materials')return materialScene(c,screen,lang);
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
    let background='';
    if(screen==='need')background='bombilla-apagada';
    if(screen==='prototype')background='laboratorio';
    return `<div class="o-cinema e-cinema ${background?'e-background':''}" data-beat="${screen}">${background?`<img class="e-backdrop" src="${asset('narrativa-electricidad/'+background+'.png')}" alt=""><div class="e-shade"></div>`:''}<div class="e-copy"><h1>${label}</h1></div>${subtitleZone()}</div>`;
  }
  window.PyramidOpening={sound,markup,timelineScreens,continuousGroup,
    quizJourney:(c,lang)=>timeline(c,'quiz-journey',lang,true),
    fade(progress){const level=scoreLevel*Math.pow(Math.max(0,1-progress),1.5);const persistent=persistentScore();if(persistent)persistent.setVolume(level);else if(score)score.volume=level;},
    stop(){score?.pause();},
    updateSubtitle(c,step,language,elapsedMs){
      // Briefings share the route artwork but hold their own current station.
      if(c.kind!=='opening')return;
      const beat=c.story?.find(b=>b.id===c.steps[step]);
      if(timelineScreens.includes(c.steps[step]))updateTimeline(c,c.steps[step],language,elapsedMs);
      else updateCinema(c,c.steps[step],elapsedMs);
      this.setSubtitle(window.PyramidOpeningStory.subtitleAt(beat,language,elapsedMs));
    },
    setSubtitle(text){const node=document.querySelector('.p-screen:not(.j-leaving) .o-subtitle');if(node)node.textContent=text||'';}
  };
})();
