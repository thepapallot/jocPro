const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){
 const context=vm.createContext({window:{},URL,document:{currentScript:{src:'http://localhost/static/js/presentation-story.js'}}});
 for(const file of ['presentation-recordings.js','presentation-story.js','presentation-closing.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/js',file),'utf8'),context);
 return context.window;
}
test('historical recordings are not paired with the new electricity script',()=>{
 const w=setup();assert.ok(w.PyramidOpeningRecordings.ca);
 for(const lang of ['es','ca','eng']){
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
 assert.deepEqual(Array.from(s.beats.slice(-3),b=>b.id),['hold','team-name','team-name-shown']);
});
test('the mission, personal tokens and shared result are present without ranking or unlimited quiz claims',()=>{
 const {PyramidOpeningStory:s,PyramidClosing:closing}=setup();
 const script=s.beats.map(b=>b.voice.es).join(' ');
 assert.match(script,/poner en marcha La Pirámide/);assert.match(script,/un token por persona/);
 assert.doesNotMatch(script,/\b(pareja|ranking|clasificación|sin límite|partida|jugar)\b/);
 for(const lang of ['es','ca','eng']){assert.equal(closing.durationFor(lang),42000);assert.ok(closing.narrationFor(lang).length>120);}
});
