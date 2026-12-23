const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const script=name=>fs.readFileSync(path.join(__dirname,'../static/js',name),'utf8');
function flow(order){
  const context=vm.createContext({window:{},URL,URLSearchParams,location:{search:'?flow=game'+(order?'&order='+order:'')},document:{currentScript:{src:'http://localhost/static/js/presentation-flow.js'}}});
  vm.runInContext(script('puzzle-names.js'),context);
  vm.runInContext(script('presentation-story.js'),context);
  vm.runInContext(script('presentation-flow.js'),context);
  return JSON.parse(JSON.stringify(context.window.PyramidFlow));
}
test('the journey has a manual lobby, compact briefings and a final earned summit',()=>{
  const scenes=flow(),games=scenes.filter(s=>s.kind==='puzzle');
  assert.deepEqual(games.map(g=>g.puzzleId),[11,2,1,8,3,5,12,4,6]);
  assert.equal(games.reduce((n,g)=>n+g.steps.length,0),69);
  assert.ok(games.every(g=>g.incremental&&g.steps.includes('objective')&&g.steps.filter(s=>s.startsWith('card-')).length===g.copy.ca.cardActions.length));
  assert.equal(scenes.reduce((n,s)=>n+s.steps.length,0),99);
  assert.ok(games.every(g=>!g.steps.includes('example')));
  assert.ok(games.every(g=>!g.previewPath), 'rehearsal uses current diagrams, never the retired pilot');
  assert.equal(scenes[0].autoAdvanceMs,null);
  assert.equal(scenes[1].steps.length,13);
  assert.deepEqual(scenes[1].steps.slice(-3),['call','team-name','team-name-shown']);
  assert.deepEqual(scenes[1].autoAdvanceMs.slice(-3),[5650,4076,0]);
  assert.equal(scenes[1].autoAdvanceMs.reduce((sum,ms)=>sum+ms,0),102426);
  for(const lang of ['ca','es','eng']){
    assert.equal(scenes[1].copy[lang].stepLabels.length,scenes[1].steps.length);
    assert.equal(scenes[1].copy[lang].notes.length,scenes[1].steps.length);
  }
  assert.equal(scenes.find(s=>s.id==='success-11').completed,0);
  assert.equal(games.at(-1).completed,7);
  assert.equal(scenes.at(-1).completed,8);
  assert.deepEqual(scenes.at(-1).steps,['cover','score','thanks']);
  assert.deepEqual(scenes.at(-1).autoAdvanceMs,[50000,0,0]);
  for(const game of games)for(const lang of ['ca','es','eng']){
    assert.equal(game.copy[lang].stepLabels.length,game.localizedSteps[lang].length);
    assert.equal(game.copy[lang].notes.length,game.localizedSteps[lang].length);
    assert.equal(game.copy[lang].footers.length,game.localizedSteps[lang].length);
    assert.equal(game.copy[lang].guidance.hints.length,3);
    assert.ok(game.copy[lang].guidance.role);
  }
  assert.ok(scenes.filter(s=>s.kind==='success').every(s=>s.autoAdvanceMs===null));
});
test('configured order is respected without duplicates or early summit',()=>{
  const scenes=flow('8,1,8,6,11,999');
  assert.deepEqual(scenes.filter(s=>s.kind==='puzzle').map(s=>s.puzzleId),[11,8,1,6]);
  assert.equal(scenes.at(-1).total,3);
  assert.equal(scenes.find(s=>s.puzzleId===6).completed,2);
});
async function shell(storage=new Map(),initialId=11,initialHistory=null,BGM){
  const handlers={},loads={},child={postMessage(){},location:{href:'about:blank'}},opener={postMessage(){}},frame={contentWindow:child,addEventListener(name,fn){loads[name]=fn;}},origin='http://localhost';
  const teamLabel={textContent:''},teamName={textContent:''};
  const teamHeading={get textContent(){return [teamLabel.textContent,teamName.textContent].filter(Boolean).join(' ');},
    hidden:true,style:{setProperty(){}},querySelector(selector){return selector==='.player-team-label'?teamLabel:teamName;}};
  let activeId=initialId;
  const window={opener,BGM,addEventListener(name,fn){(handlers[name]??=[]).push(fn)}};
  const history={state:initialHistory,replaceState(state){this.state=state;}};
  const context=vm.createContext({console,BroadcastChannel:class{postMessage(){}},window,document:{fonts:{ready:Promise.resolve(),addEventListener(){}},getElementById:id=>id==='game-shell-team'?teamHeading:frame},location:{origin,search:''},history,URL,URLSearchParams,fetch:async()=>({ok:true,json:async()=>({active:activeId!==null,session:{session_id:activeId,language:'ca'}})}),sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  vm.runInContext(script('game-shell.js'),context);
  const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve();};
  const load=()=>{child.location.href=frame.src;loads.load();};
  await flush();load();
  return {run:window.PyramidRun,child,frame,opener,storage,history,load,teamHeading,setSession(id){activeId=id;},async emit(data,source=child){if(data.type==='pyramid-presentation-state')data={sessionId:window.PyramidRun.snapshot().sessionId,...data};for(const fn of handlers.message)fn({origin,source,data});await flush();}};
}
test('Sound Code keeps the soundtrack through the briefing and mutes only the game',async()=>{
  const modes=[],BGM={setMode:mode=>modes.push(mode),play:()=>Promise.resolve()};
  const s=await shell(new Map(),11,null,BGM);
  s.child.PYRAMID_PAGE={sceneId:'puzzle',puzzleId:4};s.load();
  assert.equal(modes.at(-1),'medium');
  delete s.child.PYRAMID_PAGE;s.child.BGM_CONTEXT={mode:'mute'};s.load();
  assert.equal(modes.at(-1),'mute');
  delete s.child.BGM_CONTEXT;s.child.PYRAMID_PAGE={sceneId:'success',puzzleId:4};s.load();
  assert.equal(modes.at(-1),'medium');
});
test('the team heading stays with its session and hides during the large reveal',async()=>{
  const s=await shell();
  const name='Amon & <Ra>';
  await s.emit({type:'pyramid-presentation-command',action:'team-name-saved',sessionId:11,value:name},s.opener);
  assert.equal(s.teamHeading.textContent,`Equip ${name}`);
  assert.equal(s.teamHeading.hidden,false);
  const recoveredName='Nom recuperat';
  await s.emit({type:'pyramid-presentation-state',kind:'opening',screen:'team-name-shown',teamName:recoveredName});
  assert.equal(s.teamHeading.hidden,true);
  for(const [language,label] of [['ca','Equip'],['es','Equipo'],['eng','Team']]){
    await s.emit({type:'pyramid-presentation-state',kind:'puzzle',language});
    assert.equal(s.teamHeading.textContent,`${label} ${recoveredName}`);
  }
  assert.equal(s.teamHeading.hidden,false);
  s.run.reset(s.child);
  assert.equal(s.run.snapshot().teamName,recoveredName);
  s.setSession(12);
  await s.emit({type:'pyramid-presentation-command',action:'session',sessionId:12},s.opener);
  await s.emit({type:'pyramid-presentation-command',action:'team-name-saved',sessionId:11,value:name},s.opener);
  assert.equal(s.teamHeading.hidden,true);
  assert.equal(s.teamHeading.textContent,'');
});
test('the shell keeps the selected language between player routes and reconnects',async()=>{
  const s=await shell();
  await s.emit({type:'pyramid-presentation-state',phase:'slides',language:'eng'});
  await s.emit({type:'pyramid-presentation-command',action:'navigate',value:'/puzzle/8'},s.opener);
  assert.equal(new URL(s.frame.src).searchParams.get('lang'),'eng');
  s.load();await s.emit({type:'pyramid-presentation-state',phase:'game',puzzleId:8});
  await s.emit({type:'pyramid-presentation-command',action:'navigate',value:'/videoPuzzles/3'},s.opener);
  assert.equal(new URL(s.frame.src).searchParams.get('lang'),'eng');
  await s.emit({type:'pyramid-presentation-command',action:'navigate',value:'/presentacio/3?lang=ca'},s.opener);
  assert.equal(new URL(s.frame.src).searchParams.get('lang'),'ca');
});
test('earned progress survives refresh; navigation and unrelated messages cannot award it',async()=>{
  const s=await shell();
  const report=id=>s.emit({type:'pyramid-presentation-state',phase:'game',puzzleId:id});
  assert.equal(s.run.complete(2,s.child),false);
  await report(2);
  assert.equal(s.run.complete(2,{}),false);
  assert.equal(s.run.complete(3,s.child),false);
  assert.equal(s.run.complete(2,s.child),true);
  assert.equal(s.run.complete(2,s.child),true);
  assert.deepEqual(Array.from(s.run.snapshot().completedIds),[2]);
  await s.emit({type:'pyramid-presentation-state',phase:'slides',puzzleId:6});
  assert.equal(s.run.complete(6,s.child),false);
  const reloaded=await shell(s.storage);
  assert.deepEqual(Array.from(reloaded.run.snapshot().completedIds),[2]);
  reloaded.run.reset({});
  assert.equal(reloaded.run.snapshot().completedIds.length,1);
  reloaded.run.reset(reloaded.child);
  assert.equal(reloaded.run.snapshot().completedIds.length,0);
});

test('a different session discards the previous final screen and starts with no earned games',async()=>{
  const s=await shell();
  await s.emit({type:'pyramid-presentation-state',phase:'game',puzzleId:6});
  s.run.complete(6,s.child);
  await s.emit({type:'pyramid-presentation-command',action:'navigate',value:'/presentacio/6'},s.opener);
  s.load();
  s.setSession(12);
  await s.emit({type:'pyramid-presentation-command',action:'session',sessionId:12},s.opener);
  assert.equal(new URL(s.frame.src).pathname,'/');
  assert.equal(new URL(s.frame.src).searchParams.get('session_id'),'12');
  assert.deepEqual(Array.from(s.run.snapshot().completedIds),[]);
  s.load();
  await s.emit({type:'pyramid-presentation-state',phase:'game',puzzleId:6,sessionId:11});
  assert.equal(s.run.complete(6,s.child),false,'Old-session messages cannot award the new one');
});

test('session scope survives player reload and resuming another ID restores only its own progress',async()=>{
  const s=await shell();
  await s.emit({type:'pyramid-presentation-state',phase:'game',puzzleId:2});
  s.run.complete(2,s.child);
  await s.emit({type:'pyramid-presentation-command',action:'navigate',value:'/presentacio/3'},s.opener);
  s.load();
  const savedHistory=s.history.state;
  const other=await shell(s.storage,12,savedHistory);
  assert.deepEqual(Array.from(other.run.snapshot().completedIds),[]);
  assert.equal(new URL(other.frame.src).pathname,'/');
  const resumed=await shell(s.storage,11,other.history.state);
  assert.deepEqual(Array.from(resumed.run.snapshot().completedIds),[2]);
  assert.equal(new URL(resumed.frame.src).pathname,'/presentacio/3');
  await resumed.emit({type:'pyramid-presentation-command',action:'session',sessionId:11},resumed.opener);
  assert.deepEqual(Array.from(resumed.run.snapshot().completedIds),[2]);
});

test('unscoped legacy storage and history cannot mark a new session as completed',async()=>{
  const storage=new Map([['pyramid-earned-progress-v1',JSON.stringify({completedIds:[2,3,6]})]]);
  const s=await shell(storage,12,{pyramidTarget:'/puzzle/6'});
  assert.deepEqual(Array.from(s.run.snapshot().completedIds),[]);
  assert.equal(new URL(s.frame.src).pathname,'/');
});

test('journey blocks follow the configured order, including empty and unequal blocks',()=>{
  for(const [order,pre,post] of [['2,3,5,12,4,8',[2],[5,12,4,8]],['3,2,8',[],[2,8]],['2,8,3',[2,8],[]],['3',[],[]]]){
    const scenes=flow(order),quiz=scenes.find(s=>s.puzzleId===3);
    assert.deepEqual(quiz.journey.pre,pre);
    assert.deepEqual(quiz.journey.post,post);
    assert.deepEqual(quiz.steps.filter(step=>!step.startsWith('scoring-guide-')),['title','journey','objective','card-1','card-2','card-3','attention','score']);
    assert.deepEqual(scenes[1].journey,quiz.journey);
    assert.equal(quiz.autoAdvanceMs.every((ms,i)=>quiz.steps[i]==='title'?ms===4200:ms===0),true);
  }
  const noQuiz=flow('2,8');
  assert.equal(noQuiz[1].journey.trivialId,null);
  assert.ok(!noQuiz[1].steps.includes('quiz'),'do not narrate an absent QUIZ stage');
  assert.deepEqual(noQuiz[1].steps.slice(-3),['call','team-name','team-name-shown']);
  assert.deepEqual(noQuiz[1].autoAdvanceMs.slice(-3),[5650,4076,0]);
  assert.deepEqual(noQuiz[1].journey.pre,[2,8]);
});

test('QUIZ reuses opening illustrations and marks the current station without awarding achievements',()=>{
  const context=vm.createContext({window:{PYRAMID_PAGE:{order:[2,1,8,3,5,12,4],tutorialId:11,finalId:6}},URL,URLSearchParams,location:{search:''},document:{currentScript:{src:'http://localhost/static/js/presentation-flow.js'}},PyramidLogo:{markup:()=>'<svg></svg>'}});
  vm.runInContext(script('puzzle-names.js'),context);
  vm.runInContext(script('presentation-story.js'),context);
  vm.runInContext(script('presentation-flow.js'),context);
  vm.runInContext(script('presentation-opening.js'),context);
  vm.runInContext(script('presentation-visuals.js'),context);
  const quiz=context.window.PyramidFlow.find(s=>s.puzzleId===3),opening=context.window.PyramidFlow[1];
  for(const lang of ['ca','es','eng'])for(const ids of [[],[2],[2,1,8,5]]){
    quiz.completedIds=ids;
    const markup=context.window.PyramidVisuals.body(quiz,'journey',quiz.copy[lang],lang,false);
    const openingMarkup=context.window.PyramidVisuals.body(opening,'journey',opening.copy[lang],lang,false);
    const images=html=>[...html.matchAll(/<img src="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(images(markup),images(openingMarkup),'same six images in the same order');
    assert.equal(images(markup).length,6);
    assert.match(markup,/data-node="quiz" class="is-current" aria-current="step"/);
    assert.match(markup,/class="e-timeline-current"/);
    assert.match(markup,/data-node="pre" class="is-past"/);
    assert.doesNotMatch(markup,/j-journey-cell|✓|◆|e-timeline-points|e-timeline-electric/);
    assert.equal(JSON.stringify(quiz.completedIds),JSON.stringify(ids),'diagram does not mutate earned progress');
  }
});

test('every intro uses the shared editorial catalog in all three languages',()=>{
  const context=vm.createContext({window:{},URL,URLSearchParams,location:{search:''},document:{currentScript:{src:'http://localhost/static/js/presentation-flow.js'}}});
  vm.runInContext(script('puzzle-names.js'),context);
  vm.runInContext(script('presentation-story.js'),context);
  vm.runInContext(script('presentation-flow.js'),context);
  for(const scene of context.window.PyramidFlow.filter(s=>s.kind==='puzzle'))for(const lang of ['ca','es','eng']){
    assert.equal(scene.copy[lang].name,context.window.PyramidPuzzleNames.name(scene.puzzleId,lang));
    assert.ok(scene.act.name[lang]);
  }
  assert.equal(context.window.PyramidPuzzleNames.name(2,'es'),'Tras la Serpiente');
  assert.equal(context.window.PyramidPuzzleNames.name(3,'ca'),'QUIZ');
  assert.equal(context.window.PyramidPuzzleNames.name(12,'es'),'Conexión Simultánea');
  assert.equal(context.window.PyramidPuzzleNames.name(8,'es'),'Memoria Extrema');
});

test('opening subtitles preserve the narration and cover each beat without gaps',()=>{
  const context=vm.createContext({window:{}});
  vm.runInContext(script('presentation-story.js'),context);
  const story=context.window.PyramidOpeningStory;
  const normalize=text=>text.replace(/\s+/g,' ').trim();
  for(const beat of story.beats)for(const lang of ['es','ca','eng']){
    const cues=beat.subtitles[lang];
    if(!beat.seconds){
      assert.equal(cues.length,0,'GM instructions must never become player subtitles');
      assert.equal(story.subtitleAt(beat,lang,0),'');
      continue;
    }
    assert.equal(normalize(cues.map(c=>c.text).join(' ')),normalize(beat.voice[lang]));
    assert.equal(cues[0].startMs,0);
    assert.equal(cues.at(-1).endMs,Math.round(beat.seconds*1000));
    cues.forEach((cue,i)=>{
      assert.ok(cue.endMs>cue.startMs);
      assert.ok(cue.text.split('\n').length<=2);
      assert.ok(cue.text.split('\n').every(line=>line.length<=56));
      if(i)assert.equal(cue.startMs,cues[i-1].endMs);
      assert.equal(story.subtitleAt(beat,lang,cue.startMs),cue.text);
      assert.equal(story.subtitleAt(beat,lang,cue.endMs-1),cue.text);
    });
    assert.equal(story.subtitleAt(beat,lang,Math.round(beat.seconds*1000)),'');
    if(lang==='eng')assert.equal(story.subtitleAt(beat,'en',0),cues[0].text);
  }
});

test('practice starts with equipment and teamwork before the action cards',()=>{
 const practice=flow().find(s=>s.puzzleId===11);
 assert.deepEqual(practice.steps,['equipment-title','elements-1','elements-2','elements-3','elements-4','title','objective','card-1','card-2','card-3']);
 assert.equal(practice.autoAdvanceMs[1],0,'the GM advances equipment manually');
 assert.match(practice.elementsCopy.es.tokenVerb,/por persona/);
 assert.match(practice.elementsCopy.es.stepNotes[2],/personal.*conserva el suyo hasta el final/);
 assert.match(practice.elementsCopy.es.action,/lector/);
 assert.ok(practice.elementsCopy.es.team.includes('coordinaos'));
 assert.equal(practice.autoAdvanceMs[5],4200,'the practice title follows the manual equipment briefing');
 for(const lang of ['ca','es','eng']){
  const e=practice.elementsCopy[lang];
  assert.deepEqual(practice.copy[lang].stepLabels.slice(1,5),[e.screenTitle,e.terminalTitle,e.tokenTitle,e.handoutLabel]);
  assert.deepEqual(practice.copy[lang].notes.slice(1,5),e.stepNotes);
  assert.deepEqual(practice.autoAdvanceMs.slice(1,5),[0,0,0,0],'the distribution waits for the GM');
  assert.equal(practice.copy[lang].nextLabels['elements-4'],e.handoutNext);
 }
 assert.equal(practice.completed,0);
 assert.match(practice.elementsCopy.ca.tokenVerb,/per persona/);
 assert.match(practice.elementsCopy.ca.action,/lector/);
 assert.equal(practice.copy.ca.stepLabels[1],practice.elementsCopy.ca.screenTitle);
});

function briefingContext(){
  const context=vm.createContext({window:{},document:{documentElement:{lang:'ca'}},PyramidLogo:{markup:()=>'<svg></svg>'}});
  vm.runInContext(script('presentation-visuals.js'),context);
  vm.runInContext(script('presentation-briefing.js'),context);
  return context;
}

test('numbered token animations match the examples in Snake, Memory and Sums',()=>{
  const scenes=flow();
  const {PyramidBriefing,PyramidVisuals}=briefingContext().window;
  const snake=scenes.find(s=>s.puzzleId===2&&s.kind==='puzzle');
  const practice=scenes.find(s=>s.puzzleId===11&&s.kind==='puzzle');
  const sums=scenes.find(s=>s.puzzleId===1&&s.kind==='puzzle');
  const memory=scenes.find(s=>s.puzzleId===8&&s.kind==='puzzle');
  const five=/<picture class="p-token-numbered"><source media="\(prefers-reduced-motion: reduce\)" srcset="[^"]*token-base-05\.webp"><img src="[^"]*token-base-05\.gif" alt="Token 5"><\/picture><\/div>/;
  const thirteen=/<picture class="p-token-numbered"><source media="\(prefers-reduced-motion: reduce\)" srcset="[^"]*token-base-13\.webp"><img src="[^"]*token-base-13\.gif" alt="Token 13"><\/picture><\/div>/;
  for(const lang of ['ca','es','eng']){
    assert.match(PyramidBriefing.markup(snake,snake.copy[lang],lang),five);
    for(const scene of [snake,practice])assert.match(PyramidVisuals.body(scene,'example',scene.copy[lang],lang,true),five);
    for(const [scene,animation] of [[memory,five],[sums,thirteen]]){
      const markup=PyramidBriefing.markup(scene,scene.copy[lang],lang);
      const firstCard=markup.match(/<article\b[^>]*data-card="1"[^>]*>([\s\S]*?)<\/article>/)[1];
      assert.match(firstCard,animation);
      assert.doesNotMatch(firstCard,/<b>13<\/b>/);
    }
    const example=PyramidVisuals.body(sums,'example',sums.copy[lang],lang,true);
    assert.match(example,thirteen);
    assert.match(example,/terminal_box\.png" alt="Terminal"><b>5<\/b>.*>18<small>/);
  }
});

test('Sums shows the sky-blue 5 on the terminal front without an overlay',()=>{
  const sums=flow().find(s=>s.puzzleId===1&&s.kind==='puzzle');
  const {PyramidBriefing}=briefingContext().window;
  for(const lang of ['ca','es','eng']){
    const markup=PyramidBriefing.markup(sums,sums.copy[lang],lang);
    const card=lang==='eng'?1:2;
    const artwork=markup.match(new RegExp(`<article\\b[^>]*data-card="${card}"[^>]*>([\\s\\S]*?)<\\/article>`))[1];
    assert.match(artwork,/<img src="[^"]*\/terminal_box_05_sky_blue\.png" alt="Terminal 5"><\/div>/);
    assert.doesNotMatch(artwork,/<b>5<\/b>/);
  }
});

test('Sums asks for a displayed sum on step 2 and labels the icon pair on step 3',()=>{
  const sums=flow().find(s=>s.puzzleId===1&&s.kind==='puzzle');
  const {PyramidBriefing}=briefingContext().window;
  for(const [lang,heading,action] of [
    ['ca','Busqueu als terminals','el número que completi una de les sumes de la pantalla.'],
    ['es','Buscad en los terminales','el número que complete una de las sumas de la pantalla.']
  ]){
    const markup=PyramidBriefing.markup(sums,sums.copy[lang],lang);
    const second=markup.match(/<article\b[^>]*data-card="2"[^>]*>([\s\S]*?)<\/article>/)[1];
    assert.ok(second.includes(`<h2><strong>${heading}</strong></h2> <p class="c-card-detail">${action}</p>`));
    const third=markup.match(/<article\b[^>]*data-card="3"[^>]*>([\s\S]*?)<\/article>/)[1];
    assert.match(third,/<span class="c-sum-equation">13 \+ 5<\/span><div class="c-device-pair">.*b-token.*b-terminal/);
  }
});

test('Music explains the full song, fragment discovery and direct registration in three cards',()=>{
  const music=flow().find(s=>s.puzzleId===4&&s.kind==='puzzle');
  const {PyramidBriefing}=briefingContext().window;
  for(const lang of ['ca','es','eng']){
    const markup=PyramidBriefing.markup(music,music.copy[lang],lang);
    const cards=[...markup.matchAll(/<article\b[^>]*data-card="\d+"[^>]*>([\s\S]*?)<\/article>/g)].map(match=>match[1]);
    assert.equal(cards.length,3);
    assert.match(cards[0],/b-wave/);
    assert.match(cards[1],/b-token.*b-terminal/);
    assert.match(cards[2],/data-colour="green"/);
    assert.doesNotMatch(cards[2],/b-token/);
  }
});

test('simultaneous connection uses four distinct illustrated cards in every language',()=>{
  const scene=flow().find(s=>s.puzzleId===12&&s.kind==='puzzle');
  const {PyramidBriefing}=briefingContext().window;
  const objectives={ca:'Premeu els botons que indica la pantalla abans que el compte enrere arribi a zero.',es:'Pulsad los botones que indica la pantalla antes de que la cuenta atrás llegue a cero.',eng:'Press the buttons shown on screen before the countdown reaches zero.'};
  assert.deepEqual(scene.copy.es.cardActions,[
    'Contad las bolas de cada color',
    'repartíos los colores',
    'mantened pulsados los botones indicados para que las bolas correspondientes desaparezcan de la pantalla',
    'si no falta ni sobra ningún botón, superáis la prueba al instante'
  ]);
  assert.deepEqual(scene.attentionCopy.es.paragraphs,[
    'Para superar la prueba, todos los botones indicados deben estar pulsados a la vez.',
    'Si mantenéis pulsado un botón de más durante un segundo, perderéis tres segundos de la cuenta atrás.'
  ]);
  assert.match(scene.copy.ca.cardActions[3],/no falta ni sobra.*al moment/);
  assert.match(scene.copy.eng.cardActions[3],/No missing or extra buttons.*immediately/);
  for(const lang of ['ca','es','eng']){
    const markup=PyramidBriefing.markup(scene,scene.copy[lang],lang);
    assert.equal(scene.copy[lang].objectiveTitle,objectives[lang]);
    assert.ok(markup.includes(`<p>${objectives[lang]}</p>`));
    const cards=[...markup.matchAll(/<article\b[^>]*data-card="\d+"[^>]*>([\s\S]*?)<\/article>/g)].map(match=>match[1]);
    assert.equal(cards.length,4);
    assert.deepEqual(scene.localizedSteps[lang].slice(-3),['card-4','attention','score']);
    const colours=html=>Array.from(html.matchAll(/data-colour="([^"]+)"/g),match=>match[1]);
    assert.deepEqual(colours(cards[0]).sort(),['black','blue','green','green','green','red','red','white','yellow']);
    assert.deepEqual([...cards[1].matchAll(/class="c-team-bubble">([\s\S]*?)<\/div>/g)].map(match=>colours(match[1])),[['green','blue'],['red','black','blue']]);
    assert.equal((cards[1].match(/<svg /g)||[]).length,2);
    assert.match(cards[2],/buttons_panel_front\.png/);
    assert.match(cards[3],/<svg class="c-exact-match"[\s\S]*<path [^>]+>[\s\S]*<\/svg>/);
    assert.doesNotMatch(cards[3],/c-hold|buttons_panel_front/);
  }
});

test('snake briefing always includes the alarm warning before its final start step',()=>{
  const snake=flow().find(s=>s.puzzleId===2&&s.kind==='puzzle');
  assert.deepEqual(snake.steps,['title','objective','card-1','card-2','card-3','attention','score']);
  assert.equal(snake.copy.es.stepLabels.at(-2),'Atención');
  const warning='En algún momento sonará una alarma y la pantalla se volverá roja. Cuando eso pase, buscad el mismo símbolo, pero con los colores invertidos.';
  assert.equal(snake.attentionCopy.es.text,warning);
  assert.ok(snake.copy.es.notes.at(-2).includes(warning));
  assert.doesNotMatch(snake.copy.es.notes.join(' '),/memoriz/i);
  assert.equal(snake.attentionCopy.es.before,4);
  assert.equal(snake.attentionCopy.es.after,5);
  assert.equal(snake.attentionCopy.ca.before,4);
  assert.equal(snake.attentionCopy.ca.after,5);
  const context=briefingContext();
  const markup=context.window.PyramidBriefing.markup(snake,snake.copy.ca,'ca');
  assert.match(markup,/symbol_4\.svg/);
  assert.match(markup,/symbol_5\.svg/);
  assert.doesNotMatch(markup,/symbol_3\.svg/);
  for(const lang of ['ca','es','eng']){
    const second=context.window.PyramidBriefing.markup(snake,snake.copy[lang],lang)
      .match(/<article\b[^>]*data-card="2"[^>]*>([\s\S]*?)<\/article>/)[1];
    assert.match(second,/b-terminal.*terminal_box_snake_symbol_4\.webp/);
    assert.doesNotMatch(second,/<img class="b-symbol"/);
  }
});

test('QUIZ keeps its journey and requires the answer-change warning before starting',()=>{
  const quiz=flow().find(s=>s.puzzleId===3&&s.kind==='puzzle');
  assert.deepEqual(quiz.steps.filter(step=>!step.startsWith('scoring-guide-')),['title','journey','objective','card-1','card-2','card-3','attention','score']);
  for(const lang of ['ca','es','eng']){
    assert.equal(quiz.copy[lang].stepLabels.at(-2),{ca:'Atenció',es:'Atención',eng:'Attention'}[lang]);
    const attention=quiz.attentionCopy[lang].text;
    assert.ok(quiz.copy[lang].notes.at(-2).startsWith(attention));
    assert.ok(quiz.copy[lang].guidance.rhythm.includes(attention));
    assert.match(quiz.copy[lang].notes.at(-2),/7/,'GM notes also explain the timed result window');
  }
  const context=briefingContext();
  const markup=context.window.PyramidBriefing.markup(quiz,quiz.copy.es,'es');
  assert.ok(markup.includes('role="dialog"'));
  assert.ok(markup.includes('b-buttons-panel'));
  assert.ok(!markup.includes('b-attention-example'),'text-only warning has no snake symbol example');
  assert.ok(!markup.includes('symbol_undefined'),'no missing image references');
});

test('QUIZ states the timed objective and reveals double points without exposing the cadence',()=>{
  const quiz=flow().find(s=>s.puzzleId===3&&s.kind==='puzzle');
  for(const [lang,cue,bonus] of [
    ['ca','Si apareix una pregunta daurada…','Podreu guanyar el doble de punts'],
    ['es','Si aparece una pregunta dorada…','Podréis ganar el doble de puntos'],
    ['eng','If a golden question appears…','You can earn double the points']
  ]){
    const golden=quiz.puzzleScore.copy[lang];
    assert.equal(golden.cue,cue);
    assert.equal(golden.penalty,bonus);
    assert.doesNotMatch(golden.note,/\b6/);
    assert.equal(quiz.attentionCopy[lang].paragraphs.length,2);
    assert.match(quiz.copy[lang].cardActions[1],/\b4\b.*\b6\b/);
    assert.doesNotMatch(quiz.attentionCopy[lang].text,/\b(?:10|20)\b/);
    assert.match(quiz.copy[lang].notes.at(-2),/6, 12, 18/);
    assert.match(quiz.copy[lang].notes.at(-2),/4/);
  }
  assert.equal(quiz.copy.es.objectiveTitle,'Responded tantas preguntas como podáis antes de que termine el tiempo.');
  assert.equal(quiz.copy.es.cardActions[1],'Encontrad las 4 opciones correctas y las 6 incorrectas.');
});

test('Pulse of Time keeps its blue light; Final Charge follows token 5 and its red light',()=>{
  const scenes=flow();
  const {PyramidBriefing}=briefingContext().window;
  const pulse=scenes.find(s=>s.puzzleId===5&&s.kind==='puzzle');
  const charge=scenes.find(s=>s.puzzleId===6&&s.kind==='puzzle');
  for(const lang of ['ca','es','eng']){
    const markup=PyramidBriefing.markup(pulse,pulse.copy[lang],lang);
    assert.equal((markup.match(/terminal_box_sky_blue\.png/g)||[]).length,1);
    assert.match(markup,/terminal_box\.png/);
    const cards=[...PyramidBriefing.markup(charge,charge.copy[lang],lang).matchAll(/<article\b[^>]*data-card="\d+"[^>]*>([\s\S]*?)<\/article>/g)].map(match=>match[1]);
    assert.equal(cards.length,4);
    assert.deepEqual(charge.localizedSteps[lang].slice(-6),['card-1','card-2','card-3','card-4','attention','score']);
    assert.equal(charge.attentionCopy[lang].paragraphs.length,2);
    assert.match(cards[0],/token-base-05\.webp.*token-base-05\.gif/);
    assert.match(cards[1],/c-final-token-colour"><b>5<\/b>/);
    assert.match(cards[2],/terminal_box_red_light\.webp/);
    assert.doesNotMatch(cards[2],/c-final-scan/);
    assert.match(cards[3],/token-base-05\.gif.*terminal_box_red_light\.webp/);
  }
  assert.deepEqual(charge.copy.es.cardActions,[
    'Identificad el número de vuestro token',
    'buscad en la pantalla el color asociado',
    'las luces de los terminales se irán apagando poco a poco',
    'acercad el token al terminal con la luz encendida de vuestro color para recargarlo'
  ]);
});

test('Memory directs players to the terminals and only explains input order in Attention',()=>{
  const scene=flow().find(s=>s.puzzleId===8&&s.kind==='puzzle');
  const context=briefingContext();
  const expected={
    ca:['Busqueu les lletres gregues als terminals','Podeu introduir les lletres gregues en qualsevol ordre.'],
    es:['Buscad las letras griegas en los terminales','Podéis introducir las letras griegas en cualquier orden.'],
    eng:['Find the Greek letters at the terminals and scan your token','You can enter the Greek letters in either order.']
  };
  for(const [lang,[step,notice]] of Object.entries(expected)){
    const markup=context.window.PyramidBriefing.markup(scene,scene.copy[lang],lang);
    const card=markup.match(/<article\b[^>]*data-card="3"[^>]*>([\s\S]*?)<\/article>/)[1];
    assert.ok(card.replace(/<[^>]*>/g,'').includes(step));
    assert.match(card,/terminal_box_alpha_sky_blue\.png/);
    assert.doesNotMatch(card,/memory-3d\/alpha-red\.png/);
    const example=context.window.PyramidVisuals.body(scene,'example',scene.copy[lang],lang,true);
    const terminals=example.slice(example.indexOf('j-memory-response'));
    assert.match(terminals,/terminal_box_beta_sky_blue\.png.*terminal_box_alpha_sky_blue\.png/);
    assert.doesNotMatch(terminals,/class="j-shape"/);
    const dialog=markup.match(/<section\b[^>]*role="dialog"[^>]*>([\s\S]*?)<\/section>/)[1];
    assert.deepEqual([...dialog.matchAll(/<p>(.*?)<\/p>/g)].map(match=>match[1]),[notice]);
  }
});

test('the flow and rendered briefings only include nonempty, localized warnings',()=>{
  const scenes=flow();
  const withAttention=[2,3,5,6,8,12];
  const context=briefingContext();
  for(const scene of scenes.filter(s=>s.kind==='puzzle'))for(const lang of ['ca','es','eng']){
    const hasWarning=withAttention.includes(scene.puzzleId);
    const markup=context.window.PyramidBriefing.markup(scene,scene.copy[lang],lang);
    assert.equal(scene.localizedSteps[lang].includes('attention'),hasWarning);
    assert.equal(markup.includes('role="dialog"'),hasWarning);
    if(hasWarning){
      assert.equal(scene.localizedSteps[lang].at(-2),'attention');
      assert.ok(scene.attentionCopy[lang].paragraphs.every(p=>p.trim()&&p.length<=112));
    }
  }
  for(const id of [8,1,5,12,4,6]){
    const scene=scenes.find(s=>s.puzzleId===id&&s.kind==='puzzle');
    assert.deepEqual(scene.steps,['title','objective',...Array.from({length:scene.copy.es.cardActions.length},(_,i)=>'card-'+(i+1)),...(withAttention.includes(id)?['attention']:[]),'score']);
    assert.ok(scene.copy.es.stepLabels[3].startsWith('Tarjeta 2'));
    const markup=context.window.PyramidBriefing.markup(scene,scene.copy.es,'es');
    assert.ok(markup.includes('c-briefing'));
    assert.equal((markup.match(/class="c-card"/g)||[]).length,[1,4].includes(id)?3:4);
    for(const action of scene.copy.es.coordinateLead.split(' → '))assert.ok(markup.replace(/<[^>]*>/g,'').includes((action.charAt(0).toUpperCase()+action.slice(1)).replace(/\.$/,'')));
    assert.ok(markup.includes(scene.copy.es.objectiveTitle));
    assert.ok(!markup.includes('c-score'),'scoring moves to its dedicated screen');
    if(id===8)assert.equal((markup.match(/alpha-red-pedestal\.png/g)||[]).length,1);
    if(withAttention.includes(id)){
      if(id===5) {
        assert.ok(scene.copy.es.notes.at(-2).startsWith(scene.attentionCopy.es.text));
        assert.match(scene.copy.es.notes.at(-2),/memorizad el tiempo objetivo.*cuando se encienda vuestro terminal/);
      } else if(id===8) {
        assert.ok(scene.copy.es.notes.at(-2).startsWith(scene.attentionCopy.es.text));
        assert.match(scene.copy.es.notes.at(-2),/100 puntos.*cada nuevo intento resta 10 puntos.*máximo de 10 intentos/);
        assert.match(scene.copy.es.notes.at(-2),/INTENTOS AGOTADOS.*sin marcar el reto como superado/);
        assert.equal(scene.copy.es.notes.at(-1),scene.puzzleScore.copy.es.note);
      } else assert.equal(scene.copy.es.notes.at(-2),scene.attentionCopy.es.text);
      assert.ok(markup.includes('role="dialog"'));
      assert.ok(!markup.includes('b-attention-example'));
      for(const text of scene.attentionCopy.es.paragraphs)assert.ok(markup.includes(`<p>${text}</p>`));
    }
    if(id===1){
      assert.match(scene.puzzleScore.copy.ca.penalty,/3 punts.*la ronda es reiniciarà/);
      assert.match(scene.puzzleScore.copy.es.penalty,/3 puntos.*la ronda se reiniciará/);
      assert.match(scene.puzzleScore.copy.eng.penalty,/3 points.*the round will restart/);
    }
  }
});

test('each title advances only into its manual briefing, including custom routes',()=>{
 for(const scene of [...flow(),...flow('8,1')].filter(s=>s.kind==='puzzle')){
  const titleIndex=scene.steps.indexOf('title');
  assert.equal(scene.steps[titleIndex],'title');assert.equal(scene.autoAdvanceMs[titleIndex],4200);
  assert.ok(scene.autoAdvanceMs.every((ms,index)=>['title','equipment-title'].includes(scene.steps[index])?ms===4200:ms===0));
  assert.equal(scene.autoAdvanceMs.length,scene.steps.length);
 }
});
test('score explanation follows practice even when the first scored challenge changes',()=>{
 for(const order of [undefined,'8,1','3,2','6']){
  const scenes=flow(order),games=scenes.filter(s=>s.kind==='puzzle'),first=games.find(s=>s.puzzleId!==11);
  assert.equal(games.filter(s=>s.steps.includes('scoring-guide-1')).length,0);
  const guides=scenes.filter(s=>s.kind==='scoring');assert.equal(guides.length,1);
  const guide=guides[0],index=scenes.indexOf(guide);
  assert.equal(scenes[index-1].id,'success-11');assert.equal(scenes[index+1],first);
  assert.equal(first.steps[0],'title');assert.deepEqual(guide.autoAdvanceMs,[0,0,0,0,0]);
  assert.deepEqual(guide.steps,['scoring-guide-1','scoring-guide-2','scoring-guide-3','scoring-guide-4','scoring-guide-5']);
  for(const lang of ['ca','es','eng']){
   assert.equal(guide.copy[lang].notes.length,5);
   assert.ok(guide.copy[lang].nextLabels['scoring-guide-5'].includes(first.copy[lang].name));
  }
  for(const game of games)for(const lang of ['ca','es','eng']){
   assert.equal(game.copy[lang].notes.length,game.localizedSteps[lang].length);
   if(game.puzzleId!==11){
    assert.ok(game.copy[lang].scoringRule);
    assert.ok(game.copy[lang].notes[game.localizedSteps[lang].indexOf('objective')].includes(game.copy[lang].scoringRule));
   }
  }
 }
});

test('Memory shows its scoring rule on a dedicated screen before the countdown',()=>{
  const memory=flow().find(s=>s.puzzleId===8&&s.kind==='puzzle');
  assert.equal(memory.steps.at(-1),'score');
  for(const lang of ['ca','es','eng']){
    const s=memory.puzzleScore.copy[lang];
    assert.ok(s.rule.length>10);
    assert.match(s.penalty,/10/);
    assert.equal(memory.copy[lang].stepLabels.at(-1),s.label);
    assert.ok(memory.copy[lang].notes.at(-1).includes('10'));
  }
  const context=vm.createContext({window:{}});
  vm.runInContext(script('presentation-memory-score.js'),context);
  const markup=context.window.PyramidMemoryScore.markup('ca',memory.puzzleScore);
  assert.match(markup,/class="mscore"/);
  assert.match(markup,/>100</);
  assert.match(markup,/>90</);
  assert.ok(markup.includes(memory.puzzleScore.copy.ca.rule));
  assert.doesNotMatch(markup,/undefined/);
});

test('every scored briefing ends with a localized manual example matching its scoring rule',()=>{
  const context=vm.createContext({window:{}});
  vm.runInContext(script('presentation-memory-score.js'),context);
  for(const order of [undefined,'8,1','3,2','6']){
    for(const game of flow(order).filter(s=>s.kind==='puzzle')){
      if(game.puzzleId===11){
        assert.equal(game.puzzleScore,undefined);
        assert.ok(!game.steps.includes('score'));
        continue;
      }
      const example=game.puzzleScore,id=game.puzzleId;
      assert.equal(example.from,id===3?10:100);
      assert.equal(example.to,id===3?20:id===1?97:[2,4].includes(id)?95:90);
      assert.equal(example.kind,id===3?'gain':'loss');
      assert.equal(example.delta,id===3?20:id===1?3:[2,4].includes(id)?5:10);
      for(const lang of ['ca','es','eng']){
        assert.equal(game.localizedSteps[lang].at(-1),'score');
        assert.equal(game.copy[lang].notes.at(-1),example.copy[lang].note);
        assert.ok(example.copy[lang].note.includes(game.copy[lang].scoringRule));
        assert.equal(game.autoAdvanceMs.at(-1),0);
        const markup=context.window.PyramidMemoryScore.markup(lang,example);
        for(const key of ['rule','penalty','stake',...(id===3?['cue']:[])])assert.ok(markup.includes(example.copy[lang][key]));
        assert.doesNotMatch(markup,/undefined/);
        if([2,4].includes(id)){
          assert.match(example.copy[lang].rule,/\b20\b/);
          assert.match(example.copy[lang].rule,/\b1\b.*\b5\b.*\b20\b/);
          assert.match(example.copy[lang].penalty,/\b10\b/);
          assert.match(example.copy[lang].note,/\b8\b.*\b0\b/);
          assert.doesNotMatch(markup,/\b0 (?:punts|puntos|points)\b/);
        }
        assert.doesNotMatch(JSON.stringify(example.copy[lang]),/\b40\b|mínim|minimum|below|down to/i);
        assert.equal(markup.includes('class="mscore-detail"'),id===5);
        if(id===5){
          assert.ok(markup.includes(example.copy[lang].detail));
          assert.equal(game.attentionCopy[lang].paragraphs.length,1);
        }
        if(id===3)assert.ok(markup.indexOf(example.copy[lang].cue)<markup.indexOf(example.copy[lang].penalty));
      }
    }
  }
});

test('score examples play once, restart cleanly and settle without motion when requested',()=>{
  let reduced=false,nextId=0;
  const timers=new Map();
  const clips=[],heard=[];
  class Audio {
    constructor(src){this.src=src;this.paused=true;clips.push(this);}
    play(){this.paused=false;heard.push([this.src,root.dataset.state]);return Promise.resolve();}
    pause(){this.paused=true;}
  }
  const context=vm.createContext({window:{},Audio,matchMedia:()=>({matches:reduced}),
    setTimeout:(fn,ms)=>{timers.set(++nextId,{fn,ms});return nextId;},clearTimeout:id=>timers.delete(id)});
  vm.runInContext(script('presentation-memory-score.js'),context);
  const score=context.window.PyramidMemoryScore,root={dataset:{kind:'loss'}};
  function advance(){
    for(const [id,timer] of [...timers]){timers.delete(id);timer.fn();}
  }
  score.mount(root);
  assert.equal(root.dataset.state,'points');
  assert.deepEqual([...timers.values()].map(t=>t.ms),[1500,2900,4000]);
  assert.equal(clips[0].preload,'auto');
  assert.equal(heard.length,0);
  score.mount(root);
  assert.equal(timers.size,3,'re-entering cancels the previous sequence');
  advance();
  assert.equal(root.dataset.state,'settled');
  assert.deepEqual(heard,[['/static/audios/effects/punts_trencats.wav','break']]);
  assert.equal(clips[1].paused,false);
  score.stop(root);
  assert.equal(clips[1].paused,true,'leaving during the sound stops it');
  score.mount(root);score.stop(root);
  assert.equal(timers.size,0,'leaving cancels pending updates');
  reduced=true;score.mount(root);
  assert.equal(root.dataset.state,'settled');
  assert.equal(timers.size,0);
  assert.equal(clips.length,3,'reduced motion does not load the sound');
  for(const prefersReducedMotion of [false,true]){
    reduced=prefersReducedMotion;root.dataset.kind='gain';score.mount(root);
    assert.equal(root.dataset.state,'points');
    assert.deepEqual([...timers.values()].map(t=>t.ms),[3000]);
    for(const [id,timer] of [...timers]){
      timers.delete(id);timer.fn();
      assert.equal(root.dataset.state,'settled');
    }
    score.mount(root);score.stop(root);
    assert.equal(timers.size,0,'leaving cancels the golden reveal');
  }
  assert.equal(heard.length,1,'QUIZ does not play the break sound');
  assert.equal(clips.length,3);
});

test('scoring film keeps the time and error examples separate and adds QUIZ points',()=>{
  const context=vm.createContext({window:{},URL,document:{currentScript:{src:'http://localhost/static/js/presentation-scoring-guide.js'}}});
  vm.runInContext(script('presentation-scoring-guide.js'),context);
  const {state,durations}=context.window.PyramidScoringGuide;
  assert.equal(state(1,durations[0]).value,100);
  assert.equal(state(2,2).value,95);
  assert.equal(state(2,4).value,90);
  assert.equal(state(2,6).value,90,'time example never restores lost points');
  assert.equal(state(3,0).value,100,'the GM opens a separate error example');
  assert.equal(state(3,3).value,90);
  assert.equal(state(3,durations[2],true).value,90);
  assert.deepEqual([0,2,4,7].map(t=>state(4,t).value),[0,10,20,40]);
  assert.equal(state(4,7).gain,20);
  assert.equal(state(5,durations[4]).value,null,'the team deposit does not invent a total');
});
