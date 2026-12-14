/* Continuous memories finale. All motion follows the film clock; session progress is read-only.
   Spanish team recording is preserved intact. Other voices remain pending. */
(() => {
  const chargeMs=10000,defaultOrder=[2,1,8,3,5,12,4];
  const scriptURL=document.currentScript.src;
  const asset=name=>new URL('../images/'+name,scriptURL).href;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const copy={
    es:{brand:'LA PIRÁMIDE',on:'ESTÁ\nEN MARCHA.',voiceOn:'Está en marcha.\nHabéis puesto en marcha La Pirámide.',memory:'',voiceMemory:'Lo que descubría una persona\npodía ayudar a otra a avanzar.',together:'UN ÚNICO EQUIPO.',voiceTogether:'Diez terminales. Un único equipo.',result:'',voiceResult:'Ahora toca conocer\nvuestro resultado conjunto.',photo:'Esta es\nvuestra huella.',prefix:'Habéis ',and:'y '},
    ca:{brand:'LA PIRÀMIDE',on:'ESTÀ\nEN MARXA.',voiceOn:'Està en marxa.\nHeu posat en marxa La Piràmide.',memory:'',voiceMemory:'El que descobria una persona\npodia ajudar una altra a avançar.',together:'UN ÚNIC EQUIP.',voiceTogether:'Deu terminals. Un únic equip.',result:'',voiceResult:'Ara toca conèixer\nel vostre resultat conjunt.',photo:'Aquesta és\nla vostra empremta.',prefix:'Heu ',and:'i '},
    eng:{brand:'THE PYRAMID',on:'IT IS\nRUNNING.',voiceOn:'It is running.\nYou have started the Pyramid.',memory:'',voiceMemory:'What one person discovered\ncould help another move forward.',together:'ONE TEAM.',voiceTogether:'Ten terminals. One team.',result:'',voiceResult:'Now it is time to discover\nyour shared result.',photo:'This is\nyour contribution.',prefix:'You have ',and:'and '}
  };
  const photoCopy={
    ca:{headline:'Aquest moment és vostre',team:'El vostre equip',points:'Punts totals',unnamed:'Equip de La Piràmide'},
    es:{headline:'Este momento es vuestro',team:'Vuestro equipo',points:'Puntos totales',unnamed:'Equipo de La Pirámide'},
    eng:{headline:'This moment is yours',team:'Your team',points:'Total points',unnamed:'Team Pyramid'}
  };
  function photoMarkup(c,lang){
    const t=photoCopy[lang],progress=100*(c.completed||0)/(c.total||1);
    return `<div class="f-photo" data-state="loading">
      <header class="f-photo-header"><span>${copy[lang].brand}</span><img src="${asset('shared/branding/adn-games.svg')}" alt="ADN Games"></header>
      <div class="f-photo-details">
        <p class="f-photo-kicker">${t.headline}</p>
        <p class="f-photo-label">${t.team}</p>
        <h1 class="f-photo-team">${t.unnamed}</h1>
        <div class="f-photo-result">
          <img src="${asset('shared/gameplay/points-medallion.svg')}" alt="" width="122" height="122">
          <div><p class="f-photo-label">${t.points}</p><p class="f-photo-total">—</p></div>
        </div>
        <p class="f-photo-status" role="status"></p>
      </div>
      <div class="f-photo-art" aria-hidden="true">${PyramidLogo.markup({progress,className:'f-photo-pyramid',bloom:.82})}</div>
    </div>`;
  }
  const recalls={
    2:{id:'snake',ms:2200,title:{es:'',ca:'',eng:''},action:{es:'seguido señales',ca:'seguit senyals',eng:'followed signals'}},
    1:{id:'sums',ms:2400,title:{es:'',ca:'',eng:''},action:{es:'buscado combinaciones',ca:'buscat combinacions',eng:'searched for combinations'}},
    8:{id:'memory',ms:2200,title:{es:'',ca:'',eng:''},action:{es:'recordado',ca:'recordat',eng:'remembered'}},
    3:{id:'quiz',ms:2000,title:{es:'',ca:'',eng:''},action:{es:'compartido lo que sabíais',ca:'compartit el que sabíeu',eng:'shared what you knew'}},
    5:{id:'time',ms:1800,title:{es:'',ca:'',eng:''},action:{es:'contado cada segundo',ca:'comptat cada segon',eng:'counted every second'}},
    12:{id:'buttons',ms:2400,title:{es:'',ca:'',eng:''},action:{es:'coordinado vuestras acciones',ca:'coordinat les vostres accions',eng:'coordinated your actions'}},
    4:{id:'music',ms:3000,title:{es:'',ca:'',eng:''},action:{es:'escuchado cada fragmento',ca:'escoltat cada fragment',eng:'listened to each fragment'}}
  };
  const normalize=lang=>Object.hasOwn(copy,lang)?lang:'eng';
  const orderFor=c=>[...new Set((Array.isArray(c?.puzzleOrder)?c.puzzleOrder:defaultOrder).filter(id=>Object.hasOwn(recalls,id)))];
  // Word onsets measured locally from the supplied 2 December recording;
  // pauses checked against its waveform. Times below are relative to the MP3.
  const spanishRecording={
    src:new URL('../audios/intro/final-es.mp3',scriptURL).href,
    durationMs:30354,
    volume:.85, // Headroom for the existing music bed; the source MP3 is unchanged.
    order:[8,5,1,3,2,12,4],
    cuts:{light:0,memory:5080,time:6340,sums:7980,quiz:9940,snake:12060,buttons:13100,music:15980,memories:18760,together:23780,result:27720},
    teamTitleMs:25540,
    cues:[
      [40,1500,'Está en marcha.'],
      [1820,4600,'Habéis puesto en marcha La Pirámide.'],
      [5080,6340,'Habéis recordado,'],
      [6340,7980,'contado cada segundo'],
      [7980,9550,'y buscado combinaciones.'],
      [9940,11900,'Habéis compartido lo que sabíais,'],
      [12060,13100,'seguido señales'],
      [13100,15150,'y coordinado vuestras acciones.'],
      [15980,18200,'Habéis escuchado cada fragmento.'],
      [18760,22650,'Lo que descubría una persona\npodía ayudar a otra a avanzar.'],
      [23780,25180,'Diez terminales.'],
      [25540,26900,'Un único equipo.'],
      [27720,30354,'Ahora toca conocer\nvuestro resultado conjunto.']
    ]
  };
  // A fixed recording must never describe a different order or absent challenges.
  const recordingFor=(lang,c)=>normalize(lang)==='es'&&orderFor(c).join(',')===spanishRecording.order.join(',')?spanishRecording:null;
  const stories=new Map();
  function storyFor(lang='es',c){
    lang=normalize(lang);const order=orderFor(c),key=lang+':'+order.join(',');
    if(stories.has(key))return stories.get(key);
    const t=copy[lang],phrases=new Map();let group=[];
    function finishGroup(){
      group.forEach((id,index)=>{
        const last=index===group.length-1;
        phrases.set(id,(index===0?t.prefix:last?t.and:'')+recalls[id].action[lang]+(last?'.':index<group.length-2?',':''));
      });group=[];
    }
    for(const id of order){
      if(id===4){finishGroup();phrases.set(id,t.prefix+recalls[id].action[lang]+'.');}
      else{group.push(id);if(group.length===3)finishGroup();}
    }
    finishGroup();
    const specs=[{id:'charge',ms:chargeMs,title:'',text:''},{id:'light',ms:4000,title:t.on,text:t.voiceOn},
      ...order.map(id=>({id:recalls[id].id,puzzleId:id,ms:recalls[id].ms,title:recalls[id].title[lang],text:phrases.get(id)})),
      {id:'memories',ms:9000,title:t.memory,text:t.voiceMemory},{id:'together',ms:7000,title:t.together,text:t.voiceTogether},{id:'result',ms:4000,title:t.result,text:t.voiceResult}];
    let end=0;
    const voice=recordingFor(lang,c);
    const shots=specs.map((s,i)=>{
      const startMs=voice?(s.id==='charge'?0:chargeMs+voice.cuts[s.id]):end;
      const endMs=voice?(i===specs.length-1?chargeMs+voice.durationMs:chargeMs+voice.cuts[specs[i+1].id]):startMs+s.ms;
      end=endMs;return {...s,ms:endMs-startMs,startMs,endMs};
    });
    // Short spoken fragments need shorter overlaps to remain recognisable.
    shots.forEach((s,i)=>{s.enterMs=Math.min(700,s.ms*.25,(shots[i-1]?.ms||s.ms)*.25);});
    shots.forEach((s,i)=>{s.exitMs=shots[i+1]?.enterMs||0;});
    const cues=voice?voice.cues.map(([startMs,endMs,text])=>({startMs:chargeMs+startMs,endMs:chargeMs+endMs,text})):shots.filter(s=>s.text).map(s=>({startMs:s.startMs,endMs:s.endMs,text:s.text}));
    const story={order,shots,durationMs:end,cues,teamTitleMs:voice?chargeMs+voice.teamTitleMs:shots.find(s=>s.id==='together').startMs+1800};
    stories.set(key,story);return story;
  }
  let language='es',activeConfig;
  const durationFor=(lang,c)=>storyFor(lang,c).durationMs;
  const narrationFor=(lang,c)=>storyFor(lang,c).cues.map(cue=>cue.text.replaceAll('\n',' ')).join(' ');
  const subtitleAt=(ms,lang=language,c=activeConfig)=>storyFor(lang,c).cues.find(cue=>ms>=cue.startMs&&ms<cue.endMs)?.text||'';
  // A quiet breath before the team reveal; the envelope follows each configured route.
  function musicLevel(ms,c=activeConfig,lang=language){
    const story=storyFor(lang,c),gather=story.shots.find(s=>s.id==='memories').startMs,team=story.teamTitleMs,firstMemory=story.shots.find(s=>s.puzzleId)?.startMs||gather;
    const keys=[[0,.12],[8000,.24],[10000,.11],[firstMemory,.16],[gather,.18],[team-700,.19],[team,.08],[team+650,.08],[Math.min(team+1500,story.durationMs-500),.18],[story.durationMs,.18]];
    for(let i=1;i<keys.length;i++)if(ms<keys[i][0]){const [a,x]=keys[i-1],[b,y]=keys[i];return x+(y-x)*smooth((ms-a)/(b-a));}
    return .18;
  }
  let score=null,effect=null,background=null,paused=false,lastMs=0,effectStarted=false,effectFailed=false,audioIssue='',musicIssue='';
  function persistent(){try{return window.top.BGM||null;}catch{return null;}}
  function music(){
    const host=persistent();
    if(host&&background!==host){background=host;host.suspend();}
    if(!score){
      score=new Audio('/static/audios/musica_ambient/final-victoria.mp3');score.preload='auto';score.loop=true;
      score.addEventListener('error',()=>{musicIssue='No se puede cargar la música de victoria. Revisa final-victoria.mp3 en la carpeta de audios y repite el cierre.';});
    }
    return {play:()=>score.play(),pause:()=>score.pause(),setVolume:level=>{score.volume=level;}};
  }
  function sound(c,step,isPaused,reset=false,lang='es'){
    language=normalize(lang);activeConfig=c;
    paused=isPaused;const photo=['score','competition','thanks'].includes(c.steps[step]);
    if(!effect){effect=new Audio('/static/audios/effects/final-charge.wav');effect.preload='auto';effect.volume=1;}
    if(reset){effect.pause();effect.currentTime=0;lastMs=0;effectStarted=false;effectFailed=false;audioIssue='';}
    if(paused||photo)effect.pause();
    const track=music();
    if(reset&&!photo){score.currentTime=0;musicIssue='';if(score.error)score.load();}
    track.setVolume(photo?.22:musicLevel(lastMs));
    if(paused)track.pause();else track.play().then(()=>{musicIssue='';}).catch(error=>{
      if(error.name!=='AbortError')musicIssue='La música de victoria no ha podido sonar. Activa el sonido en la ventana de jugadores o repite el cierre.';
    });
    if(!paused&&!photo)syncEffect(lastMs);
  }
  function scoreMix(ms){
    if(!score||paused)return;
    const ramp=(start,duration)=>Math.min(1,Math.max(0,(ms-start)/duration));
    score.volume=.22+.08*ramp(13600,2500)-.30*ramp(16900,550)+.32*ramp(17800,220)-.10*ramp(19300,700);
  }
  function syncEffect(ms){
    lastMs=ms;if(!effect||paused)return;
    if(ms>=chargeMs){effect.pause();return;}
    if(effectFailed)return;
    if(effect.readyState>=2&&Math.abs(effect.currentTime-ms/1000)>.22)effect.currentTime=ms/1000;
    if(!effectStarted||effect.paused){
      effectStarted=true;
      effect.play().catch(error=>{if(error.name==='AbortError')return;effectFailed=true;audioIssue='El efecto final no ha podido sonar. Repite el cierre con el sonido activado; la imagen continúa.';});
    }
  }
  const image=(name,cls='',attrs='')=>`<img class="${cls}" src="${asset(name)}" alt="" ${attrs}>`;
  function clock(){
    return `<svg class="r-clock" viewBox="0 0 240 240" aria-hidden="true"><path d="M120 43V26M177 57l10-12" fill="none" stroke="#82929d" stroke-width="8" stroke-linecap="round"/>
      <rect x="101" y="12" width="38" height="16" rx="5" fill="#4a505b" stroke="#aab5bf" stroke-width="2"/>
      <circle cx="120" cy="132" r="93" fill="#282b35" stroke="#758494" stroke-width="3"/><circle cx="120" cy="132" r="81" fill="#171c26" stroke="#3b4657" stroke-width="2"/>
      <path d="M120 51a81 81 0 0 1 77 57" fill="none" stroke="#edb970" stroke-width="4" stroke-linecap="round"/>
      ${Array.from({length:12},(_,i)=>`<path d="M120 61v${i%3===0?12:6}" stroke="${i%3===0?'#d7e1ea':'#7f91a4'}" stroke-width="${i%3===0?3:2}" transform="rotate(${i*30} 120 132)"/>`).join('')}
      <path d="M120 132l-32 19" stroke="#d7e1ea" stroke-width="6" stroke-linecap="round"/>
      <g class="r-clock-hand"><path d="M120 132l35-43" stroke="#edb970" stroke-width="5" stroke-linecap="round"/></g><circle cx="120" cy="132" r="6" fill="#edb970"/></svg>`;
  }
  function waves(){
    return `<div class="r-waves">${[0,1,2].map(n=>`<div class="r-fragment" data-motion data-delay="${n*140}" data-dy="${n%2?70:-50}" data-dx="${(n-1)*65}">${[25,55,90,40,70,100,65,35].map((h,i)=>`<i style="height:${h}%;--wave-index:${i+n*8}"></i>`).join('')}</div>`).join('')}</div>`;
  }
  function graphic(id){
    switch(id){
      case 'snake':return `<div class="r-snake"><b data-motion data-dx="-80">5</b>${[4,0,9,6,2].map((n,i)=>image('redesign-v2/snakes/symbol_'+n+'.svg','',`data-motion data-delay="${(i+1)*130}" data-dx="70"`)).join('')}</div>`;
      case 'sums':return '<div class="r-equation"><b data-motion data-dx="-140">13</b><span data-motion data-delay="160" data-dy="65">+</span><b data-motion data-delay="280" data-dx="140">5</b></div>';
      case 'memory':return image('redesign-v2/memory-3d/alpha-red.png','r-alpha','data-motion data-dx="90" data-turn="-7"')+image('redesign-v2/memory-3d/beta-blue.png','r-beta','data-motion data-delay="200" data-dx="170" data-turn="8"');
      case 'quiz':return `<div class="r-quiz">${[[0,0],[128,0],[0,128],[128,128]].map(([x,y],i)=>`<svg viewBox="${x} ${y} 128 128" aria-hidden="true" data-motion data-delay="${i*170}" data-dy="65"><image href="${asset('narrativa-electricidad/cronologia/quiz.svg')}" width="256" height="256"/></svg>`).join('')}</div>`;
      case 'time':return `<div class="r-time" data-motion data-turn="-9">${clock()}</div>`;
      case 'buttons':return image('redesign-v2/objects/buttons_panel_front.png','r-panel','data-motion data-dx="110" data-turn="6"');
      case 'music':return waves();
      default:return '';
    }
  }
  const memoryArt={
    2:()=>image('redesign-v2/snakes/symbol_4.svg'),1:()=>'<span class="r-memory-sum">13 + 5</span>',
    8:()=>image('redesign-v2/memory-3d/alpha-red.png'),3:()=>image('narrativa-electricidad/cronologia/quiz.svg'),
    5:clock,12:()=>image('redesign-v2/objects/buttons_panel_front.png'),4:waves
  };
  // Reuse the same approved objects in the recorded-results gallery.
  function resultArt(puzzleId){
    if(puzzleId===2)return graphic('snake');
    if(puzzleId===6)return image('shared/piramide/token-principal.webp');
    return memoryArt[puzzleId]?.()||image('redesign-v2/objects/terminal_box.png');
  }
  function memories(order){
    return order.map((id,i)=>`<div class="r-memory r-memory-${id}" data-memory-puzzle="${id}" data-motion data-delay="${i*75}" data-dy="${i%2?45:-45}" data-turn="${i%2?6:-6}">${memoryArt[id]()}</div>`).join('');
  }
  function markup(c,screen,lang='es'){
    language=normalize(lang);activeConfig=c;
    const story=storyFor(language,c),progress=100*(c.completed||0)/(c.total||1),before=100*(c.previous||0)/(c.total||1),t=copy[language];
    const photos=screen==='thanks';
    return `<div class="e-cinema e-finale e-recall" data-shot="${photos?'photo':'charge'}" data-language="${language}" data-route="${story.order.join(',')}" data-duration="${story.durationMs}" data-before="${before}" data-after="${progress}">
      <div class="r-atmosphere" aria-hidden="true"><div class="r-depth-light"></div><div class="r-floor-light"></div></div>
      <div class="e-bulb"><img class="e-backdrop" src="${asset('narrativa-electricidad/bombilla-apagada.png')}" alt=""><img class="e-backdrop e-light-on" src="${asset('narrativa-electricidad/bombilla-encendida.png')}" alt=""><div class="e-shade"></div></div>
      <div class="r-scenes" aria-hidden="true">${photos?'':story.shots.filter(s=>s.puzzleId||s.id==='memories').map(s=>`<div class="r-scene" data-recall="${s.id}" ${s.puzzleId?`data-recall-puzzle="${s.puzzleId}"`:''} hidden>${s.id==='memories'?memories(story.order):graphic(s.id)}</div>`).join('')}</div>
      <div class="e-finale-object">${PyramidLogo.markup({progress,className:'f-pyramid'})}</div>
      <div class="e-copy">${photos?`<p class="e-label">${t.brand}</p>`:''}<h1></h1></div>
      <img class="e-final-adn" src="${asset('shared/branding/adn-games.svg')}" alt="ADN Games">
      <div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div>
    </div>`;
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  function pose(node,x=0,y=0,scale=1,turn=0){
    node.style.transform=`translate3d(${x}px,${y}px,0) rotate(${turn}deg) scale(${scale})`;
  }
  function animate(scene,shot,elapsedMs,reduced){
    const p=reduced?.5:clamp(elapsedMs/shot.ms),drift=reduced?0:p-.5;
    const enter=reduced?1:smooth((elapsedMs+shot.enterMs)/shot.enterMs);
    const leave=reduced?0:smooth((elapsedMs-shot.ms+shot.exitMs)/(shot.exitMs||1));
    scene.style.opacity=String(enter*(1-leave));
    // Both shots share the same travel direction across their overlap.
    pose(scene,reduced?0:280*(1-enter)-340*leave,0,1,0);
    const nodes=[...scene.querySelectorAll(shot.id==='memories'?'.r-memory':'[data-motion]')];
    for(const [i,node] of nodes.entries()){
      node.style.opacity='1';
      switch(shot.id){
        case 'memory':pose(node,drift*(i? -180:-440),drift*(i?55:-45),mix(i?.82:1.04,i?1.06:1.33,p),drift*(i?-9:7));break;
        case 'time':pose(node,drift*-190,drift*45,mix(.92,1.18,p),drift*13);break;
        case 'sums':pose(node,(i-1)*mix(180,12,p),drift*(i%2?55:-40),mix(.93,1.08,p),(i-1)*drift*7);break;
        case 'quiz':pose(node,(i%2?1:-1)*mix(210,30,p),(i<2?-1:1)*mix(100,10,p),mix(.84,1.08,p),(i%2?1:-1)*mix(8,0,p));break;
        case 'snake':pose(node,drift*-570,Math.sin(i*.65+p*1.3)*16,1,0);break;
        case 'buttons':{const press=reduced?0:Math.pow(Math.sin(Math.PI*clamp((elapsedMs-600)/700)),2);pose(node,drift*-100,drift*30+press*8,mix(.91,1.09,p)-press*.025,drift*6);break;}
        case 'music':{const align=reduced?1:smooth(p/.75);pose(node,(i-1)*90*(1-align),(i-1)*110*(1-align),mix(.87,1,align),(i-1)*14*(1-align));break;}
        case 'memories':{
          const angle=-Math.PI/2+i*Math.PI*2/nodes.length+(reduced?0:drift*.22);
          const spread=reduced?1:mix(1.3,1,smooth(p*3));
          const depart=reduced?0:smooth((p-.74)/.26),depth=(Math.sin(angle)+1)/2;
          pose(node,Math.cos(angle)*(660*spread+depart*350),Math.sin(angle)*(275*spread+depart*120),(.66+depth*.23)*(1-depart*.23),Math.cos(angle)*9);
          node.style.opacity=String((.64+depth*.36)*(1-depart));break;
        }
      }
    }
    const hand=scene.querySelector('.r-time .r-clock-hand');
    if(hand)hand.setAttribute('transform',`rotate(${reduced?165:mix(-80,250,p)} 120 132)`);
    for(const [i,bar] of [...scene.querySelectorAll('.r-waves i')].entries()){
      const alignment=smooth(p/.78),amplitude=reduced?0:.28;
      bar.style.transform=`scaleY(${1+amplitude*Math.sin(elapsedMs/190+i*.65*(1-alignment))})`;
    }
  }
  function update(elapsedMs,isPhoto=false){
    const root=document.querySelector('.p-screen:not(.j-leaving) .e-finale');if(!root)return;
    const lang=root.dataset.language||language,story=storyFor(lang,{puzzleOrder:root.dataset.route?root.dataset.route.split(',').map(Number):[]});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ms=isPhoto?story.durationMs:Math.max(0,Math.min(story.durationMs,elapsedMs));
    const current=story.shots.find(s=>ms>=s.startMs&&ms<s.endMs)||story.shots.at(-1),shot=isPhoto?'photo':current.id;
    const local=ms-current.startMs,gather=story.shots.find(s=>s.id==='memories'),team=story.shots.find(s=>s.id==='together'),light=story.shots.find(s=>s.id==='light');
    root.dataset.shot=shot;root.dataset.elapsed=String(ms);
    const before=Number(root.dataset.before),after=Number(root.dataset.after);
    PyramidLogo.update(root,reduced||isPhoto?after:before+(after-before)*smooth((ms-1900)/3700));
    const object=root.querySelector('.e-finale-object');
    object.hidden=!['charge','memories','together','result','photo'].includes(shot);
    let scale=1,y=0,opacity=1;
    if(shot==='charge'){
      scale=reduced?1:mix(.87,1.09,smooth(local/10000));y=reduced?0:mix(35,-25,smooth(local/10000));
      opacity=reduced?1:1-smooth((local-9200)/800);
    }else if(shot==='memories'){
      const reveal=reduced?1:smooth((local/gather.ms-.16)/.74);scale=mix(.48,.79,reveal);y=-70;opacity=reveal;
    }else if(shot==='together'){
      scale=reduced?.88:mix(.79,.88,smooth(local/(team.ms*.5)));y=-70;
    }else if(shot==='result'){
      scale=reduced?.88:mix(.88,.82,smooth(local/current.ms));y=-70;opacity=reduced?1:mix(1,.55,smooth(local/current.ms));
    }
    pose(object,0,y,scale);object.style.opacity=String(opacity);
    object.style.filter=`brightness(${reduced||shot!=='charge'?1:1+.16*Math.sin(Math.PI*smooth((ms-5600)/1800))})`;
    const bulb=root.querySelector('.e-bulb');
    bulb.hidden=isPhoto||ms<chargeMs||ms>=light.endMs;
    const lightTime=ms-chargeMs;
    root.style.setProperty('--bulb-light',reduced?1:smooth(lightTime/2300));
    bulb.style.opacity=String(reduced?1:1-smooth((ms-light.endMs+light.exitMs)/light.exitMs));
    pose(bulb,reduced?0:-35*smooth(lightTime/4500),0,reduced?1:mix(1,1.13,smooth(lightTime/4500)));
    for(const scene of root.querySelectorAll('.r-scene')){
      const s=story.shots.find(s=>s.id===scene.dataset.recall);
      scene.hidden=isPhoto||ms<s.startMs-(reduced?0:s.enterMs)||ms>=s.endMs;
      if(!scene.hidden)animate(scene,s,ms-s.startMs,reduced);
    }
    const atmosphere=root.querySelector('.r-atmosphere');
    atmosphere.hidden=isPhoto;
    pose(root.querySelector('.r-depth-light'),reduced?0:Math.sin(ms/17000)*180,reduced?0:Math.cos(ms/13000)*50,1,0);
    root.style.setProperty('--gather-light',String(isPhoto?0:reduced?.5:smooth((ms-gather.startMs)/(gather.ms*.8))*(1-.3*smooth((ms-team.endMs)/4000))));
    const title=root.querySelector('h1'),text=isPhoto?copy[lang].photo:current.title;
    if(title.textContent!==text)title.textContent=text;
    const titleMoment=shot==='together'?story.teamTitleMs:current.startMs+40;
    const entrance=isPhoto?1:reduced?(ms>=titleMoment?1:0):smooth((ms-titleMoment+180)/420);
    title.style.opacity=String(entrance);pose(title,0,reduced?0:(1-entrance)*24,1,0);
    root.querySelector('.o-subtitle').textContent=isPhoto?'':subtitleAt(ms,lang,{puzzleOrder:story.order});
    if(!paused){music().setVolume(isPhoto?.22:musicLevel(ms,{puzzleOrder:story.order},lang));syncEffect(isPhoto?story.durationMs:ms);}
  }
  window.PyramidClosing={active:c=>c.kind==='closing',chargeMs,durationMs:durationFor('es'),durationFor,recording:recordingFor,
    narration:narrationFor('es'),narrationFor,storyFor,subtitleAt,musicLevel,markup,update,sound,scoreMix,resultArt,photoMarkup,
    get issue(){return [musicIssue,audioIssue].filter(Boolean).join(' ');},
    stop(){score?.pause();effect?.pause();background?.resume().catch(()=>{});background=null;}
  };
})();
