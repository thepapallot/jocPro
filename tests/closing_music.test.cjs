const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){
 const audios=[],background={paused:false,suspend(){this.paused=true;},resume(){this.paused=false;return Promise.resolve();}};
 class Audio{
  constructor(src){Object.assign(this,{src,currentTime:0,paused:true,readyState:4,events:{}});audios.push(this);}
  addEventListener(name,fn){this.events[name]=fn;}
  play(){this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
  load(){this.error=null;}
 }
 const window={top:{BGM:background}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../static/js/presentation-closing.js'),'utf8'),{window,Audio,URL,document:{currentScript:{src:'http://localhost/static/js/presentation-closing.js'}}});
 return {api:window.PyramidClosing,audios,background,config:{kind:'closing',steps:['film','thanks']}};
}
test('finale replaces the background; pause keeps position, replay restarts, photo continues',()=>{
 const h=setup(),{api,config}=h;
 api.sound(config,0,false,true,'ca');
 const score=h.audios.find(a=>a.src.endsWith('final-victoria.mp3'));
 assert.ok(score);assert.equal(h.background.paused,true);assert.equal(score.paused,false);
 score.currentTime=23;api.sound(config,0,true,false,'ca');assert.equal(score.paused,true);
 api.sound(config,0,false,false,'ca');assert.equal(score.currentTime,23);assert.equal(score.paused,false);
 api.sound(config,1,false,true,'ca');assert.equal(score.currentTime,23);assert.equal(score.volume,.22);
 api.sound(config,0,false,true,'ca');assert.equal(score.currentTime,0);
 api.stop();assert.equal(score.paused,true);assert.equal(h.background.paused,false);
});
test('cinematic music builds, breathes before the reveal and reports missing audio',()=>{
 const {api,config,audios}=setup();api.sound(config,0,false,true,'ca');
 const story=api.storyFor('es'),team=story.teamTitleMs;
 assert.ok(api.musicLevel(8000)>api.musicLevel(10000));
 assert.ok(api.musicLevel(team-700)>api.musicLevel(team+350));
 assert.ok(api.musicLevel(team+1700)>api.musicLevel(team+350));
 const score=audios.find(a=>a.src.endsWith('final-victoria.mp3'));
 score.events.error();assert.match(api.issue,/final-victoria.mp3/);
});
test('score reveal continues victory music without replaying the charge',()=>{
 const {api,config,audios}=setup();config.steps=['cover','score','thanks'];
 api.sound(config,0,false,true,'ca');
 const music=audios.find(a=>a.src.endsWith('final-victoria.mp3'));
 music.currentTime=63;
 api.sound(config,1,false,true,'ca');
 assert.equal(music.currentTime,63);assert.equal(music.volume,.22);
 assert.equal(audios.find(a=>a.src.endsWith('final-charge.wav')).paused,true);
});
