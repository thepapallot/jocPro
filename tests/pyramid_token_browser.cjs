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


  for(const [width,height] of [[1920,1080],[1280,720]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await load('/puzzle/8','es');
    const saved=await ev('JSON.stringify(PyramidRun.snapshot())');
    const contract=await inside(`(()=>{const host=w.document.createElement('div');host.innerHTML=w.PyramidLogo.markup({progress:50})+w.PyramidLogo.markup({progress:100});w.document.body.append(host);const [a,b]=host.querySelectorAll('svg');const ids=[...host.querySelectorAll('[id]')].map(e=>e.id);const levels=[0,12.5,50,87.5,100,NaN].map(p=>{w.PyramidLogo.update(a,p);return a.querySelectorAll('.brick.is-complete').length;});const result={unique:new Set(ids).size===ids.length,levels,other:b.querySelectorAll('.brick.is-complete').length,source:a.querySelector('image').href.baseVal};host.remove();return result;})()`);
    assert.deepEqual(contract.levels,[0,1,4,7,8,0]);assert.equal(contract.other,8);assert.ok(contract.unique);assert.match(contract.source,/token-principal.webp$/);
    for(const [previous,completed,total] of [[0,0,8],[0,1,8],[4,5,8],[6,7,8],[7,8,8],[2,3,6]]){
      await inside(`(()=>{const stage=w.document.createElement('div');stage.id='token-regression';stage.style.cssText='position:absolute;inset:0;z-index:9999';stage.innerHTML=w.PyramidVictory.markup();w.document.getElementById('game-stage').append(stage);w.PyramidVictory.create(stage.querySelector('.v-stage'),{previous:${previous},completed:${completed},total:${total},language:'es',practice:${completed===0},reduced:true}).render(8.4);return true;})()`);
      assert.equal(await inside('w.document.querySelectorAll("#token-regression .brick.is-complete").length'),Math.round(8*completed/total));await shot(`token-${completed}-${total}-${width}`);await inside('w.document.getElementById("token-regression").remove()');
    }
    assert.equal(await ev('JSON.stringify(PyramidRun.snapshot())'),saved);
    for(const language of ['es','ca','eng']){
      await load('/puzzle/8',language);
      const bounds=await inside(`(()=>{const e=w.document.querySelector('.points-hud-label'),s=w.document.getElementById('game-stage').getBoundingClientRect(),b=e.getBoundingClientRect();return {text:e.textContent,fits:b.left>=s.left&&b.right<=s.right&&e.scrollWidth<=e.clientWidth};})()`);
      assert.ok(bounds.fits,JSON.stringify(bounds));
    }
    await load('/final','es');await inside(`w.postMessage({type:'pyramid-presentation-command',action:'pause'},location.origin)`);await delay(60);
    await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
    await inside(`(()=>{const root=w.document.querySelector('.e-finale');root.dataset.before=62.5;root.dataset.after=75;w.PyramidClosing.update(0);})()`);
    assert.equal(await inside('w.document.querySelectorAll(".e-finale .brick.is-complete").length'),5);
    await inside('w.PyramidClosing.update(15000)');
    assert.equal(await inside('w.document.querySelectorAll(".e-finale .brick.is-complete").length'),6);
    assert.equal(await inside('Number(w.getComputedStyle(w.document.querySelector(".e-light-on")).opacity)'),1);
    await inside('w.PyramidClosing.update(0)');
    assert.equal(await inside('w.document.querySelectorAll(".e-finale .brick.is-complete").length'),5);
    await inside('w.PyramidClosing.update(20000,true)');
    assert.equal(await inside('w.document.querySelectorAll(".e-finale .brick.is-complete").length'),6);
    await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    // Real summary: absent and zero remain distinct; failures never invent points.
    await inside(`(()=>{const root=w.document.createElement('div');root.id='summary-regression';root.style.cssText='position:absolute;inset:0;z-index:9999';root.innerHTML=w.PyramidScore.summaryMarkup('es');w.document.getElementById('p-stage').append(root);const native=w.fetch;w.fetch=async()=>({ok:true,json:async()=>({session:{session_id:1},puzzles:[{session_id:1,puzzle_num:3,total_points:140},{session_id:1,puzzle_num:6,total_points:0}]})});return w.PyramidScore.mountSummary(root.firstElementChild,1,11,[2,3,6],'es',()=>{}).then(()=>{w.fetch=native});})()`);
    assert.equal(await inside('w.document.querySelectorAll("#summary-regression .e-recap-row").length'),3);
    const values=await inside('[...w.document.querySelectorAll("#summary-regression .e-recap-points")].map(e=>e.textContent)');assert.match(values[0],/—Sin resultado/);assert.match(values[2],/^0puntos/);
    await shot('summary-missing-'+width);await inside('(()=>{w.PyramidScore.stop();w.document.getElementById("summary-regression").remove();})()');
  }
  for(const language of ['es','ca','eng']){
    await load('/puzzle/final',language);
    await inside('w.PyramidLevelVictory.complete(6,{puzzle_id:6,total_points:90})');
    await until(`document.getElementById('game-shell-frame').contentWindow.location.pathname==='/final'`);
    await until(`!!document.getElementById('game-shell-frame').contentWindow.document.querySelector('.e-finale')`);
    assert.equal(await inside('w.document.querySelectorAll(".v-stage").length'),0);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log('Token, partial completion, replay, HUD labels and summary states passed at both resolutions.');
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
