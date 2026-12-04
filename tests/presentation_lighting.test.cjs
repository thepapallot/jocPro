const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup(){
 const subtitle={textContent:''};
 const context=vm.createContext({window:{},URL,document:{currentScript:{src:'http://localhost/static/js/presentation-opening.js'},querySelector:selector=>selector.endsWith(' .o-subtitle')?subtitle:null}});
 context.PyramidLogo={markup:({progress})=>`<svg data-progress="${progress}"></svg>`};
 for(const file of ['presentation-story.js','presentation-opening.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../static/js',file),'utf8'),context);
 return {story:context.window.PyramidOpeningStory,opening:context.window.PyramidOpening,subtitle};
}
test('opening keeps the bulb off and does not manufacture completed progress',()=>{
 const {story,opening}=setup();
 const c={kind:'opening',story:story.beats,steps:story.beats.map(b=>b.id),assets:{token:'token.webp',terminal:'terminal.png'}};
 for(const lang of ['es','ca','eng'])for(const b of story.beats.filter(b=>b.id!=='team-name-shown')){
  const html=opening.markup(c,b.id,lang);
  assert.doesNotMatch(html,/bombilla-encendida|is-complete|data-progress="[1-9]/);
  if(b.id==='need')assert.match(html,/bombilla-apagada/);
  if(b.id==='prototype')assert.match(html,/laboratorio/);
 }
});
test('subtitle seeking restores the same phrase and saved-name screen stays silent',()=>{
 const {story,opening,subtitle}=setup();
 const c={kind:'opening',story:story.beats,steps:story.beats.map(b=>b.id)};
 for(const lang of ['es','ca','eng']){
  opening.updateSubtitle(c,0,lang,1000);const first=subtitle.textContent;
  opening.updateSubtitle(c,0,lang,13000);opening.updateSubtitle(c,0,lang,1000);assert.equal(subtitle.textContent,first);
  opening.updateSubtitle(c,c.steps.indexOf('team-name-shown'),lang,5000);assert.equal(subtitle.textContent,'');
 }
});
test('the opening route uses real illustrations instead of circular dot markers',()=>{
 const {story,opening}=setup();
 const c={kind:'opening',story:story.beats,journey:{pre:[2,1,8],trivialId:3,post:[5,12,4]}};
 const html=opening.markup(c,'journey','es');
 assert.doesNotMatch(html,/e-timeline-dot/);
 const images=[...html.matchAll(/<img src="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(images.length,6);
 for(const src of images){
  const file=path.join(__dirname,'..',new URL(src).pathname);
  assert.ok(fs.existsSync(file),'active route illustration exists: '+src);
 }
 assert.match(html,/quiz\.svg/);assert.match(html,/token-principal\.webp/);assert.match(html,/points-medallion\.svg/);
});
