// Run victory_runtime_fixture.py first: real templates, simulated IO, no hardware.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766';
const out=path.resolve(__dirname,'../output/electricidad-integrada');fs.mkdirSync(out,{recursive:true});
const attached=process.env.CHROME_PROFILE;
const profile=attached||fs.mkdtempSync('/tmp/pyramid-field-');
const chrome=attached?{kill(){}}:cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],reports=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<120;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
async function load(route,language){
  const target=new URL(route,base);target.searchParams.set('session_id','1');target.searchParams.set('lang',language);
  await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent(target.pathname+target.search)});
  await until(`document.getElementById('game-shell-frame')?.contentWindow.location.pathname===${JSON.stringify(target.pathname)}&&!!document.getElementById('game-shell-frame').contentWindow.PyramidLogo`);
  await inside('w.document.fonts.ready');
  await inside('Promise.all([...w.document.images].map(i=>i.decode()))');
  await delay(130);
}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
async function audit(label,selector){
  const r=await inside(`(()=>{const d=w.document,root=d.querySelector(${JSON.stringify(selector)}),stage=d.querySelector('#p-stage,#game-stage').getBoundingClientRect();
    const visible=e=>{for(let n=e;n;n=n.parentElement){const s=w.getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}return true;};
    const bad=[...root.querySelectorAll('h1,h2,p,.token-identity,.a-welcome-footer,.v-earned-points,.v-progress')].filter(visible).flatMap(e=>{const range=d.createRange();range.selectNodeContents(e);const b=range.getBoundingClientRect();return b.left<stage.left-1||b.right>stage.right+1||b.top<stage.top-1||b.bottom>stage.bottom+1||e.scrollWidth>e.clientWidth+2?[e.textContent]:[];});
    return {bad,missing:[...d.images].filter(i=>!i.naturalWidth).map(i=>i.src),title:root.querySelector('h1,h2')?.textContent};})()`);
  reports.push({label,...r});if(r.bad.length||r.missing.length){await shot('FAIL-'+label);throw Error(JSON.stringify({label,...r}));}
}
(async()=>{try{
  for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
  const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
  await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});

  for(const language of ['es','ca','eng'])for(const [width,height] of [[1920,1080],[1280,720]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await load('/?embed=1',language);await audit(`welcome-${language}-${width}`,'.p-screen:not(.j-leaving)');
    await shot(`welcome-${language}-${width}`);
    await load('/videoIntro',language);
    const beats=await inside('w.PyramidFlow.find(c=>c.kind==="opening").steps');
    for(let i=0;i<beats.length-1;i++){
      await inside(`w.postMessage({type:'pyramid-presentation-command',action:'step',value:${i}},location.origin)`);await delay(60);
      await inside(`w.postMessage({type:'pyramid-presentation-command',action:'pause'},location.origin)`);await delay(30);
      await inside('Promise.all([...w.document.images].map(i=>i.decode()))');
      await audit(`opening-${beats[i]}-${language}-${width}`,'.p-screen:not(.j-leaving)');
      if(['need','prototype','cooperation','hold'].includes(beats[i]))await shot(`opening-${beats[i]}-${language}-${width}`);
    }
    for(const puzzle of [11,2,1,8,3,5,12,4,6]){
      await load('/presentacio/'+puzzle,language);
      const config=await inside(`(()=>{const c=w.PyramidFlow.find(c=>c.puzzleId===${puzzle});return {steps:c.localizedSteps?.['${language}']||c.steps};})()`);
      for(const screen of ['title','objective','card-1','card-4','attention','score']){
        const step=config.steps.indexOf(screen);if(step<0)continue;
        await inside(`w.postMessage({type:'pyramid-presentation-command',action:'step',value:${step}},location.origin)`);await delay(60);
        if(screen==='title')await inside(`w.postMessage({type:'pyramid-presentation-command',action:'pause'},location.origin)`);
        await inside('Promise.all([...w.document.images].map(i=>i.decode()))');
        await audit(`brief-${puzzle}-${screen}-${language}-${width}`,'.p-screen:not(.j-leaving)');
        if(screen==='title')await shot(`title-${puzzle}-${language}-${width}`);
      }
    }
    await load('/final',language);
    await inside(`w.postMessage({type:'pyramid-presentation-command',action:'pause'},location.origin)`);await delay(40);
    for(const ms of [0,6000,15000,28000,36000]){
      await inside(`w.PyramidClosing.update(${ms})`);await audit(`finale-${ms}-${language}-${width}`,'.p-screen:not(.j-leaving)');
      if([6000,15000,28000].includes(ms))await shot(`finale-${ms}-${language}-${width}`);
    }
    await inside(`w.postMessage({type:'pyramid-presentation-command',action:'step',value:1},location.origin)`);
    await until(`document.getElementById('game-shell-frame').contentWindow.document.querySelector('.e-recap')?.dataset.state==='complete'`);
    await audit(`summary-${language}-${width}`,'.e-recap');await shot(`summary-${language}-${width}`);
    assert.equal(await inside('w.document.querySelectorAll(".e-recap-row").length'),8);
    assert.match(await inside('w.document.querySelector(".e-recap-foot").textContent'),/749/);
    await inside(`w.postMessage({type:'pyramid-presentation-command',action:'step',value:2},location.origin)`);
    await until(`document.getElementById('game-shell-frame').contentWindow.document.querySelector('.f-score')?.dataset.state==='complete'`);
    await audit(`score-${language}-${width}`,'.f-score');
    assert.equal(await inside('w.document.querySelector(".f-score-value").textContent'),'749');
    await load('/final-loop',language);
    assert.equal(await inside('w.document.getElementById("p-stage").dataset.step'),'thanks');
    await audit(`photo-${language}-${width}`,'.p-screen:not(.j-leaving)');await shot(`photo-${language}-${width}`);
    for(const puzzle of [11,2,1,8,3,5,12,4,6]){
      await load(puzzle===6?'/puzzle/final':'/puzzle/'+puzzle,language);
      assert.equal(await inside('!!w.document.querySelector(".game-corner-progress .pyramid-token image")'),true);
    }
  }
  fs.writeFileSync(out+'/verification.json',JSON.stringify({reports,errors,failed},null,2));
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log(JSON.stringify({checked:reports.length,errors,failed,out},null,2));
}catch(e){console.error(e);fs.writeFileSync(out+'/failure.json',JSON.stringify({reports,errors,failed,error:String(e)},null,2));process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
