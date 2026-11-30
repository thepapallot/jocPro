// Run victory_runtime_fixture.py first: real templates, simulated IO, no hardware.
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766';
const out=path.resolve(__dirname,'../output/token-integrado');fs.mkdirSync(out,{recursive:true});
const master=fs.readFileSync(path.resolve(__dirname,'../static/images/shared/piramide/simbol-progres.svg'),'utf8').trim();
const component=fs.readFileSync(path.resolve(__dirname,'../static/js/pyramid-logo.js'),'utf8');
assert.equal(JSON.parse(component.match(/let svg = (".*");/)[1]),master,'the synchronous component embeds the exact SVG master');
const profile=fs.mkdtempSync('/tmp/pyramid-token-integrated-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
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
  await delay(950);
}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
async function audit(label,selector){
  const r=await inside(`(()=>{const d=w.document,root=d.querySelector(${JSON.stringify(selector)}),stage=d.querySelector('#p-stage,#game-stage').getBoundingClientRect();
    const visible=e=>{for(let n=e;n;n=n.parentElement){const s=w.getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}return true;};
    const bad=[...root.querySelectorAll('h1,h2,p,.token-identity,.a-welcome-footer,.v-earned-points,.v-progress')].filter(visible).flatMap(e=>{const b=e.getBoundingClientRect();return b.left<stage.left-1||b.right>stage.right+1||b.top<stage.top-1||b.bottom>stage.bottom+1||e.scrollWidth>e.clientWidth+2?[e.textContent]:[];});
    return {bad,missing:[...d.images].filter(i=>!i.naturalWidth).map(i=>i.src),title:root.querySelector('h1,h2')?.textContent};})()`);
  reports.push({label,...r});assert.deepEqual(r.bad,[],label);assert.deepEqual(r.missing,[],label);
}
(async()=>{try{
  for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
  const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
  ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
  await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  for(const language of ['ca','es','eng']){
    for(const [width,height] of [[1920,1080],[1280,720]]){
      await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      // Root embed already contains a query: open a correctly scoped welcome.
      await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent('/?embed=1&session_id=1&lang='+language)});
      await until('!!document.getElementById("game-shell-frame")?.contentWindow.document.querySelector(".token-welcome")');
      await inside('w.document.fonts.ready');await inside('Promise.all([...w.document.images].map(i=>i.decode()))');await delay(100);
      await audit(`welcome-${language}-${width}`,'.token-welcome');await shot(`welcome-${language}-${width}`);
      assert.equal(await inside('w.document.querySelector(".token-welcome-object").src.endsWith("/images/shared/piramide/token-principal.webp")'),true);
      await load('/puzzle/8',language);
      const before=await ev('JSON.stringify(PyramidRun.snapshot())');
      const contract=await inside(`(()=>{const host=w.document.createElement('div');host.innerHTML=w.PyramidLogo.markup({progress:50})+w.PyramidLogo.markup({progress:100});w.document.body.append(host);
        const [a,b]=host.querySelectorAll('svg');const ids=[...host.querySelectorAll('[id]')].map(e=>e.id),bricks=[...a.querySelectorAll('.brick')];
        const clip=a.querySelector('clipPath path');const centres=bricks.map(e=>w.PyramidLogo.center(e));
        const pointsInside=centres.every(c=>{const p=a.createSVGPoint();p.x=c.x;p.y=c.y;return clip.isPointInFill(p)});
        const half=a.querySelectorAll('.is-complete').length;w.PyramidLogo.update(a,-10);const zero=a.querySelectorAll('.is-complete').length;
        w.PyramidLogo.update(a,200);const full=a.querySelectorAll('.is-complete').length;
        w.PyramidLogo.update(a,NaN);const nan=a.querySelectorAll('.is-complete').length;
        const painted=w.PyramidLogo.paint(a,bricks[0].id.split(/pyramid-\\d+-/)[1],'#123456');
        const ascending=bricks.every((e,i)=>!i||Number(e.dataset.row)<=Number(bricks[i-1].dataset.row));
        host.remove();return {unique:ids.length===new Set(ids).size,half,zero,full,nan,painted,pointsInside,ascending,other:b.querySelectorAll('.is-complete').length};})()`);
      assert.deepEqual(contract,{unique:true,half:9,zero:0,full:18,nan:0,painted:true,pointsInside:true,ascending:true,other:18});
      assert.equal(await ev('JSON.stringify(PyramidRun.snapshot())'),before,'painting never records progress');
      for(const [previous,completed,total] of [[0,0,3],[1,2,3],[3,4,8],[10,11,11]]){
        await inside(`(()=>{w.document.querySelector('.token-audit-victory')?.remove();const host=w.document.createElement('div');host.className='token-audit-victory';host.style.cssText='position:absolute;inset:0;z-index:1200';host.innerHTML=w.PyramidVictory.markup();w.document.getElementById('game-stage').append(host);const stage=host.firstElementChild;const controller=w.PyramidVictory.create(stage,{previous:${previous},completed:${completed},total:${total},puzzleId:8,language:${JSON.stringify(language)},reduced:true,earnedPoints:90});controller.render(5);return true;})()`);
        assert.equal(await inside('w.document.querySelectorAll(".token-audit-victory .brick.is-complete").length'),Math.round(18*completed/total));
        assert.equal(await inside('w.document.querySelector(".token-audit-victory .v-title").textContent'),await inside(`w.PyramidVictory.titleFor(8,${JSON.stringify(language)})`),'title appears during its existing cue');
        await audit(`victory-${language}-${width}-${completed}/${total}`,'.token-audit-victory');
        if(total===8)await shot(`victory-${language}-${width}`);
      }
      assert.equal(await ev('JSON.stringify(PyramidRun.snapshot())'),before,'visual rehearsal never awards a challenge');
    }
  }
  // Closing uses the token outline for its rising wave, at both resolutions.
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]});
  for(const language of ['ca','es']){
    for(const [width,height] of [[1920,1080],[1280,720]]){
      await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      await ev(`sessionStorage.setItem('pyramid-earned-progress-v2:1',JSON.stringify({completedIds:[2,1,8,3,5,12,4,6],previousIds:[2,1,8,3,5,12,4],lastCompleted:6,target:null}))`);
      await load('/final?charge=1',language);
      await until('!!document.getElementById("game-shell-frame").contentWindow.document.querySelector(".f-cinema")');
      await inside(`(()=>{if(w.document.getElementById('p-stage').dataset.autoPaused!=='true')w.postMessage({type:'pyramid-presentation-command',action:'pause'},location.origin);return true;})()`);
      await until('document.getElementById("game-shell-frame").contentWindow.document.getElementById("p-stage").dataset.autoPaused==="true"');
      const saved=await ev('JSON.stringify(PyramidRun.snapshot())');
      await inside('w.PyramidClosing.update(0)');
      assert.equal(await inside('w.document.querySelectorAll(".f-pyramid .brick.is-complete").length'),16);
      await inside('w.PyramidClosing.update(6200)');
      const lower=await inside('Number(w.document.querySelector(".f-awakening-wave").getAttribute("y"))');
      await inside('w.PyramidClosing.update(6900)');
      assert.ok(await inside('Number(w.document.querySelector(".f-awakening-wave").getAttribute("y"))')<lower);
      await inside('w.PyramidClosing.update(8000)');
      assert.equal(await inside('w.document.querySelectorAll(".f-pyramid .brick.is-complete").length'),18);
      assert.equal(await inside('w.document.querySelector(".f-awakening-rim").getAttribute("d")===w.document.querySelector(".pyramid-outline").getAttribute("d")'),true);
      assert.equal(await inside('[...w.document.querySelectorAll(".f-pyramid .progress-fill")].every(e=>Number(w.getComputedStyle(e).opacity)>.9)'),true);
      await shot(`closing-light-${language}-${width}`);
      for(const cue of await inside('w.PyramidClosing.cues')){
        await inside(`w.PyramidClosing.update(${(cue.startMs+cue.endMs)/2})`);
        const fit=await inside(`(()=>{const e=w.document.querySelector('.f-subtitle'),zone=w.document.querySelector('.f-subtitle-zone').getBoundingClientRect(),range=w.document.createRange();range.selectNodeContents(e);const lines=[...range.getClientRects()].filter(r=>r.width>0);return {text:e.textContent,lines:lines.length,inside:lines.every(r=>r.left>=zone.left-1&&r.right<=zone.right+1&&r.top>=zone.top-1&&r.bottom<=zone.bottom+1)};})()`);
        assert.equal(fit.text,cue.text);assert.ok(fit.lines<=2&&fit.inside,JSON.stringify(fit));
      }
      await inside('w.PyramidClosing.update(w.PyramidClosing.durationMs,true)');
      await audit(`photo-${language}-${width}`,'.f-cinema');await shot(`photo-${language}-${width}`);
      assert.equal(await ev('JSON.stringify(PyramidRun.snapshot())'),saved,'closing replay never writes progress');
    }
  }
  for(const language of ['ca','es','eng']){
    for(const [width,height] of [[1920,1080],[1280,720]]){
      await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
      await load('/videoIntro',language);
      const saved=await ev('JSON.stringify(PyramidRun.snapshot())');
      for(const screen of ['fragments','call','tools','hold']){
        await inside(`(()=>{const c=w.PyramidFlow.find(c=>c.kind==='opening');w.postMessage({type:'pyramid-presentation-command',action:'step',value:c.steps.indexOf('${screen}')},location.origin);return true;})()`);
        await until(`document.getElementById('game-shell-frame').contentWindow.document.querySelector('.p-screen:not(.j-leaving) .o-${screen}')`);
        await inside(`(()=>{if(w.document.getElementById('p-stage').dataset.autoPaused!=='true')w.postMessage({type:'pyramid-presentation-command',action:'pause'},location.origin);return true;})()`);
        await delay(500);
        await inside('Promise.all([...w.document.images].map(i=>i.decode()))');
        if(['fragments','call'].includes(screen)){
          const result=await inside(`(()=>{const c=w.PyramidFlow.find(c=>c.kind==='opening'),b=c.story.find(b=>b.id==='${screen}');w.PyramidOpening.updateSubtitle(c,c.steps.indexOf('${screen}'),'${language}',b.subtitles['${language}'].at(-1).endMs);return [...w.document.querySelectorAll('.p-screen:not(.j-leaving) .o-light-story .progress-fill')].map(e=>Number(w.getComputedStyle(e).opacity));})()`);
          assert.equal(result.length,18);assert.equal(result.filter(n=>n>0.001).length,screen==='fragments'?4:18);
        }
        await audit(`opening-${screen}-${language}-${width}`,'.p-screen:not(.j-leaving) .o-cinema');
        if(language==='ca')await shot(`opening-${screen}-${width}`);
      }
      assert.equal(await ev('JSON.stringify(PyramidRun.snapshot())'),saved,'opening light never awards progress');
    }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
  fs.writeFileSync(out+'/report.json',JSON.stringify({reports,errors,failed,checks:reports.length},null,2));
  console.log(JSON.stringify({checks:reports.length,errors,failed,out}));
}catch(e){console.error(e);await shot('failure').catch(()=>{});fs.writeFileSync(out+'/failure.json',JSON.stringify({error:String(e),reports,errors,failed},null,2));process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
