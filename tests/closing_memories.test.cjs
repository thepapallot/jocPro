const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(){
  const context=vm.createContext({window:{},URL,document:{currentScript:{src:'http://localhost/static/js/presentation-closing.js'}},PyramidLogo:{markup:({progress})=>`<svg class="pyramid-vector" data-progress="${progress}"></svg>`}});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/js/presentation-closing.js'),'utf8'),context);
  return context.window.PyramidClosing;
}
const plain=text=>text.replace(/\s+/g,' ').trim();
test('the cinematic narrative is concise and follows the proposal route',()=>{
  const api=setup();
  assert.equal(api.durationFor('es'),50000);
  assert.equal(api.narrationFor('es'),'Está en marcha. Habéis puesto en marcha La Pirámide. Habéis seguido señales, buscado combinaciones y recordado. Habéis compartido lo que sabíais, contado cada segundo y coordinado vuestras acciones. Habéis escuchado cada fragmento. Lo que descubría una persona podía ayudar a otra a avanzar. Diez terminales. Un único equipo. Ahora toca conocer vuestro resultado conjunto.');
});
test('the actual route controls memories and narration; absent and duplicate trials are omitted',()=>{
  const api=setup(),config={puzzleOrder:[8,5,1,3,2,12,4,6]};
  assert.deepEqual(Array.from(api.storyFor('es',config).shots.filter(s=>s.puzzleId),s=>s.puzzleId),[8,5,1,3,2,12,4]);
  assert.match(api.narrationFor('es',config),/Habéis recordado, contado cada segundo y buscado combinaciones\./);
  for(const order of [[],[2],[4,8],[3,3,11,6,9],[12,5,2,8]]){
    const c={puzzleOrder:order},story=api.storyFor('es',c),ids=Array.from(story.shots.filter(s=>s.puzzleId),s=>s.puzzleId);
    assert.deepEqual(ids,[...new Set(order.filter(id=>[2,1,8,3,5,12,4].includes(id)))]);
    assert.equal(story.durationMs,34000+ids.reduce((sum,id)=>sum+({2:2200,1:2400,8:2200,3:2000,5:1800,12:2400,4:3000}[id]),0));
    if(!order.includes(3))assert.ok(story.shots.every(s=>s.id!=='quiz'));
    assert.ok(!/\. (y|i|and)\b/.test(api.narrationFor('es',c)));
  }
});
test('localized cues follow the same clock, preserve words and stay within two subtitle lines',()=>{
  const api=setup();
  for(const lang of ['es','ca','eng'])for(const order of [[8,5,1,3,2,12,4,6],[2,8,6],[]]){
    const c={puzzleOrder:order},story=api.storyFor(lang,c);let end=0;
    for(const shot of story.shots){assert.equal(shot.startMs,end);assert.ok(shot.endMs>shot.startMs);end=shot.endMs;}
    assert.equal(end,api.durationFor(lang,c));
    assert.equal(api.subtitleAt(0,lang,c),'');assert.equal(api.subtitleAt(end,lang,c),'');
    for(const cue of story.cues){
      assert.equal(api.subtitleAt(cue.startMs,lang,c),cue.text);
      assert.ok(cue.text.split('\n').length<=2);
      assert.ok(cue.text.split('\n').every(line=>line.length<=56),cue.text);
    }
    assert.equal(plain(story.cues.map(cue=>cue.text).join(' ')),api.narrationFor(lang,c));
    if(lang==='es'&&order.length===8){assert.match(api.recording(lang,c).src,/final-es\.mp3$/);assert.equal(story.durationMs,40354);}else assert.equal(api.recording(lang,c),null,'voice is restricted to its recorded language and route');
  }
});
test('the active route script files match the player and GM narration',()=>{
  const api=setup(),config={puzzleOrder:[8,5,1,3,2,12,4,6]};
  for(const lang of ['es','ca','eng'])assert.equal(plain(fs.readFileSync(path.join(__dirname,`../docs/audio/cierre-electricidad-${lang}.txt`),'utf8')),api.narrationFor(lang,config));
});
test('the montage reuses active images and preserves partial progress without manufactured scores',()=>{
  const api=setup(),config={completed:6,previous:5,total:8,puzzleOrder:[8,1,4,6]};
  const html=api.markup(config,'cover','es');
  assert.match(html,/data-before="62.5" data-after="75"/);
  assert.match(html,/data-route="8,1,4"/);
  assert.doesNotMatch(html,/data-recall="(?:snake|quiz|buttons|time)"/);
  assert.doesNotMatch(html,/r-result-coin[^>]*>\d|prueba de campo|ranking|fetch\(/);
  for(const match of html.matchAll(/(?:src|href)="(http[^\"]+)"/g))assert.ok(fs.existsSync(path.join(__dirname,'..',new URL(match[1]).pathname)),match[1]);
  const photo=api.markup(config,'thanks','es');
  assert.doesNotMatch(photo,/data-recall-puzzle/);
  assert.match(photo,/adn-games\.svg/);
});

test('Spanish voice cues use the supplied media clock and never leak into a different route',()=>{
  const api=setup(),config={puzzleOrder:[8,5,1,3,2,12,4,6]},story=api.storyFor('es',config),voice=api.recording('es',config);
  assert.equal(voice.durationMs,30354);assert.equal(story.durationMs,10000+voice.durationMs);
  assert.equal(api.subtitleAt(11200,'es',config),'Está en marcha.');
  assert.equal(api.subtitleAt(11700,'es',config),'');
  assert.equal(api.subtitleAt(35600,'es',config),'Un único equipo.');
  assert.equal(story.teamTitleMs,35540);
  assert.equal(api.recording('es',{puzzleOrder:[2,1,8,3,5,12,4]}),null);
  assert.equal(api.recording('ca',config),null);assert.equal(api.recording('eng',config),null);
  const vtt=fs.readFileSync(path.join(__dirname,'../docs/audio/cierre-electricidad-es.vtt'),'utf8');
  for(const cue of story.cues)assert.ok(vtt.includes(new Date(cue.startMs).toISOString().slice(11,23)+' --> '+new Date(cue.endMs).toISOString().slice(11,23)+'\n'+cue.text));
});

test('team photo and result artwork remain available alongside the recorded cinematic finale',()=>{
  const api=setup(),config={completed:6,total:8,puzzleOrder:[8,5,1,3,2,12,4,6]};
  for(const lang of ['es','ca','eng']){
    const photo=api.photoMarkup(config,lang);
    assert.match(photo,/class="f-photo-team"/);
    assert.match(photo,/class="f-photo-total">—</);
    assert.match(photo,/data-progress="75"/);
    assert.match(photo,/adn-games\.svg/);
  }
  assert.match(api.resultArt(8),/alpha-red\.png/);
  assert.match(api.recording('es',config).src,/final-es\.mp3$/);
  assert.equal(api.durationFor('es',config),40354);
});
