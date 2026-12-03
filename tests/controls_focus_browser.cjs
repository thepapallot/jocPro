// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/controles-reparto');fs.mkdirSync(out,{recursive:true});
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

 for(const reduced of [true,false]){
 await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduced?'reduce':'no-preference'}]});
 for(const language of ['es','ca','eng'])for(const [width,height]of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await open('/presentacio/11',language);
  await send('step',1);await delay(850);
  await inside("(()=>{w.controlsRoot=w.document.querySelector('.b-equipment-focus');w.tokenNode=w.controlsRoot.querySelector('.b-elements-token');})()");
  for(let n=1;n<=4;n++){
   if(n>1){await send('next');await delay(850);}
   assert.equal(await screen(),'elements-'+n);
   assert.equal(await inside("w.controlsRoot===w.document.querySelector('.b-equipment-focus')"),true);
   assert.equal(await inside("w.tokenNode===w.document.querySelector('.b-elements-token')"),true);
   assert.equal(await inside("w.controlsRoot.querySelector('.is-current').dataset.card"),String(Math.min(n,3)));
   const fit=await inside(`(()=>{const root=w.document.querySelector('#p-stage'),b=root.getBoundingClientRect(),scale=b.width/1920;return [...w.controlsRoot.querySelectorAll('h1,h2,.b-equipment-number,.is-current .b-equipment-art,.b-equipment-copy p,.b-elements-parts,.b-equipment-action,.b-equipment-handout p,.ed-callout text,.ed-base-detail text,.ed-scan-label')].filter(e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true})&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0).map(e=>{const r=e.getBoundingClientRect();return {text:e.textContent,rect:{x:r.x,y:r.y,w:r.width,h:r.height},fit:r.top>=b.top+65*scale&&r.bottom<=b.bottom-65*scale&&r.left>=b.left+65*scale&&r.right<=b.right-65*scale}})})()`);
   if(!fit.every(x=>x.fit))await shot("layout-failure");
   assert.ok(fit.every(x=>x.fit),JSON.stringify({language,width,n,fit}));
   if(n===1){const ratio=await inside("(()=>{const r=w.controlsRoot.querySelector('.ed-monitor').getBoundingClientRect();return r.width/r.height;})()");assert.ok(Math.abs(ratio-16/9)<.005,'the monitor is 16:9');}
   if(n===2)assert.equal(await inside("w.controlsRoot.querySelectorAll('.ed-callout').length"),4);
   if(n===3&&!reduced&&language==='es'&&width===1920){
    await send('pause');await delay(100);
    await inside("(()=>{for(const a of w.tokenNode.querySelector('.ed-scan').getAnimations({subtree:true}))a.currentTime=2800;})()");
    await delay(50);await shot('token-base');
    const frozen=await inside("w.getComputedStyle(w.tokenNode.querySelector('.ed-token-actor')).transform");await delay(200);
    assert.equal(await inside("w.getComputedStyle(w.tokenNode.querySelector('.ed-token-actor')).transform"),frozen);
    await inside("(()=>{for(const a of w.tokenNode.querySelector('.ed-scan').getAnimations({subtree:true}))a.currentTime=9400;})()");
    await delay(50);await shot('token-apoyado');await send('pause');
   }
   if(n===4){
    assert.equal(await inside("w.tokenNode.querySelector('.b-equipment-copy')"),null);
    assert.equal(await inside("w.getComputedStyle(w.tokenNode.querySelector('.b-equipment-action')).display"),'none');
    assert.equal(await inside("w.getComputedStyle(w.tokenNode.querySelector('.b-equipment-scan')).display"),'none');
   }
   assert.deepEqual(await inside('w.auditRequests'),[]);
   assert.deepEqual(await inside("[...w.controlsRoot.querySelectorAll('img')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)"),[]);
   checks.push({language,width,n,reduced,fit});
   if(language==='es'&&reduced)await shot('controles-'+n+'-'+width);
  }
  await delay(700);assert.equal(await screen(),'elements-4','distribution waits for the GM');
  if(!reduced){assert.equal(await inside("w.getComputedStyle(w.tokenNode.querySelector('.b-equipment-art > img')).animationName"),'equipment-float');await send('pause');await delay(100);assert.equal(await inside("w.getComputedStyle(w.tokenNode.querySelector('.b-equipment-art > img')).animationPlayState"),'paused');await send('pause');}
  await send('previous');await delay(850);assert.equal(await screen(),'elements-3');
  assert.equal(await inside("w.getComputedStyle(w.tokenNode.querySelector('.b-equipment-scan')).display"),'block');
  await send('next');await delay(100);await send('next');await delay(100);assert.equal(await screen(),'title');
  assert.deepEqual(await inside('w.auditRequests'),[]);
 }
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(out+'/verification.json',JSON.stringify({checks,errors,failed},null,2));
 console.log('Verified controls: 48 layouts, persistent token card, manual distribution, pause, return, three languages, reduced motion and no game starts.');
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
