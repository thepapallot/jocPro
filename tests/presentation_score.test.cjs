const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function setup(response,reduced=false){
 const callbacks=new Map(),errors=[];let serial=0;
 const value={textContent:'—',style:{}},status={textContent:'',style:{}},list={innerHTML:''},breakdown={hidden:true};
 const node=()=>({dataset:{},style:{setProperty(){}},children:[],append(...items){this.children.push(...items);},replaceChildren(){this.children=[];},setAttribute(){}});
 const nodes={'.f-score-value':value,'.f-score-status':status,'.f-score-route':node(),'.f-circuit path':node(),h2:node()};
 const root={...node(),classList:{toggle(){}},querySelector:s=>nodes[s]};
 const context={document:{createElement:node},window:{PyramidClosing:{resultArt:()=>''}},AbortController,Intl,console:{error:(...args)=>errors.push(args)},matchMedia:()=>({matches:reduced}),
   fetch:async()=>response,requestAnimationFrame:fn=>{callbacks.set(++serial,fn);return serial;},cancelAnimationFrame:id=>callbacks.delete(id)};
 for(const file of ['puzzle-names.js','presentation-score.js'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../static/js',file),'utf8'),context);
 return {api:context.window.PyramidScore,root,value,status,list,breakdown,errors,context,tick(ms){const work=[...callbacks.values()];callbacks.clear();work.forEach(fn=>fn(ms));}};
}
const result=points=>({session:{session_id:7},puzzles:points.map(([puzzle_num,total_points])=>({session_id:7,puzzle_num,total_points}))});
const ok=data=>({ok:true,json:async()=>data});
test('competition screen distinguishes podium, ranking and unknown teams',async()=>{
 const create=()=>({children:[],style:{},textContent:'',append(...children){this.children.push(...children);}});
 async function render(data){
  const heading=create(),status=create(),list=create(),classes=[];
  const root={isConnected:true,classList:{toggle:(name,on)=>{if(on)classes.push(name);}},querySelector:s=>({h1:heading,'.competition-status':status,'.competition-list':list}[s])};
  const context={window:{PyramidFinaleEffects:{create:()=>({render(){}})}},performance,matchMedia:()=>({matches:true}),document:{createElement:create},fetch:async()=>ok(data),Intl,console};
  const query=root.querySelector;
  root.querySelector=s=>s==='canvas'?{isConnected:true,closest:()=>null}:query(s);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../static/js/presentation-competition.js'),'utf8'),context);
  await context.window.PyramidCompetition.mount(root,1,'ca');
  return {heading,status,list,classes};
 }
 const podium=await render({team_count:3,ranking:[{rank:1,team_name:'Equip <A>',points:20}]});
 assert.equal(podium.heading.textContent,'PODI');
 assert.equal(podium.status.textContent,'Provisional · 1/3');
 assert.deepEqual(podium.classes,['competition-podium']);
 assert.equal(podium.list.children.length,3);
 assert.equal(podium.list.children[0].children[1].textContent,'Equip <A>');
 assert.equal(podium.list.children[1].children[1].textContent,'?');
 const ranking=await render({team_count:10,ranking:[]});
 assert.equal(ranking.heading.textContent,'CLASSIFICACIÓ');
 assert.equal(ranking.list.children.length,10);
 assert.deepEqual(ranking.classes,[]);
 const tied=await render({team_count:2,ranking:['A','B'].map(team_name=>({team_name,rank:1,points:42}))});
 assert.equal(tied.status.textContent,'Resultat final');
 assert.ok(tied.list.children.every(row=>row.className.includes('is-first')));
});
test('final tally reuses the authorized points coin, without replacing the number',()=>{
 const {api}=setup();
 assert.match(api.markup('ca'),/images\/shared\/gameplay\/points-medallion\.svg/);
 assert.match(api.markup('ca'),/f-score-value/);
 assert.match(api.markup('ca'),/El vostre resultat conjunt/);
});
test('sums only recorded points in the addressed session, excluding practice and unscored rounds',()=>{
 const {api}=setup();
 assert.equal(api.resultsFor(result([[11,999],[4,null],[4,85],[2,80],[3,140],[6,0]]),7,11).total,305);
 assert.equal(api.resultsFor(result([]),7,11).total,0);
 assert.throws(()=>api.resultsFor(result([[2,80]]),8,11),/partida/);
 const mixed=result([[2,80]]);mixed.puzzles[0].session_id=8;
 assert.throws(()=>api.resultsFor(mixed,7,11),/otra partida/);
 for(const value of [-1,undefined,'80',NaN,1.5])assert.throws(()=>api.resultsFor(result([[2,value]]),7,11),/no válida/);
});
test('spotlights overlap and the combined total only counts after the discharge',()=>{
 const {api}=setup();let previous=0;
 const plan=api.revealPlan(api.resultsFor(result([[8,80],[5,0],[4,20],[6,50]]),7,11,[8,5,1,3,2,12,4,6]).rows);
 assert.deepEqual(Array.from(plan,row=>row.start-plan[0].start),[0,2200,4400,6600,8800,11000,13200,15400]);
 assert.ok(plan.every(row=>row.exit-row.charged===942));
 assert.equal(api.countMs-plan[0].start,24000);
 assert.ok(plan[0].end>plan[1].start&&plan[7].end<plan[0].launch);
 for(let ms=0;ms<=20000;ms+=20){const value=api.valueAt(plan,ms);assert.ok(value>=previous&&value<=150);previous=value;}
 assert.equal(api.valueAt(plan,17800),0);assert.equal(api.valueAt(plan,20000),150);
});
test('mount loads real results, pauses its clock, lands exactly and replays without writes',async()=>{
 const h=setup(ok(result([[2,80],[3,140]])));
 await h.api.mount(h.root,7,11,'ca',()=>{});
 h.tick(0);assert.equal(h.value.textContent,'0');
 const first=h.root.querySelector('.f-score-route').children[0];
 h.tick(700);assert.ok(Number(first.children[2].textContent)>0);assert.equal(h.value.textContent,'0');
 h.api.pause(true);const frozen=first.style.transform;h.tick(4000);assert.equal(first.style.transform,frozen);
 h.api.pause(false);h.tick(5000);h.tick(17500);
 assert.equal(h.value.textContent,'220');assert.equal(h.root.dataset.state,'complete');
 await h.api.mount(h.root,7,11,'es',()=>{});h.tick(9000);assert.equal(h.value.textContent,'0');
 h.tick(24000);assert.equal(h.value.textContent,'220');
});
test('reduced motion presents the exact stable result immediately, including zero',async()=>{
 for(const points of [0,749]){
  const h=setup(ok(result([[2,points]])),true);await h.api.mount(h.root,7,11,'eng',()=>{});h.tick(0);
  assert.equal(h.value.textContent,String(points));assert.equal(h.root.dataset.state,'complete');
 }
});
test('missing session, failed query and invalid results are reported, never shown as zero',async()=>{
 for(const [id,response] of [[null,ok(result([]))],[7,{ok:false,status:503}],[7,ok(result([[2,-1]]))]]){
  const h=setup(response);await h.api.mount(h.root,id,11,'ca',()=>{});
  assert.equal(h.value.textContent,'—');assert.equal(h.root.dataset.state,'error');assert.ok(h.api.issue);assert.equal(h.errors.length,1);
 }
});
test('leaving during a pending load cannot start an obsolete animation',async()=>{
 const h=setup();let finish;
 h.context.fetch=()=>new Promise(resolve=>{finish=resolve;});
 const work=h.api.mount(h.root,7,11,'ca',()=>{throw Error('obsolete notification');});
 h.api.stop();finish(ok(result([[2,80]])));await work;
 h.tick(5000);assert.equal(h.value.textContent,'—');
});

test('photo shows the saved team name and exact session points without a count-up',async()=>{
 const data=result([[11,999],[4,85],[4,10],[6,90]]);
 data.session.team_name='L’Equip del Llamp <3';
 const h=setup(ok(data));
 const name={textContent:'Equip de La Piràmide',style:{setProperty(){}}};
 const nodes={'.f-photo-team':name,'.f-photo-total':h.value,'.f-photo-status':h.status};
 h.root.querySelector=s=>nodes[s];
 await h.api.mountPhoto(h.root,7,11,'ca','Nom anterior',()=>{});
 assert.equal(name.textContent,data.session.team_name);
 assert.equal(h.value.textContent,'185');
 assert.equal(h.root.dataset.state,'complete');
 h.tick(1000);assert.equal(h.value.textContent,'185');
});

test('photo keeps the current team name but never fabricates a score when loading fails',async()=>{
 const h=setup(ok(result([[6,90]])));
 const name={textContent:'',style:{setProperty(){}}};
 const nodes={'.f-photo-team':name,'.f-photo-total':h.value,'.f-photo-status':h.status};
 h.root.querySelector=s=>nodes[s];
 await h.api.mountPhoto(h.root,8,11,'ca','Equip actual',()=>{});
 assert.equal(name.textContent,'Equip actual');
 assert.equal(h.value.textContent,'—');
 assert.equal(h.root.dataset.state,'error');
 assert.ok(h.status.textContent&&h.api.issue);
});

test('summary groups points by challenge, preserves route order and includes ties',()=>{
 const {api}=setup();
 const input=result([[11,999],[6,90],[4,null],[4,35],[4,55],[2,0],[9,40]]);
 const {total,rows}=api.resultsFor(input,7,11,[2,3,4,6]);
 assert.equal(total,220);
 assert.deepEqual(Array.from(rows,r=>[r.puzzleId,r.points,r.best]),[
  [2,0,false],[3,null,false],[4,90,true],[6,90,true],[9,40,false]
 ]);
 assert.equal(api.resultsFor(result([[2,0]]),7,11,[2,3]).rows.some(r=>r.best),false);
});
test('visual summary displays each recorded result and missing state, but never the total',async()=>{
 for(const [language,missing] of [['ca','Sense resultat registrat'],['es','Sin resultado registrado'],['eng','No recorded result']]){
  const h=setup(ok(result([[2,0],[6,90],[6,10]])),true);
  const node=()=>({children:[],dataset:{},style:{},textContent:'',append(...children){this.children.push(...children);},setAttribute(){}});
  const grid=node(),status=node(),root={dataset:{},querySelector:s=>({'.e-recap-grid':grid,'.e-recap-status':status})[s]};
  h.context.document={createElement:node};h.context.window.PyramidClosing={resultArt:id=>`<img data-art="${id}">`};
  await h.api.mountSummary(root,7,11,[2,3,6],language,()=>{});
  assert.equal(root.dataset.state,'complete');assert.equal(status.hidden,true);
  assert.deepEqual(grid.children.map(r=>r.dataset.puzzle),[2,3,6]);
  assert.deepEqual(grid.children.map(r=>r.children[2].children[0].textContent),['0','—','100']);
  assert.equal(grid.children[1].children[2].children[1].textContent,missing);
  assert.match(grid.children[0].children[0].innerHTML,/data-art="2"/);
  assert.doesNotMatch(h.api.summaryMarkup(language),/e-recap-foot|[Tt]otal/);
  assert.doesNotMatch(h.api.markup(language),/f-score-breakdown|f-score-list/);
 }
});


test('summary follows configured order, aggregates repeated records and distinguishes zero from missing',()=>{
 const {api}=setup();
 const data=result([[11,999],[4,null],[4,85],[4,10],[3,140],[6,0],[12,null]]);
 const summary=api.resultsFor(data,7,11,[2,3,4,12,6]);
 assert.equal(summary.total,235);
 assert.deepEqual(Array.from(summary.rows,({puzzleId,points})=>({puzzleId,points})),[{puzzleId:2,points:null},{puzzleId:3,points:140},{puzzleId:4,points:95},{puzzleId:12,points:null},{puzzleId:6,points:0}]);
 assert.throws(()=>api.resultsFor(data,8,11,[2,3,4,12,6]),/partida/);
 assert.equal(summary.rows.reduce((n,r)=>n+(r.points||0),0),summary.total);
});
