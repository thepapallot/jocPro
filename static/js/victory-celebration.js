/* Shared victory visuals: caller supplies earned progress; never records a win. */
(() => {
  const CUES = Object.freeze({bricks:[1.05,1.49,1.93,2.37,2.81,3.25],climax:3.80,titleFade:5.0,reward:5.55,end:8.4});
  const coin='/static/images/shared/gameplay/points-medallion';
  const finalPyramid='/static/images/shared/piramide/piramide-superada';
  const finalSpin=finalPyramid+'-animacio.webp';
  const COPY = {
    ca:{completed:'REPTE SUPERAT',earned:'Heu guanyat',points:'punts'},
    es:{completed:'RETO SUPERADO',earned:'Habéis ganado',points:'puntos'},
    en:{completed:'CHALLENGE COMPLETE',earned:'You earned',points:'points'}
  };
  function titleFor(puzzleId,language='ca'){
    const key=language==='eng'?'en':language;
    const copy=COPY[key]||COPY.ca;
    if(puzzleId===11)return ({ca:'EQUIP A PUNT!',es:'¡EQUIPO A PUNTO!',en:'TEAM READY!'})[key];
    if(puzzleId===6)return ({ca:'Piràmide superada!',es:'¡Pirámide superada!',en:'Pyramid complete!'})[key];
    return copy.completed;
  }
  const clamp = n => Math.max(0,Math.min(1,n));
  const smooth = n => {n=clamp(n);return n*n*(3-2*n);};
  function createFinal(stage,language,reduced,earnedPoints,elapsed){
    const copy=COPY[language==='eng'?'en':language]||COPY.ca;
    const hero=stage.querySelector('.v-hero'),title=stage.querySelector('.v-title');
    const result=stage.querySelector('.v-earned-points');
    const hasScore=Number.isSafeInteger(earnedPoints)&&earnedPoints>=0;
    const value=hasScore?new Intl.NumberFormat(language==='eng'?'en-GB':language).format(earnedPoints):'';
    const headline=titleFor(6,language);
    stage.classList.add('v-final');
    stage.classList.toggle('v-reduced',reduced);
    stage.setAttribute('aria-label',headline);
    title.textContent=headline;
    if(!hero.firstElementChild){
      hero.innerHTML=`<img class="v-final-poster" src="${finalPyramid}.webp" width="672" height="540" alt=""><img class="v-final-spin" width="672" height="540" alt="" hidden>`;
    }
    const spin=hero.querySelector('.v-final-spin');
    result.hidden=!hasScore;
    result.innerHTML=hasScore?`<span>${copy.earned}</span> <strong class="v-reward-value">${value}</strong> <span>${copy.points}</span>`:'';
    let lastTime;
    function render(time){
      if(time===lastTime)return;
      lastTime=time;
      const charge=reduced?1:smooth(time/2.5);
      stage.dataset.time=time.toFixed(3);
      stage.dataset.phase=time>=CUES.end?'hold':time>=2.4?'victory':'build';
      stage.style.setProperty('--v-final-light',charge);
      const titleVisible=reduced||time>=2.4;
      title.style.opacity=reduced?1:smooth((time-2.4)/.55);
      title.setAttribute('aria-hidden',String(!titleVisible));
      const showResult=hasScore&&time>=CUES.reward;
      result.style.opacity=reduced?Number(showResult):smooth((time-CUES.reward)/.35);
      result.setAttribute('aria-hidden',String(!showResult));
      if(reduced||time===0){
        spin.hidden=true;
        if(spin.hasAttribute('src'))spin.removeAttribute('src');
      }else if(!spin.hasAttribute('src')){
        spin.onload=()=>{if(spin.hasAttribute('src'))spin.hidden=false;};
        spin.src=finalSpin;
      }
    }
    render(elapsed);
    return {render,cues:CUES};
  }
  const asset=name=>'/static/images/'+name;
  function challengeIcon(id){
    const images={8:'redesign-v2/memory-3d/alpha-red.png',2:'redesign-v2/snakes/symbol_4.svg',
      3:'narrativa-electricidad/cronologia/quiz.svg',12:'redesign-v2/objects/buttons_panel_front.png',
      6:'shared/piramide/token-principal.webp',11:'redesign-v2/objects/terminal_box.png'};
    if(images[id])return `<img src="${asset(images[id])}" alt="" width="80" height="80">`;
    if(id===1)return '<span class="v-sum-icon">13<span>+</span>5</span>';
    if(id===5)return '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 18V8M91 27l8-8" stroke="#a8bbc5" stroke-width="6"/><path d="M48 7h24" stroke="#a8bbc5" stroke-width="7"/><circle cx="60" cy="66" r="44" fill="#17212d" stroke="#82929d" stroke-width="3"/><path d="M60 29a37 37 0 0 1 36 28M60 66l20-23" fill="none" stroke="#edb970" stroke-width="4"/><path d="M60 66l-16 10" stroke="#f3eee4" stroke-width="4"/><circle cx="60" cy="66" r="4" fill="#edb970"/></svg>';
    if(id===4)return `<svg viewBox="0 0 120 120" aria-hidden="true">${[24,48,78,40,90,64,32].map((h,i)=>`<rect x="${10+i*15}" y="${60-h/2}" width="8" height="${h}" rx="3" fill="${i%2?'#bc9cef':'#79ccfb'}"/>`).join('')}</svg>`;
    return '<img src="'+asset('redesign-v2/objects/terminal_box.png')+'" alt="" width="80" height="80">';
  }
  function markup(){return '<section class="v-stage" aria-label="Celebration"><div class="v-atmosphere"></div><div class="v-floor"></div><canvas class="v-particles" width="1920" height="1080" aria-hidden="true"></canvas><div class="v-hero"></div><div class="v-wave" aria-hidden="true"></div><div class="v-impact" aria-hidden="true"></div><h2 class="v-title" aria-live="polite"></h2><p class="v-earned-points" role="status" hidden></p><div class="v-progress"><div class="v-progress-marks" aria-hidden="true"></div><p></p></div></section>';}
  // Keep the musical lift below the brick impacts and the final sweep.
  function musicLevel(t){return .12+(.03*smooth(t/3.8)+.05*smooth((t-3.65)/.3))*(1-smooth((t-4.8)/2.7));}
  const masterURL=new URL('../images/shared/piramide/token-principal.webp',document.currentScript.src).href;
  const surfaceOwner=(()=>{try{return window.parent.location.origin===location.origin?window.parent:window;}catch{return window;}})();
  function lightDefinitions(outline){return `
      <filter id="${outline}-powered" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".45"/><feComponentTransfer>
        <feFuncR type="table" tableValues="0 .03 .57 .79 .91 .97 1 1 1 1 1"/>
        <feFuncG type="table" tableValues="0 .04 .64 .86 .96 1 1 1 1 1 1"/>
        <feFuncB type="table" tableValues="0 .06 .73 .95 1 1 1 1 1 1 1"/>
        <feFuncA type="identity"/>
      </feComponentTransfer></filter>
      <filter id="${outline}-reflection" color-interpolation-filters="sRGB"><feComponentTransfer>
        <feFuncR type="gamma" amplitude="1.8" exponent=".48" offset="0"/>
        <feFuncG type="gamma" amplitude="1.85" exponent=".48" offset="0"/>
        <feFuncB type="gamma" amplitude="1.95" exponent=".48" offset="0"/>
        <feFuncA type="identity"/>
      </feComponentTransfer></filter>
      <filter id="${outline}-edge-light" filterUnits="userSpaceOnUse" x="0" y="0" width="960" height="960" color-interpolation-filters="sRGB">
        <feMorphology in="SourceAlpha" operator="erode" radius="2" result="inside"/>
        <feComposite in="SourceAlpha" in2="inside" operator="out" result="edge"/>
        <feFlood flood-color="#d9f4ff"/><feComposite in2="edge" operator="in" result="core"/>
        <feGaussianBlur in="core" stdDeviation="3.5" result="glow"/>
        <feMerge><feMergeNode in="glow"/><feMergeNode in="core"/></feMerge>
      </filter>
      <linearGradient id="${outline}-light-falloff" gradientUnits="userSpaceOnUse" x1="60" y1="800" x2="850" y2="180"><stop stop-color="white"/><stop offset=".48" stop-color="#b8b8b8"/><stop offset="1" stop-color="white"/></linearGradient>
      <mask id="${outline}-light-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="960" height="960"><rect width="960" height="960" fill="url(#${outline}-light-falloff)"/></mask>
      <linearGradient id="${outline}-sweep"><stop stop-color="black"/><stop offset=".5" stop-color="white"/><stop offset="1" stop-color="black"/></linearGradient>`;}
  // Rasterize the unchanged lighting once, ahead of the win. Full-size SVG
  // morphology/color filters otherwise run again on every illuminated module.
  // The shell owns the cache so navigating to another puzzle reuses it.
  function prepare(){
    if(surfaceOwner.PyramidVictorySurfaces)return surfaceOwner.PyramidVictorySurfaces.ready;
    const cache={images:null,ready:null,decoded:[],settled:false},urls=[];surfaceOwner.PyramidVictorySurfaces=cache;
    cache.ready=(async()=>{
      const response=await surfaceOwner.fetch(masterURL);
      if(!response.ok)throw Error('Victory texture unavailable');
      const blob=await response.blob();
      const source=await new Promise((resolve,reject)=>{const reader=new surfaceOwner.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
      const images={};
      for(const [name,filter,mask] of [['powered','powered','light-mask'],['reflection','reflection',null],['edge','edge-light',null]]){
        const image=new surfaceOwner.Image();
        const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="960" viewBox="0 0 960 960"><defs>${lightDefinitions('cached')}</defs><image href="${source}" width="960" height="960" filter="url(#cached-${filter})"${mask?` mask="url(#cached-${mask})"`:''}/></svg>`;
        const url=surfaceOwner.URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
        try{
          image.src=url;await image.decode();
          const canvas=surfaceOwner.document.createElement('canvas');canvas.width=canvas.height=960;
          canvas.getContext('2d').drawImage(image,0,0);
          const raster=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
          if(!raster)throw Error('Victory texture unavailable');
          images[name]=surfaceOwner.URL.createObjectURL(raster);
          urls.push(images[name]);
          const decoded=new surfaceOwner.Image();decoded.src=images[name];await decoded.decode();
          cache.decoded.push(decoded);
        }finally{surfaceOwner.URL.revokeObjectURL(url);}
      }
      cache.images=images;return images;
    })().catch(()=>{urls.forEach(url=>surfaceOwner.URL.revokeObjectURL(url));cache.decoded=[];return null;})
      .finally(()=>{cache.settled=true;}); // Keep the original SVG rendering if caching is unavailable.
    return cache.ready;
  }
  function create(stage,{previous=0,completed=0,total=8,puzzleId,language='ca',reduced=false,practice=false,earnedPoints=null,order,previousIds,completedIds,failedIds,previousLitIds,elapsed=0}={}) {
    if(puzzleId===6&&!failedIds?.includes(puzzleId))return createFinal(stage,language,reduced,earnedPoints,elapsed);
    const copy=COPY[language==='eng'?'en':language]||COPY.ca;
    total=Math.max(1,Number(total)||1);completed=Math.max(0,Math.min(total,Number(completed)||0));previous=Math.max(0,Math.min(completed,Number(previous)||0));
    const route=[...new Set(order||window.PYRAMID_GAME?.order?.concat(window.PYRAMID_GAME.finalId)||window.PYRAMID_PAGE?.order?.concat(window.PYRAMID_PAGE.finalId)||[8,5,1,3,2,12,4,6])].filter(id=>Number.isInteger(id)&&id!==11);
    const prior=new Set(previousIds||route.slice(0,previous));
    const done=new Set(completedIds||route.slice(0,completed));
    const failed=new Set((failedIds||[]).filter(id=>!done.has(id)));
    if(completedIds){
      const litBefore=new Set(previousLitIds||[...prior,...failed]);
      total=Math.max(1,route.length);
      completed=route.filter(id=>done.has(id)||failed.has(id)).length;
      previous=route.filter(id=>litBefore.has(id)).length;
    }
    const before=100*previous/total,after=100*completed/total;
    stage.setAttribute('aria-label',language==='es'?'Celebración del equipo':language==='ca'?'Celebració de l’equip':'Team celebration');
    stage.classList.toggle('v-reduced',reduced);
    const earned=stage.querySelector('.v-earned-points');
    const hasScore=!practice&&Number.isSafeInteger(earnedPoints)&&earnedPoints>=0;
    stage.classList.toggle('v-has-score',hasScore);
    if(earned){
      earned.hidden=!hasScore;
      earned.setAttribute('aria-hidden','true');
      const value=hasScore?new Intl.NumberFormat(language==='eng'?'en-GB':language).format(earnedPoints):'';
      earned.innerHTML=hasScore?`<span class="v-reward-label">${copy.earned}</span> <img class="v-reward-coin" src="${coin}${reduced?'.svg':'-spin.gif'}" width="200" height="200" alt=""><strong class="v-reward-value"${value.length>4?` style="--v-value-size:${Math.floor(840/value.length)}px"`:''}>${value}</strong> <span class="v-reward-unit">${copy.points}</span>`:'';
    }
    const rewardValue=earned?.querySelector('.v-reward-value');
    const hero=stage.querySelector('.v-hero');
    hero.innerHTML=PyramidLogo.markup({progress:before,cyan:'#79ccfb',pink:'#bc9cef','progress-color':'#71e7db',bloom:.28});
    const svg=hero.querySelector('svg');
    // Keep the approved master and the same base-to-summit ordering as game progress.
    const bricks=[...svg.querySelectorAll('.brick')].sort((a,b)=>Number(b.dataset.row)-Number(a.dataset.row)||Number(a.dataset.column)-Number(b.dataset.column));
    const oldCount=Math.round(bricks.length*before/100),newCount=Math.round(bricks.length*after/100);
    const awarded=bricks.slice(oldCount,newCount);
    const times=awarded.map((_,i)=>CUES.bricks[Math.min(5,Math.floor(i*6/awarded.length))]);
    // Relight the original texture, preserving black recesses and the different
    // face values. Progress includes the metal itself, not just its outline.
    const NS='http://www.w3.org/2000/svg';
    const outline=svg.querySelector('clipPath').id;
    const surfaces=surfaceOwner.PyramidVictorySurfaces?.images;
    const lightImage=(name,filter,mask='')=>surfaces
      ?`<image href="${surfaces[name]}" data-master="${masterURL}" width="960" height="960"/>`
      :`<image href="${masterURL}" width="960" height="960" filter="url(#${outline}-${filter})"${mask?` mask="url(#${outline}-${mask})"`:''}/>`;
    const lighting=document.createElementNS(NS,'defs');
    lighting.innerHTML=lightDefinitions(outline);
    svg.append(lighting);
    // The alpha edge follows every bevel, rounded corner and step of the
    // actual render. Interior highlights come from its texture, not polylines.
    const sparkOrigins=[[331,720],[751,673],[433,619],[431,526],[465,449],[471,353],[482,282],[482,217]];
    const master=svg.querySelector(':scope > image');
    const mask=document.createElementNS(NS,'mask');
    mask.id=outline+'-assembly';mask.setAttribute('maskUnits','userSpaceOnUse');
    mask.setAttribute('x','0');mask.setAttribute('y','0');mask.setAttribute('width','960');mask.setAttribute('height','960');
    mask.innerHTML='<rect width="960" height="960" fill="white"/>';
    svg.querySelector('defs').append(mask);
    master.setAttribute('mask',`url(#${mask.id})`);
    const circuits=bricks.map((brick,index)=>{
      const zone=brick.getAttribute('clip-path'),texture=brick.querySelector('.progress-fill');
      // Cut just the awarded module from the background, and put the same
      // unfiltered pixels into a movable clipped layer. No double-image ghost.
      if(awarded.includes(brick)){
        const cut=document.createElementNS(NS,'g');cut.setAttribute('clip-path',zone);
        cut.innerHTML='<rect width="960" height="960" fill="black"/>';mask.append(cut);
        const material=document.createElementNS(NS,'g');material.setAttribute('clip-path',zone);
        texture.removeAttribute('filter');texture.setAttribute('class','v-module-metal');
        material.append(texture);brick.append(material);
      }else texture.remove();
      brick.removeAttribute('clip-path');
      const light=document.createElementNS(NS,'g');
      light.setAttribute('class','v-metal-light');light.setAttribute('clip-path',zone);
      light.innerHTML=lightImage('powered','powered','light-mask');
      brick.append(light);
      if(awarded.includes(brick)){
        const sweepMask=document.createElementNS(NS,'mask');
        sweepMask.id=outline+'-sweep-'+index;sweepMask.setAttribute('maskUnits','userSpaceOnUse');
        sweepMask.setAttribute('x','0');sweepMask.setAttribute('y','0');sweepMask.setAttribute('width','960');sweepMask.setAttribute('height','960');
        sweepMask.innerHTML=`<rect class="v-sweep-position" width="280" height="960" fill="url(#${outline}-sweep)"/>`;
        lighting.append(sweepMask);
        const reflection=document.createElementNS(NS,'g');reflection.setAttribute('class','v-metal-sweep');reflection.setAttribute('clip-path',zone);
        reflection.innerHTML=`<g mask="url(#${sweepMask.id})">${lightImage('reflection','reflection')}</g>`;
        brick.append(reflection);
      }
      const circuit=document.createElementNS(NS,'g');
      circuit.setAttribute('class','v-circuit');circuit.setAttribute('clip-path',zone);
      circuit.innerHTML=`<g class="v-charge-traces">${lightImage('edge','edge-light')}</g>`;
      brick.append(circuit);return circuit;
    });
    const view=svg.viewBox.baseVal,scale=Math.min(hero.clientWidth/view.width,hero.clientHeight/view.height);
    const offsetX=hero.offsetLeft+(hero.clientWidth-view.width*scale)/2;
    const offsetY=hero.offsetTop+(hero.clientHeight-view.height*scale)/2;
    const project=(x,y)=>({x:offsetX+(x-view.x)*scale,y:offsetY+(y-view.y)*scale});
    const left=project(76,692),right=project(886,628);
    const feeds=[`H390 L430 580 V${left.y-35} L465 ${left.y} H${left.x}`,
      `H1530 L1490 580 V${right.y-35} L1455 ${right.y} H${right.x}`];
    stage.querySelector('.v-frame-energy')?.remove();
    const frame=document.createElementNS(NS,'svg');
    frame.setAttribute('class','v-frame-energy');frame.setAttribute('viewBox','0 0 1920 1080');frame.setAttribute('aria-hidden','true');
    frame.innerHTML=`<defs>
      <linearGradient id="${outline}-contact-metal" x2=".8" y2="1"><stop stop-color="#829097"/><stop offset=".12" stop-color="#46555d"/><stop offset=".5" stop-color="#202c34"/><stop offset=".9" stop-color="#394850"/><stop offset="1" stop-color="#708087"/></linearGradient>
      <pattern id="${outline}-contact-grain" width="13" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H8M10 3H13" stroke="#d7e1e2" stroke-opacity=".14" stroke-width=".45"/></pattern>
      </defs><g class="v-feed-lines">${feeds.map((d,i)=>`<path class="v-feed-recess" d="M${i?1899:21} 540 ${d}"/><path class="v-feed-shell" d="M${i?1899:21} 540 ${d}"/><path class="v-feed-copper" d="M${i?1899:21} 540 ${d}"/><path class="v-feed-highlight" d="M${i?1899:21} 540 ${d}"/><path class="v-feed-channel" d="M${i?1899:21} 540 ${d}"/><path class="v-feed-current" d="M${i?1899:21} 540 ${d}"/>`).join('')}${[120,350,1570,1800].map(x=>`<g transform="translate(${x} 540)"><rect x="-9" y="-21" width="18" height="42" rx="3" fill="url(#${outline}-contact-metal)" stroke="#9caaaf"/><path d="M-5-17V17M5-17V17" stroke="#0a141b" stroke-width="2"/></g>`).join('')}
      ${[left,right].map((p,i)=>`<g class="v-pyramid-coupling" transform="translate(${p.x} ${p.y}) scale(${i?-1:1} 1)"><rect x="-24" y="-23" width="30" height="46" rx="6" fill="url(#${outline}-contact-metal)" stroke="#a5b6be" stroke-width="2"/><path d="M-18-17V17M-9-17V17" stroke="#101c25" stroke-width="4"/><path d="M1-14V14" stroke="#b6ecff" stroke-width="4"/></g>`).join('')}</g>`+
      Array.from({length:10},(_,i)=>{
        const side=i<5?0:1,x=side?1899:21,y=154+(i%5)*157;
        return `<g class="v-frame-pulse"><path class="v-pulse-bloom" d="M${x} ${y} V540 ${feeds[side]}" pathLength="1"/><path class="v-pulse-core" d="M${x} ${y} V540 ${feeds[side]}" pathLength="1"/></g>
          <g class="v-contact" transform="translate(${x} ${y})">
            <path class="v-contact-seat" d="M-19-20H19V20H-19Z"/>
            <path class="v-contact-metal" fill="url(#${outline}-contact-metal)" d="M-16-18H16V18H-16Z"/>
            <path fill="url(#${outline}-contact-grain)" d="M-16-18H16V18H-16Z"/>
            <path class="v-contact-groove" d="M-11-13H11M-11 13H11"/>
            <circle class="v-contact-screw" cy="-13" r="2"/><circle class="v-contact-screw" cy="13" r="2"/>
            <rect class="v-contact-socket" x="-10" y="-6" width="20" height="12" rx="2"/>
            <path class="v-contact-light" d="M-6 0H6"/>
          </g>`;
      }).join('');
    // A reducing T coupling covers the raw meeting of the thick branch and
    // the thin frame conductor. Both sides share the same mirrored geometry.
    const junctions=document.createElementNS(NS,'g');junctions.setAttribute('class','v-frame-junctions');
    junctions.innerHTML=[21,1899].map((x,i)=>`<g class="v-frame-junction" transform="translate(${x} 540) scale(${i?-1:1} 1)">
      <path d="M-18-37H12L27-23H46V23H27L12 37H-18Z" fill="#070d12" stroke="#111a20" stroke-width="6"/>
      <path d="M-17-35H11L26-21H45V21H26L11 35H-17Z" fill="url(#${outline}-contact-metal)" stroke="#9caeb7" stroke-width="1.5"/>
      <path d="M-14-31H9L24-17H41M-14 31H9L24 17H41" fill="none" stroke="#c2cbd0" stroke-opacity=".35"/>
      <path d="M0-39V39M0 0H48" fill="none" stroke="#080f15" stroke-width="16" stroke-linejoin="round"/>
      <path d="M0-39V39M0 0H48" fill="none" stroke="#ab7655" stroke-width="10" stroke-linejoin="round"/>
      <path d="M0-39V39M0 0H48" fill="none" stroke="#f1c099" stroke-width="4" stroke-linejoin="round"/>
      <circle r="13" fill="#172630" stroke="#c29b79" stroke-width="3"/>
      <circle r="6" fill="#b4e6ff" opacity=".8"/>
      <rect x="-10" y="-44" width="20" height="12" rx="2" fill="url(#${outline}-contact-metal)" stroke="#83949d"/>
      <rect x="-10" y="32" width="20" height="12" rx="2" fill="url(#${outline}-contact-metal)" stroke="#83949d"/>
      <rect x="39" y="-21" width="14" height="42" rx="2" fill="url(#${outline}-contact-metal)" stroke="#83949d"/>
      <path d="M-7-40H7M-7 40H7M48-17V17" stroke="#131e26" stroke-width="2"/>
    </g>`).join('');
    frame.querySelector('.v-feed-lines').append(junctions);
    stage.append(frame);
    const contacts=[...frame.querySelectorAll('.v-contact')],pulses=[...frame.querySelectorAll('.v-frame-pulse')];
    const title=stage.querySelector('.v-title');title.textContent='';
    stage.querySelector('.v-achievement')?.remove();
    const celebrate=!practice&&done.has(puzzleId)&&route.includes(puzzleId);
    stage.classList.toggle('v-celebrate',celebrate);
    const achievement=document.createElement('div');
    if(celebrate){
      achievement.className='v-achievement';
      achievement.innerHTML=`<div class="v-emblem" aria-hidden="true">${challengeIcon(puzzleId)}</div><div class="v-achievement-name"></div>`;
      achievement.lastElementChild.textContent=window.PyramidPuzzleNames?.name(puzzleId,language)||window.PYRAMID_GAME?.name||'';
      title.after(achievement);
    }
    const progress=stage.querySelector('.v-progress');
    const marks=progress.querySelector('.v-progress-marks');
    marks.removeAttribute('aria-hidden');marks.setAttribute('role','list');
    marks.setAttribute('aria-label',language==='ca'?'El vostre recorregut':language==='es'?'Vuestro recorrido':'Your journey');
    marks.innerHTML=route.map(id=>`<div class="v-challenge" role="listitem" data-puzzle="${id}"><span class="v-challenge-art" aria-hidden="true"></span><span class="v-challenge-name"></span></div>`).join('');
    progress.querySelector('p').textContent=practice?(language==='es'?'SIMULACRO COMPLETADO':language==='ca'?'SIMULACRE COMPLETAT':'PRACTICE COMPLETED'):'';
    const updateProgress=settled=>marks.querySelectorAll('.v-challenge').forEach((el,index)=>{
      const id=Number(el.dataset.puzzle),complete=(settled?done:prior).has(id),lost=!complete&&failed.has(id);
      // QUIZ and the final charge are known milestones in the introduction.
      const revealed=complete||lost||id===3||id===6;
      el.classList.toggle('earned',complete);el.classList.toggle('just-earned',settled&&done.has(id)&&!prior.has(id));
      el.classList.toggle('failed',lost);
      const nextState=complete?'completed':lost?'failed':'pending';
      const name=window.PyramidPuzzleNames?.name(id,language)||String(id);
      if(el.dataset.state!==nextState){
        el.querySelector('.v-challenge-art').innerHTML=revealed
          ?challengeIcon(id)+(complete?'<b class="v-challenge-check">✓</b>':lost?'<b class="v-challenge-fail">×</b>':'')
          :`<img src="${asset('narrativa-electricidad/cronologia/primeras-pruebas.svg')}" alt="" width="80" height="80">`;
        el.querySelector('.v-challenge-name').textContent=revealed?name:'';
        el.dataset.state=nextState;
      }
      const state=complete?(language==='ca'?'Superat':language==='es'?'Superado':'Completed'):lost?(language==='ca'?'Esgotat':language==='es'?'Agotado':'Out of points'):(language==='ca'?'Sense superar':language==='es'?'Sin superar':'Not completed');
      const label=revealed?name:`${language==='ca'?'Prova':language==='es'?'Prueba':'Test'} ${index+1}`;
      el.setAttribute('aria-label',`${label} · ${state}`);
    });
    updateProgress(false);
    const destination=marks.querySelector(`:scope > .v-challenge[data-puzzle="${puzzleId}"] > .v-challenge-art`);
    const bounds=stage.getBoundingClientRect(),slot=destination?.getBoundingClientRect();
    const dx=slot&&bounds.width?(slot.left+slot.width/2-bounds.left)*1920/bounds.width-960:0;
    const dy=slot&&bounds.height?(slot.top+slot.height/2-bounds.top)*1080/bounds.height-356:0;
    const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,1920,1080); // Replaying mid-spark reuses this canvas.
    const atmosphere=stage.querySelector('.v-atmosphere'),floor=stage.querySelector('.v-floor');
    const travel=getComputedStyle(stage).getPropertyValue('--v-reward-travel').trim()||'430px';
    progress.style.opacity=1;
    const wave=stage.querySelector('.v-wave'),impact=stage.querySelector('.v-impact');
    const targets=awarded.map(brick=>project(...sparkOrigins[bricks.indexOf(brick)]));
    let particlesDirty=false;
    function particles(t) {
      const active=!reduced&&times.some(time=>t-time-.36>=0&&t-time-.36<=.48);
      if(particlesDirty)ctx.clearRect(0,0,1920,1080);
      particlesDirty=active;
      if(!active)return;
      // One short connection spark, confined to the new module. No floating arcs.
      targets.forEach((target,i)=>{
        const age=t-times[i]-.36;
        if(age<0||age>.48)return;
        for(let j=0;j<7;j++){
          const angle=j*2.39996,d=age*65;
          ctx.globalAlpha=(1-age/.48)*.7;ctx.strokeStyle=j%3?'#c2edff':'#bc9cef';ctx.lineWidth=1.4;
          ctx.beginPath();ctx.moveTo(target.x+Math.cos(angle)*d,target.y+Math.sin(angle)*d);
          ctx.lineTo(target.x+Math.cos(angle)*(d+5),target.y+Math.sin(angle)*(d+5));ctx.stroke();
        }
      });
      ctx.globalAlpha=1;
    }
    let lastTitle='',rewardVisible,lastTime,lastPowerTime,lastModuleTime,lastSettled;
    const feedLines=frame.querySelector('.v-feed-lines');
    function render(t) {
      t=Math.max(0,t);
      if(t===lastTime)return;
      lastTime=t;
      stage.dataset.time=t.toFixed(3);
      const clock=t;
      const reveal=celebrate?(reduced?Number(t>=2.95):smooth((t-2.55)/.75)):1;
      if(celebrate){
        const travel=reduced?0:smooth((t-2.55)/1.35);
        const scale=reduced?1:(.68+.32*smooth(t/.42)+.065*Math.sin(Math.PI*smooth(t/.68)))*(1-.77*travel);
        const arc=Math.sin(Math.PI*travel);
        achievement.firstElementChild.style.transform=`translate(${dx*travel+Math.sign(dx)*arc*84}px,${dy*travel-arc*82}px) rotate(${Math.sign(dx)*arc*8}deg) scale(${scale})`;
        achievement.style.setProperty('--glint',reduced?0:smooth((t-.52)/1.13));
        achievement.style.setProperty('--strike',reduced?0:smooth((t-.34)/.82));
        achievement.firstElementChild.style.opacity=reduced?1-reveal:1-smooth((t-3.9)/.18);
        achievement.lastElementChild.style.opacity=1-reveal;
        achievement.setAttribute('aria-hidden',String(reveal===1));
        achievement.style.setProperty('--surge',reduced?0:smooth((t-1.6)/.94));
        achievement.style.setProperty('--connection',reduced?0:1-smooth((t-2.55)/.3));
        progress.style.opacity=reveal;
        t=Math.max(0,(clock-2.55)*CUES.climax/2.65);
      }
      const settled=t>=CUES.climax;
      stage.dataset.phase=clock>=8?'hold':settled?'victory':reveal<1?'achievement':'build';
      const showTitle=celebrate?reveal<1:practice&&t>=CUES.climax&&t<7.7;
      const text=showTitle?titleFor(practice?11:puzzleId,language):'';
      if(text!==lastTitle){title.textContent=text;lastTitle=text;}
      title.setAttribute('aria-hidden',String(!showTitle));
      const fade=hasScore?smooth((t-CUES.titleFade)/(CUES.reward-CUES.titleFade)):smooth((t-7.05)/.65);
      title.style.opacity=celebrate?1-reveal:reduced?(showTitle?1:0):smooth((t-CUES.climax)/.3)*(1-fade);
      const flow=!reduced&&awarded.length>0;
      const powerTime=Math.min(t,4.2);
      if(powerTime!==lastPowerTime){
        lastPowerTime=powerTime;
        feedLines.style.opacity=flow?smooth(t/.3)*(1-smooth((t-3.5)/.35)):0;
        frame.style.setProperty('--flow-power',flow?smooth((t-.6)/.7)*.8:0);
        contacts.forEach((contact,i)=>{
          const activation=reduced?0:smooth((t-.05*(i%5))/.4)*(1-smooth((t-3.65)/.55));
          contact.style.setProperty('--contact-power',activation);
          // Broad, slow packets remain visible throughout the transfer.
          const age=Math.max(0,t-.18-.09*(i%5)),travel=(age/1.35)%1;
          pulses[i].style.opacity=flow?smooth(age/.2)*(1-smooth((t-3.25)/.5))*.85:0;
          pulses[i].style.strokeDashoffset=String(.2-travel*1.35);
        });
      }
      if(hasScore&&earned){
        const age=clock-CUES.reward;
        const visible=age>=0;
        if(visible!==rewardVisible){earned.setAttribute('aria-hidden',String(!visible));rewardVisible=visible;}
        const entry=smooth(age/.36);
        earned.style.opacity=reduced?Number(visible):entry;
        const rise=smooth((age-.08)/.42);
        const pop=.72+.28*rise+.09*Math.sin(Math.PI*smooth((age-.08)/.7));
        rewardValue.style.transform=reduced?'none':`translateY(${(1-rise)*46}px) scale(${pop})`;
        rewardValue.style.opacity=reduced?1:rise;
      }
      const light=reduced?.6:.28+.4*smooth(t/.8)+.25*Math.exp(-Math.max(0,t-CUES.climax)*2)*(settled?1:0);
      atmosphere.style.opacity=Math.max(light,.85*(1-reveal));floor.style.opacity=light*reveal;
      hero.style.opacity=celebrate?reveal:reduced?1:smooth(t/.35);

      const shift=hasScore?(reduced?Number(clock>=CUES.reward):smooth((clock-CUES.reward)/.65)):0;
      const displacement=`translateX(calc(${shift} * ${travel}))`;
      floor.style.transform=displacement;
      hero.style.transform=`${displacement} scale(${1-shift*.17})`;
      title.style.transform=reduced||celebrate?'none':`translateY(${(1-smooth((t-CUES.climax)/.4))*25}px)`;
      wave.style.opacity=0;impact.style.opacity=0;
      const moduleTime=Math.min(t,5.35);
      if(moduleTime!==lastModuleTime){
        lastModuleTime=moduleTime;
        bricks.forEach((brick,index)=>{
          const i=awarded.indexOf(brick),wasActive=index<oldCount;
          const charge=wasActive?1:i<0?0:reduced?1:smooth((t-times[i]-.28)/(3.75-times[i]-.28));
          const lit=wasActive||(i>=0&&(reduced||t>=times[i]));
          brick.classList.toggle('is-complete',lit);brick.classList.toggle('v-earned',i>=0&&lit);
          // Small outward release followed by a firm seating, in master coordinates.
          const seat=i<0||reduced?0:smooth((t-times[i]+.3)/.3)*(1-smooth((t-times[i])/.36));
          brick.style.setProperty('transform',`translate(${seat*(index===1?4:-3)}px,${-seat*7}px)`,'important');
          brick.querySelector('.v-metal-light').style.opacity=charge;
          const reflection=brick.querySelector('.v-metal-sweep');
          if(reflection){
            const sweep=clamp((t-times[i]-.3)/1.8);
            reflection.style.opacity=reduced?0:Math.sin(Math.PI*sweep)*.85;
            lighting.querySelector('#'+outline+'-sweep-'+index+' rect').setAttribute('transform',`translate(${-300+sweep*1600} 0) skewX(-18)`);
          }
          const glow=circuits[index].querySelector('.v-charge-traces');
          glow.style.opacity=charge;
        });
      }
      svg.dataset.progress=settled||reduced?after:before;
      const docked=reduced||(celebrate?clock>=3.9:settled);
      if(lastSettled!==docked){lastSettled=docked;updateProgress(docked);}
      particles(t);
    }
    render(0);
    return {render,cues:CUES,oldCount,newCount,awarded:awarded.length};
  }
  window.PyramidVictory={create,markup,musicLevel,CUES,titleFor,prepare,get prepared(){return !!surfaceOwner.PyramidVictorySurfaces?.settled;}};
  if(window.PYRAMID_GAME?.puzzleId===6){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const preload=document.createElement('link');
      preload.rel='preload';preload.as='image';preload.href=finalSpin;
      document.head.append(preload);
    }
  }else prepare();
})();
