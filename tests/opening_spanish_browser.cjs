// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/intro-es-audio');fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/pyramid-opening-es-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],checks=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<240;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
const state=()=>inside('w.document.getElementById("p-stage").dataset.step');
const config='w.PyramidFlow.find(c=>c.kind==="opening")';
const voice='w.auditAudios.find(a=>a.src.endsWith("/intro-es.mp3"))';
async function gm(action,value){await ev(`document.getElementById('game-shell-frame').contentWindow.postMessage({type:'pyramid-presentation-command',sessionId:1,action:${JSON.stringify(action)},value:${JSON.stringify(value)}},location.origin)`);await delay(60);}
async function load(language='es',order){
 let route='/videoIntro?lang='+language+'&session_id=1';if(order)route+='&order='+order;
 const override=order?await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{let page;Object.defineProperty(window,'PYRAMID_PAGE',{configurable:true,get:()=>page,set:value=>{page={...value,order:${JSON.stringify(order.split(',').map(Number))}}}});})();`}):null;
 await cmd('Page.navigate',{url:base+'/?lang='+language+'&session_id=1&shell_target='+encodeURIComponent(route)});
 await until(`document.getElementById('game-shell-frame')?.contentWindow.document.querySelector('.e-cinema')`);
 await inside('w.document.fonts.ready');
 await ev(`window.reviewStates=[];window.addEventListener('message',e=>{if(e.data?.type==='pyramid-presentation-state')reviewStates.push(e.data)});`);
 if(language==='es')await until(`document.getElementById('game-shell-frame').contentWindow.auditAudios.find(a=>a.src.endsWith('/intro-es.mp3'))?.readyState>=2`);
 if(override)await cmd('Page.removeScriptToEvaluateOnNewDocument',{identifier:override.identifier});
}
async function select(screen){const index=await inside(`${config}.steps.indexOf(${JSON.stringify(screen)})`);assert.ok(index>=0);await gm('step',index);if(await inside('w.document.getElementById("p-stage").dataset.autoPaused')!=='true')await gm('pause');await inside('Promise.all([...w.document.images].map(i=>i.decode()))');}
async function at(screen,ms){await select(screen);await inside(`w.PyramidOpening.updateSubtitle(${config},${config}.steps.indexOf(${JSON.stringify(screen)}),w.document.documentElement.lang,${ms})`);}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
async function audit(label){
 const result=await inside(`(()=>{const d=w.document,s=d.querySelector('.p-screen:not(.j-leaving)'),b=d.getElementById('p-stage').getBoundingClientRect();return {missing:[...d.images].filter(i=>!i.naturalWidth).map(i=>i.src),overflow:[...s.querySelectorAll('h1,h2,p')].filter(e=>{const r=e.getBoundingClientRect();return r.left<b.left-1||r.top<b.top-1||r.right>b.right+1||r.bottom>b.bottom+1||e.scrollWidth>e.clientWidth+2}).map(e=>e.textContent),current:s.querySelector('.e-timeline')?.dataset.current};})()`);
 checks.push({label,...result});if(result.missing.length||result.overflow.length){await shot('FAIL-'+label);throw Error(JSON.stringify(checks.at(-1)));}
}
(async()=>{try{
 for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 for(const language of ['es','ca','eng'])for(const [width,height] of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(language);
  const steps=await inside(`${config}.steps`);assert.equal(steps.length,13);assert.ok(steps.every(s=>!['tokens','tools','hold'].includes(s)));
  for(const screen of steps.filter(s=>s!=='team-name-shown')){await at(screen,0);await audit(`${screen}-${language}-${width}`);if(language==='es'&&width===1920)await shot('pantalla-'+screen);}
  let retained;
  for(const [screen,ms,expected] of [['journey',0,'practice'],['points',0,'pre'],['points',11000,'quiz'],['points',0,'pre'],['finale',0,'post'],['finale',4000,'final'],['call',0,'result']]){
   await at(screen,ms);assert.equal(await inside('w.document.querySelector(".e-timeline").dataset.current'),expected);await audit(`timeline-${expected}-${language}-${width}`);
   const highlight=await inside(`(()=>{const root=w.document.querySelector('.e-timeline'),node=root.querySelector('.is-current'),img=node.querySelector('img');return {opacity:Number(w.getComputedStyle(img).opacity),others:[...root.querySelectorAll('li[data-node]:not(.is-current) img')].map(i=>Number(w.getComputedStyle(i).opacity)),border:parseFloat(w.getComputedStyle(node,'::before').borderTopWidth),electric:w.getComputedStyle(root.querySelector('.e-timeline-electric')).display};})()`);
   assert.equal(highlight.opacity,1);assert.ok(highlight.others.every(o=>o<=.4));assert.ok(highlight.border>=2);
   assert.equal(highlight.electric,expected==='final'?'block':'none');
   if(!retained){await inside('w.retainedTimeline=w.document.querySelector(".e-timeline")');retained=true;}
   assert.equal(await inside('w.retainedTimeline===w.document.querySelector(".e-timeline")'),true,'one timeline persists across narrative beats');
   if(language==='es')await shot(`cronologia-${expected}-${width}`);
  }
  await select('team-name');await gm('team-name-saved','EQUIPO DE EJEMPLO');assert.equal(await state(),'team-name-shown');await audit(`name-${language}-${width}`);
 }
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 for(const [width,height] of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load();
  for(const [screen,ms,stage] of [['journey',0,'practice'],['points',0,'pre'],['points',11000,'quiz'],['finale',0,'post'],['finale',4000,'final'],['call',0,'result']]){
   await at(screen,ms);await delay(400);await audit(`normal-motion-${stage}-${width}`);
  }
  await at('finale',3800);
  const firstDash=await inside('w.getComputedStyle(w.document.querySelector(".e-electric-core path")).strokeDashoffset');
  await inside(`w.PyramidOpening.updateSubtitle(${config},${config}.steps.indexOf('finale'),'es',5000)`);
  const lastDash=await inside('w.getComputedStyle(w.document.querySelector(".e-electric-core path")).strokeDashoffset');
  assert.ok(parseFloat(firstDash)>.8);assert.equal(parseFloat(lastDash),0);
  await delay(100);assert.equal(await inside('w.getComputedStyle(w.document.querySelector(".e-electric-core path")).strokeDashoffset'),lastDash,'paused discharge remains on the selected audio clock');
  await shot(`estacion-final-electrica-${width}`);
 }
 await cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});await load();
 const duration=await inside(`${voice}.duration`);assert.ok(Math.abs(duration-102.426)<.02);
 await gm('pause');const paused=await inside(`${voice}.currentTime`);await delay(250);assert.equal(await inside(`${voice}.currentTime`),paused);
 await gm('pause');await delay(200);assert.ok(await inside(`${voice}.currentTime`)>paused);
 await gm('restart');assert.ok(await inside(`${voice}.currentTime`)<1);
 await inside(`${voice}.playbackRate=16`);
 await until(`document.getElementById('game-shell-frame').contentWindow.document.getElementById('p-stage').dataset.openingHeld==='true'`);
 assert.equal(await state(),'team-name');await gm('sync');assert.equal(await ev('reviewStates.at(-1).automatic'),false);assert.equal(await ev('reviewStates.at(-1).canNext'),false);
 assert.equal(await inside('w.document.querySelector(".o-subtitle").textContent'),'');assert.ok(await inside(`${voice}.currentTime`)>102.4);
 await delay(250);assert.equal(await state(),'team-name');assert.deepEqual(await ev('PyramidRun.snapshot().completedIds'),[]);
 assert.deepEqual(await inside('w.auditRequests'),[]);
 await gm('team-name-saved','LOS PIONEROS');assert.equal(await state(),'team-name-shown');await gm('next');await until(`document.getElementById('game-shell-frame').contentWindow.location.pathname==='/videoTutorial'`);
 // Missing audio pauses with a retry; a click resumes the same narration.
 await load();await select('need');
 await inside(`(()=>{const a=${voice},native=a.play.bind(a);a.play=()=>{a.play=native;return Promise.reject(new w.DOMException('blocked','NotAllowedError'));};})()`);
 await gm('pause');await until(`document.getElementById('game-shell-frame').contentWindow.document.querySelector('.o-audio-retry')`);
 assert.equal(await inside('w.document.getElementById("p-stage").dataset.autoPaused'),'true');
 await inside('w.document.querySelector("#p-viewport").click()');await delay(100);assert.equal(await inside('w.document.getElementById("p-stage").dataset.autoPaused'),'false');await gm('pause');
 // A missing file also reports a retry, without navigating or awarding progress.
 await inside(`${voice}.dispatchEvent(new w.Event('error'))`);await until(`document.getElementById('game-shell-frame').contentWindow.document.querySelector('.o-audio-retry')`);
 await gm('pause');await gm('pause');
 // Custom route skips the spoken QUIZ while retaining absolute timestamps after it.
 await load('es','2,8');await at('points',1000);assert.equal(await inside('!!w.document.querySelector("[data-node=quiz]")'),false);
 await inside(`${voice}.currentTime=77.65`);await gm('pause');await until(`document.getElementById('game-shell-frame').contentWindow.document.getElementById('p-stage').dataset.step==='finale'`);
 assert.ok(await inside(`${voice}.currentTime`)>84.4);await gm('pause');
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(out+'/verificacion.json',JSON.stringify({checks,errors,failed,duration,controls:['real audio clock','pause/resume/restart','full audio playback','team-name wait/save/continue','blocked audio retry','audio failure retry','no-QUIZ passage skipped','persistent timeline','no game writes or awards']},null,2));
 if(fs.existsSync(out+'/failure.json'))fs.unlinkSync(out+'/failure.json');
 console.log(JSON.stringify({checked:checks.length,duration,out}));
}catch(error){console.error(error);fs.writeFileSync(out+'/failure.json',JSON.stringify({error:String(error),checks,errors,failed},null,2));process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
