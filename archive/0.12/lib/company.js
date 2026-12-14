'use strict';
const ops=require('./operations');
const yes=(ok,message)=>{if(!ok)throw Error(message)};
const range=n=>Array.from({length:n},(_,i)=>i+1);
const total=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0);
const cash=n=>'$'+n.toLocaleString('en-US');
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const day=n=>['Mon','Tue','Wed','Thu','Fri'][(n-1)%5]+(n>5?' W'+(1+Math.floor((n-1)/5)):'');
const clone=x=>structuredClone(x);
const collection=()=>Object.create(null);
const vals=Object.values;
function compile(text){
 yes(typeof text==='string'&&text.length<70000,'Use a program shorter than 70,000 characters.');
 const rows=text.split(/\r?\n/).map((s,i)=>({n:i+1,s:s.split('#')[0].trim()})).filter(x=>x.s);
 yes(rows.shift()?.s==='::company','Start a company program with ::company');
 const types=new Map(),base={days:0,people:collection(),accounts:collection(),funds:collection(),limits:collection(),orders:collection(),promises:collection(),tasks:collection(),courses:collection(),away:[],trained:[],rule:null},scenarios=[];
 let block=null,model=base;
 for(const {n,s} of rows){
  const fail=t=>{throw Error('Line '+n+' · '+t)};
  const assert=(ok,t)=>{if(!ok)fail(t)};
  const args=s.split(/\s+/),op=args.shift(),read=()=>{assert(args.length,'Missing argument to '+op);return args.shift()};
  const tok=x=>assert(read()===x,'Expected '+x);
  const num=(min=0,max=1000000000)=>{
   const x=read();assert(/^\d+$/.test(x)&&+x>=min&&+x<=max,'Expected an integer between '+min+' and '+max);return +x
  };
  const date=()=>num(1,base.days);
  function define(type){
   const k=read();
   assert(/^[A-Za-z][A-Za-z0-9_]{0,47}$/.test(k)&&!Object.hasOwn(Object.prototype,k)&&!types.has(k),'Invalid or duplicate name '+k);
   types.set(k,type);return k
  }
  const ref=t=>{const k=read();assert(types.get(k)===t,'Expected '+t+', got '+k);return k};
  const list=(type,stop)=>{
   let a=[];while(args.length&&args[0]!==stop)a.push(ref(type));
   assert(a.length&&a.length===new Set(a).size,'Expected distinct '+type+' names');return a
  };
  const person=()=>ref('person'),acct=()=>ref('account'),order=()=>ref('order'),due=()=>ref('promise');
  const interval=()=>{tok('from');let a=date();tok('to');let b=date();assert(b>=a,'Reversed date range');return [a,b]};
  const addAway=()=>{const worker=person(),[a,b]=interval();model.away.push({worker,a,b})};
  const getOwner=()=>{const a=acct(),p=person(),o=model.accounts[a].owners.find(x=>x.p===p);assert(o,'No assignment of '+a+' to '+p);return o};
  const bids=()=>args[0]==='?'?(read(),null):num(0,1000);
  if(!base.days&&op!=='calendar')fail('Declare the calendar first');
  if(block){
   if(op==='}'){
    assert(block.queries.length,'Empty scenario');block=null;model=base;
   }else if(['inspect','check','schedule','protect'].includes(op)){
    let q={op,n};
    if(op==='inspect')q.name=acct();
    if(op==='check'){
     q.name=order();tok('by');q.who=person();
     assert(model.rule&&model.orders[q.name].items.length>0,'Checking an order needs items and an explicit bid rule')
    }
    if(op==='schedule'||op==='protect'){
     q.name=due();
     for(const p of vals(model.promises))assert(vals(model.tasks).some(t=>t.promise===p.id),'No work declared for '+p.id);
     if(op==='protect'){
      tok('against');q.people=list('person','within');tok('within');q.hours=num(0,10000);
      assert(q.people.length<=12,'At most 12 absence cases')
     }
    }
    block.queries.push(q);
   }else{
    assert(!block.queries.length,'Place all scenario changes before queries');
    switch(op){
     case 'start':{let o=getOwner();o.a=args[0]==='?'?(read(),null):date();assert(o.a===null||o.a<=o.b,'Start after end');break}
     case 'end':{let o=getOwner();o.b=date();assert(o.a===null||o.a<=o.b,'End before start');break}
     case 'record':model.orders[order()].bids=bids();break;
     case 'amount':{
      let d=model.orders[order()],label=read(),item=d.items.find(x=>x.id===label);
      assert(item,'Unknown line item '+label);item.value=num(1);break
     }
     case 'hold':{let f=model.funds[ref('fund')];f.reserved=num(0,f.amount);break}
     case 'deadline':model.promises[due()].by=date();break;
     case 'capacity':model.people[person()].capacity=num(0,base.days);break;
     case 'duration':model.tasks[ref('task')].length=num(1,60);break;
     case 'away':addAway();break;
     case 'take':for(const k of list('course')){assert(!model.trained.includes(k),'Already taken '+k);learn(model,k)}break;
     default:fail('Unknown scenario instruction '+op)
    }
   }
  }else{
   assert(!scenarios.length||op==='scenario','Place declarations before scenarios');
   let id;
   switch(op){
    case 'calendar':assert(!base.days,'Only one calendar');base.days=num(1,60);break;
    case 'person':id=define('person');base.people[id]={id,capacity:base.days};if(args.length){tok('capacity');base.people[id].capacity=num(0,base.days)}break;
    case 'account':id=define('account');tok('through');base.accounts[id]={id,through:date(),owners:[]};break;
    case 'owner':{
     const a=base.accounts[acct()],p=person();tok('from');const start=args[0]==='?'?(read(),null):date();tok('to');const b=date();
     assert(start===null||start<=b,'Reversed ownership interval');assert(!a.owners.some(x=>x.p===p),'One interval per account and owner');a.owners.push({p,a:start,b,n});break
    }
    case 'fund':id=define('fund');base.funds[id]={id,amount:num(),reserved:0};break;
    case 'reserve':{let f=base.funds[ref('fund')];f.reserved+=num();assert(f.reserved<=f.amount,'Reservations exceed the fund');break}
    case 'require':{assert(!base.rule,'Only one bid rule');const count=num(0,1000);tok('bids');tok('from');base.rule={count,threshold:num()};break}
    case 'limit':id=person();assert(!Object.hasOwn(base.limits,id),'Duplicate limit');base.limits[id]=num();break;
    case 'order':{
     id=define('order');tok('for');const account=acct();tok('requested');const requester=person();tok('using');const fund=ref('fund');
     base.orders[id]={id,requester,account,fund,items:[],bids:null};break
    }
    case 'item':{
     const d=base.orders[order()],label=read();assert(/^[a-zA-Z]\w*$/.test(label)&&!d.items.some(x=>x.id===label),'Invalid or duplicate item');
     d.items.push({id:label,value:num(1)});break
    }
    case 'bids':{const d=base.orders[order()];assert(!d.record,'Duplicate bid evidence');d.record=true;d.bids=bids();break}
    case 'promise':{
     id=define('promise');tok('for');const account=acct();tok('by');base.promises[id]={id,account,by:date()};break
    }
    case 'task':{
     id=define('task');tok('for');const promise=due();tok('days');let length=num(1,60);tok('by');let staff=list('person','after'),pred=[];
     if(args.length){tok('after');pred=list('task');assert(!pred.includes(id),'A job cannot precede itself')}
     base.tasks[id]={id,length,staff,pred,promise};break
    }
    case 'course':{
     id=define('course');tok('hours');const hours=num(1,1000);tok('teach');const worker=person(),task=ref('task');
     assert(!base.tasks[task].staff.includes(worker),'Already qualified');
     base.courses[id]={id,hours,worker,task};break
    }
    case 'away':addAway();break;
    case 'scenario':{
     id=define('scenario');tok('{');model=clone(base);block={id,model,queries:[]};scenarios.push(block);break
    }
    default:fail('Unknown declaration '+op)
   }
  }
  if(args.length)fail('Unexpected '+args[0]);
 }
 yes(!block&&scenarios.length,'Missing scenario or closing brace');
 yes(vals(base.tasks).length<=24&&vals(base.courses).length<=12&&vals(base.people).length<=40&&scenarios.length<=30,'Company search limits exceeded');
 return {base,scenarios}
}
function learn(m,k){
 const c=m.courses[k];m.trained.push(k);
 if(!m.tasks[c.task].staff.includes(c.worker))m.tasks[c.task].staff.push(c.worker)
}
const absent=(m,p,d)=>m.away.some(t=>t.worker===p&&t.a<=d&&d<=t.b);
function inspect(m,name){
 const a=m.accounts[name];
 const days=range(a.through).map(d=>{
  const candidates=a.owners.filter(o=>d<=o.b&&!absent(m,o.p,d));
  const known=candidates.filter(o=>o.a!==null&&o.a<=d).map(o=>o.p);
  const maybe=candidates.filter(o=>o.a===null).map(o=>o.p);
  const status=known.length>1?'overlap':maybe.length?'unknown':known.length?'covered':'gap';
  return {d,day:day(d),known,maybe,status}
 });
 const fail=days.filter(x=>['overlap','gap'].includes(x.status));
 const status=fail.length?'blocked':days.some(x=>x.status==='unknown')?'unknown':'pass';
 return {op:'inspect',name,status,days,first:fail[0]||days.find(x=>x.status==='unknown')||null}
}
// The wrapper checks evidence. The 0.1 interpreter independently replays
// spending authority, separation from the requester and the balance.
function sign(m,name,who){
 const d=m.orders[name],f=m.funds[d.fund],available=f.amount-f.reserved;
 const amount=total(d.items,x=>x.value),required=amount>=m.rule.threshold?m.rule.count:0;
 const limit=m.limits[who]||0;
 const needs=required===0?'pass':d.bids===null?'unknown':d.bids>=required?'pass':'blocked';
 const checks=[
  {name:'Separate requester',status:d.requester===who?'blocked':'pass',message:d.requester+' requested the purchase.'},
  {name:'Signing authority',status:amount<=limit?'pass':'blocked',message:who+' can approve up to '+cash(limit)+'.'},
  {name:'Available budget',status:amount<=available?'pass':'blocked',message:cash(available)+' is free after reservations.'},
  {name:'Vendor bids',status:needs,message:(d.bids===null?'Count unconfirmed':d.bids+' on file')+' · '+required+' required.'}
 ];
 const program=['person Buyer 1','person Other 1','role Request Buyer','role Sign '+(who===d.requester?'Buyer':'Other'),
  'fund Spend '+available,'grant '+(who===d.requester?'Buyer':'Other')+' Sign '+limit,
  'promise Purchase Sign for Request Spend '+amount+' by 1','scenario Now { fulfill Purchase by Sign for Request }'].join('\n');
 const run=ops.verify(ops.compile(program))[0].results[0];
 yes(run.ok===checks.slice(0,3).every(x=>x.status==='pass'),'Authority replay disagreement');
 const status=checks.some(x=>x.status==='blocked')?'blocked':needs;
 const signers=Object.keys(m.people).filter(p=>p!==d.requester&&m.limits[p]>=amount);
 return {op:'check',name,who,status,amount,limit,required,available,bids:d.bids,signers,checks,individual:d.items.every(x=>x.value<=limit),replay:{program,ok:run.ok,trace:run.witness.trace}}
}
// Unit-capacity, nonpreemptive scheduling. Work is declared in topological
// order. Windows are inclusive. A successor starts on a later workday.
function fuel(n=800000){
 const f={left:n,nodes:0,backtracks:0,calls:0};
 f.tick=()=>{if(--f.left<0)throw Error('Search limit reached. No verdict.');f.nodes++};
 return f
}
function windows(m,target,by){
 const jobs=vals(m.tasks),early=collection(),late=collection(),end=collection(),chain=collection();
 for(const t of jobs){
  const p=t.pred.slice().sort((a,b)=>end[b]-end[a])[0];
  early[t.id]=p?end[p]+1:1;end[t.id]=early[t.id]+t.length-1;
  chain[t.id]=[...(p?chain[p]:[]),t.id];
  late[t.id]=t.promise===target?by:m.promises[t.promise].by;
 }
 for(const t of jobs.slice().reverse())for(const p of t.pred)late[p]=Math.min(late[p],late[t.id]-t.length);
 const last=jobs.filter(t=>t.promise===target).sort((a,b)=>end[b.id]-end[a.id])[0];
 return {early,late,end,chain:chain[last.id],lower:end[last.id]}
}
function fit(m,target,by,out=null,f=fuel()){
 f.calls++;f.tick();
 const jobs=vals(m.tasks),w=windows(m,target,by);
 const staff=t=>t.staff.filter(x=>x!==out);
 const fail=reason=>({ok:false,reason,by,out});
 for(const t of jobs){
  if(!staff(t).length)return fail({kind:'qualification',task:t.id,out});
  if(w.end[t.id]>w.late[t.id])return fail({kind:'sequence',task:t.id,earliest:w.end[t.id],latest:w.late[t.id]})
 }
 // Necessary condition. People in P must have enough time for every
 // task confined to P and due by the cutoff. An overload is a witness.
 const pools=[...new Set(jobs.map(t=>staff(t).slice().sort().join(' ')))].map(s=>s.split(' '));
 for(const cutoff of [...new Set(vals(w.late))].sort((a,b)=>a-b)){
  for(const pool of pools){
   const inside=jobs.filter(t=>w.late[t.id]<=cutoff&&staff(t).every(p=>pool.includes(p)));
   const demand=total(inside,t=>t.length);
   if(!demand)continue;
   const supply=total(pool,p=>Math.min(m.people[p].capacity,range(cutoff).filter(d=>!absent(m,p,d)).length));
   if(demand>supply)return fail({kind:'capacity',pool,cutoff,demand,supply,tasks:inside.map(t=>t.id)})
  }
 }
 const busy=new Set(),placed=new Map(),usage=collection();
 const slots=(p,a,b)=>Array.from({length:b-a+1},(_,i)=>p+'@'+(a+i));
 function search(){
  f.tick();
  if(placed.size===jobs.length)return jobs.map(t=>placed.get(t.id));
  let pick,choices;
  for(const t of jobs){
   if(placed.has(t.id)||t.pred.some(p=>!placed.has(p)))continue;
   const start=Math.max(1,...t.pred.map(p=>placed.get(p).end+1)),options=[];
   for(let d=start;d+t.length-1<=w.late[t.id];d++)for(const p of staff(t)){
    if((usage[p]||0)+t.length>m.people[p].capacity)continue;
    let ok=true;const end=d+t.length-1;
    for(let k=d;k<=end;k++)if(busy.has(p+'@'+k)||absent(m,p,k)){ok=false;break}
    if(ok)options.push({task:t.id,worker:p,start:d,end,promise:t.promise})
   }
   if(!options.length)return null;
   if(!choices||options.length<choices.length){pick=t.id;choices=options}
  }
  for(const v of choices){
   const ss=slots(v.worker,v.start,v.end);
   placed.set(pick,v);usage[v.worker]=(usage[v.worker]||0)+ss.length;ss.forEach(x=>busy.add(x));
   const answer=search();
   if(answer)return answer;
   f.backtracks++;usage[v.worker]-=ss.length;ss.forEach(x=>busy.delete(x));placed.delete(pick)
  }
  return null
 }
 const plan=search();
 return plan?{ok:true,by,out,plan}:fail({kind:'collision',by})
}
function schedule(m,target,f=fuel()){
 const by=m.promises[target].by,w=windows(m,target,by);
 let earliest=null,plan=null,attempts=[],atDue;
 for(let d=w.lower;d<=m.days;d++){
  const a=fit(m,target,d,null,f);attempts.push({by:d,ok:a.ok,reason:a.reason});if(d===by)atDue=a;
  if(a.ok){earliest=d;plan=a.plan;break}
 }
 if(!atDue&&(!earliest||earliest>by))atDue=fit(m,target,by,null,f);
 const ok=earliest!==null&&earliest<=by;
 return {op:'schedule',name:target,status:ok?'pass':'blocked',by,earliest,plan,dependencyOnly:w.lower,chain:w.chain,reason:ok?null:atDue.reason,attempts}
}
function protect(m,target,people,budget,f=fuel()){
 const courses=vals(m.courses).filter(c=>!m.trained.includes(c.id)),by=m.promises[target].by;
 const candidates=Array.from({length:2**courses.length},(_,mask)=>{
  const chosen=courses.filter((c,i)=>mask&(1<<i));
  return {ids:chosen.map(c=>c.id),hours:total(chosen,c=>c.hours)}
 }).sort((a,b)=>a.hours-b.hours||a.ids.length-b.ids.length||cmp(a.ids.join(' '),b.ids.join(' ')));
 const tests=[null,...people],ledger=[];
 let cheapest=null,naive=null,bestWithin=null,base=null;
 for(const c of candidates){
  const branch=clone(m);
  for(const id of c.ids)learn(branch,id);
  const twoDeep=vals(branch.tasks).every(t=>t.staff.length>=2);
  const results=tests.map(out=>fit(branch,target,by,out,f));
  const fails=results.filter(r=>!r.ok),passed=tests.length-fails.length;
  const score={...c,results,passed};
  if(!c.ids.length)base=score;
  if(twoDeep&&!naive)naive=score;
  if(!fails.length&&!cheapest)cheapest=score;
  if(c.hours<=budget&&(!bestWithin||passed>bestWithin.passed))bestWithin=score;
  ledger.push({...c,passed,twoDeep,failed:fails.map(r=>r.out||'(full)'),first:fails[0]?.reason});
 }
 const status=cheapest&&cheapest.hours<=budget?'pass':'blocked';
 return {op:'protect',name:target,status,budget,by,people,cheapest,naive,base,bestWithin,ledger,
  total:tests.length,robust:ledger.filter(x=>x.passed===tests.length).length,
  affordable:ledger.filter(x=>x.passed===tests.length&&x.hours<=budget).length}
}
function run(source,options={}){
 const program=compile(source),f=fuel(options.limit);
 const scenarios=program.scenarios.map(b=>{
  const reports=b.queries.map(q=>{
   switch(q.op){
    case 'inspect':return inspect(b.model,q.name);
    case 'check':return sign(b.model,q.name,q.who);
    case 'schedule':return schedule(b.model,q.name,f);
    case 'protect':return protect(b.model,q.name,q.people,q.hours,f)
   }
  });
  return {id:b.id,reports,status:reports.some(x=>x.status==='blocked')?'blocked':reports.some(x=>x.status==='unknown')?'unknown':'pass'}
 });
 return {scenarios,nodes:f.nodes,backtracks:f.backtracks,calendarChecks:f.calls}
}
module.exports={compile,run,inspect,sign,schedule,protect,learn,fit,absent,day,cash};
