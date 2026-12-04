// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/victoria-electrica');fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/pyramid-opening-es-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],checks=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<240;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
async function load(id,language='es'){
 await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent('/puzzle/'+id+'?session_id=1&lang='+language)});
 await until(`!!document.getElementById('game-shell-frame')?.contentWindow.PyramidLevelVictory`);
 await inside('w.document.fonts.ready');await delay(400);
}
async function draw(options,t){
 await inside('w.PyramidVictory.prepare()');
 await inside(`(()=>{w.document.querySelector('.v-stage')?.remove();const d=w.document.createElement('div');d.innerHTML=w.PyramidVictory.markup();const stage=d.firstElementChild;w.document.getElementById('game-stage').append(stage);w.auditView=w.PyramidVictory.create(stage,${JSON.stringify(options)});w.auditView.render(${t});return true;})()`);
 await inside('Promise.all([...w.document.querySelectorAll(".v-stage img")].map(i=>i.decode()))');
}
async function layout(label){
 await inside('Promise.all([...w.document.querySelectorAll(".v-stage img")].map(i=>i.decode()))');
 assert.equal(await inside('w.document.querySelectorAll(".v-hero circle").length'),0,label+' has no circular markers on the pyramid');
 const r=await inside(`(()=>{const s=w.document.querySelector('.v-stage'),b=s.getBoundingClientRect(),scale=b.width/1920;return {
  icons:[...s.querySelectorAll('.v-challenge')].map(e=>({id:Number(e.dataset.puzzle),state:e.dataset.state})),
  overflow:[...s.querySelectorAll('.v-challenge,.v-challenge-name,.v-title,.v-earned-points')].filter(e=>!e.hidden&&e.textContent).filter(e=>{const r=e.getBoundingClientRect();return r.left<b.left+70*scale||r.right>b.right-70*scale||r.top<b.top+80*scale||r.bottom>b.bottom-40*scale||e.scrollWidth>e.clientWidth+1;}).map(e=>e.className),
  missing:[...s.querySelectorAll('img')].filter(e=>!e.naturalWidth).map(e=>e.src),
  pendingLeaks:[...s.querySelectorAll('.v-challenge:not(.earned)')].filter(e=>![3,6].includes(Number(e.dataset.puzzle))).filter(e=>e.querySelector('.v-challenge-name').textContent || !e.querySelector('img')?.src.endsWith('/cronologia/primeras-pruebas.svg') || e.getAttribute('aria-label').includes(w.PyramidPuzzleNames.name(Number(e.dataset.puzzle),w.PyramidLanguage.current()))).map(e=>e.dataset.puzzle),
  pendingMilestones:[...s.querySelectorAll('.v-challenge:not(.earned)')].filter(e=>[3,6].includes(Number(e.dataset.puzzle))).every(e=>{
    const img=e.querySelector('img'),style=img&&w.getComputedStyle(img);
    return img?.src.endsWith(Number(e.dataset.puzzle)===3?'/cronologia/quiz.svg':'/shared/piramide/token-principal.webp') && e.querySelector('.v-challenge-name').textContent && !e.querySelector('.v-challenge-check') && style.filter==='grayscale(1)' && Number(style.opacity)<1;
  }),
  revealed:[...s.querySelectorAll('.v-challenge.earned')].every(e=>e.querySelector('.v-challenge-name').textContent && !e.querySelector('img')?.src.endsWith('/cronologia/primeras-pruebas.svg')),
  bars:s.querySelectorAll('.v-progress-marks i').length,counter:s.querySelector('.v-progress p').textContent,
  contactCount:s.querySelectorAll('.v-contact').length, floatingTerminals:s.querySelectorAll('.v-terminals').length, legacyFill:s.querySelectorAll('.v-hero .progress-fill').length, illuminatedFaces:[...s.querySelectorAll('.v-metal-light')].filter(e=>Number(e.style.opacity)===1).length, masterTexture:[...s.querySelectorAll('.v-metal-light image,.v-metal-sweep image')].every(e=>(e.dataset.master||e.getAttribute('href')).endsWith('/shared/piramide/token-principal.webp')), activeJoints:[...s.querySelectorAll('.v-charge-traces')].filter(e=>Number(e.style.opacity)===1).length,
  fittedContours:s.querySelectorAll('.v-charge-traces image').length===8 && s.querySelectorAll('.v-charge-traces path').length===0 && !!s.querySelector('feMorphology[in="SourceAlpha"]'),
  junctions:s.querySelectorAll('.v-frame-junction').length,
  singleFrame:w.getComputedStyle(s,'::after').borderImageSource.includes('frame.svg') && w.getComputedStyle(w.document.querySelector('#game-stage,#p-stage'),'::after').display==='none'};})()`);
 assert.deepEqual(r.pendingLeaks,[],label+' must not reveal pending challenges');assert.equal(r.pendingMilestones,true,label+' must show dimmed QUIZ/final icons without completion marks');assert.equal(r.revealed,true);assert.deepEqual(r.overflow,[],label+JSON.stringify(r));assert.deepEqual(r.missing,[]);assert.equal(r.bars,0);assert.doesNotMatch(r.counter,/\d+\s*\/\s*\d+/);assert.equal(r.contactCount,10);assert.equal(r.floatingTerminals,0);assert.equal(r.legacyFill,0);assert.equal(r.masterTexture,true);assert.equal(r.illuminatedFaces,r.activeJoints);assert.equal(r.fittedContours,true);assert.equal(r.junctions,2);assert.equal(r.singleFrame,true,label+' shares one industrial frame');checks.push({label,...r});return r;
}
(async()=>{try{
 for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');

 const order=[8,5,1,3,2,12,4,6],before=[8,1,2],after=[8,1,2,4];
 for(const language of ['es','ca','eng'])for(const [width,height]of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(4,language);
  const saved=await ev('JSON.stringify(PyramidRun.snapshot())');
  const options={order,previousIds:before,completedIds:after,puzzleId:4,language,earnedPoints:95};
  await draw(options,1.9);await layout(`charge-${language}-${width}`);
  assert.ok(await inside(`[...w.document.querySelectorAll('.v-charge-traces')].some(e=>Number(e.style.opacity)>0)`));
  const circuitState="[...w.document.querySelectorAll('.v-charge-traces,.v-frame-pulse,.v-hero .brick,.v-metal-light,.v-metal-sweep,.v-sweep-position')].map(e=>e.getAttribute('style')).join('|')";
  const charge=await inside(circuitState);
  await inside('w.auditView.render(2.6)');assert.notEqual(await inside(circuitState),charge);
  await inside('w.auditView.render(1.9)');assert.equal(await inside(circuitState),charge,'joints and mechanical seating follow the clock exactly');
  if(language==='es'){await shot('carga-'+width);await inside('w.auditView.render(3.2)');await shot('activacion-'+width);await inside('w.auditView.render(.8)');await shot('contactos-'+width);await inside('w.auditView.render(1.1)');await shot('encaje-'+width);}
  await inside('w.auditView.render(4.6)');let r=await layout(`completed-${language}-${width}`);
  assert.deepEqual(r.icons.filter(e=>e.state==='completed').map(e=>e.id),[8,1,2,4],'gaps remain unearned');
  assert.equal(await inside('w.document.querySelectorAll(".v-challenge.just-earned").length'),1);
  await inside('w.auditView.render(8.4)');await layout(`reward-${language}-${width}`);if(language==='es')await shot('puntos-'+width);
  assert.equal(await inside('w.document.querySelectorAll(".brick.is-complete").length'),4);
  assert.equal((await layout('stable-joints-'+language+'-'+width)).activeJoints,4);
  assert.ok(await inside(`[...w.document.querySelectorAll('.v-hero .brick')].every(e=>e.style.transform==='translate(0px, 0px)')`));
  await inside('w.auditView.render(0)');await layout(`rewind-${language}-${width}`);assert.deepEqual(await inside('[...w.document.querySelectorAll(".v-challenge.earned")].map(e=>Number(e.dataset.puzzle))'),[8,1,2]);
  await draw({...options,reduced:true},8.4);await layout(`reduced-${language}-${width}`);
  assert.ok(await inside('[...w.document.querySelectorAll(".v-frame-pulse,.v-metal-sweep")].every(e=>e.style.opacity==="0")'));
  assert.equal((await layout('reduced-joints-'+language+'-'+width)).activeJoints,4);
  assert.equal(await ev('JSON.stringify(PyramidRun.snapshot())'),saved,'visuals never award progress');
 }
 // Inspect every real module, including the split base and the narrow summit.
 for(const [width,height]of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(4);
  for(let n=0;n<order.length;n++){
   await draw({order,previousIds:order.slice(0,n),completedIds:order.slice(0,n+1),puzzleId:order[n],language:'es'},8.4);
   const r=await layout('contour-'+(n+1)+'-'+width);assert.equal(r.activeJoints,n+1);
   if(width===1280)await shot('contorno-'+(n+1));
  }
 }
 // Shortened/reordered routes, practice, no result and a zero-point result.
 for(const options of [
  {order:[4,8,6],previousIds:[8],completedIds:[8,4],puzzleId:4,earnedPoints:0},
  {order:[8,5,1,3,2,12,4,6],previousIds:[],completedIds:[],practice:true,puzzleId:11},
  {order:[4,6],previousIds:[4],completedIds:[4],puzzleId:4},
  {order:[8,5,1,3,2,12,4,6],previousIds:[8,5,1,3,2,12,4],completedIds:[8,5,1,3,2,12,4,6],puzzleId:6},
  {order:[8,5,1,3,2,12,4,6],previousIds:[],completedIds:[8,5,1,3,2,12,4,6],puzzleId:6}
 ]){await draw({...options,language:'es'},8.4);const r=await layout('route-'+options.order.join('-'));assert.deepEqual(r.icons.map(e=>e.id),options.order);}
 // The real completion handler supplies identities, keeps the audio clock and
 // preserves results when the GM repeats or changes language.
 await load(1);await ev(`PyramidRun.reset(document.getElementById('game-shell-frame').contentWindow);window.reviewStates=[];addEventListener('message',e=>{if(e.data?.type==='pyramid-presentation-state')reviewStates.push(e.data)});`);
 await inside('w.auditPush({puzzle_id:1,puzzle_solved:true,total_points:97})');
 await until('document.getElementById("game-shell-frame").contentDocument.querySelector(".v-stage")');
 await until('PyramidVictoryEffect.currentTime>0');
 await ev('PyramidVictoryEffect.pause();PyramidVictoryEffect.currentTime=2/8.4*PyramidVictoryEffect.duration');await delay(100);
 assert.equal(await inside('w.document.querySelector(".v-stage").dataset.phase'),'build');
 assert.equal(await ev('reviewStates.at(-1).canNext'),false);
 const saved=await ev('JSON.stringify(PyramidRun.snapshot().completedIds)');assert.equal(saved,'[1]');
 await ev('PyramidVictoryEffect.currentTime=PyramidVictoryEffect.duration');await delay(100);
 assert.deepEqual(await inside('[...w.document.querySelectorAll(".v-challenge.earned")].map(e=>Number(e.dataset.puzzle))'),[1]);
 await inside('w.auditPush({puzzle_id:1,puzzle_solved:true,total_points:97})');assert.equal(await inside('w.document.querySelectorAll(".v-stage").length'),1);
 await ev(`document.getElementById('game-shell-frame').contentWindow.postMessage({type:'pyramid-presentation-command',action:'restart'},location.origin)`);await delay(100);
 assert.equal(await ev('JSON.stringify(PyramidRun.snapshot().completedIds)'),saved);
 await ev('PyramidVictoryEffect.pause();PyramidVictoryEffect.currentTime=6.4/8.4*PyramidVictoryEffect.duration');await delay(100);
 await ev(`document.getElementById('game-shell-frame').contentWindow.postMessage({type:'pyramid-presentation-command',action:'language',value:'ca'},location.origin)`);await delay(100);
 assert.equal(await ev('JSON.stringify(PyramidRun.snapshot().completedIds)'),saved);
 assert.deepEqual(await inside('[...w.document.querySelectorAll(".v-challenge.earned")].map(e=>Number(e.dataset.puzzle))'),[1]);
 // A GM progress page reads the saved identities without inventing skipped wins.
 await ev(`document.getElementById('game-shell-frame').src='/puzzleSuperat/1?session_id=1&lang=es'`);
 await until('document.getElementById("game-shell-frame").contentDocument.querySelector(".v-stage")?.dataset.phase==="hold"');
 await inside('Promise.all([...w.document.querySelectorAll(".v-stage img")].map(i=>i.decode()))');await delay(800);
 assert.equal(await ev('JSON.stringify(PyramidRun.snapshot().completedIds)'),saved);
 assert.deepEqual(await inside('[...w.document.querySelectorAll(".v-challenge.earned")].map(e=>Number(e.dataset.puzzle))'),[1]);
 await layout('gm-static-progress');
 assert.deepEqual(errors,[]);assert.deepEqual(failed.filter(x=>!x.endsWith('/favicon.ico')),[]);
 fs.writeFileSync(out+'/verification.json',JSON.stringify({checks,errors,failed},null,2));console.log('Verified '+checks.length+' visual cases and real completion/replay/clock. '+out);
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
