'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),C=require('../lib/company');
const source=k=>fs.readFileSync('examples/'+k+'.coven','utf8');
const program=k=>C.compile(source(k));
const reports=k=>C.run(source(k)).scenarios.map(s=>s.reports[0]);
const result={ownership:{cases:0,shortcutErrors:0},spend:{cases:0,splittingErrors:0},schedule:{cases:0,shortcutErrors:0},coverage:{},anchors:{}};
const j=program('juniper'),m=j.base,q=j.scenarios[0].queries[3],plans=C.run(source('juniper'));
assert.deepEqual(plans.scenarios.map(x=>x.status),['blocked','pass','pass']);
const [owner,spend,due,robust]=plans.scenarios[0].reports;
assert.equal(owner.first.day,'Wed');assert.equal(spend.amount,30000);
assert.deepEqual(spend.signers,['Nia']);assert.equal(due.earliest,6);
assert.deepEqual([due.reason.demand,due.reason.supply,due.reason.cutoff],[3,2,2]);
assert.deepEqual(reports('handoff').map(x=>x.status),['blocked','blocked','unknown','pass']);
assert.deepEqual(reports('approvals').map(x=>x.status),['pass','blocked','pass','unknown','blocked']);
const cpm=reports('project'),rot=reports('rotation');
assert.deepEqual(cpm.map(x=>x.earliest),[16,16,17]);
assert.deepEqual(cpm[0].chain,['A','B','D','F']);assert.deepEqual(rot.map(x=>x.status),['pass','blocked']);
result.anchors={PMI:cpm.map(x=>x.earliest),rotation:rot.map(x=>x.status),bids:reports('approvals').map(x=>x.status),handoff:reports('handoff').map(x=>x.status)};
for(let end=1;end<=5;end++)for(let start=1;start<=5;start++){
 const r=C.run(source('handoff').split('scenario Gap')[0]+'scenario V {\n end Juniper Maya '+end+'\n start Juniper Eli '+start+'\n inspect Juniper\n}').scenarios[0].reports[0];
 result.ownership.cases++;
 assert.equal(r.status==='pass',start===end+1);
 const late=r.days[4].status==='covered';
 if(late!==(start===end+1))result.ownership.shortcutErrors++;
}
for(const a of [1,12500,20000,20001])for(const b of [1,4999,5000,12500,20000])for(const free of [20000,30000,40000])for(const bids of [null,0,1,2])for(const signer of ['Maya','Ava','Nia','Rae']){
 const d=structuredClone(m),p=d.orders.Partner;
 p.items[0].value=a;p.items[1].value=b;p.bids=bids;d.funds.Services.reserved=50000-free;
 const limit=({Maya:50000,Ava:20000,Nia:50000,Rae:0})[signer],s=a+b;
 const right=signer==='Maya'||s>free||s>limit?'blocked':s<25000?'pass':bids===null?'unknown':bids<2?'blocked':'pass';
 const actual=C.sign(d,'Partner',signer);
 assert.equal(right,actual.status);result.spend.cases++;
 if(s>limit&&Math.max(a,b)<=limit&&signer!=='Maya')result.spend.splittingErrors++
}
// Independent scheduling oracle. Assign in source order, test complete units
// of worker-time, never propagate latest starts or prune overloaded pools.
function brute(m,target,deadline,absent){
 const work=Object.values(m.tasks),used={},finish={},taken=new Set();
 function visit(j){
  if(j===work.length)return true;
  const t=work[j],d=t.promise===target?deadline:m.promises[t.promise].by;
  for(const p of t.staff){
   if(absent===p||m.people[p].capacity<(used[p]||0)+t.length)continue;
   for(let s=1;s+t.length-1<=d;s++){
    if(t.pred.some(k=>s<=finish[k]))continue;
    const cells=Array.from({length:t.length},(_,i)=>i+s);
    if(cells.some(n=>taken.has(p+n)||m.away.some(r=>r.worker===p&&n>=r.a&&n<=r.b)))continue;
    cells.forEach(n=>taken.add(p+n));used[p]=(used[p]||0)+t.length;finish[t.id]=s+t.length-1;
    if(visit(j+1))return true;
    cells.forEach(n=>taken.delete(p+n));used[p]-=t.length;
   }
  }
  return false
 }
 return visit(0)
}
function verify(m,plan,target,deadline,absent){
 const slots=new Set(),loads={};
 assert.deepEqual(plan.map(v=>v.task).sort(),Object.keys(m.tasks).sort());
 for(const v of plan){
  const t=m.tasks[v.task];
  assert(t.staff.includes(v.worker)&&v.worker!==absent);
  assert(v.start>=1&&v.end-v.start+1===t.length&&v.end<=(t.promise===target?deadline:m.promises[t.promise].by));
  for(const prev of t.pred)assert(plan.find(x=>x.task===prev).end<v.start);
  for(let d=v.start;d<=v.end;d++){
   assert(!slots.has(v.worker+'|'+d));slots.add(v.worker+'|'+d);
   assert(!m.away.some(x=>x.worker===v.worker&&x.a<=d&&x.b>=d))
  }
  loads[v.worker]=(loads[v.worker]||0)+t.length;assert(loads[v.worker]<=m.people[v.worker].capacity)
 }
}
let seed=1729;const rnd=n=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)%n);
for(let i=0;i<360;i++){
 const a=structuredClone(m);
 a.days=7;a.promises.Renewal.by=1+rnd(5);a.promises.Launch.by=3+rnd(5);
 a.tasks.Import.length=1+rnd(3);
 if(i%3===0)a.tasks.Train.pred=['Import'];
 if(i%4===0)a.tasks.GoLive.pred=['Verify','Train'];
 if(i%7===0)a.tasks.Renew.pred=['Import'];
 for(const k of Object.keys(a.courses))if(rnd(5)<2)C.learn(a,k);
 if(i%2===0)a.away.push({worker:q.people[rnd(4)],a:1+rnd(3),b:3+rnd(2)});
 if(i%5===0)a.people.Jules.capacity=rnd(4);
 const t=C.schedule(a,'Launch');
 let y=null;for(let d=1;d<=a.days;d++)if(brute(a,'Launch',d)){y=d;break}
 assert.equal(t.earliest,y);if(y)verify(a,t.plan,'Launch',y);
 result.schedule.cases++;
 if((t.dependencyOnly<=t.by)!==(y!==null&&y<=t.by))result.schedule.shortcutErrors++
}
function allBundles(x,model){
 let passed=0,cheapest=Infinity,successes=0;
 for(const row of x.ledger){
  const a=structuredClone(model);
  for(const id of row.ids){const c=a.courses[id];a.tasks[c.task].staff.push(c.worker)}
  const fail=[];
  for(const out of [null,...q.people]){
   const b=brute(a,'Launch',x.by,out);passed++;if(!b)fail.push(out||'(full)');
  }
  assert.deepEqual(row.failed,fail);
  if(!fail.length){successes++;cheapest=Math.min(row.hours,cheapest)}
 }
 assert.equal(cheapest,x.cheapest.hours);
 for(const v of [x.cheapest,x.naive,x.bestWithin,x.base]){
  const a=structuredClone(model);for(const id of v.ids)C.learn(a,id);
  for(const r of v.results)if(r.ok)verify(a,r.plan,'Launch',x.by,r.out)
 }
 return {passed,successes,cheapest}
}
result.coverage.regular=allBundles(robust,m);
assert.deepEqual([robust.naive.hours,robust.naive.passed,robust.cheapest.hours,robust.affordable],[12,3,14,1]);
assert.equal(robust.ledger.length,256);
const limited=structuredClone(m);limited.people.Rae.capacity=1;
const alt=C.protect(limited,'Launch',q.people,14);result.coverage.restricted=allBundles(alt,limited);
assert.equal(alt.status,'blocked');assert.equal(alt.cheapest.hours,16);
const bought=structuredClone(m);
for(const id of robust.naive.ids)C.learn(bought,id);
const extra=C.protect(bought,'Launch',q.people,2);
assert.equal(extra.cheapest.hours,4);result.coverage.repairHours=extra.cheapest.hours;
const none=structuredClone(m);none.courses={};
assert.equal(C.protect(none,'Launch',q.people,999).cheapest,null);
for(const s of [
 'person Jules','start Juniper Eli 0','start Harbor Eli 1','duration Verify 0','record Partner -2','record Maya 1','take BillingRae BillingRae','hold Services 55555','schedule Import','check Partner by Ghost','protect Launch against Jules Jules within 15','check Partner by Nia\n record Partner 2'
])assert.throws(()=>C.compile(source('juniper').split('scenario Current')[0]+'scenario Bad {\n '+s+'\n inspect Juniper\n}'),/Line/);
assert.throws(()=>C.run(source('juniper'),{limit:3}),/No verdict/);
assert.throws(()=>C.compile(source('juniper').replace('after Import','after Verify')),/precede itself/);
result.negatives=14;
if(require.main===module)console.log(JSON.stringify(result,null,2));
module.exports={result,robust};
