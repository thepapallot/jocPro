/* Automatic opening, then GM-led briefings. Starting a puzzle is always explicit. */
(() => {
  const page=window.PYRAMID_PAGE;
  const flow = window.PyramidFlow;
  let sceneIndex = page ? flow.findIndex(c=>page.sceneId==='puzzle'?c.puzzleId===page.puzzleId:c.id===page.sceneId) : 0;
  if(sceneIndex<0)throw new Error('Presentation not configured: '+page.sceneId);
  let config = flow[sceneIndex];
  const run=page&&window.parent!==window?window.parent.PyramidRun:null;
  const sessionId=page?.sessionId??run?.snapshot().sessionId;
  if(run&&config.kind==='opening')run.reset(window);
  function restoreProgress(){
    if(!run||['welcome','opening'].includes(config.kind))return;
    const snapshot=run.snapshot(),ids=[...page.order,page.finalId];
    config.completed=snapshot.completedIds.filter(id=>ids.includes(id)).length;
    config.previous=snapshot.previousIds.filter(id=>ids.includes(id)).length;
    if(config.kind==='success'&&snapshot.lastCompleted!==config.afterPuzzle)config.previous=config.completed;
    config.actualProgress=true;
    config.completedIds=snapshot.completedIds;
  }
  const $ = id => document.getElementById(id);
  const stage = $('p-stage'), viewport = $('p-viewport');
  const params = new URLSearchParams(location.search);
  if(config.kind==='closing'&&page?.competitionId){
    const index=config.steps.indexOf('thanks');
    config.steps.splice(index,0,'competition');
    for(const lang of ['ca','es','eng']){
      const t=config.copy[lang];
      t.stepLabels.splice(index,0,{ca:'Classificació',es:'Clasificación',eng:'Leaderboard'}[lang]);
      t.notes.splice(index,0,{ca:'Resultats dels equips que han completat el joc.',es:'Resultados de los equipos que han completado el juego.',eng:'Results from teams that have completed the game.'}[lang]);
      t.footers.splice(index,0,t.slogan);
      t.notes[index-1]={ca:'Recompte dels punts registrats. Avança per mostrar la classificació.',es:'Recuento de los puntos registrados. Avanza para mostrar la clasificación.',eng:'Counts the recorded points. Continue to the leaderboard.'}[lang];
    }
  }
  const normalizeLanguage = value => window.PyramidLanguage?.normalize(value,'ca') || (value === 'en' ? 'eng' : Object.hasOwn(config.copy, value) ? value : 'ca');
  let language = normalizeLanguage(page?.language||params.get('lang'));
  function selectLanguageSteps(){
    if(!config.localizedSteps)return;
    config.steps=config.localizedSteps[language];
    config.autoAdvanceMs=config.steps.map(s=>['title','equipment-title'].includes(s)?4200:0);
  }
  selectLanguageSteps();
  let mode = page ? 'live' : params.get('mode') === 'live' && location.protocol !== 'file:' ? 'live' : 'preview';
  // Cinematic earned victories continue into the film; /final-loop remains the photo.
  let step = page?.sceneId==='closing'&&params.get('celebrated')==='1'&&!window.PyramidClosing?.active(config,language)?1:(page?.sceneId==='closing'&&page.initialStep===2?config.steps.indexOf('thanks'):(page?.initialStep||0)), revealed = false, phase = 'slides', countdownStart = 0, countdownTimer = null, lastCount = null;
  let subtitleTimer=null,openingTimer=null,autoPaused=false,autoDeadline=0,autoRemaining=null,leaving=false;
  let narration=null,recording=null,narrationBlocked=false,narrationIssue='',playRequest=0;
  let openingHeld=false;
  let closingChargeDone=false;
  const text = () => config.copy[language];
  const cinematicClosing=()=>window.PyramidClosing?.active(config,language);
  const summaryScreen=()=>config.kind==='closing'&&config.steps[step]==='summary';
  const scoreScreen=()=>config.kind==='closing'&&config.steps[step]==='score';
  const photoScreen=()=>config.kind==='closing'&&config.steps[step]==='thanks';
  const narrationScreen=()=>!!config.autoAdvanceMs?.[step]&&!openingHeld;
  let teamName=run?.snapshot().teamName||'',checkingTeamName=false;
  const displayedTeamName=()=>config.steps[step]==='team-name-shown'?teamName:'';
  const waitingForTeamName=()=>sessionId&&config.steps[step]==='team-name'&&!teamName;
  const teamNamingScreen=()=>!leaving&&phase==='slides'&&config.kind==='opening'&&['team-name','team-name-shown'].includes(config.steps[step]);
  function showTeamName(name){
    if(!teamNamingScreen()||typeof name!=='string'||!name)return;
    if(name===teamName&&config.steps[step]==='team-name-shown')return;
    teamName=name;
    choose(config.steps.indexOf('team-name-shown'));
  }
  async function syncTeamName(){
    if(!sessionId||!teamNamingScreen()||checkingTeamName)return;
    const previousName=teamName;
    checkingTeamName=true;
    try{
      // The display can miss the save notification while its page loads.
      const response=await fetch('/test/session/active',{cache:'no-store'});
      if(!response.ok)return;
      const {active,session}=await response.json();
      if(active&&session?.session_id===sessionId&&previousName===teamName&&session.team_name!==teamName){
        showTeamName(session.team_name);
      }
    }catch{
      // The next GM sync retries the read.
    }finally{checkingTeamName=false;}
  }
  function soundtrack(reset=false){
    if(cinematicClosing()){
      window.PyramidOpening?.stop();
      PyramidClosing.sound(config,step,autoPaused,reset,language);
    }else{
      window.PyramidClosing?.stop();
      window.PyramidOpening?.sound(config,step,autoPaused,reset,language,openingHeld);
    }
  }
  const timing=()=>recording?.beats[config.steps[step]];
  function pauseNarration(){playRequest++;narration?.pause();stage.dataset.narrationWaiting='false';}
  function prepareNarration(preserve){
    const profile=config.kind==='opening'?window.PyramidOpeningStory.recording(language,config.journey):cinematicClosing()?PyramidClosing.recording(language,config):null;
    narrationBlocked=false;narrationIssue='';stage.querySelector('.o-audio-retry')?.remove();
    if(profile!==recording){
      pauseNarration();recording=profile;
      if(profile){
        narration=new Audio(profile.src);narration.preload='auto';narration.volume=profile.volume??1;
        const audio=narration;
        audio.addEventListener('waiting',()=>{if(audio===narration&&recording&&!autoPaused)stage.dataset.narrationWaiting='true';});
        audio.addEventListener('playing',()=>{if(audio===narration)stage.dataset.narrationWaiting='false';});
        audio.addEventListener('ended',()=>{if(audio===narration)tickNarration();});
        audio.addEventListener('error',()=>{if(audio===narration&&recording)audioFailure(false);});
      }else narration=null;
    }
    if(!recording){stage.dataset.narrationWaiting='false';return;}
    if(!narrationScreen()){pauseNarration();return;}
    if(!preserve){
      pauseNarration();
      closingChargeDone=false;
      narration.currentTime=cinematicClosing()?0:timing().startMs/1000;
    }
    stage.dataset.narrationWaiting=String(!autoPaused&&narration.paused);
  }
  function audioFailure(blocked){
    if(leaving||!recording||!narrationScreen())return;
    if(cinematicClosing()&&!closingChargeDone&&!autoPaused)autoRemaining=Math.max(1,autoDeadline-performance.now());
    autoPaused=true;narrationBlocked=true;pauseNarration();stopOpening();
    stage.dataset.autoPaused='true';soundtrack();
    narrationIssue=blocked?'El navegador requiere un clic en la pantalla de jugadores para activar la locución.':'No se ha podido reproducir la locución. Comprueba el audio y pulsa Reintentar.';
    let button=stage.querySelector('.o-audio-retry');
    if(!button){button=document.createElement('button');button.className='o-audio-retry';stage.append(button);}
    button.textContent=blocked?'Activar so':'Reintentar àudio';updateControls();
  }
  function playNarration(){
    if(!recording||autoPaused||!narrationScreen())return;
    const request=++playRequest;
    narration.play().catch(error=>{if(request===playRequest)audioFailure(error.name==='NotAllowedError');});
  }
  function tickNarration(){
    if(!recording||autoPaused||leaving||!narrationScreen())return;
    if(cinematicClosing()){
      if(narration.ended){choose(step+1);return;}
      updateOpeningSubtitle();return;
    }
    const current=timing(),clock=narration.currentTime*1000;
    if(clock>=current.endMs-10||narration.ended){
      if(config.story?.[step]?.holdAfter){finishOpeningHold();return;}
      const following=recording.beats[config.steps[step+1]];
      // A customised route without QUIZ also skips its spoken passage.
      if(following&&following.startMs>current.endMs)narration.currentTime=following.startMs/1000;
      choose(step+1,true);return;
    }
    updateOpeningSubtitle();
  }
  function finishOpeningHold(){
    openingHeld=true;autoPaused=false;autoRemaining=null;
    stopOpening();pauseNarration();window.PyramidOpening?.setSubtitle('');
    stage.dataset.openingHeld='true';stage.dataset.autoPaused='false';
    soundtrack();updateControls();
  }
  function stopOpening(){
    if(openingTimer!==null)clearTimeout(openingTimer);openingTimer=null;
    if(subtitleTimer!==null)clearInterval(subtitleTimer);subtitleTimer=null;
  }
  function updateOpeningSubtitle(){
    if(scoreScreen()||summaryScreen())return;
    if(cinematicClosing()){
      if(recording&&config.steps[step]!=='thanks'){
        const remaining=autoPaused?(autoRemaining??PyramidClosing.chargeMs):Math.max(0,autoDeadline-performance.now());
        const elapsed=closingChargeDone?PyramidClosing.chargeMs+narration.currentTime*1000:PyramidClosing.chargeMs-remaining;
        PyramidClosing.update(Math.max(0,elapsed));return;
      }
      const duration=config.autoAdvanceMs?.[step]||0;
      const remaining=autoPaused?(autoRemaining??duration):Math.max(0,autoDeadline-performance.now());
      PyramidClosing.update(Math.max(0,duration-remaining),config.steps[step]==='thanks');
      return;
    }
    if(recording){
      const elapsed=Math.max(0,narration.currentTime*1000-timing().startMs);
      window.PyramidOpening?.updateSubtitle(config,step,language,elapsed);
      // Keep visual motion on the same media clock, including buffering and seeks.
      for(const animation of stage.querySelector('.p-screen:not(.j-leaving) .o-cinema')?.getAnimations({subtree:true})||[])animation.currentTime=elapsed;
      return;
    }
    const duration=config.autoAdvanceMs?.[step]||0;
    const remaining=autoPaused?(autoRemaining??duration):Math.max(0,autoDeadline-performance.now());
    window.PyramidOpening?.updateSubtitle(config,step,language,Math.max(0,duration-remaining));
  }
  function scheduleOpening(){
    stopOpening();
    if(scoreScreen()||summaryScreen())return;
    if(cinematicClosing()&&recording){
      if(config.steps[step]!=='thanks'&&!autoPaused){
        if(closingChargeDone){subtitleTimer=setInterval(tickNarration,1000/60);playNarration();}
        else{
          const duration=autoRemaining??PyramidClosing.chargeMs;
          autoDeadline=performance.now()+duration;
          subtitleTimer=setInterval(updateOpeningSubtitle,1000/60);
          openingTimer=setTimeout(()=>{closingChargeDone=true;autoRemaining=null;scheduleOpening();},duration);
        }
      }
      updateOpeningSubtitle();return;
    }
    if(openingHeld)return;
    if(recording){
      if(!narrationScreen())return;
      if(phase==='slides'&&!autoPaused){subtitleTimer=setInterval(tickNarration,1000/60);playNarration();}
      updateOpeningSubtitle();return;
    }
    const duration=autoRemaining??config.autoAdvanceMs?.[step];
    if(phase==='slides'&&!autoPaused&&duration>0){
      autoDeadline=performance.now()+duration;
      if(config.kind==='opening'||cinematicClosing())subtitleTimer=setInterval(updateOpeningSubtitle,1000/60);
      openingTimer=setTimeout(()=>{openingTimer=null;autoRemaining=null;if(config.kind==='opening'&&config.story?.[step]?.holdAfter)finishOpeningHold();else next();},duration);
    }
    updateOpeningSubtitle();
  }
  function toggleAutoplay(){
    if(config.steps[step].startsWith('elements-')){
      autoPaused=!autoPaused;stage.dataset.autoPaused=String(autoPaused);updateControls();return;
    }
    if(config.kind==='scoring'){
      autoPaused=!autoPaused;PyramidScoringGuide.pause(autoPaused);
      stage.dataset.autoPaused=String(autoPaused);updateControls();return;
    }
    if(scoreScreen()){
      autoPaused=!autoPaused;PyramidScore.pause(autoPaused);
      stage.dataset.autoPaused=String(autoPaused);soundtrack();updateControls();return;
    }
    if(phase!=='slides'||!narrationScreen())return;
    if(autoPaused){autoPaused=false;narrationBlocked=false;narrationIssue='';stage.querySelector('.o-audio-retry')?.remove();scheduleOpening();}else{autoRemaining=Math.max(1,autoDeadline-performance.now());autoPaused=true;pauseNarration();stopOpening();}
    stage.dataset.autoPaused=String(autoPaused);
    updateOpeningSubtitle();
    soundtrack();
    updateOpeningSubtitle();
    updateControls();
  }
  const logo = (className = '') => PyramidLogo.markup({className, progress:flow && config.kind !== 'welcome' ? 100*(config.completed||0)/(config.total||1) : 0, cyan:'#79ccfb', pink:'#bc9cef', bloom:.28});

  function header(label) {
    return `<header class="p-head"><div class="p-kicker">${label}</div><div class="p-brand">${logo()}<span>${text().brand}</span></div></header>`;
  }
  function footer(label) {
    if (phase === 'slides') return '<footer class="p-footer" hidden></footer>';
    return `<footer class="p-footer"><span>${label}</span><span class="p-step-track" aria-hidden="true">${config.steps.map((_,i)=>`<i class="${i<=step?'active':''}"></i>`).join('')}</span></footer>`;
  }
  function targets(completed = false) {
    return config.example.targets.map((number,i)=>`<div class="p-target ${completed&&i===0?'is-completed':''}"><span class="p-target-number">${number}</span>${completed?`${i===0?'<span class="p-target-check" aria-hidden="true">✓</span>':''}<span class="p-target-status">${i===0?text().solved:text().pending}</span>`:''}</div>`).join('');
  }
  function body() {
    const t = text(), screen = config.steps[step], example = config.example;
    const custom = window.PyramidVisuals?.body(config,screen,t,language,revealed);
    if (custom) return custom;
    if (screen === 'cover') return `<div class="p-body p-cover"><div class="p-cover-copy"><div class="p-kicker">${t.slogan}</div><h1 class="p-cover-title">${t.coverTitle}</h1><p>${t.coverLead}</p></div>${logo('p-hero')}</div>`;
    if (screen === 'objective') return `<div class="p-body p-objective"><div><h1 class="p-objective-title">${t.objectiveTitle}</h1><p class="p-subtitle">${t.objectiveLead}</p></div><div><p class="p-target-label">${t.targetLabel}</p><div class="p-target-grid">${targets()}</div></div></div>`;
    if (screen === 'example') {
      const token=window.PyramidVisuals?.numberedToken({ ...config, puzzleId: 1 },example.token)
        || `<img class="p-token" src="${config.assets.token}" alt="Token"><span class="p-operand">${example.token}</span>`;
      return `<h1 class="p-title">${t.exampleTitle}<span class="p-example-badge">${t.exampleLabel}</span></h1><p class="p-subtitle">${t.exampleLead}</p><div class="p-equation"><div class="p-term"><div class="p-object">${token}</div><p class="p-term-label">${t.token}</p></div><span class="p-operator" aria-hidden="true">+</span><div class="p-term"><div class="p-object"><img class="p-terminal" src="${config.assets.terminal}" alt="Terminal"><span class="p-operand p-terminal-value">${example.terminal}</span></div><p class="p-term-label">${t.terminal}</p></div><span class="p-operator" aria-hidden="true">=</span><div class="p-term"><div class="p-object"><div class="p-result ${revealed?'is-revealed':''}">${revealed?example.result:'?'}</div></div><p class="p-term-label">${t.result}</p></div></div>`;
    }
    if (screen === 'coordination') return `<div class="p-coordination"><h1 class="p-title">${t.coordinateTitle}</h1><p class="p-subtitle">${t.coordinateLead}</p><div class="p-target-row">${targets(true)}</div><p class="p-rule">${t.warning}</p></div>`;
    return `<div class="p-body p-ready"><div><h1 class="p-ready-title">${t.readyTitle}</h1><p class="p-subtitle">${t.readyLead}</p></div>${logo('p-hero')}</div>`;
  }
  function updateControls() {
    const teamName=displayedTeamName();
    const screen=config.steps[step];
    const nextLabelKey=screen==='team-name'&&!sessionId?'team-name-shown':screen;
    $('p-announcement').textContent = teamName || (phase === 'game' ? text().name : `${text().name}. ${text().stepLabels[step]}`);
    const host=page&&window.parent!==window?window.parent:window.opener;
    if (host && !host.closed) host.postMessage({
      type: 'pyramid-presentation-state', sessionId, realPage:!!page, step, revealed, phase, language, mode, automatic:screen.startsWith('elements-')||config.kind==='scoring'||scoreScreen()||narrationScreen(), autoPaused, guidance:text().guidance||null, act:config.act?.name[language],
      incremental:!!config.incremental,manualAdvance:screen.startsWith('elements-')||config.kind==='scoring',nextLabel:text().nextLabels?.[nextLabelKey]||(config.incremental&&text().stepLabels[step+1]?text().stepLabels[step+1]+' →':null),
      name: text().name, screen, teamName: teamName||undefined, puzzleId: config.puzzleId,
      labels: text().stepLabels, kind: config.kind || 'puzzle',
      sceneIndex, scenes: flow?.map(c=>({id:c.id,name:c.copy[language].name,kind:c.kind,route:page ? routeForScene(c) : null,title:['success','scoring'].includes(c.kind)?c.copy[language].name:c.copy[language].stepLabels[0]})),
      canNext: !waitingForTeamName() && (flow ? (phase==='game' ? mode==='preview' : phase==='slides' && (step<config.steps.length-1 || (config.kind!=='puzzle' && (page ? !!page.nextUrl : sceneIndex<flow.length-1)))) : phase==='slides' && step<config.steps.length-1),
      note: phase === 'game' ? (mode === 'live' ? 'Partida real abierta. Al completar la prueba se muestra la transición; el GM avanza a la siguiente presentación.' : 'Ensayo del recorrido: esta vista no reproduce la lógica del juego. Pulsa Siguiente para simular la prueba superada.') : config.kind==='welcome' ? 'Pantalla de espera. Cuando todo el grupo esté en su sitio, pulsa Comenzar presentación inicial.' : ((scoreScreen()||summaryScreen()||photoScreen())&&PyramidScore.issue)||narrationIssue||(cinematicClosing()&&PyramidClosing.issue)||text().notes[step]
    }, location.origin);
  }
  function render(preserveNarration=false) {
    if(config.kind!=='scoring')window.PyramidScoringGuide?.stop();
    window.PyramidScore?.stop();
    stage.querySelectorAll('.mscore').forEach(root=>window.PyramidMemoryScore?.stop(root));
    restoreProgress();
    if(config.kind==='closing')config.autoAdvanceMs=[cinematicClosing()?PyramidClosing.durationFor(language,config):11000,0,0,0];
    document.title=text().name;
    document.getElementById('p-viewport')?.setAttribute('aria-label', {ca:'Pantalla compartida dels jugadors',es:'Pantalla compartida de los jugadores',eng:'Shared player screen'}[language]);
    stage.hidden = false;
    stage.dataset.flow = String(!!flow);
    stage.dataset.kind = config.kind || 'puzzle';
    stage.dataset.autoPaused=String(autoPaused);
    stage.dataset.openingHeld=String(openingHeld);
    prepareNarration(preserveNarration);
    soundtrack(!preserveNarration);
    stage.dataset.step = config.steps[step];
    stage.dataset.language = language;
    viewport.querySelector('.p-game-frame')?.remove();
    window.PyramidLanguage?.set(language);
    document.documentElement.lang = language === 'eng' ? 'en' : language;
    stage.dataset.scene=config.id;
    stage.dataset.puzzle=config.puzzleId||'';
    stage.style.setProperty('--act-colour',config.accent||config.act?.colour||'#39d6e5');
    const immersive=flow&&(['welcome','opening','success','closing'].includes(config.kind)||(['title','equipment-title','journey'].includes(config.steps[step])||config.steps[step].startsWith('scoring-guide-')||config.steps[step]==='score'));
    // Keep the same diagram nodes in place while revealing the next layer.
    const current=stage.querySelector('.p-screen:not(.j-leaving)');
    if(config.kind==='scoring'&&current?.dataset.scene===config.id&&current.dataset.language===language&&current.querySelector('.sg-cinema')){
      PyramidScoringGuide.play(current.querySelector('.sg-cinema'),config,language,step+1);
      updateControls();size();return;
    }
    if(config.kind==='opening'&&window.PyramidOpening.timelineScreens.includes(config.steps[step])&&current?.dataset.language===language&&current.querySelector('.e-timeline')){
      updateControls();size();scheduleOpening();return;
    }
    const openingGroup=config.kind==='opening'&&window.PyramidOpening.continuousGroup(config.steps[step]);
    if(openingGroup&&current?.dataset.language===language&&current.querySelector(`[data-opening-group="${openingGroup}"]`)){
      updateControls();size();scheduleOpening();return;
    }
    const revealStep=window.PyramidBriefing?.revealIndex(config,config.steps[step],language)??-1;
    const sequence=config.steps[step].startsWith('elements-')?'elements':config.steps[step].startsWith('scoring-guide-')?'scoring-guide':'cards';
    const persistent=config.incremental&&revealStep>=0&&phase==='slides'&&current?.dataset.scene===config.id&&current.dataset.language===language&&current.querySelector(`[data-sequence="${sequence}"]`);
    if(persistent){
      PyramidBriefing.reveal(persistent,revealStep);
      if(current.querySelector('.p-footer'))current.querySelector('.p-footer').innerHTML=footer(text().footers[step]).replace(/^<footer[^>]*>|<\/footer>$/g,'');
      updateControls();size();scheduleOpening();return;
    }
    const section=document.createElement('section');section.className='p-screen'+(immersive?' j-immersive':'');
    section.dataset.scene=config.id;section.dataset.language=language;
    section.innerHTML=`${immersive?'':header(config.steps[step].startsWith('elements-')?{ca:'Els controls',es:'Los controles',eng:'The controls'}[language]:(config.act?config.act.name[language]+' · ':'')+text().name)}${body()}${immersive?'':footer(text().footers[step])}`;
    const teamTitle=section.querySelector('.o-team-name--reveal h1');
    if(teamTitle){
      const name=displayedTeamName();
      teamTitle.textContent=name;
      teamTitle.style.setProperty('--team-name-length',Array.from(name).length);
    }
    const old=stage.querySelector('.p-screen:not(.j-leaving)');
    stage.querySelectorAll('.j-leaving').forEach(node=>node.remove());
    if(old){const subtitle=old.querySelector('.o-subtitle,.f-subtitle');if(subtitle)subtitle.textContent='';old.classList.add('j-leaving');old.setAttribute('aria-hidden','true');}
    stage.append(section);
    if(config.kind==='scoring')PyramidScoringGuide.play(section.querySelector('.sg-cinema'),config,language,step+1);
    if(config.steps[step]==='score'&&config.kind==='puzzle')PyramidMemoryScore.mount(section.querySelector('.mscore'));
    if(summaryScreen())PyramidScore.mountSummary(section.querySelector('.e-recap'),sessionId,page?.tutorialId||11,[...(config.journey?.pre||[]),...(config.journey?.trivialId?[config.journey.trivialId]:[]),...(config.journey?.post||[]),config.journey?.finalId||6],language,updateControls);
    if(scoreScreen())PyramidScore.mount(section.querySelector('.f-score'),sessionId,page?.tutorialId||11,language,updateControls,config.puzzleOrder);
    if(config.kind==='closing'&&config.steps[step]==='competition')PyramidCompetition.mount(section.querySelector('.competition'),page.competitionId,language);
    if(photoScreen()){
      const snapshot=run?.snapshot();
      const name=snapshot?.sessionId===sessionId?snapshot?.teamName:'';
      PyramidScore.mountPhoto(section.querySelector('.f-photo'),sessionId,page?.tutorialId||11,language,name,updateControls);
    }
    if(config.kind==='success'&&section.querySelector('.v-stage')){
      // Opening a progress page never awards a challenge or replays an earned win.
      PyramidVictory.create(section.querySelector('.v-stage'),{previous:config.completed,completed:config.completed,total:config.total,order:page?[...page.order,page.finalId]:undefined,previousIds:config.completedIds,completedIds:config.completedIds,language,practice:config.afterPuzzle===11,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}).render(8.4);
    }
    if(config.incremental&&section.querySelector('[data-sequence]'))PyramidBriefing.reveal(section.querySelector('[data-sequence]'),revealStep);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      // Briefings share the short reveal cadence; narrated scenes keep their pace.
      const cinematic=['opening','closing','success'].includes(config.kind);
      section.animate(cinematicClosing()||config.kind==='opening'?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:cinematic?750:280,easing:'cubic-bezier(.22,1,.36,1)'});
      if(old)old.animate([{opacity:1},{opacity:0}],{duration:cinematic?450:180,fill:'forwards'}).finished.then(()=>old.remove());
    }else old?.remove();
    updateControls();
    size();
    scheduleOpening();
  }
  function size() {
    const height = innerHeight;
    viewport.style.height = height+'px';
    stage.style.transform = `translate(-50%,-50%) scale(${Math.min(viewport.clientWidth/1920,height/1080)})`;
  }
  function stopCountdown() {
    if (countdownTimer !== null) clearInterval(countdownTimer);
    countdownTimer = null;
    lastCount = null;
    window.PyramidCountdownAudio?.reset('presentation');
  }
  function choose(index,preserveNarration=false) {
    if (flow && phase==='game' && mode==='live') return;
    if(leaving)return;
    stopCountdown();stopOpening();openingHeld=false;autoPaused=false;autoRemaining=null;
    phase = 'slides';
    step = Math.max(0,Math.min(config.steps.length-1,index));
    if(config.steps[step]==='team-name-shown'&&!teamName)step--;
    render(preserveNarration);
  }
  function navigatePage(path) {
    if(!path||leaving)return;
    const url=new URL(path,location.origin);url.searchParams.set('lang',language);
    if(url.origin!==location.origin)return;
    leaving=true;window.PyramidScoringGuide?.stop();pauseNarration();stopOpening();stopCountdown();window.PyramidOpening?.stop();window.PyramidClosing?.stop();
    const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:300;
    stage.animate([{opacity:1},{opacity:0}],{duration,fill:'forwards'});
    setTimeout(()=>location.assign(url.href),duration);
  }
  function routeForScene(c) { return page?.routes[c.kind==='puzzle'?'puzzle-'+c.puzzleId:c.id]; }
  function loadScene(index) {
    if (!flow || phase==='countdown' || (phase==='game' && mode==='live')) return;
    if(page) {const target=flow[Math.max(0,Math.min(flow.length-1,index))];navigatePage(routeForScene(target));return;}
    stopCountdown(); sceneIndex=Math.max(0,Math.min(flow.length-1,index));
    config=flow[sceneIndex]; selectLanguageSteps(); revealed=false; choose(0);
  }
  function completedGame() {
    if (!flow || phase!=='game') return;
    // After a completed game, the next briefing waits for the GM.
    phase='slides'; loadScene(sceneIndex+1);
  }
  function next() {
    if (flow && phase==='game' && mode==='preview') { completedGame(); return; }
    if (phase !== 'slides'||leaving||waitingForTeamName()) return;
    if (step<config.steps.length-1&&(config.steps[step+1]!=='team-name-shown'||teamName)) choose(step+1);
    else if (page) navigatePage(page.nextUrl);
    else if (flow && config.kind!=='puzzle') loadScene(sceneIndex+1);
  }
  function previous() {
    if (phase === 'countdown') return;
    if (phase==='game' && mode==='live' && flow) return;
    if (flow && phase==='slides' && step===0 && sceneIndex>0) {loadScene(sceneIndex-1); choose(config.steps.length-1);}
    else choose(phase==='game'?config.steps.length-1:step-1);
  }
  function reveal() {
    if (phase !== 'slides' || config.steps[step] !== 'example') return;
    revealed = !revealed;
    render();
  }
  function enterGame() {
    stopCountdown();
    if(page){navigatePage(page.nextUrl);return;}
    phase = 'game';
    if (mode==='preview') {
      stage.hidden=false;
      const sample = window.PyramidVisuals.body(config,'objective',text(),language,false);
      stage.innerHTML=`<section class="p-screen">${header(text().name)}${sample}${footer(language==='ca'?'Assaig del recorregut':language==='es'?'Ensayo del recorrido':'Journey rehearsal')}</section>`;
      updateControls();size();return;
    }
    stage.hidden = true;
    const frame = document.createElement('iframe');
    frame.className = 'p-game-frame';
    frame.title = text().name + (mode==='live'?' · partida real':' · assaig');
    // Keep the projector/fullscreen container alive; the existing shell guard
    // already supports puzzles inside a same-origin iframe.
    frame.src = new URL(config.gamePath,location.href).href;
    if (flow && mode==='live') { const url=new URL(frame.src);url.searchParams.set('presentation_flow','1');frame.src=url.href; }
    viewport.appendChild(frame);
    updateControls();
    size();
  }
  function tickCountdown() {
    const elapsed = performance.now()-countdownStart;
    if (elapsed >= 3000) { enterGame(); return; }
    const count = 3-Math.floor(elapsed/1000);
    if (count === lastCount) return;
    lastCount = count;
    stage.dataset.step = 'countdown';
    stage.innerHTML = `<section class="p-screen">${header(text().name)}<div class="p-countdown"><div class="p-kicker">${text().countdownLabel}</div><div class="p-count-number">${count}</div><div class="p-pulse" aria-hidden="true">${[3,2,1].map(n=>`<i class="${n>=count?'active':''}"></i>`).join('')}</div></div>${footer(text().readyLead)}</section>`;
    $('p-announcement').textContent = String(count);
    window.PyramidCountdownAudio?.tick('presentation', count);
  }
  function start() {
    if (phase !== 'slides' || step !== config.steps.length-1 || (flow && config.kind!=='puzzle')) return;
    stage.querySelectorAll('.mscore').forEach(root=>window.PyramidMemoryScore?.stop(root));
    if (config.puzzleId === 5) { enterGame(); return; }
    phase = 'countdown';
    countdownStart = performance.now();
    lastCount = null;
    updateControls();
    tickCountdown();
    countdownTimer = setInterval(tickCountdown,100);
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await viewport.requestFullscreen();
    } catch {
      // F11 remains available if the browser denies fullscreen.
    }
  }
  // Only the same-origin GM window that opened this screen may control it.
  window.addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    if (e.data?.type==='pyramid-game-complete' && flow && mode==='live' && phase==='game' && e.source===viewport.querySelector('.p-game-frame')?.contentWindow && e.data.puzzleId===config.puzzleId) { completedGame(); return; }
    const host=page&&window.parent!==window?window.parent:window.opener;
    if (e.source !== host || e.data?.type !== 'pyramid-presentation-command') return;
    const {action, value} = e.data;
    if (action === 'sync') { updateControls(); syncTeamName(); return; }
    if (action === 'team-name-saved' && sessionId && e.data.sessionId===sessionId) {
      showTeamName(value);
      return;
    }
    if (action === 'pause') {toggleAutoplay();return;}
    if (action === 'cancel' && phase === 'countdown') choose(config.steps.length-1);
    if (phase === 'countdown') return;
    if (action === 'scene' && Number.isInteger(value)) loadScene(value);
    if (action === 'step' && Number.isInteger(value)) choose(value);
    if (action === 'previous') previous();
    if (action === 'next') next();
    if (action === 'reveal') reveal();
    if (action === 'start') start();
    if (action === 'restart') { if(page||['puzzle','closing','scoring'].includes(config.kind)){revealed=false;choose(0);}else if(flow){loadScene(0);}else {revealed=false; choose(0);} }
    if (action === 'language' && phase === 'slides') {
      const screen=config.steps[step];language=normalizeLanguage(value);selectLanguageSteps();
      let index=config.steps.indexOf(screen);
      if(index<0&&screen.startsWith('card-'))index=config.steps.indexOf('card-'+text().cardActions.length);
      choose(index<0?Math.min(step,config.steps.length-1):index);
    }
    if (action === 'mode' && !page && phase === 'slides') { mode=value==='live' && location.protocol !== 'file:' ? 'live' : 'preview'; render(); }
  });
  // Fullscreen needs a gesture in the player window. A click only expands it;
  // slide navigation and game start remain on the GM panel.
  viewport.addEventListener('click', () => { if(narrationBlocked&&autoPaused)toggleAutoplay(); soundtrack(); if(page&&window.parent!==window)window.parent.postMessage({type:'pyramid-fullscreen'},location.origin);else if (!document.fullscreenElement) fullscreen(); });
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'f') { e.preventDefault(); if(page&&window.parent!==window)window.parent.postMessage({type:'pyramid-fullscreen'},location.origin);else fullscreen(); }
  });
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&phase==='countdown')choose(config.steps.length-1);size();});
  addEventListener('resize',size);
  addEventListener('pagehide',()=>{window.PyramidScoringGuide?.stop();pauseNarration();stopCountdown();stopOpening();stage.querySelectorAll('.mscore').forEach(root=>window.PyramidMemoryScore?.stop(root));window.PyramidScore?.stop();window.PyramidOpening?.stop();window.PyramidClosing?.stop();});
  render();
  document.fonts.ready.then(size);
})();
