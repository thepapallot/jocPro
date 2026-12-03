// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=process.env.OPENING_POINTS_OUTPUT||path.resolve(__dirname,'../output/apertura-monedas');fs.mkdirSync(out,{recursive:true});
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

 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
 const styles=()=>inside(`[...w.document.querySelectorAll('.e-point-coin')].map(e=>[e.style.opacity,e.style.transform])`);
 for(const language of ['es','ca','eng'])for(const [width,height] of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(language);
  const before=await ev('PyramidRun.snapshot()');
  for(const [screen,node] of [['points','pre'],['finale','post']]){
   await at(screen,900);await delay(400);await audit(`${node}-${language}-${width}`);
   const burst=await inside(`(()=>{const root=w.document.querySelector('.e-timeline'),node=root.querySelector('[data-node="${node}"]'),b=w.document.getElementById('p-stage').getBoundingClientRect();return {
    current:root.dataset.current,icon:node.querySelector('img').getAttribute('src'),
    visible:[...node.querySelectorAll('.e-point-coin')].filter(e=>Number(e.style.opacity)>0).length,
    otherVisible:[...root.querySelectorAll('li:not(.is-current) .e-point-coin')].some(e=>Number(e.style.opacity)>0),
    clipped:[...node.querySelectorAll('.e-point-coin')].filter(e=>Number(e.style.opacity)>0).some(e=>{const r=e.getBoundingClientRect();return r.left<b.left||r.right>b.right||r.top<b.top+80*(b.width/1920)||r.bottom>b.bottom;})};})()`);
   assert.equal(burst.current,node);assert.ok(burst.icon.endsWith('/narrativa-electricidad/cronologia/'+(node==='pre'?'primeras-pruebas':'nuevos-retos')+'.svg'));assert.equal(burst.visible,6);assert.equal(burst.otherVisible,false);assert.equal(burst.clipped,false);
   if(language==='es')await shot(`reparto-${node}-${width}`);
   const frozen=await styles();await delay(120);assert.deepEqual(await styles(),frozen,'paused coins follow the narration clock');
   await inside(`w.PyramidOpening.updateSubtitle(${config},${config}.steps.indexOf('${screen}'),'${language}',1500)`);assert.notDeepEqual(await styles(),frozen);
   await inside(`w.PyramidOpening.updateSubtitle(${config},${config}.steps.indexOf('${screen}'),'${language}',2500)`);assert.ok((await styles()).every(v=>v[0]==='0'),'all emitted coins leave');
   await inside(`w.PyramidOpening.updateSubtitle(${config},${config}.steps.indexOf('${screen}'),'${language}',900)`);assert.deepEqual(await styles(),frozen,'seeking back recreates exactly the same fan');
   await at('points',11000);assert.ok((await styles()).every(v=>v[0]==='0'),'no coins on QUIZ');
  }
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await at('points',900);assert.equal(await inside('w.getComputedStyle(w.document.querySelector(".e-timeline-points")).display'),'none');
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  assert.deepEqual(await ev('PyramidRun.snapshot()'),before,'visual coins do not alter session achievements');assert.deepEqual(await inside('w.auditRequests'),[]);
 }
 await load('es','11,8,1,6');await at('points',900);
 assert.equal(await inside('w.document.querySelector(".e-timeline [data-node=post]")'),null);
 await at('finale',900);assert.ok((await styles()).every(v=>v[0]==='0'),'no post-QUIZ fan when the route has no QUIZ');
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(out+'/report.json',JSON.stringify({checks,errors,failed},null,2));
 console.log(JSON.stringify({checked:checks.length,errors,failed,out}));
}finally{ws?.close();chrome.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
