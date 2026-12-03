// Run victory_runtime_fixture.py first. Real templates/audio; simulated IO, no hardware.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8766',out=path.resolve(__dirname,'../output/codigo-sonoro-ondas');fs.mkdirSync(out,{recursive:true});
const profile=fs.mkdtempSync('/tmp/pyramid-opening-es-');
const chrome=cp.spawn('google-chrome',['--headless','--no-sandbox','--disable-gpu','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+profile,'--hide-scrollbars','--mute-audio','about:blank'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0;const pending=new Map(),errors=[],failed=[],checks=[];
function cmd(method,params={}){return new Promise((resolve,reject)=>{pending.set(++id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});}
async function ev(expression){const r=await cmd('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;}
const inside=expression=>ev(`(()=>{const w=document.getElementById('game-shell-frame').contentWindow;return (${expression});})()`);
async function until(expression){for(let i=0;i<240;i++){try{if(await ev(expression))return;}catch{}await delay(50);}throw Error('Timeout: '+expression);}
async function shot(name){const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/'+name+'.png',Buffer.from(r.data,'base64'));}
async function load(id,language='es'){
 await cmd('Page.navigate',{url:base+'/?session_id=1&shell_target='+encodeURIComponent('/puzzle/'+id+'?session_id=1&lang='+language)});
 await until(`!!document.getElementById('game-shell-frame')?.contentWindow.PyramidLevelVictory`);
 await inside('w.document.fonts.ready');await delay(400);
}
(async()=>{try{
 for(let i=0;i<120&&!fs.existsSync(profile+'/DevToolsActivePort');i++)await delay(50);
 const port=fs.readFileSync(profile+'/DevToolsActivePort','utf8').split('\n')[0],targets=await(await fetch('http://127.0.0.1:'+port+'/json')).json();
 ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(m.error):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push(m.params.response.url);});
 await cmd('Page.enable');await cmd('Runtime.enable');await cmd('Network.enable');


 const push=payload=>inside(`w.auditPush(${JSON.stringify({puzzle_id:4,...payload})})`);
 async function audit(label,sequence,sample=false,reduced=false){
  await delay(300);
  const r=await inside(`(()=>{
   const d=w.document,root=d.querySelector('#progress-section'),bounds=root.getBoundingClientRect(),scale=bounds.width/root.offsetWidth;
   const shown=e=>e.getBoundingClientRect().width>0&&w.getComputedStyle(e).visibility!=='hidden';
   const slots=[...d.querySelectorAll('.progress-box')].filter(shown),bars=[...d.querySelectorAll('.sample-wave-bars i')];
   return {sample:root.classList.contains('sample-active'),slots:slots.map(e=>e.dataset.label||''),
    styles:slots.map(e=>{const s=w.getComputedStyle(e,'::before');return {mask:s.maskImage,color:s.backgroundColor,opacity:s.opacity}}),
    clipping:slots.filter(e=>{const b=e.getBoundingClientRect(),s=w.getComputedStyle(e,'::before'),top=b.top+parseFloat(s.top)*scale-parseFloat(s.height)*scale/2;return top<bounds.top-1||b.right>bounds.right+1||b.left<bounds.left-1;}).length,
    bars:bars.length,moving:bars.some(e=>w.getComputedStyle(e).animationName!=='none'),
    waveOverflow:bars.some(e=>{const b=e.getBoundingClientRect();return b.left<bounds.left||b.right>bounds.right||b.top<bounds.top||b.bottom>bounds.bottom}),
    nextGreen:d.querySelector('#puzzle4-shell').classList.contains('is-recording'),
    oldWaves:d.querySelectorAll('.sample-wave-a,.sample-wave-b,.sample-wave-core').length,
    legacySlotClip:slots.some(e=>w.getComputedStyle(e,'::before').clipPath!=='none'),
    aria:d.querySelector('#sample-wave-visual').getAttribute('aria-hidden')};})()`);
  assert.equal(r.sample,sample);assert.equal(r.bars,12);assert.equal(r.moving,sample&&!reduced);
  assert.equal(r.clipping,0,label);assert.equal(r.waveOverflow,false,label);assert.equal(r.oldWaves,0);assert.equal(r.legacySlotClip,false);assert.equal(r.aria,'true');
  if(!sample){assert.deepEqual(r.slots.slice(0,sequence.length),sequence);assert.ok(r.styles.every(s=>s.mask.includes('ondas-sonoras.svg')));}
  else assert.deepEqual(r.slots,[]);
  checks.push({label,...r});return r;
 }
 for(const language of ['es','ca','eng'])for(const [width,height]of [[1920,1080],[1280,720]]){
  await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await load(4,language);
  await push({streak:-1,playing_sample:true,storing:false,played_sequence:[]});await audit(`sample-${language}-${width}`,[],true);if(language==='es')await shot('cancion-'+width);
  await push({streak:0,playing_sample:false,storing:false,played_sequence:[]});await audit(`empty-${language}-${width}`,[]);
  await push({streak:0,playing_sample:false,storing:true,played_sequence:['5','1']});assert.equal((await audit(`record-${language}-${width}`,['5','1'])).nextGreen,true);if(language==='es')await shot('fragmentos-4-'+width);
  await push({streak:0,playing_sample:false,storing:true,played_sequence:['5','2','8','3'],validation_feedback:false});let r=await audit(`wrong-${language}-${width}`,['5','2','8','3']);assert.equal(r.styles[1].color,'rgb(255, 79, 109)');assert.notEqual(r.styles[0].color,r.styles[1].color);
  await push({streak:0,playing_sample:false,storing:true,played_sequence:['5','1','8','3'],validation_feedback:true});r=await audit(`correct-${language}-${width}`,['5','1','8','3']);assert.ok(r.styles.every(s=>s.color==='rgb(45, 255, 155)'));
  await push({streak:1,playing_sample:false,storing:true,played_sequence:[]});
  await push({streak:1,playing_sample:false,storing:true,played_sequence:['6','1','0','9','8','4','2']});await audit(`eight-${language}-${width}`,['6','1','0','9','8','4','2']);if(language==='es')await shot('fragmentos-8-'+width);
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await push({streak:-1,playing_sample:true,storing:false,played_sequence:[]});await audit(`reduced-${language}-${width}`,[],true,true);
  await cmd('Emulation.setEmulatedMedia',{features:[]});
 }
 assert.deepEqual(errors,[]);assert.deepEqual(failed.filter(x=>!x.endsWith('/favicon.ico')),[]);
 fs.writeFileSync(out+'/verification.json',JSON.stringify({checks,errors,failed},null,2));console.log('Verified '+checks.length+' music wave states at both resolutions, all languages. '+out);
}catch(e){console.error(e);process.exitCode=1;}finally{ws?.close();chrome.kill();}})();
