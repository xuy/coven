'use strict';
const $=id=>document.getElementById(id),{sources,logs,data}=pack;
const L=req('link'),D=req('design'),P=req('policy'),S=req('stream');
const staff=P.staffing(sources.reviews);
const names={pooled:'All teams',own:'Team history',recent:'Last three dates',transition:'Simple transition',bestSingle:'Best single',greedy:'Greedy blend',winner:'Selected blend',portfolio:'Review portfolio'};
const pct=x=>(100*x).toFixed(1)+'%',num=x=>x.toFixed(4);
function el(parent,tag,t='',cls=''){const a=document.createElement(tag);a.textContent=t;a.className=cls;parent.appendChild(a);return a}
function replace(id){const n=$(id);n.replaceChildren();return n}
function table(parent,headers,rows,highlight=[]){
 const wrap=el(parent,'div','','wide'),t=el(wrap,'table'),tr=el(t,'tr');
 for(const h of headers)el(tr,'th',h);
 for(const [i,row] of rows.entries()){
  const r=el(t,'tr','',highlight.includes(i)?'tint':'');
  for(const v of row){const c=el(r,'td');if(typeof v==='function')v(c);else c.textContent=v}
 }
 return t
}
function buttons(id,fn){
 const group=Array.from($(id).children);
 group.forEach((n,i)=>n.onclick=()=>{group.forEach(b=>b.classList.toggle('active',n===b));fn(i)})
}
function cards(id,array){
 const p=replace(id);
 for(const [i,[title,val,sub]] of array.entries()){
   const box=el(p,'div','',i===0?'dark':'card');el(box,'small',title);el(box,'div',val,'big');el(box,'p',sub)
 }
}
function bar(x){return c=>{c.className='barcol';const t=el(c,'div','','track');el(t,'i').style.width=(100*x)+'%'}}
let replay=logs.final,ties=logs.ties,day=1,shown=true;
const currentRule=()=>$('rule').value;
function combined(r,rule){
 const keys=rule.models,values=keys.map(k=>r.risk[k]);
 return values.reduce((a,b)=>a+b,0)/values.length
}
function replayPanel(){
 const transfer=$('department').value==='transfer';
 replay=transfer?logs.transfer:logs.final;
 ties=transfer?logs.transferTies:logs.ties;
 const r=replay.policy.find(p=>p.name===currentRule());
 const base=replay.policy.find(p=>p.name==='transition');
 cards('cards',[
 ['Captured by this rule',r.hits+' / '+replay.misses,'Low-output team-days found in '+r.slots+' diagnostic slots.'],
 ['Simple transition',base.hits+' / '+replay.misses,'Same budget and qualification rules.'],
 ['Feasible ceiling',replay.hindsight+' / '+replay.misses,'Best possible with outcomes known in advance.']
 ]);
 $('verdict').textContent=transfer?'The finishing records come from the same archive. The frozen portfolio found 15 cases and the simple transition rule found 19. The selected forecast also missed the team-history benchmark on probability error. No rules were refitted.':
 'Deployment gate failed. The locked portfolio needed 18 captures and found 13. The selected forecast improved on pooled and team-history loss. That improvement did not carry through to the portfolio’s allocation objective.';
 table(replace('scores'),['Rule','Capture','Precision','Mean under ties','Range','Tied dates'],replay.policy.map(p=>{
  const t=ties[p.name];return [names[p.name],p.hits,pct(p.precision),t.expected.toFixed(2),t.low+'–'+t.high,t.tiedDates]
 }),[replay.policy.indexOf(r)]);
 morning()
}
function morning(){
 const key=currentRule(),p=replay.policy.find(p=>p.name===key),d=replay.days[day],pick=d.picks[key],pair=pick.pair;
 const group=replace('datebar');
 for(const [i,dt]of replay.days.entries()){
   const b=el(group,'button',dt.date.slice(5,7)==='02'?'Feb':'Mar',i===day?'active':'');
   el(b,'b',dt.date.slice(-2));el(b,'em',shown?dt.picks[key].hits+'/2':'—');
   b.setAttribute('aria-label',dt.date);b.onclick=()=>{day=i;morning()}
 }
 $('date').textContent=d.date+' · '+d.rows.length+' teams';
 $('count').textContent=shown?pick.hits+' of 2 low':'Forecast only';
 $('pick').textContent='Teams '+pair.join(' and ');
 const rows=d.rows.slice().sort((a,b)=>combined(b,p)-combined(a,p)||a.team-b.team);
 table(replace('ranking'),['Team','Risk','','Output'],rows.map(r=>{
   const risk=combined(r,p);
   return ['T'+r.team,pct(risk),bar(risk),c=>el(c,'span',shown?r.y.toFixed(3):'—',shown&&r.flag?'warn':'')]
 }),rows.flatMap((r,i)=>pair.includes(r.team)?[i]:[]));
 const cert=staff.verify(...pair);
 $('legal').textContent=d.allowed+' of '+d.pairs+' pairs feasible';
 const ordered=d.rows.map(r=>({team:r.team,risk:{value:combined(r,p)}}));
 const raw=P.choose(P.choices(d.rows.map(x=>x.team),staff),ordered,['value'],'mean',false);
 const un=staff.verify(...raw.pair);
 $('blocked').textContent=un.allowed?'The top two also satisfy the staffing requirements. The assignments below adapt to each absence.':'The top two by score alone would be '+raw.pair.join(' and ')+'. They cannot both be covered with '+un.rejectedBy.map(x=>x.replace('Missing','M')).join(', ')+' absent.';
 table(replace('rosters'),['Availability','T'+pair[0],'T'+pair[1],'Plans'],cert.branches.map(b=>[b.roster==='Full'?'Full team':b.roster.replace('Missing','Without M'),...b.passing[0].map(x=>x.split(' ').pop()),b.passing.length]));
 const t=cert.branches[0];
 $('trace').textContent=t.trace.join('\n')+'\n'+t.evidence.checks.map(c=>'Overrun '+c.world.overrun+' min each → '+c.values.slack+' min left').join('\n')+'\n'+cert.branches.reduce((s,b)=>s+b.paths,0)+' assignment, order and duration cases checked.';
 const tie=ties[key].days[day];
 $('tieBox').textContent=tie.pairs+' equally ranked feasible '+(tie.pairs===1?'pair':'pairs')+'. '+(shown?'Depending on the tie-break, '+tie.least+' to '+tie.most+' low results would have been selected.':'Smaller team IDs win ties.');
 $('reveal').textContent=shown?'Hide outcomes':'Reveal outcomes';
}
for(const r of logs.final.policy)el($('rule'),'option',names[r.name]).value=r.name;
$('rule').value='portfolio';$('rule').onchange=$('department').onchange=replayPanel;
$('reveal').onclick=()=>{shown=!shown;morning()};
$('next').onclick=()=>{day=(day+1)%replay.days.length;morning()};
$('jump').onclick=()=>$('bench').scrollIntoView?.({behavior:'smooth'});
// Model selection and a minimal distinguishing prefix
const finalists=logs.search.finalists;
table(replace('loss'),['Program','Validation','Test'],['pooled','own','transition','bestSingle','greedy','winner'].map(k=>[names[k],num(finalists[k].brier),num(logs.final.forecast[k].brier)]),[5]);
table(replace('frontier'),['Expression','Validation Brier'],logs.search.changes.map(x=>[x.key,x.brier.toFixed(6)]));
let bits=new Set([0,11]);
const demoModels=['transition','winner'].map(k=>S.compile(finalists[k].source));
function history(){
 const p=replace('bits'),h=S.clock(.7),{days,teams}=logs.separate;
 for(let i=0;i<12;i++){
  const b=el(p,'button','D'+(i+1),bits.has(i)?'active':'');
  el(b,'div',bits.has(i)?'.60':'.80');b.onclick=()=>{if(bits.has(i))bits.delete(i);else bits.add(i);history()};
  h.open(days[i],teams);h.close(new Map([[1,bits.has(i)?.6:.8],[2,.8],[7,.8]]))
 }
 const roster=h.open(days[12],teams),rr=roster.map(c=>({team:c.team,risk:{transition:demoModels[0].predict(c),winner:demoModels[1].predict(c)}}));
 const pairs=P.choices(teams,staff);
 const picks=['transition','winner'].map(k=>P.choose(pairs,rr,[k]).pair);
 table(replace('witness'),['Forecast','Team 1','Team 2','Team 7','Choice'],['transition','winner'].map((k,i)=>[names[k],...rr.map(r=>pct(r.risk[k])),picks[i].join(' + ')]));
 $('diff').textContent=picks[0].join()===picks[1].join()?'Same decision on this history.':'Different decisions on day 13. Each rule still needs team 7 to keep the pair feasible.'
}
$('restore').onclick=()=>{bits=new Set([0,11]);history()};
// Experimental design
const semantics={Pool:'Count all evidence once.',Repeat:'Count shared evidence three times.',Public:'Consider only shared evidence.',Reward:'Add the bonus to the evidence.',Chair:'Follow the chair.',Stop:'Stop at a sufficiently strong first signal.'};
const cache=new Map();let experiment,path=[];
function design(mode){
 if(!cache.has(mode))cache.set(mode,D.expand(sources.panel,mode?1:0,mode!==1));
 experiment=cache.get(mode);path=[];
 const x=experiment,cost=v=>Number.isFinite(v)?v:'—';
 cards('costs',[['Adaptive search',cost(x.tree.cost),'Minimum worst-case cost.'],['Greedy',cost(x.greedy.cost),'Best immediate split per cost.'],['Fixed menu',cost(x.fixed.cost),'All questions chosen in advance.']]);
 $('explain').textContent=mode===1?'Identification is impossible. Repeat and Public differ on just two questions. With one error, they can produce the same answer history. Try repair search.':mode===2?'The search tried 16 subsets of new questions. Adding Large, with shared +1 and private −4, separates Repeat and Public a third time. Acquisition costs 2 units once. The costs above cover administering questions only.':'Each of six rules predicts a unique pattern if all responses are accurate. Tolerating even one mistaken answer changes the problem.';
 const log=x.ledger.filter(o=>!o.depth);
 const target=replace('branchLog');
 if(log.length)table(target,['Root question','Status','Cost or bound'],log.map(o=>[o.probe,o.status,o.cost??'∞']));
 else el(target,'p','An indistinguishable pair rules out all question orders.');
 question()
}
function question(){
 let t=experiment.tree,total=0;
 const history=replace('path');
 for(const o of path){
  const p=experiment.probes[t.j];total+=p.cost;
  el(history,'div',p.label+' → '+(o?'A':'B')+' · '+p.cost,'muted');t=t.children[o]
 }
 el(history,'p','Total cost so far '+total);
 $('back').disabled=!path.length;
 const survivors=replace('survivors');
 for(const k of t.who){const p=el(survivors,'p');el(p,'b',k+'  ');el(p,'span',semantics[k],'muted')}
 const q=replace('question');$('answers').hidden=!t.children;
 if(!t.children){
   el(q,'h2',t.obstruction?'Ambiguous':t.who[0]||'Inconsistent');
   el(q,'p',t.obstruction?'No sequence guarantees a unique answer under this error budget.':'This result is conditional on the six proposed rules and the error allowance.');
   return
 }
 const pr=experiment.probes[t.j],u=pr.params;
 el(q,'h2',pr.label+' · cost '+pr.cost);el(q,'p','Shared points '+u.shared+' · private points '+u.private);
 el(q,'p','Bonus '+(u.bonus||0)+' · chair favors '+(u.chair>0?'A':'B')+' · '+(u.privateFirst?'private':'shared')+' evidence first.');
 el(q,'p','What did the panel choose?')
}
$('answerA').onclick=()=>{path.push(1);question()};$('answerB').onclick=()=>{path.push(0);question()};
$('back').onclick=()=>{path.pop();question()};$('resetPath').onclick=()=>{path=[];question()};
buttons('noise',design);
function describe(t,prefix=''){
 if(!t.children)return prefix+t.who.map(k=>names[k]||k).join(' or ');
 return prefix+t.probe+' selected?\n'+describe(t.children[0],prefix+'  No → ')+'\n'+describe(t.children[1],prefix+'  Yes → ')
}
$('policyTree').textContent=describe(logs.lock.audit.tree);
// Linking
function links(){
 const level=+$('threshold').value;
 $('level').textContent=level+'%';
 const plans=L.execute(sources.continuity.replace('>= .60','>= '+level/100),data.managers).reports[0].results;
 $('passing').textContent=plans.filter(x=>x.ok).length+' / '+plans.length+' pass';
 table(replace('staff'),['Candidate','Prior contacts','Verdict'],plans.map(r=>[r.patch[0].split(' ').pop(),r.witness.audit.bindings.contacts,c=>el(c,'b',r.ok?'Pass':'Reject',r.ok?'good':'warn')]))
}
$('threshold').oninput=links;
table(replace('quant'),['Rule','Wrong verdicts'],[['First possibility',13],['Any favorable case',17],['All cases',0]]);
// Keep the shipped trial separate from edits. Compute both populations
// from the compiled program and inputs on each slider change.
const trialModel=req('numeric').compile(sources.retention);
function trialAudit(){
 const penalty=+$('price').value,scale=penalty/100;
 const [shared,disjoint]=[1,0].map(overlap=>{
  const result=trialModel.create({penalty},data.trial,501,{overlap}).read();
  return Object.fromEntries(trialModel.names.map((k,i)=>[k,result[i]]))
 });
 const fixed=x=>x.toFixed(3)+'%',signed=x=>(x>0?'+':'')+x.toFixed(4);
 $('weight').value=scale.toFixed(2)+'×';
 cards('trialCards',[
  ['Office minus hybrid',(shared.officePct-shared.hybridPct).toFixed(3)+' pp','Difference in sample exit rates, in percentage points.'],
  ['Office',fixed(shared.officePct),'59 exits among 820 participants.'],
  ['Hybrid option',fixed(shared.hybridPct),'38 exits among 792 participants.']
 ]);
 table(replace('joint'),['Person would…','Most overlap','Least overlap'],[
  ['Stay under both','stayBothPct'],['Leave under both','exitBothPct'],
  ['Leave only under office','preventedPct'],['Leave only under hybrid','inducedPct']
 ].map(([label,k])=>[label,fixed(shared[k]),fixed(disjoint[k])]),[2,3]);
 const a=shared.valuePer100,b=disjoint.valuePer100;
 $('range').textContent='Most overlap gives '+signed(a)+'. Least overlap gives '+signed(b)+'.';
 $('jointVerdict').textContent=b>0?'Every compatible overlap gives a positive score.':'The same trial rates allow opposite decisions.';
 $('reverse').textContent='With no extra assumptions, '+(shared.largestPositivePrice/100).toFixed(2)+'× is the highest tested weight with a strictly positive score in every compatible population. At 1.50× the score can turn negative.';
 const cap=shared.largestPositiveCapPct;
 $('capResult').textContent=cap===100?'No restriction on the overlap is needed for a positive score at this weight.':'At '+scale.toFixed(2)+'×, a positive score would follow if at most '+cap+'% of exits under hybrid were caused by the assignment. Allowing '+(cap+1)+'% is already too permissive. This is the weakest sufficient restriction on this whole-percentage grid.';
}
$('price').oninput=trialAudit;
for(const b of $('pricePresets').children)b.onclick=()=>{$('price').value=Math.round(+b.textContent*100);trialAudit()};
// Local workbench
const editors=[
 ['retention','07 · Trial audit','Uses 1,612 published trial records. Set penalty to 100 for equal weights or 200 for a double penalty. Results are the extrema across the declared latent choices. The two price and cap searches run in Coven.'],
 ['reviews','07 · Review contract','Uses a fixed demonstration morning with risks .92, .84, .71 and .25 for teams 1, 2, 7 and 8. Reduce Minutes from 120 to 119 to test infeasibility.'],
 ['selected','06 · Forecast program','Runs the edited forecast on the 15 validation dates. Select a different window or weight.'],
 ['search','06 · Search grammar','Rebuild the forecast search on development dates. Remove transition from the scope list to test that assumption.'],
 ['panel','05 · Panel rules','Change slips from 0 to 1 to let the compiler buy additional questions. Add theory Copy repeat=3; to make the problem impossible.'],
 ['continuity','04 · Handover','Set the minimum coverage in the final require clause. Edit the overrun or staffing assumptions only in the review contract.']
];
const drafts=new Map(),result=$('result');let file;
for(const [f,label]of editors)el($('example'),'option',label).value=f;
function openEditor(f){
 file=f;$('example').value=file;$('src').value=drafts.get(file)??sources[file];$('src').scrollTop=0;
 $('tip').textContent=editors.find(x=>x[0]===file)[2];execute()
}
function execute(){
 result.replaceChildren();const text=$('src').value;
 try{
  if(!text.trim())throw Error('Empty program');
  switch(file){
   case 'retention':{
    const z=L.execute(text,data.trial);
    if(!Array.isArray(z)||!z.every(x=>Number.isFinite(x.low)&&Number.isFinite(x.high)))throw Error('Expected a program with finite latent alternatives');
    el(result,'small','Trial · '+z[0].worlds+' latent alternatives');
    table(result,['Output','Minimum','Maximum'],z.map(r=>[r.name,num(r.low),num(r.high)]));
    el(result,'p','The price is in hundredths and the cap is a percentage. A result of −1 means no admissible grid value.');
    break
   }
   case 'reviews':{
     const r=P.dispatch(text,data.morning);
     el(result,'small','Operational verdict');el(result,'h2',r.pick?'Teams '+r.pick.pair.join(' + '):'No feasible pair');
     if(!r.pick)el(result,'p',r.reason,'warn');
     table(result,['Teams','Status'],r.pairs.map(p=>[p.pair.join(', '),p.allowed?'Pass':p.blocked.join(', ')]));
     if(r.pick)el(result,'pre',r.certificate.branches.map(b=>b.roster+' · '+b.passing[0].join(' / ')).join('\n'));
     break
   }
   case 'selected':{
    const r=S.walk(data.dev,[S.compile(text)],29),all=r.flatMap(t=>t.rows),z=S.score(all,all.map(row=>row.p[0]));
    el(result,'small','Validation Brier · '+all.length+' team-days');el(result,'div',z.brier.toFixed(6),'big');
    table(result,['Day','Predicted lows','Actual'],r.map(d=>[d.date,d.rows.reduce((s,t)=>s+t.p[0],0).toFixed(2),d.rows.reduce((s,t)=>s+t.flag,0)]));break
   }
   case 'search':{
    const r=S.search(text,data.dev,29);
    el(result,'small',r.leaves+' candidates');el(result,'h3','Best loss '+r.finalists.winner.brier.toFixed(6));
    el(result,'pre',r.finalists.winner.source);el(result,'p','Greedy '+r.finalists.greedy.brier.toFixed(6));
    el(result,'p','Incumbent changes, including first rule');el(result,'pre',r.changes.map(t=>t.key+' · '+t.brier.toFixed(5)).join('\n'));break
   }
   case 'panel':{
    const r=D.expand(text);el(result,'small','Optimal adaptive cost');
    el(result,'h2',isFinite(r.tree.cost)?r.tree.cost+' units':'Impossible');
    el(result,'p',r.tree.obstruction?'Indistinguishable pair · '+r.tree.obstruction.join(' and '):r.repair.patch.join('\n')||'No extra probes required.');
    el(result,'p',r.diagnostics.nodes+' nodes, '+r.diagnostics.pruned+' branches pruned.');
    if(r.tree.children)el(result,'pre',describe(r.tree));
    break
   }
   case 'continuity':{
    const r=L.compile(text).evaluate(data.managers);el(result,'small',r.paths+' cases');
    for(const s of r.reports){
     const count=s.results.filter(x=>x.ok).length;el(result,'h2',count===1?'1 plan passes':count+' plans pass');
     table(result,['Patch','Pass','First issue'],s.results.map(w=>[w.patch.join(' / '),w.ok?'Yes':'No',w.codes[0]||'—']));
    }break
   }
  }
 }catch(e){result.replaceChildren();el(result,'h3','No verdict','warn');el(result,'p',e.message)}
}
$('src').oninput=()=>{drafts.set(file,$('src').value);result.textContent='Edited. Run to update the verdict.'};
$('src').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))execute()};
$('run').onclick=execute;$('reset').onclick=()=>{drafts.delete(file);openEditor(file)};
$('example').onchange=e=>openEditor(e.target.value);
$('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('src').value],{type:'text/plain'}));a.download=file+'.coven';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
buttons('nav',i=>{
 [7,6,5,4,8].forEach((v,j)=>$('v'+v).hidden=i!==j);
 if(i===0)replayPanel();if(i===1)history();if(i===2&&!experiment)$('noise').children[0].click();if(i===3)links();if(i===4)trialAudit();
 openEditor(['reviews','selected','panel','continuity','retention'][i]);
});
if(location.protocol==='file:'||location.pathname.endsWith('Coven-07.html'))$('kit').hidden=true;
$('nav').children[Math.max(0,['#review','#search','#design','#contracts','#trial'].indexOf(location.hash))].click();
