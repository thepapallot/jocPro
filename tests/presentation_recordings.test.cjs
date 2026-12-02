const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){
 const context=vm.createContext({window:{},URL,document:{currentScript:{src:'http://localhost/static/js/presentation-story.js'}}});
 for(const file of ['presentation-recordings.js','presentation-story.js','presentation-closing.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/js',file),'utf8'),context);
 return context.window;
}
test('the supplied Spanish recording is active and historical recordings stay archived',()=>{
 const w=setup();assert.ok(w.PyramidOpeningRecordings.ca);
 assert.match(w.PyramidOpeningStory.recording('es').src,/\/intro-es\.mp3$/);
 for(const lang of ['ca','eng']){
  assert.equal(w.PyramidOpeningStory.recording(lang),null);
  assert.equal(w.PyramidClosing.recording(lang),null);
 }
});
test('provisional subtitles preserve every spoken word, have two lines and stop before GM-only instructions',()=>{
 const {PyramidOpeningStory:s}=setup();
 for(const lang of ['es','ca','eng'])for(const beat of s.beats){
  const cues=beat.subtitles[lang];
  if(!beat.seconds){assert.equal(cues.length,0);continue;}
  assert.equal(cues.map(c=>c.text.replaceAll('\n',' ')).join(' '),beat.voice[lang]);
  let end=0;
  for(const cue of cues){assert.equal(cue.startMs,end);assert.ok(cue.endMs>cue.startMs);end=cue.endMs;assert.ok(cue.text.split('\n').length<=2);assert.ok(cue.text.split('\n').every(l=>l.length<=56));assert.equal(s.subtitleAt(beat,lang,cue.startMs),cue.text);}
  assert.equal(end,s.duration(beat,lang));
 }
 assert.deepEqual(Array.from(s.beats.slice(-3),b=>b.id),['call','team-name','team-name-shown']);
});
test('the supplied mission, shared result and team decision are present without ranking or unlimited quiz claims',()=>{
 const {PyramidOpeningStory:s,PyramidClosing:closing}=setup();
 const script=s.beats.map(b=>b.voice.es).join(' ');
 assert.match(script,/poner en marcha La Pirámide/);assert.match(script,/Escoger un nombre/);
 assert.ok(s.beats.every(b=>!['tokens','tools','hold'].includes(b.id)));
 assert.doesNotMatch(script,/\b(pareja|ranking|clasificación|sin límite|partida|jugar)\b/);
 for(const lang of ['es','ca','eng']){assert.equal(closing.durationFor(lang),50000);assert.ok(closing.narrationFor(lang).length>120);}
});
test('recorded Spanish cues preserve the approved script and follow one continuous audio clock',()=>{
 const {PyramidOpeningStory:s}=setup(),r=s.recording('es');let end=0;
 for(const b of s.beats.filter(b=>b.seconds)){
  const timing=r.beats[b.id];assert.equal(timing.startMs,end);
  assert.equal(timing.endMs-timing.startMs,s.duration(b,'es'));
  assert.equal(timing.cues.map(c=>c.text.replaceAll('\n',' ')).join(' '),b.voice.es);
  assert.equal(s.subtitleAt(b,'es',timing.cues.at(-1).startMs-timing.startMs),timing.cues.at(-1).text);
  end=timing.endMs;
 }
 assert.equal(end,r.durationMs);assert.equal(r.durationMs,102426);
 assert.equal(s.beats.find(b=>b.id==='team-name').holdAfter,true);
});
test('custom routes without QUIZ skip its audio passage and subtitles without changing later timestamps',()=>{
 const {PyramidOpeningStory:s}=setup(),journey={trivialId:null};
 const r=s.recording('es',journey),normal=s.recording('es');
 assert.equal(s.recording('es',journey),r,'stable profile preserves the Audio instance between screens');
 assert.equal(r.beats.points.endMs,normal.beats.points.quizStartMs);
 assert.equal(r.beats.finale.startMs,normal.beats.finale.startMs);
 const point=s.forJourney(journey).find(b=>b.id==='points');
 for(const lang of ['es','ca','eng']){
  assert.doesNotMatch(point.voice[lang],/QUIZ/);
  assert.equal(point.subtitles[lang].map(c=>c.text.replaceAll('\n',' ')).join(' '),point.voice[lang]);
 }
});
