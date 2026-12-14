// Run tests/victory_runtime_fixture.py first. Real HTML; simulated events; no hardware.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766';
const out=path.resolve(__dirname,'../output/victoria-integrada');fs.mkdirSync(out,{recursive:true});
const profile=process.env.VICTORY_CHROME_PROFILE||fs.mkdtempSync('/tmp/victory-chrome-');
const chrome=process.env.VICTORY_CHROME_PROFILE?null:cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let ws,id=0,session;const pending=new Map(),errors=[],requests=[],reports=[];
async function cmd(method,params={},sid=session){const n=++id;return new Promise((resolve,reject)=>{pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params,...sid?{sessionId:sid}:{}}));});}
async function evaluate(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
const inner=expression=>evaluate(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression,attempts=100){for(let i=0;i<attempts;i++){try{if(await evaluate(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
const gm=(action,value)=>evaluate(`auditControl.postMessage(${JSON.stringify({type:'pyramid-presentation-command',action,value})})`);
async function screenshot(name){const shot=await cmd('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(shot.data,'base64'));}
(async()=>{try{
 for(let i=0;i<100&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const lines=fs.readFileSync(profile+'/DevToolsActivePort','utf8').trim().split('\n');
 ws=new WebSocket('ws://127.0.0.1:'+lines[0]+lines[1]);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)requests.push({url:m.params.response.url,status:m.params.response.status});});
 const target=await cmd('Target.createTarget',{url:'about:blank'},null);session=(await cmd('Target.attachToTarget',{targetId:target.targetId,flatten:true},null)).sessionId;
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
 await cmd('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent('/puzzle/11?session_id=1&lang=es')});
 await until('!!document.getElementById("game-shell-frame")?.contentWindow.PyramidLevelVictory');
 await evaluate(`window.auditStates=[];window.addEventListener('message',e=>{if(e.data?.type==='pyramid-presentation-state')auditStates.push(e.data)});sessionStorage.removeItem('pyramid-earned-progress-v2:1');window.PyramidRun.reset(document.getElementById('game-shell-frame').contentWindow);window.BGM.play()`);
 await evaluate(`window.auditControl=new BroadcastChannel('pyramid-player-control-v1');window.mergedStates=[];auditControl.onmessage=e=>mergedStates.push(e.data);document.getElementById('game-shell-frame').src='/presentacio/11?session_id=1&lang=es'`);
 await until('mergedStates.at(-1)?.scenes?.length>0');
 const initialMusic=await evaluate('auditAudios.find(a=>a.src.includes("musica_piramide")).currentTime');
 await evaluate(`window.musicInterruptions=[];for(const name of ['pause','seeking','emptied'])auditAudios.find(a=>a.src.includes('musica_piramide')).addEventListener(name,()=>musicInterruptions.push({event:name,route:document.getElementById('game-shell-frame').contentWindow.location.pathname}))`);
 const ids=[11,2,1,8,3,5,12,4,6,7,9,10],earned=[];
 for(const puzzle of ids){
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:puzzle===8?'reduce':'no-preference'}]});
  const route=(puzzle===7||puzzle===9||puzzle===10?'/audit':'')+'/puzzle/'+puzzle;
  await evaluate(`document.getElementById('game-shell-frame').src=${JSON.stringify(base+route+'?session_id=1&lang=es')}`);
  await until(`document.getElementById('game-shell-frame').contentWindow.PYRAMID_GAME?.puzzleId===${puzzle}&&!!document.getElementById('game-shell-frame').contentWindow.auditStreams?.length&&auditStates.at(-1)?.phase==='game'&&auditStates.at(-1)?.puzzleId===${puzzle}`);
  await delay(550);
  if(puzzle===4)assert.equal(await evaluate('auditAudios.find(a=>a.src.includes("musica_piramide")).volume'),0);
  const score=[2,1,8,3,5,12,4,6].includes(puzzle)?(puzzle===8?0:puzzle===3?120:puzzle===6?90:97):null;
  await inner(`w.auditPush({puzzle_id:${puzzle},puzzle_solved:true,total_points:${score}})`);
  await until('auditStates.at(-1)?.screen==="victory"');
  assert.equal(await inner('w.PyramidLevelVictory.active'),true,'active '+puzzle);
  assert.equal(await inner('w.document.querySelector(".v-stage").classList.contains("v-reduced")'),puzzle===8);
  assert.ok(await evaluate('mergedStates.at(-1)?.scenes?.length>0'),'GM scene selector retained');
  await gm('next');await delay(100);
  assert.equal(await inner('w.location.pathname'),route,'early next locked '+puzzle);
  const expected=[2,1,8,3,5,12,4,6].includes(puzzle)?earned.push(puzzle):earned.length;
  await inner(`w.auditPush({puzzle_id:${puzzle},puzzle_solved:true})`);
  assert.equal(await inner('w.document.querySelectorAll(".v-stage").length'),1);
  assert.deepEqual(await evaluate('PyramidRun.snapshot().completedIds.filter(id=>[2,1,8,3,5,12,4,6].includes(id))'),earned);
  await until('window.PyramidVictoryEffect?.currentTime>0&&!window.PyramidVictoryEffect.paused');
  assert.equal(await inner('w.parent.PyramidVictoryEffect.muted'),false);
  if(puzzle===6){
   for(const [width,height]of [[1920,1080],[1280,720]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await inner('w.parent.PyramidVictoryEffect.currentTime=6.4/8.4*w.parent.PyramidVictoryEffect.duration');
    await until('document.getElementById("game-shell-frame").contentDocument.querySelector(".v-final-spin")?.naturalWidth>0');
    assert.ok(await inner('w.document.querySelector(".v-final-spin").currentSrc.endsWith("-animacio.webp")'));
    assert.equal(await inner('w.getComputedStyle(w.document.querySelector(".v-final .v-hero")).filter'),'none');
    await until('document.getElementById("game-shell-frame").contentDocument.querySelector(".v-earned-points")?.getAttribute("aria-hidden")==="false"');
    assert.equal(await inner('w.document.querySelector(".v-title").textContent'),'¡Pirámide superada!');
    assert.equal(await inner('w.document.querySelector(".v-reward-value").textContent'),'90');
    assert.equal(await inner('w.document.querySelectorAll(".v-emblem,.v-reward-coin,.v-challenge").length'),0);
    await screenshot('reward-6-'+width);
   }
   await until('document.getElementById("game-shell-frame").contentDocument.querySelector(".v-stage")?.dataset.phase==="hold"');
   assert.equal(await inner('w.document.querySelector(".v-final-spin").hidden'),false);
   assert.ok(await inner('w.document.querySelector(".v-final-spin").hasAttribute("src")'));
   await gm('next');
   await until('document.getElementById("game-shell-frame").contentWindow.location.pathname==="/final"&&auditStates.at(-1)?.kind==="closing"&&auditStates.at(-1)?.step===0');
   assert.equal(await inner('w.location.search.includes("charge=1")'),true);
   await gm('step',1);
   await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".f-score")?.dataset.state==="complete"',600);
   assert.equal(await inner('w.document.querySelector(".f-score-value").textContent'),'749');
   await gm('next');await until('auditStates.at(-1)?.step===2');await delay(850);await screenshot('final-photo');
   continue;
  }
  await inner(`(w.parent.PyramidVictoryEffect.pause(),w.parent.PyramidVictoryEffect.currentTime=${score===null?4.6:1.5}/8.4*w.parent.PyramidVictoryEffect.duration)`);await delay(60);
  for(const [width,height]of [[1920,1080],[1280,720]]){
   await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await until(`Math.abs(document.getElementById('game-shell-frame').contentWindow.document.querySelector('.v-stage').getBoundingClientRect().width-${width})<1`);
   await inner('w.document.fonts.ready');
   const layout=await inner(`(()=>{const s=w.document.querySelector('.v-stage'),h=s.querySelector('h2'),r=h.getBoundingClientRect();return {text:h.textContent,progress:s.querySelector('.v-progress p').textContent,earned:s.querySelectorAll('.v-hero .v-earned').length,visible:w.getComputedStyle(s).visibility!=='hidden',titleOverflow:h.scrollWidth>h.clientWidth+1||r.left<0||r.right>w.innerWidth+1||r.bottom>w.innerHeight+1,scrollWidth:w.document.documentElement.scrollWidth,innerWidth:w.innerWidth,stageBounds:s.getBoundingClientRect().toJSON(),pageOverflow:w.document.documentElement.scrollWidth>w.innerWidth+1,green:[...w.document.querySelectorAll('[id$="-solved-banner"]')].some(b=>!b.classList.contains('hidden')&&w.getComputedStyle(b).display!=='none'),missingImages:[...w.document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)};})()`);
   assert.equal(layout.visible,true);assert.equal(layout.titleOverflow,false,'title '+puzzle+' '+JSON.stringify(layout));assert.equal(layout.pageOverflow,false,'page '+puzzle+' width '+width+' '+JSON.stringify(layout));assert.equal(layout.green,false);assert.deepEqual(layout.missingImages,[]);
  assert.equal(layout.text,score===null?(puzzle===11?'¡EQUIPO A PUNTO!':''):'RETO SUPERADO');
  assert.ok(puzzle===11?layout.progress.includes('SIMULACRO'):layout.progress==='',JSON.stringify(layout));
  if(score!==null){
   assert.equal(await inner('w.document.querySelector(".v-achievement-name").textContent'),await inner(`w.PyramidPuzzleNames.name(${puzzle},'es')`));
   assert.equal(await inner('w.getComputedStyle(w.document.querySelector(".v-hero")).opacity'),'0');
  }
   if([11,7,9,10].includes(puzzle))assert.equal(layout.earned,0);
   assert.equal(await inner(`w.document.querySelector('.v-earned-points').getAttribute('aria-hidden')`),'true');
   reports.push({puzzle,width,...layout});await screenshot('puzzle-'+puzzle+'-'+width);
  }
  // Language changes redraw the same earned result, without replaying or awarding.
  if(puzzle===1){for(const language of ['ca','eng']){
   await evaluate(`document.getElementById('game-shell-frame').contentWindow.postMessage({type:'pyramid-presentation-command',action:'language',value:${JSON.stringify(language)}},location.origin)`);await delay(50);
  assert.equal(await inner('w.document.querySelector(".v-title").textContent'),language==='ca'?'REPTE SUPERAT':'CHALLENGE COMPLETE');await screenshot('language-'+language);
   assert.equal(await inner('w.document.querySelector(".v-earned-points").textContent'),language==='ca'?'Heu guanyat 97 punts':'You earned 97 points');
  }}
  if(score!==null){
  await inner('w.parent.PyramidVictoryEffect.currentTime=6.35/8.4*w.parent.PyramidVictoryEffect.duration');
   await until('Number(document.getElementById("game-shell-frame").contentDocument.querySelector(".v-stage")?.dataset.time)>=6.35');
  assert.deepEqual(await inner('[...w.document.querySelectorAll(".v-challenge.earned")].map(e=>Number(e.dataset.puzzle))'),await inner('w.PYRAMID_GAME.order.concat(w.PYRAMID_GAME.finalId).filter(id=>w.parent.PyramidRun.snapshot().completedIds.includes(id))'));
   for(const [width,height]of [[1920,1080],[1280,720]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await until(`Math.abs(document.getElementById('game-shell-frame').contentDocument.querySelector('.v-stage').getBoundingClientRect().width-${width})<1`);
    const reward=await inner(`(()=>{const s=w.document.querySelector('.v-stage'),e=s.querySelector('.v-earned-points'),style=w.getComputedStyle(e),v=e.querySelector('.v-reward-value'),coin=e.querySelector('.v-reward-coin');
      const bounds=s.getBoundingClientRect(),rect=e.getBoundingClientRect(),number=v.getBoundingClientRect(),hero=s.querySelector('.v-hero').getBoundingClientRect();
      return {title:s.querySelector('.v-title').textContent,value:v.textContent,visible:style.opacity==='1'&&e.getAttribute('aria-hidden')==='false',
        left:rect.left>=bounds.left&&rect.right<=bounds.left+bounds.width/2&&number.right<=rect.right,
        centered:Math.abs(rect.top+rect.height/2-bounds.top-bounds.height/2)<1,
        pyramidFits:hero.left>=rect.right-1&&hero.right<=bounds.right+1,
        unframed:style.backgroundColor==='rgba(0, 0, 0, 0)'&&style.borderTopWidth==='0px',
        animated:coin.currentSrc.endsWith('-spin.gif'),loaded:coin.naturalWidth>0,still:w.getComputedStyle(v).transform==='none'};})()`);
    assert.deepEqual(reward,{title:'',value:String(score),visible:true,left:true,centered:true,pyramidFits:true,unframed:true,animated:puzzle!==8,loaded:true,still:puzzle===8});
    await screenshot('reward-'+puzzle+'-'+width);
   }
  }
  await inner('(w.parent.PyramidVictoryEffect.currentTime=w.parent.PyramidVictoryEffect.duration-0.05,w.parent.PyramidVictoryEffect.play().then(()=>true))');await delay(250);
  {
   assert.equal(await inner('w.document.querySelector(".v-stage").dataset.phase'),'hold');
   assert.equal(await evaluate('auditStates.at(-1).canNext'),![7,9,10].includes(puzzle));
  if(puzzle===1){const before=await evaluate('PyramidRun.snapshot()');await gm('restart');await delay(100);assert.deepEqual(await evaluate('PyramidRun.snapshot()'),before);await until('window.PyramidVictoryEffect?.currentTime>0&&!window.PyramidVictoryEffect.paused');await inner('w.parent.PyramidVictoryEffect.currentTime=w.parent.PyramidVictoryEffect.duration-0.05');await delay(250);}
   if(![7,9,10].includes(puzzle)){await gm('next');await until('document.getElementById("game-shell-frame").contentWindow.location.pathname.startsWith("/presentacio/")');}
  }
  console.log('Verified puzzle '+puzzle);
 }
 // GM scene selection opens a static progress view and never awards or replays.
 const beforeSelection=await evaluate('PyramidRun.snapshot()');
 await evaluate(`auditControl.postMessage({type:'pyramid-presentation-command',action:'scene',value:mergedStates.at(-1).scenes.findIndex(s=>s.id==='success-1')})`);
 await until('document.getElementById("game-shell-frame").contentWindow.document.querySelector(".v-stage")?.dataset.phase==="hold"');
 assert.deepEqual(await evaluate('PyramidRun.snapshot()'),beforeSelection);
 await delay(850);await screenshot('gm-progress-page');
 assert.deepEqual(await evaluate('musicInterruptions'),[{event:'pause',route:'/final'}],'only the final victory music suspends the background; no seeks or interruptions between puzzles');
 assert.ok(await evaluate('auditAudios.find(a=>a.src.includes("musica_piramide")).currentTime')>initialMusic+10);
 assert.deepEqual(errors,[]);assert.deepEqual(requests.filter(r=>!r.url.endsWith('/favicon.ico')),[]);
 fs.writeFileSync(out+'/verification.json',JSON.stringify({reports,errors,failedRequests:requests,checks:['12 real puzzle templates receive solved events','audio plays; background continues between puzzles, pauses for final music and resumes without seeking','1920x1080 and1280x720','duplicate completion and replay preserve earned progress','GM cannot advance early; holds until next','practice and off-route do not score','language change during victory','Spanish final opens cinematic closing, then photo']},null,2));
 console.log('Integrated victory verified. Evidence: '+out);
}finally{ws?.close();chrome?.kill('SIGTERM');}})().catch(e=>{console.error(e);process.exitCode=1;});
