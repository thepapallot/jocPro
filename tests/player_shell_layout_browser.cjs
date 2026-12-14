// Fullscreen player layout and complete team names; isolated fixture, no hardware.
// Run tests/victory_runtime_fixture.py first.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=process.env.INDUSTRIAL_EVIDENCE||path.resolve(__dirname,'../output/industrial-encuadre');
fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/piramide-system-chrome-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],reports=[],requests=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<120;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout '+expression);}
async function load(route,lang){
 const url=new URL(route,base);url.searchParams.set('session_id','1');url.searchParams.set('lang',lang);
 await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent(url.pathname+url.search)});
 await until(`document.getElementById('game-shell-frame')?.contentWindow.location.pathname===${JSON.stringify(url.pathname)}&&!!document.getElementById('game-shell-frame').contentWindow.document.querySelector('#p-stage,#game-stage')`);
 await inside('w.document.fonts.ready.then(()=>true)');await delay(100);
}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
(async()=>{try{
 for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)requests.push(m.params.response.url);});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});

 await load('/puzzle/8','es');
 await until('!!document.getElementById("game-shell-frame").contentWindow.auditStreams?.length');
 await inside('(()=>{w.puzzle8Debug.numbers();w.puzzle8Debug.tokens();w.auditPush({puzzle_id:8,available_points:100});return true})()');
 const names=['0000','Los generadores de energía',('El equipo de la energía compartida ').repeat(5).slice(0,160),'W'.repeat(160),'hdfhhh slf'];
 for(const name of names){
  await ev(`(()=>{const channel=new BroadcastChannel('pyramid-player-control-v1');channel.postMessage({type:'pyramid-presentation-command',action:'team-name-saved',sessionId:1,value:${JSON.stringify(name)}});channel.close()})()`);
  await until(`document.querySelector('.player-team-name').textContent===${JSON.stringify(name)}`);
  for(const [width,height] of [[1920,1080],[1280,720],[1920,1200]]){
   await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await delay(80);
   const r=await ev(`(()=>{
    const frame=document.getElementById('game-shell-frame'),f=frame.getBoundingClientRect(),w=frame.contentWindow,
     stage=w.document.getElementById('game-stage').getBoundingClientRect(),h=document.querySelector('.player-team').getBoundingClientRect(),
     n=document.querySelector('.player-team-name'),b=n.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(n);const t=range.getBoundingClientRect();
    return {legacyPlaque:!!document.querySelector('.player-team-plaque'),background:getComputedStyle(document.querySelector('.player-team-text')).backgroundColor,iframe:[f.x,f.y,f.width,f.height],name:n.textContent,overflow:n.scrollHeight>n.clientHeight+1||n.scrollWidth>n.clientWidth+1,
      withinRail:t.top>=h.top&&t.bottom<=h.bottom&&t.left>=h.left&&t.right<=h.right,
      topAligned:Math.abs(h.top-stage.top)<1,stageWidth:stage.width,nameHeight:b.height,font:getComputedStyle(n).fontSize};
   })()`);
   assert.equal(r.legacyPlaque,false);assert.equal(r.background,'rgba(0, 0, 0, 0)');assert.deepEqual(r.iframe,[0,0,width,height]);assert.equal(r.overflow,false,JSON.stringify(r));assert.equal(r.withinRail,true,JSON.stringify(r));assert.equal(r.topAligned,true,JSON.stringify(r));
   assert.ok(Math.abs(r.stageWidth-Math.min(width,height*16/9))<1);
   if(name.length<40)assert.ok(parseFloat(r.font)>=31*Math.min(width/1920,height/1080),'short names retain their readable size');
   reports.push({nameLength:name.length,width,height,...r});
   if(name===names[1]||name===names[3])await shot(`name-${name===names[1]?'normal':'long'}-${width}x${height}`);
  }
 }
 // Repeated reports from a running puzzle must leave fitted team text alone.
 const longName='W'.repeat(160);
 await ev(`(()=>{const channel=new BroadcastChannel('pyramid-player-control-v1');channel.postMessage({type:'pyramid-presentation-command',action:'team-name-saved',sessionId:1,value:${JSON.stringify(longName)}});channel.close()})()`);
 await until(`document.querySelector('.player-team-name').textContent===${JSON.stringify(longName)}`);
 await ev('document.fonts.ready');
 await ev(`(()=>{
   const heading=document.getElementById('game-shell-team');
   window.headingChanges=[];
   const observer=new MutationObserver(records=>headingChanges.push(...records.map(record=>record.attributeName)));
   observer.observe(heading,{attributes:true});
 })()`);
 await inside(`w.postMessage({type:'pyramid-presentation-command',action:'sync'},location.origin)`);
 await delay(100);
 assert.deepEqual(await ev('headingChanges'),[]);

 for(const [width,height] of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await load('/puzzle/6','ca');
  assert.equal(await inside('w.getComputedStyle(w.document.querySelector(".token-card")).animationName'),'none');
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  await inside('w.puzzle6Debug.start(9)');
  const cards=()=>inside(`[...w.document.querySelectorAll('.token-card')].map(card=>{
    const r=card.getBoundingClientRect(),style=w.getComputedStyle(card),matrix=new w.DOMMatrixReadOnly(style.transform);
    return {x:r.x+r.width/2,y:r.y+r.height/2,angle:Math.atan2(matrix.b,matrix.a),
      number:w.getComputedStyle(card.querySelector('.token-face')).transform,pointer:style.pointerEvents};
  })`);
  const before=await cards();
  for(const {x,y} of before)await cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
  await delay(350);
  const after=await cards();
  assert.equal(after.length,10);
  for(const [i,card] of after.entries()){
   assert.ok(Math.hypot(card.x-before[i].x,card.y-before[i].y)>5,'orbit continues with the pointer over the board');
   assert.ok(Math.abs(card.angle)<.001,'card and token number stay upright');
   assert.equal(card.number,'none');
   assert.equal(card.pointer,'none');
  }
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests.filter(s=>!s.endsWith('/favicon.ico')),[]);
 fs.writeFileSync(out+'/shell-report.json',JSON.stringify(reports,null,2));
 console.log('Shell layout: '+reports.length+' name/viewport checks passed');
}finally{ws?.close();chrome.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
