// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/victoria-rendimiento');fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/pyramid-victory-perf-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],checks=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<240;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
async function load(id,language='es'){
 await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent('/puzzle/'+id+'?session_id=1&lang='+language)});
 await until(`document.getElementById('game-shell-frame')?.contentWindow.PYRAMID_GAME?.puzzleId===${id}&&!!document.getElementById('game-shell-frame').contentWindow.PyramidLevelVictory`);
 await inside('w.document.fonts.ready');await delay(400);
}
(async()=>{try{
 for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');


 await cmd('Performance.enable');await cmd('Emulation.setCPUThrottlingRate',{rate:4});
 for(const [width,height]of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(1);
  assert.ok(await inside('w.PyramidVictory.prepare()'),'lighting prepared before completion');
  const cached=await ev('PyramidVictorySurfaces.images');
  await ev(`PyramidRun.reset(document.getElementById('game-shell-frame').contentWindow)`);
  await inside(`(()=>{const create=w.PyramidVictory.create;w.perf={frames:[],renders:[],long:[],start:performance.now()};new w.PerformanceObserver(list=>w.perf.long.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask'});w.PyramidVictory.create=(...args)=>{const start=performance.now(),view=create(args[0],{...args[1],previous:6,completed:7,previousIds:[8,5,1,3,2,12],completedIds:[8,5,1,3,2,12,4]});w.perf.create=performance.now()-start;w.perf.view=view;const render=view.render;view.render=t=>{const start=performance.now();render(t);w.perf.renders.push({t,ms:performance.now()-start});};return view;};let previous=performance.now();function sample(now){w.perf.frames.push({t:w.parent.PyramidVictoryEffect?.currentTime||0,ms:now-previous});previous=now;if(!w.perf.stop)w.requestAnimationFrame(sample);}w.requestAnimationFrame(sample);return true;})()`);
  const before=await cmd('Performance.getMetrics');
  await inside('w.auditPush({puzzle_id:1,puzzle_solved:true,total_points:97})');
  await until('PyramidVictoryEffect?.ended');await delay(400);
  await inside('w.perf.stop=true');
  const after=await cmd('Performance.getMetrics'),raw=await inside('({...w.perf,view:null})');
  const stats=a=>{a.sort((a,b)=>a-b);return {count:a.length,median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],max:Math.max(...a),over50:a.filter(v=>v>50).length}};
  const metric=name=>after.metrics.find(x=>x.name===name).value-before.metrics.find(x=>x.name===name).value;
  const report={width,create:raw.create,frames:stats(raw.frames.map(x=>x.ms)),charge:stats(raw.frames.filter(x=>x.t<3.8).map(x=>x.ms)),points:stats(raw.frames.filter(x=>x.t>=5.55).map(x=>x.ms)),render:stats(raw.renders.map(x=>x.ms)),longTasks:raw.long,metrics:Object.fromEntries(['LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration','LayoutCount','RecalcStyleCount'].map(k=>[k,metric(k)]))};
  assert.ok(raw.frames.length>20,'captured animation frames');
  assert.equal(await inside('w.document.querySelectorAll(".v-hero image[filter]").length'),0,'cached surfaces avoid per-module filters');
  assert.equal(await inside('w.document.querySelector(".v-earned-points").getAttribute("aria-hidden")'),'false');
  assert.equal(await inside(`(()=>{const s=w.document.querySelector('.v-stage'),observer=new w.MutationObserver(()=>{});observer.observe(s,{subtree:true,attributes:true,childList:true});w.perf.view.render(8.4);observer.takeRecords();w.perf.view.render(8.4);const count=observer.takeRecords().length;observer.disconnect();return count;})()`),0,'paused render does not mutate the scene');
  // Capture the original filter path as well, at the same clock and progress.
  for(const mode of ['original','cached']){
    await inside(`(()=>{w.parent.PyramidVictorySurfaces.images=${mode==='original'?'null':JSON.stringify(cached)};const s=w.document.querySelector('.v-stage');w.perf.view=w.PyramidVictory.create(s,{puzzleId:1,language:'es',earnedPoints:97});w.perf.view.render(8.4);})()`);
    await delay(250);await shot(mode+'-'+width);
  }
  // The cache belongs to the shell, so its URLs survive puzzle navigation.
  await ev(`document.getElementById('game-shell-frame').src='/puzzle/8?session_id=1&lang=es'`);
  await until('document.getElementById("game-shell-frame")?.contentWindow.PYRAMID_GAME?.puzzleId===8&&!!document.getElementById("game-shell-frame").contentWindow.PyramidLevelVictory');
  assert.deepEqual(await inside('w.PyramidVictory.prepare()'),cached);
  assert.equal(await ev(`Promise.all(Object.values(PyramidVictorySurfaces.images).map(src=>{const i=new Image();i.src=src;return i.decode().then(()=>i.naturalWidth===960)})).then(v=>v.every(Boolean))`),true,'cached textures survive iframe disposal');
  console.log(JSON.stringify(report));checks.push(report);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
 fs.writeFileSync(out+'/performance.json',JSON.stringify(checks,null,2));
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
