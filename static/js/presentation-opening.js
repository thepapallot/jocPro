/* Field-test opening. All cues follow the presentation clock, never run state. */
(() => {
  const L=(lang,ca,es,en)=>lang==='ca'?ca:lang==='es'?es:en;
  const asset=name=>new URL('../images/'+name,scriptURL).href;
  const scriptURL=document.currentScript.src;
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  let score=null,scoreLevel=.14;
  function persistentScore(){try{return window.top!==window?window.top.BGM:null;}catch{return null;}}
  function sound(c,step,paused,reset=false,language){
    const persistent=persistentScore();
    const narratedOpening=c.kind==='opening'&&c.autoAdvanceMs[step]>0;
    if(persistent){
      score?.pause();
      if(!narratedOpening){
        persistent.setMode(c.kind==='opening'?'low':c.puzzleId===4?'mute':'medium',500);
        persistent.play().catch(()=>{});return;
      }
      scoreLevel=window.PyramidOpeningStory?.recording(language)? .06 : .14;
      persistent.setVolume(scoreLevel);
      if(paused)persistent.pause();else persistent.play().catch(()=>{});
      return;
    }
    if(!narratedOpening){score?.pause();return;}
    if(!score){score=new Audio('/static/audios/musica_ambient/musica_piramide.mp3');score.preload='auto';score.volume=.14;score.loop=true;}
    scoreLevel=window.PyramidOpeningStory?.recording(language) ? .06 : .14;score.volume=scoreLevel;
    if(reset)score.currentTime=c.autoAdvanceMs.slice(0,step).reduce((sum,ms)=>sum+ms,0)/1000;
    if(paused)score.pause();else score.play().catch(()=>{});
  }
  function markup(c,screen,lang){
    const beat=c.story.find(b=>b.id===screen),label=beat?.label[lang]||'';
      if(screen==='team-name'){
        const [action,subject]=L(lang,
          ["Heu d'escollir","un nom per l'equip"],
          ['Tenéis que elegir','un nombre para el equipo'],
          ['Choose a name','for your team']);
        return `<div class="o-cinema o-team-name o-team-name--prompt" data-beat="team-name">
          <div class="o-team-facets" aria-hidden="true"></div>
          <div class="o-team-prompt-copy"><h1>${action} <strong>${subject}</strong></h1></div>
          <div class="o-team-mark" aria-hidden="true">${PyramidLogo.markup({className:'o-team-emblem',progress:0})}</div>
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
    if(['tokens','hold'].includes(screen)){
      art=`<img class="e-token" src="${c.assets.token}" alt="Token">`;
      heading=L(lang,'Un token<br>per persona.','Un token<br>por persona.','One token<br>per person.');
      lead=L(lang,'Conserveu el vostre fins al final.','Conservad el vuestro hasta el final.','Keep yours until the end.');
    }
    if(screen==='mission'){heading=L(lang,'Poseu en marxa<br>La Piràmide.','Poned en marcha<br>La Pirámide.','Start<br>the Pyramid.');center=true;}
    const industrial={'cooperation':'bobina-industrial','cooperation-share':'conductores-industriales','cooperation-alert':'conector-industrial'};
    if(industrial[screen])background=industrial[screen];
    if(screen==='tools'){
      art=`<div class="e-tools"><img src="${c.assets.token}" alt="Token"><img src="${c.assets.terminal}" alt="Terminal"></div>`;
      heading=L(lang,'Un únic equip.','Un único equipo.','One team.');
    }
    if(screen==='points')art=`<img class="e-coin" src="${asset('shared/gameplay/points-medallion.svg')}" alt="">`;
    if(['journey','call'].includes(screen))center=true;
    if(screen==='journey')lead=L(lang,'Simulacre Inicial · Sense puntuació.','Simulacro Inicial · Sin puntuación.','Initial Simulation · No score.');
    if(screen==='call')heading=L(lang,'Ara us toca<br>a vosaltres.','Ahora os toca<br>a vosotros.','Now it is<br>your turn.');
    if(screen==='finale')heading=L(lang,'Un minut.<br>Deu terminals.','Un minuto.<br>Diez terminales.','One minute.<br>Ten terminals.');
    return `<div class="o-cinema e-cinema ${center?'e-center':''} ${background?'e-background':''}" data-beat="${screen}">${background?`<img class="e-backdrop" src="${asset('narrativa-electricidad/'+background+'.png')}" alt=""><div class="e-shade"></div>`:''}<div class="e-copy"><p class="e-label">${L(lang,'LA PROVA DE CAMP','LA PRUEBA DE CAMPO','THE FIELD TEST')}</p><h1>${heading}</h1>${lead?`<p class="e-lead">${lead}</p>`:''}</div>${art}<div class="o-subtitle-zone"><p class="o-subtitle" aria-live="off"></p></div></div>`;
  }
  window.PyramidOpening={sound,markup,
    fade(progress){const level=scoreLevel*Math.pow(Math.max(0,1-progress),1.5);const persistent=persistentScore();if(persistent)persistent.setVolume(level);else if(score)score.volume=level;},
    stop(){score?.pause();},
    updateSubtitle(c,step,language,elapsedMs){const beat=c.story?.find(b=>b.id===c.steps[step]);this.setSubtitle(window.PyramidOpeningStory.subtitleAt(beat,language,elapsedMs));},
    setSubtitle(text){const node=document.querySelector('.p-screen:not(.j-leaving) .o-subtitle');if(node)node.textContent=text||'';}
  };
})();
