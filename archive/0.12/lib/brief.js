'use strict';
const C=require('./company');
const initial=()=>({start:4,by:'Ava',bids:1,amount:12000,hold:10000,length:2,capacity:10,budget:14,training:'none'});
const people=['Jules','Tess','Ben','Rae'];
const block=(name,lines)=>'scenario '+name+' {\n  '+lines.join('\n  ')+'\n}\n';
const modes={none:'No extra training',quick:'Full team only',double:'Two names per task',robust:'Cover every absence',within:'Most cases in budget'};
// Recompute the choice, then emit *concrete* scenario programs so that the
// downloaded result runs in the CLI with no knowledge of the visual interface.
function create(source,s){
 const decl=source.split('scenario Current')[0],settings=['capacity Rae '+s.capacity,'duration Import '+s.length];
 const query=block('Compare',settings.concat('protect Launch against '+people.join(' ')+' within '+s.budget));
 const compare=C.run(decl+query),r=compare.scenarios[0].reports[0];
 const options={none:r.ledger[0],quick:r.ledger.find(x=>!x.failed.includes('(full)')),double:r.naive,robust:r.cheapest,within:r.bestWithin};
 const selected=options[s.training],ids=selected?.ids||[];
 const budgetOK=!!selected&&selected.hours<=s.budget;
 const common=[...settings,'start Juniper Eli '+s.start,'record Partner '+s.bids,'amount Partner Training '+s.amount,'hold Services '+s.hold];
 if(ids.length)common.push('take '+ids.join(' '));
 const cases=[null,...people],program=cases.map(p=>block(p?p+'Out':'AsPlanned',common.concat(p?['away '+p+' from 1 to 10']:[],['inspect Juniper','check Partner by '+s.by,'schedule Launch']))).join('\n');
 const answer=C.run(decl+program);
 const [handoff,order,schedule]=answer.scenarios[0].reports;
 const coverage=answer.scenarios.map((b,i)=>({who:cases[i],ok:b.status==='pass',schedule:b.reports[2]}));
 const missed=coverage.filter(x=>x.schedule.status!=='pass');
 const normal=coverage[0].ok&&budgetOK,all=coverage.every(x=>x.ok)&&budgetOK;
 const original=C.compile(source).base;
 const repair=(()=>{
   if(!r.naive)return null;
   const remaining=r.ledger.filter(l=>l.passed===r.total&&r.naive.ids.every(id=>l.ids.includes(id)));
   return remaining[0]||null
 })();
 return {handoff,order,schedule,coverage,missed,normal,all,options,selected,r,repair,original,budgetOK,
  source:decl+query+'\n'+program,stats:{checks:compare.calendarChecks,backtracks:compare.backtracks}}
}
module.exports={create,initial,people,modes}
