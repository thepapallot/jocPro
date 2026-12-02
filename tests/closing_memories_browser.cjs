// Real templates and simulated session IO: start victory_runtime_fixture.py, never app.py.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/cierre-recuerdos');fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/pyramid-memories-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],checks=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<180;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
async function gm(action,value){await inside(`w.postMessage({type:'pyramid-presentation-command',sessionId:1,action:${JSON.stringify(action)},value:${JSON.stringify(value)}},location.origin)`);await delay(70);}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
const config='w.PyramidFlow.find(c=>c.kind==="closing")';
async function load(lang='es',order){
  const override=order?await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`(()=>{let data;Object.defineProperty(window,'PYRAMID_PAGE',{configurable:true,get:()=>data,set:value=>{data={...value,order:${JSON.stringify(order)}}}});})();`}):null;
  await cmd('Page.navigate',{url:base+'/?session_id=1&lang='+lang+'&shell_target='+encodeURIComponent('/final?session_id=1&lang='+lang)});
  await until('!!document.getElementById("game-shell-frame")?.contentWindow.document.querySelector(".e-recall")');
  await inside('w.document.fonts.ready');await inside('Promise.all([...w.document.images].map(i=>i.decode()))');
  await gm('pause');assert.equal(await inside('w.document.getElementById("p-stage").dataset.autoPaused'),'true');
  if(override)await cmd('Page.removeScriptToEvaluateOnNewDocument',{identifier:override.identifier});
  return inside(`w.PyramidClosing.storyFor(${JSON.stringify(lang)},${config})`);
}
async function audit(label){
  const result=await inside(`(()=>{const d=w.document,root=d.querySelector('.p-screen:not(.j-leaving) .e-recall'),b=d.getElementById('p-stage').getBoundingClientRect();
    const sub=root.querySelector('.o-subtitle'),r=d.createRange();r.selectNodeContents(sub);const lines=[...r.getClientRects()].filter(r=>r.width>0);
    const visible=e=>{for(let n=e;n;n=n.parentElement){const s=w.getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}return true;};
    const bad=[...root.querySelectorAll('h1,p')].filter(visible).flatMap(e=>{r.selectNodeContents(e);const a=r.getBoundingClientRect();return a.left<b.left-1||a.top<b.top-1||a.right>b.right+1||a.bottom>b.bottom+1||e.scrollWidth>e.clientWidth+2?[e.textContent]:[];});
    const zone=root.querySelector('.o-subtitle-zone').getBoundingClientRect();
    const art=[...root.querySelectorAll('.r-scenes,.e-finale-object:not([hidden])')].filter(visible).flatMap(e=>{const a=e.getBoundingClientRect();return a.left<b.left-1||a.top<b.top-1||a.right>b.right+1||a.bottom>zone.top+1?[e.className?.baseVal||e.className]:[];});
    if(w.getComputedStyle(root.querySelector('.r-scenes')).overflow!=='hidden')art.push('unclipped-stage');
    return {shot:root.dataset.shot,bad,art,lines:lines.length,missing:[...d.images].filter(i=>!i.naturalWidth).map(i=>i.src)};})()`);
  checks.push({label,...result});
  if(result.bad.length||result.art.length||result.missing.length||result.lines>2){await shot('FAIL-'+label);throw Error(JSON.stringify(checks.at(-1)));}
}
(async()=>{try{
  for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
  const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
  await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
  for(const motion of ['no-preference','reduce']){
    await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:motion}]});
    for(const lang of ['es','ca','eng'])for(const [width,height] of [[1920,1080],[1280,720]]){
      await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});const story=await load(lang),before=await ev('PyramidRun.snapshot()');
      assert.equal(story.durationMs,lang==='es'?40354:50000);assert.deepEqual(story.order,[8,5,1,3,2,12,4]);
      assert.equal(await inside(`${config}.autoAdvanceMs[0]`),story.durationMs);
      for(const scene of story.shots){
        await inside(`w.PyramidClosing.update(${scene.startMs+scene.ms/2})`);await audit(`${scene.id}-${lang}-${width}-${motion}`);
        assert.equal(await inside('w.document.querySelector(".e-recall").dataset.shot'),scene.id);
        assert.equal(await inside('w.document.querySelector(".o-subtitle").textContent'),story.cues.find(c=>scene.startMs+scene.ms/2>=c.startMs&&scene.startMs+scene.ms/2<c.endMs)?.text||'');
        if(motion==='no-preference'&&lang==='es')await shot(`${scene.id}-${width}`);
      }
      await inside(`(()=>{const root=w.document.querySelector('.e-recall');root.dataset.before=62.5;root.dataset.after=75;w.PyramidClosing.update(0);})()`);
      if(motion!=='reduce')assert.equal(await inside('Number(w.document.querySelector(".pyramid-token").dataset.progress)'),62.5);
      await inside('w.PyramidClosing.update(8000)');assert.equal(await inside('Number(w.document.querySelector(".pyramid-token").dataset.progress)'),75);
      const together=story.shots.find(s=>s.id==='together');await inside(`w.PyramidClosing.update(${together.startMs+1500})`);
      assert.equal(await inside('Number(w.document.querySelector(".pyramid-token").dataset.progress)'),75);
      const memory=story.shots.find(s=>s.id==='memory');await inside(`w.PyramidClosing.update(${memory.startMs+250})`);
      const first=await inside('w.document.querySelector(".r-alpha").style.transform');await delay(100);
      assert.equal(await inside('w.document.querySelector(".r-alpha").style.transform'),first,'paused motion never drifts');
      await inside(`w.PyramidClosing.update(${memory.startMs+memory.ms*.7})`);const later=await inside('w.document.querySelector(".r-alpha").style.transform');
      assert.equal(first===later,motion==='reduce');await inside(`w.PyramidClosing.update(${memory.startMs+250})`);
      assert.equal(await inside('w.document.querySelector(".r-alpha").style.transform'),first,'seeking restores the same geometry');
      await gm('step',1);await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".e-recap")?.dataset.state==="complete"');
      assert.equal(await inside('!!w.document.querySelector(".e-recap-foot")'),false);
      assert.deepEqual(await inside('[...w.document.querySelectorAll(".e-recap-row")].map(e=>Number(e.dataset.puzzle))'),[8,5,1,3,2,12,4,6]);
      await gm('step',2);await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".f-score")?.dataset.state==="complete"');
      assert.equal(await inside('w.document.querySelector(".f-score-value").textContent'),'749');
      await gm('step',3);await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".f-photo")?.dataset.state==="complete"');
      assert.equal(await inside('w.document.querySelector(".f-photo-total").textContent'),'749');
      assert.equal(await inside('w.document.getElementById("p-stage").dataset.step'),'thanks');
      assert.equal(await inside('w.document.querySelector(".f-photo-header img").naturalWidth>0'),true);
      assert.deepEqual(await ev('PyramidRun.snapshot()'),before);assert.deepEqual(await inside('w.auditRequests'),[]);
      assert.equal(await inside('w.auditAudios.some(a=>a.src.includes("final-ca.mp3"))'),false);
    }
  }
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  for(const order of [[2,8],[4],[]]){
    const story=await load('es',order);assert.deepEqual(story.order,order);
    assert.deepEqual(await inside('[...w.document.querySelectorAll("[data-recall-puzzle]")].map(e=>Number(e.dataset.recallPuzzle))'),order);
    assert.equal(await inside(`${config}.autoAdvanceMs[0]`),story.durationMs);
    assert.equal(await inside('!!w.document.querySelector("[data-recall=quiz]")'),false);
    for(const scene of story.shots){await inside(`w.PyramidClosing.update(${scene.startMs+scene.ms/2})`);await audit(`custom-${order.join('-')||'empty'}-${scene.id}`);}
  }
  const story=await load('es');
  // Sample the continuous montage, including overlaps and the title reveal.
  for(let ms=0;ms<story.durationMs;ms+=400){await inside(`w.PyramidClosing.update(${ms})`);await audit(`motion-${ms}`);}
  for(const scene of story.shots.filter(s=>s.puzzleId||s.id==='memories').slice(1)){
    const ms=scene.startMs-scene.enterMs/2;
    await inside(`w.PyramidClosing.update(${ms})`);
    assert.equal(await inside('w.document.querySelectorAll(".r-scene:not([hidden])").length'),2,'adjacent memories overlap');
  }
  for(const ms of [31000,33000,36000]){await inside(`w.PyramidClosing.update(${ms})`);await shot(`cinema-${ms}`);}
  await gm('restart');await delay(650);await gm('pause');
  const frozen=await inside('w.document.querySelector(".e-recall").outerHTML');await delay(250);
  assert.equal(await inside('w.document.querySelector(".e-recall").outerHTML'),frozen);
  await gm('pause');await delay(220);await gm('pause');assert.notEqual(await inside('w.document.querySelector(".e-recall").outerHTML'),frozen);
  await gm('restart');await gm('pause');assert.ok(Number(await inside('w.document.querySelector(".p-screen:not(.j-leaving) .e-recall").dataset.elapsed'))<500);
  const before=await ev('PyramidRun.snapshot()');await gm('restart');
  // The actual MP3, not a wall-clock timeout, must carry the film to the summary.
  const voice='w.auditAudios.find(a=>a.src.endsWith("/final-es.mp3"))';
  await until('document.getElementById("game-shell-frame").contentWindow.auditAudios.find(a=>a.src.endsWith("/final-es.mp3"))?.readyState>=2');
  assert.ok(Math.abs(await inside(`${voice}.duration`)-30.354)<.03);
  assert.equal(await inside(`${voice}.volume`),.85);
  await delay(10300);assert.ok(await inside(`${voice}.currentTime`)>0);
  await gm('pause');const audioTime=await inside(`${voice}.currentTime`);await delay(180);
  assert.equal(await inside(`${voice}.currentTime`),audioTime);
  assert.ok(Math.abs(Number(await inside('w.document.querySelector(".e-recall").dataset.elapsed'))-(10000+audioTime*1000))<80,'visuals follow the real media clock');
  await gm('pause');await delay(150);assert.ok(await inside(`${voice}.currentTime`)>audioTime);
  await gm('pause');await inside(`${voice}.currentTime=25.6`);await gm('pause');await delay(60);await gm('pause');
  assert.equal(await inside('w.document.querySelector(".o-subtitle").textContent'),'Un único equipo.');
  assert.equal(await inside('w.document.querySelector(".e-recall").dataset.shot'),'together');
  await inside(`${voice}.currentTime=0,${voice}.playbackRate=8`);await gm('pause');
  await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".e-recap")?.dataset.state==="complete"');
  assert.ok(await inside(`${voice}.ended`));
  await gm('restart');await gm('pause');assert.equal(await inside(`${voice}.currentTime`),0);
  // Missing audio pauses safely; the same controls let the GM retry.
  await inside(`${voice}.dispatchEvent(new w.Event('error'))`);
  assert.equal(await inside('!!w.document.querySelector(".o-audio-retry")'),true);
  await inside('w.document.querySelector("#p-viewport").click()');
  assert.equal(await inside('w.document.getElementById("p-stage").dataset.autoPaused'),'false');
  await gm('step',1);await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".e-recap")?.dataset.state==="complete"');
  assert.equal(await inside('w.document.getElementById("p-stage").dataset.step'),'summary');
  assert.deepEqual(await ev('PyramidRun.snapshot()'),before);assert.deepEqual(await inside('w.auditRequests'),[]);
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  fs.writeFileSync(out+'/verification.json',JSON.stringify({checks,errors,failed,automaticTransition:true,realVoicePlayback:true,hardware:false},null,2));
  if(fs.existsSync(out+'/failure.json'))fs.unlinkSync(out+'/failure.json');
  console.log(JSON.stringify({checked:checks.length,errors,failed,out}));
}catch(error){console.error(error);fs.writeFileSync(out+'/failure.json',JSON.stringify({error:String(error),checks,errors,failed},null,2));process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
