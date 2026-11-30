const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function setup(){
 const subtitle={textContent:''};
 const context=vm.createContext({window:{},URL,document:{currentScript:{src:'http://localhost/static/js/presentation-opening.js'},querySelector:()=>subtitle}});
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
  if(['need','finale'].includes(b.id))assert.match(html,/bombilla-apagada/);
  if(b.id==='prototype')assert.match(html,/laboratorio/);
 }
});
test('subtitle seeking restores the same phrase and token handout stays silent',()=>{
 const {story,opening,subtitle}=setup();
 const c={kind:'opening',story:story.beats,steps:story.beats.map(b=>b.id)};
 for(const lang of ['es','ca','eng']){
  opening.updateSubtitle(c,0,lang,1000);const first=subtitle.textContent;
  opening.updateSubtitle(c,0,lang,13000);opening.updateSubtitle(c,0,lang,1000);assert.equal(subtitle.textContent,first);
  opening.updateSubtitle(c,c.steps.indexOf('hold'),lang,5000);assert.equal(subtitle.textContent,'');
 }
});
