'use strict';
const {compile,check}=require('./charter'),{evaluate,adjust}=require('./firm');
function audit(before,after){
 const a=compile(before),b=compile(after);
 for(const key of ['facts','effects','assets'])check(JSON.stringify(a[key])===JSON.stringify(b[key]),'Migration needs identical '+key+' interfaces');
 const violations=[],winners=[],empty=[],changed=[];
 for(const w of b.worlds){
  const prior=a.worlds[w.id].ideal;
  if(prior!==w.ideal)changed.push({input:w.input,was:a.plans[prior]?.bundle??null,now:b.plans[w.ideal]?.bundle??null});
  if(w.ideal===-1){empty.push(w.input);continue}
  for(let i=0;i<w.values.length;i++)if(w.values[i]!==null&&a.worlds[w.id].values[i]===null){
   const p=b.plans[i],env={...w.input,...p.flags};
   const v={world:w.id,input:w.input,bundle:p.bundle,failed:a.conditions.filter(c=>!c.test(env)).map(c=>c.s),value:w.values[i]};
   violations.push(v);if(i===w.ideal)winners.push(v)
  }
 }
 return {ok:!violations.length&&!empty.length,violations,winners,empty,changed,worlds:b.worlds.length}
}
// Search code repairs. Restoring the fewest old constraints is permitted.
// No fact, payment, rights, or customer term is fabricated.
function repair(before,proposal){
 const missing=compile(before).conditions.map(x=>x.s).filter(s=>!proposal.split('\n').map(x=>x.trim()).includes(s));
 check(missing.length<=10,'At most ten candidate conditions');
 const trials=Array.from({length:2**missing.length},(_,n)=>missing.filter((_,i)=>n&(1<<i))).sort((a,b)=>a.length-b.length);
 const ledger=[];
 for(const patch of trials){
  const source=proposal.trim()+'\n'+patch.join('\n')+'\n',a=audit(before,source);
  let exact=null;
  if(a.ok)exact=evaluate(source).r.exact;
  ledger.push({patch,ok:a.ok,exact,counterexample:a.violations[0]||a.empty[0]||null});
  if(a.ok&&exact!==null)return {source,patch,ledger}
 }
 return {source:null,ledger}
}
function variants(source){
 const m=compile(source),keys=Object.keys(m.facts);
 check(keys.length===2&&!m.views.Joint,'Expected two private facts');
 const joined=source.replace(/^seal .+$/m,'view Joint sees '+keys.join(' ')+'\nseal Joint');
 return {registry:source,delegated:adjust(source,{seal:m.speakers.join(' ')}),joined:adjust(joined,{speak:'-'})}
}
// Enumerate possible organizational interfaces. A dormant view with no
// speaking or signing access is never invoked. A newly joined view can only sign.
function designs(source){
 const m=compile(source),names=Object.keys(m.views);
 check(names.length<=4,'At most four starting views');
 const subsets=a=>Array.from({length:2**a.length},(_,n)=>a.filter((_,i)=>n&(1<<i)));
 const joint=variants(source).joined,results=[];
 for(const messages of ['open','outcome']){
  for(const speak of subsets(m.speakers))for(const seal of subsets([...names,'Joint']).slice(1)){
   const joins=seal.includes('Joint')?1:0;
   const code=adjust(joins?joint:source,{messages,speak:speak.join(' ')||'-',seal:seal.join(' ')});
   const solved=evaluate(code).r;
   const exact=solved.exact,extra=seal.filter(x=>!m.sealers.includes(x)).length;
   results.push({messages,speak,seal,joins,extra,exact,curve:solved.frontier.map(x=>x.loss),loss:solved.frontier.at(-1)?.loss??null})
  }
 }
 const dominates=(a,b)=>{
  const x=[a.joins,a.extra,a.exact,a.speak.length],y=[b.joins,b.extra,b.exact,b.speak.length];
  return a.messages===b.messages&&a.exact!==null&&x.every((v,i)=>v<=y[i])&&x.some((v,i)=>v<y[i])
 };
 const efficient=results.filter(b=>b.exact!==null&&!results.some(a=>dominates(a,b)));
 return {results,efficient}
}
module.exports={audit,repair,variants,designs}
