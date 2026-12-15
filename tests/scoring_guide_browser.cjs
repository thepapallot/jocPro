// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=process.env.SCORING_GUIDE_EVIDENCE||path.resolve(__dirname,'../output/puntuacion-independiente');fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/pyramid-opening-es-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],checks=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<240;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
(async()=>{try{
 for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
 const send=(action,value)=>ev(`document.getElementById('game-shell-frame').contentWindow.postMessage({type:'pyramid-presentation-command',action:${JSON.stringify(action)},value:${JSON.stringify(value)}},location.origin)`);
 async function open(route,language){
  const url=new URL(route,base);url.searchParams.set('lang',language);url.searchParams.set('session_id','1');
  await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent(url.pathname+url.search)});
  await until(`!!document.getElementById('game-shell-frame')?.contentWindow.${route.startsWith('/puzzle/')?'PyramidLevelVictory':'PyramidFlow'}`);
  await inside('w.document.fonts.ready');await delay(200);
 }
 async function screen(){return inside(`w.document.querySelector('#p-stage').dataset.step`);}

 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 for(const language of ['es','ca','eng'])for(const [width,height]of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await open('/videoTutorial?section=scoring',language);
  assert.equal(await inside('w.PYRAMID_PAGE.sceneId'),'scoring-guide');
  assert.equal(await inside('w.document.querySelector("#p-stage").dataset.kind'),'scoring');
  assert.equal(await screen(),'scoring-guide-1');
  const first=await inside('w.PYRAMID_PAGE.order[0]||w.PYRAMID_PAGE.finalId');
  await inside("w.auditScoringRoot=w.document.querySelector('.sg-cinema')");
  await send('start');await delay(100);assert.equal(await screen(),'scoring-guide-1');
  for(let n=1;n<=5;n++){
   if(n>1){await send('next');await delay(150);}
   assert.equal(await screen(),'scoring-guide-'+n);
   assert.equal(await inside("w.auditScoringRoot===w.document.querySelector('.sg-cinema')"),true,'continuous installation');
   assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),['100','90','90','40',''][n-1]);
   assert.equal(await inside("w.document.querySelector('.sg-cinema footer, .sg-caption') !== null"),false,'no caption at the bottom of the scoring guide');
   const fit=await inside(`(()=>{const d=w.document,root=d.querySelector('#p-stage'),b=root.getBoundingClientRect(),scale=b.width/1920;return [...d.querySelectorAll('.sg-heading h1,.sg-kicker,.sg-example,.sg-unit,.sg-context strong,.sg-context-value,.sg-history,.sg-source-label,.sg-instrument')].filter(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,fit:r.top>=b.top+65*scale&&r.bottom<=b.bottom-65*scale&&r.left>=b.left+65*scale&&r.right<=b.right-65*scale}})})()`);
   assert.ok(fit.every(x=>x.fit),JSON.stringify(fit));
   assert.deepEqual(await inside('w.auditRequests'),[]);
   assert.equal(await inside("[...w.document.querySelectorAll('.sg-particles img')].some(e=>Number(w.getComputedStyle(e).opacity)>0)"),false,'reduced motion is static');
   checks.push({language,width,shot:n,fit});if(language==='es')await shot('momento-'+n+'-'+width);
  }
  await send('previous');await delay(100);assert.equal(await screen(),'scoring-guide-4');
  await send('restart');await delay(100);assert.equal(await screen(),'scoring-guide-1');
  await send('step',4);await delay(100);await send('next');
  await until(`document.getElementById('game-shell-frame')?.contentWindow.location.pathname==='/presentacio/${first}'&&document.getElementById('game-shell-frame').contentDocument.querySelector('#p-stage')?.dataset.step==='title'`);
  assert.equal(await inside(`w.PyramidFlow.find(c=>c.puzzleId===${first}).steps.some(s=>s.startsWith('scoring-guide'))`),false);
  assert.equal(await inside('w.document.documentElement.lang'),language==='eng'?'en':language);
  assert.deepEqual(await inside('w.auditRequests'),[]);
  await open('/videoPuzzles/'+first,language);
  assert.equal(await inside('w.PYRAMID_PAGE.nextUrl'),'/videoTutorial?section=scoring');
 }
 // Real playback: finite streams, separate loss examples, pause and replay.
 await cmd('Emulation.setEmulatedMedia',{features:[]});
 await cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await open('/videoTutorial?section=scoring','es');
 const elapsed=()=>inside("Number(w.document.querySelector('.sg-cinema').dataset.elapsed)");
 const at=async seconds=>{for(let i=0;i<250;i++){if(await elapsed()>=seconds)return;await delay(60);}throw Error('Film did not reach '+seconds);};
 await at(.8);await shot('monedas-entrada');
 await send('pause');await delay(150);const paused=await elapsed();await delay(400);assert.equal(await elapsed(),paused);
 await send('pause');await at(1.4);assert.ok(await elapsed()>paused);
 await send('step',1);await at(2.1);assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),'95');await shot('tiempo-monedas');
 await at(6);assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),'90');
 await send('step',2);await delay(100);assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),'100');
 await at(2.3);assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),'90');await shot('error-monedas');
 await send('step',3);await at(2.2);assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),'10');
 await at(6.8);assert.equal(await inside("w.document.querySelector('.sg-value').textContent"),'40');await shot('quiz-dorado');
 await send('step',4);await at(2.9);await shot('equipo-monedas');await at(7.2);
 assert.equal(await screen(),'scoring-guide-5','the GM owns the next step');
 assert.equal(await inside("[...w.document.querySelectorAll('.sg-particles img')].some(e=>Number(w.getComputedStyle(e).opacity)>0)"),false,'coins leave the screen');
 await send('restart');await delay(100);assert.equal(await screen(),'scoring-guide-1');assert.ok(await elapsed()<1);
 assert.deepEqual(await inside('w.auditRequests'),[]);
 // Verify the live practice celebration's advance, using the existing simulated game state.
 await open('/puzzle/11','es');
 await inside('w.auditPush({puzzle_id:11,puzzle_solved:true})');
 await until(`!!document.getElementById('game-shell-frame')?.contentDocument.querySelector('.v-stage')`);
 await delay(500);
 await ev(`(()=>{const a=window.PyramidVictoryEffect;if(a){a.currentTime=a.duration||8.5;Object.defineProperty(a,'ended',{configurable:true,get:()=>true});a.dispatchEvent(new Event('ended'));}})()`);
 await delay(200);await send('next');
 await until(`document.getElementById('game-shell-frame')?.contentWindow.location.search.includes('section=scoring')&&document.getElementById('game-shell-frame').contentDocument.querySelector('#p-stage')?.dataset.step==='scoring-guide-1'`);
 assert.equal(await screen(),'scoring-guide-1');
 assert.deepEqual(errors,[]);
 fs.writeFileSync(out+'/verification.json',JSON.stringify({checks,errors,failed},null,2));
 console.log('Verified standalone scoring: 30 layouts, cinematic playback, pause/replay, languages, practice advance and no game starts.');
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
