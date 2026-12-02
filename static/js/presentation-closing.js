/* Field-test finale. Real progress is supplied by the session shell.
   New recordings are pending; historical voices remain on disk, unused here. */
(() => {
  const chargeMs=10000,durationMs=42000;
  const scriptURL=document.currentScript.src;
  const asset=name=>new URL('../images/'+name,scriptURL).href;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const copy={
    es:{brand:'LA PIRÁMIDE',on:'Está en marcha.',field:'Diez terminales. Un único equipo.',lab:'En el laboratorio habíamos probado<br>sus diez terminales por separado.',team:'Hoy habéis trabajado<br>con todos a la vez.',end:'Cada ensayo os ha pedido<br>una forma distinta de colaborar.',photo:'Esta es<br>vuestra huella.'},
    ca:{brand:'LA PIRÀMIDE',on:'Està en marxa.',field:'Deu terminals. Un únic equip.',lab:'Al laboratori havíem provat<br>els deu terminals per separat.',team:'Avui heu treballat<br>amb tots alhora.',end:'Cada assaig us ha demanat<br>una manera diferent de col·laborar.',photo:'Aquesta és<br>la vostra empremta.'},
    eng:{brand:'THE PYRAMID',on:'It is running.',field:'Ten terminals. One team.',lab:'In the laboratory, we tested<br>its ten terminals separately.',team:'Today, you have worked<br>with all of them together.',end:'Each test called for<br>a different way of working together.',photo:'This is<br>your contribution.'}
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
  let language='es';
  const setLanguage=lang=>{language=Object.hasOwn(copy,lang)?lang:'eng';};
  function cuesFor(lang){const t=copy[lang];return [[10200,14200,t.on],[15000,19500,t.field],[21000,26500,t.lab],[27500,32000,t.team],[33500,41100,t.end]].map(([startMs,endMs,text])=>({startMs,endMs,text:text.replaceAll('<br>','\n')}));}
  const subtitleAt=ms=>cuesFor(language).find(c=>ms>=c.startMs&&ms<c.endMs)?.text||'';
  const musicLevel=ms=>ms<chargeMs?.12+.06*smooth(ms/5800):.18;
  const narration=cuesFor('es').map(c=>c.text.replaceAll('\n',' ')).join(' ');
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
    setLanguage(lang);
    paused=isPaused;const photo=['summary','score','thanks'].includes(c.steps[step]);
    if(!effect){effect=new Audio('/static/audios/effects/final-charge.wav');effect.preload='auto';effect.volume=1;}
    if(reset){effect.pause();effect.currentTime=0;lastMs=0;effectStarted=false;effectFailed=false;audioIssue='';}
    if(paused||photo)effect.pause();
    const track=music();
    // The photo continues the score; only replaying the film restarts it.
    if(reset&&!photo){score.currentTime=0;musicIssue='';if(score.error)score.load();}
    track.setVolume(photo?.22:musicLevel(lastMs));
    if(paused)track.pause();else track.play().then(()=>{musicIssue='';}).catch(error=>{
      if(error.name!=='AbortError')musicIssue='La música de victoria no ha podido sonar. Activa el sonido en la ventana de jugadores o repite el cierre.';
    });
    if(!paused&&!photo)syncEffect(lastMs);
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
  function markup(c,screen,lang='es'){
    setLanguage(lang);
    const progress=100*(c.completed||0)/(c.total||1),before=100*(c.previous||0)/(c.total||1),t=copy[language];
    return `<div class="e-cinema e-finale" data-shot="${screen==='thanks'?'photo':'charge'}" data-before="${before}" data-after="${progress}">
      <div class="e-bulb"><img class="e-backdrop" src="${asset('narrativa-electricidad/bombilla-apagada.png')}" alt=""><img class="e-backdrop e-light-on" src="${asset('narrativa-electricidad/bombilla-encendida.png')}" alt=""><div class="e-shade"></div></div>
      <div class="e-finale-object">${PyramidLogo.markup({progress,className:'f-pyramid'})}</div>
      <div class="e-copy"><p class="e-label">${t.brand}</p><h1></h1></div>
      <img class="e-final-adn" src="${asset('shared/branding/adn-games.svg')}" alt="ADN Games">
      <div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div>
    </div>`;
  }
  function update(elapsedMs,isPhoto=false){
    const root=document.querySelector('.p-screen:not(.j-leaving) .e-finale');if(!root)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ms=isPhoto?durationMs:clamp(elapsedMs/durationMs)*durationMs,t=copy[language];
    const shot=isPhoto?'photo':ms<chargeMs?'charge':ms<21000?'light':ms<33500?'team':'result';
    root.dataset.shot=shot;
    const before=Number(root.dataset.before),after=Number(root.dataset.after);
    PyramidLogo.update(root,reduced||isPhoto?after:before+(after-before)*smooth((ms-1900)/3700));
    const object=root.querySelector('.e-finale-object');
    object.style.display=['charge','photo'].includes(shot)?'block':'none';
    object.style.filter=`brightness(${reduced?1:1+.18*Math.sin(Math.PI*smooth((ms-5600)/1800))})`;
    root.querySelector('.e-bulb').style.display=['light','team','result'].includes(shot)?'block':'none';
    root.style.setProperty('--bulb-light',reduced?1:smooth((ms-chargeMs)/3200));
    root.querySelector('h1').textContent=shot==='photo'?t.photo.replaceAll('<br>','\n'):shot==='light'?t.on:shot==='team'?t.team.replaceAll('<br>','\n'):shot==='result'?t.field:'';
    root.querySelector('h1').style.whiteSpace='pre-line';
    root.querySelector('.o-subtitle').textContent=isPhoto?'':subtitleAt(ms);
    if(!paused){music().setVolume(isPhoto?.22:musicLevel(ms));syncEffect(isPhoto?durationMs:ms);}
  }
  window.PyramidClosing={active:c=>c.kind==='closing',chargeMs,durationMs,durationFor:()=>durationMs,recording:()=>null,photoMarkup,
    narration,narrationFor:lang=>cuesFor(lang).map(c=>c.text.replaceAll('\n',' ')).join(' '),subtitleAt,musicLevel,markup,update,sound,
    get issue(){return [musicIssue,audioIssue].filter(Boolean).join(' ');},
    stop(){score?.pause();effect?.pause();background?.resume().catch(()=>{});background=null;}
  };
})();
