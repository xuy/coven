'use strict';
const link=require('./link'),S=require('./stream'),D=require('./design');
function check(b,msg){if(!b)throw Error(msg)}
const lex=(a,b)=>a<b?-1:a>b?1:0;
const q=x=>+x.toFixed(12);
// Compile a contingent authorization plan. Search all assignments once
// per pair of qualification profiles, and reuse the verified witness.
function staffing(src){
 const sections=link.sections(src),spec=sections.get('dispatch');sections.delete('dispatch');
 check(spec,'Expected dispatch');
 const qualified=new Map(),rosters=new Map();
 for(const line of link.clean(spec).split(';').map(s=>s.trim()).filter(Boolean)){
   const [op,label,...items]=line.split(/\s+/);
   if(op==='qualify'){
     check(!qualified.has(label)&&items.every(s=>/^[1-9]\d*$/.test(s)),'Invalid qualification');
     qualified.set(label,new Set(items.map(Number)))
   }else if(op==='roster'){
     check(label&&!rosters.has(label)&&items.every(x=>/^\w+$/.test(x)),'Invalid roster');rosters.set(label,items)
   }else throw Error('Unknown dispatch option '+op)
 }
 const base=[...sections].map(([k,v])=>'::'+k+'\n'+v).join('\n');
 check(base.split('@absence').length===2&&rosters.size>0,'Expected a single @absence and at least one roster');
 const compiled=Array.from(rosters,([roster,gone])=>{
   const program=base.replace('@absence',gone.map(p=>'leave '+p).join('\n  '));
   const model=link.compile(program);
   check(model.scenarioNames.length===1,'Use one operational scenario');
   return {roster,program,model}
 });
 const ids=Array.from(link.clean(sections.get('operations')).matchAll(/\bperson\s+(\w+)\s+\d+/g),m=>m[1]);
 check([...qualified.keys()].every(k=>ids.includes(k)),'Unknown reviewer');
 const flags=t=>ids.map(x=>Number(qualified.get(x)?.has(t)??false));
 const cache=new Map();
 function verify(a,b){
   check(Number.isSafeInteger(a)&&Number.isSafeInteger(b)&&a<b,'Need two distinct ascending team IDs');
   const eligibleA=flags(a),eligibleB=flags(b),key=[eligibleA,eligibleB].join('/');
   if(!cache.has(key)){
     const d={ids,dept:ids.map(()=>0),eligibleA,eligibleB};
     const branches=compiled.map(({roster,model})=>{
       const result=model.evaluate(d),plans=result.reports[0].results;
       const winners=plans.filter(x=>x.ok),sample=winners[0]||plans[0];
       return {roster,feasible:!!winners.length,tried:plans.length,paths:result.paths,
         schedules:plans.reduce((x,p)=>x+p.count,0),
         passing:winners.map(w=>w.patch),trace:sample.witness.trace,
         evidence:sample.witness.audit,errors:sample.witness.errors,
         rejected:plans.filter(p=>!p.ok).map(p=>({patch:p.patch,reasons:p.codes}))}
     });
     const staticPlan=branches[0].passing.find(p=>branches.every(b=>b.passing.some(x=>x.join('\n')===p.join('\n'))));
     cache.set(key,{allowed:branches.every(b=>b.feasible),branches,staticPlan:staticPlan||null,
       rejectedBy:branches.filter(x=>!x.feasible).map(x=>x.roster)})
   }
   const v=cache.get(key);
   return {pair:[a,b],...v}
 }
 return {verify,ids,cache,compiled}
}
function choices(teams,staff){
 const out=[];
 for(const a of teams)for(const b of teams)if(a<b){
   const check=staff.verify(a,b);out.push({pair:[a,b],allowed:check.allowed,blocked:check.rejectedBy})
 }
 return out.sort((a,b)=>a.pair[0]-b.pair[0]||a.pair[1]-b.pair[1])
}
function choose(pairs,rows,models,method='mean',guard=true){
 check(models.length&&['mean','minimum','regret'].includes(method),'Invalid objective');
 const p=new Map(rows.map(r=>[r.team,r.risk]));
 const options=pairs.filter(x=>x.allowed||!guard).map(({pair:[a,b]})=>{
   const scores=models.map(m=>p.get(a)[m]+p.get(b)[m]);
   check(scores.every(Number.isFinite),'Missing forecast');
   return {pair:[a,b],scores}
 });
 if(!options.length)return null;
 const upper=models.map((_,i)=>Math.max(...options.map(x=>x.scores[i])));
 let best=null;
 for(const {pair,scores} of options){
   const value=q(method==='mean'?scores.reduce((a,b)=>a+b,0)/models.length:
    method==='minimum'?Math.min(...scores):Math.min(...scores.map((x,i)=>x-upper[i])));
   if(!best||value>best.value)best={pair,value}
 }
 return best
}
function dispatch(src,data){
 const staff=staffing(src),teams=data.rows.map(x=>x.team);
 check(teams.length===new Set(teams).size&&teams.every(Number.isSafeInteger),'Duplicate or invalid team');
 const pairs=choices(teams,staff),sorted=data.rows.map(x=>({team:x.team,risk:{rule:x.risk}}));
 const pick=choose(pairs,sorted,['rule']);
 return {pick,reason:pick?null:'No pair satisfies every roster',certificate:pick?staff.verify(...pick.pair):null,pairs}
}
const baseline=['pooled','own','recent','transition'];
function candidates(finalists){
 const pool=Object.keys(finalists).sort((a,b)=>q(finalists[a].brier)-q(finalists[b].brier)||finalists[a].terms-finalists[b].terms||lex(finalists[a].key,finalists[b].key));
 const unique=pool.filter((x,i)=>pool.findIndex(y=>finalists[x].key===finalists[y].key)===i);
 check(unique.length>=7,'Expected 7 distinct policy candidates');
 return [3,5,7].flatMap(k=>['mean','minimum','regret'].map(method=>({name:method+k,models:unique.slice(0,k),method})))
}
const single=name=>({name,models:[name],method:'mean'});
function replay(rows,from,finalists,policyList,staff){
 const models=Object.keys(finalists);
 const compiled=models.map(k=>S.compile(finalists[k].source));
 check(compiled.every(m=>m.threshold===.7),'Incompatible threshold');
 const history=S.clock(.7),days=[];
 for(const [i,{date,teams,map}] of S.groups(rows).entries()){
   const morning=history.open(date,teams);
   if(i<from){history.close(map);continue}
   const predicted=morning.map(cell=>({team:cell.team,risk:Object.fromEntries(models.map((k,j)=>[k,compiled[j].predict(cell)]))}));
   const pairs=choices(teams,staff);
   const picks=Object.fromEntries(policyList.map(p=>[p.name,choose(pairs,predicted,p.models,p.method)]));
   const unguarded=choose(pairs,predicted,['winner'],'mean',false);
   // Nothing below this line is passed into the morning decision.
   history.close(map);
   const observed=predicted.map(r=>({...r,y:map.get(r.team),flag:+(map.get(r.team)<.7)}));
   const hit=pair=>pair.reduce((s,t)=>s+Number(map.get(t)<.7),0);
   const hindsight=Math.max(0,...pairs.filter(x=>x.allowed).map(x=>hit(x.pair)));
   for(const choice of Object.values(picks))if(choice)choice.hits=hit(choice.pair);
   days.push({date,rows:observed,picks,hindsight,
     allowed:pairs.filter(x=>x.allowed).length,pairs:pairs.length,
     unguarded:unguarded?{...unguarded,hits:hit(unguarded.pair),feasible:staff.verify(...unguarded.pair).allowed}:null})
 }
 const all=days.flatMap(x=>x.rows),misses=all.reduce((s,x)=>s+x.flag,0);
 check(all.length,'Empty evaluation');
 const forecast=Object.fromEntries(models.map(k=>[k,S.score(all,all.map(r=>r.risk[k]))]));
 const policy=policyList.map(({name,models,method})=>{
   const picks=days.map(d=>d.picks[name]).filter(Boolean),slots=picks.length*2;
   const hits=picks.reduce((n,p)=>n+p.hits,0),violations=picks.filter(p=>!staff.verify(...p.pair).allowed).length;
   return {name,models,method,hits,slots,precision:slots?hits/slots:null,recall:misses?hits/misses:null,violations,noPlan:days.length-picks.length}
 });
 return {days,misses,n:all.length,forecast,policy,hindsight:days.reduce((s,d)=>s+d.hindsight,0)}
}
// Identify an unknown deterministic policy from its trace, without using
// productivity outcomes. Deduplicate probes that induce the same partition.
function audit(days){
 const probes=[],columns=[],seen=new Set();
 for(const d of days)for(const {team}of d.rows){
   const v=baseline.map(x=>+d.picks[x].pair.includes(team));
   const split=v.map(x=>x^v[0]).join('');
   if(split==='0000'||seen.has(split))continue;
   seen.add(split);probes.push({cost:1,label:d.date+' / T'+team});columns.push(v)
 }
 const spec={matrix:baseline.map((_,i)=>columns.map(v=>[v[i]])),hypotheses:baseline.map(label=>({label})),probes,slips:0};
 return D.solve(spec)
}
module.exports={staffing,choices,choose,dispatch,baseline,candidates,single,replay,audit}
