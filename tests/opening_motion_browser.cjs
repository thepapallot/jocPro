// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/apertura-dinamica');fs.mkdirSync(out,{recursive:true});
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


 const scenes=['need','prototype','terminals','mission','cooperation','cooperation-share','cooperation-alert'];
 const update=(screen,ms,lang)=>inside(`w.PyramidOpening.updateSubtitle(${config},${config}.steps.indexOf('${screen}'),'${lang}',${ms})`);
 const pose=()=>inside(`[...w.document.querySelector('.p-screen:not(.j-leaving) .e-cinema').querySelectorAll('img,.e-copy,.e-material-shot,.e-system-heading,.e-system-heading span')].map(e=>[e.className,e.getAttribute('style'),e.getAttribute('aria-hidden')])`);
 const terminals=()=>inside(`[...w.document.querySelectorAll('.e-system-terminal')].map(e=>[e.style.transform,e.style.opacity])`);
 for(const language of ['es','ca','eng'])for(const [width,height] of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(language);
  const before=await ev('PyramidRun.snapshot()');
  for(const motion of ['no-preference','reduce']){
   await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:motion}]});
   for(const screen of scenes){
    const duration=await inside(`${config}.autoAdvanceMs[${config}.steps.indexOf('${screen}')]`);
    await at(screen,0);await delay(800);await audit(`${language}-${width}-${motion}-${screen}-start`);
    const start=await pose();
    await update(screen,Math.min(3000,duration-1),language);const middle=await pose();
    await delay(100);assert.deepEqual(await pose(),middle,'paused camera remains at exactly the selected time');
    await audit(`${language}-${width}-${motion}-${screen}-middle`);
    if(motion==='reduce')assert.deepEqual(start,middle,'reduced motion presents a stable composition');
    else assert.notDeepEqual(start,middle,'the visual scene evolves with the narration');
    await update(screen,duration-1,language);await audit(`${language}-${width}-${motion}-${screen}-end`);
    if(language==='es')await shot(`${screen}-${motion}-${width}`);
    await update(screen,Math.min(3000,duration-1),language);assert.deepEqual(await pose(),middle,'seeking restores the same pose');
    const invalid=await inside(`[...w.document.images].filter(i=>/bombilla-encendida|terminal_box_sky_blue|terminal_box_red_light/.test(i.src)).map(i=>i.src)`);
    assert.deepEqual(invalid,[],'the opening never simulates lighting or a completed challenge');
   }
  }
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await at('terminals',10700);const assembled=await terminals();
  await inside('w.retainedSystem=w.document.querySelector(".e-opening-system")');
  await at('mission',0);assert.equal(await inside('w.retainedSystem===w.document.querySelector(".e-opening-system")'),true);
  assert.deepEqual(await terminals(),assembled,'mission begins from the exact previous terminal positions');
  await update('mission',8000,language);
  assert.equal(await inside('w.document.querySelector(".e-system-token").style.opacity'),'1');
  await at('terminals',0);assert.equal(await inside('w.retainedSystem===w.document.querySelector(".e-opening-system")'),true);
  assert.equal((await terminals()).filter(v=>Number(v[1])>0).length,1,'returning restores a single large terminal');
  await at('cooperation',8290);
  await inside('w.retainedMaterials=w.document.querySelector(".e-opening-materials")');
  const outgoing=await inside('w.document.querySelector(".e-material-shot img").style.transform');
  await at('cooperation-share',0);
  assert.equal(await inside('w.retainedMaterials===w.document.querySelector(".e-opening-materials")'),true);
  assert.equal(await inside('w.document.querySelector(".e-material-shot img").style.transform'),outgoing,'camera continues through the cut');
  await at('cooperation-alert',500);
  assert.equal(await inside('w.retainedMaterials===w.document.querySelector(".e-opening-materials")'),true);
  const blend=await inside(`[...w.document.querySelectorAll('.e-material-shot')].map(e=>[e.style.visibility,e.style.opacity])`);
  assert.equal(blend.filter(v=>v[0]==='visible').length,2,'two material shots overlap only during the transition');
  await update('cooperation-alert',1200,language);
  assert.equal(await inside(`[...w.document.querySelectorAll('.e-material-shot')].filter(e=>e.style.visibility==='visible').length`),1);
  // Exercise the real media clock (Spanish) and provisional clock (CA/EN),
  // rather than only calling the renderer with synthetic timestamps.
  await select('prototype');await gm('pause');await delay(1200);await gm('pause');
  const paused=await pose();await delay(180);assert.deepEqual(await pose(),paused);
  await gm('pause');await delay(300);await gm('pause');assert.notDeepEqual(await pose(),paused);
  assert.deepEqual(await ev('PyramidRun.snapshot()'),before,'camera changes do not write session progress');
  assert.deepEqual(await inside('w.auditRequests'),[]);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(out+'/report.json',JSON.stringify({checks,errors,failed,controls:['media and provisional clocks','pause/resume','seek/replay','continuous scene identity','stable reduced motion','no writes or false lighting']},null,2));
 console.log(JSON.stringify({checked:checks.length,errors,failed,out}));
}finally{ws?.close();chrome.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
