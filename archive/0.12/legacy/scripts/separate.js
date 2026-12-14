'use strict';
// Exhaustively minimize the number of misses on the first possible horizon.
// Hold the three-team roster and daily cadence fixed. This is a synthetic
// distinguishing input for programs, not another observation of the archive.
const S=require('../lib/stream'),P=require('../lib/policy'),fs=require('fs'),assert=require('node:assert/strict');
const rules=require('../logs/06.json').finalists;
assert.equal(rules.winner.key,'transition:10:0@0.75+weekday:10:0');
const models=['transition','winner'].map(k=>S.compile(rules[k].source));
const teams=[1,2,7],staff=P.staffing(fs.readFileSync('examples/reviews.coven','utf8'));
const pairs=P.choices(teams,staff);
const days=Array.from({length:13},(_,i)=>'2026-01-'+String(i+1).padStart(2,'0'));
const log=[];
function simulate(faults){
 const h=S.clock(.70);
 for(let i=0;i<12;i++){
   h.open(days[i],teams);
   h.close(new Map(teams.map((team,j)=>[team,faults.includes(3*i+j)?.6:.8])));
 }
 const rows=h.open(days[12],teams).map(a=>({team:a.team,risk:{simple:models[0].predict(a),winner:models[1].predict(a)}}));
 const get=label=>P.choose(pairs,rows,[label]);
 const simple=get('simple').pair,winner=get('winner').pair;
 if(simple.join()===winner.join())return null;
 return {events:faults.map(n=>({date:days[Math.floor(n/3)],team:teams[n%3]})),rows,simple,winner}
}
function* combinations(start,n){
 if(!n){yield [];return}
 for(let i=start;i<=36-n;i++)for(const v of combinations(i+1,n-1))yield [i,...v]
}
let first=null,decisive=null;
for(let n=0;n<=5&&!decisive;n++){
 let tried=0,different=0,strict=0;
 for(const c of combinations(0,n)){
   const r=simulate(c);tried++;
   if(r){first??=r;different++;
    const [a,b]=r.rows.map(x=>x.risk);
    if((a.simple-b.simple)*(a.winner-b.winner)<-1e-12){strict++;decisive??=r}
   }
 }
 log.push({n,tried,different,strict});
}
console.log(log,first,decisive);
assert(decisive);
fs.writeFileSync('logs/separate.json',JSON.stringify({teams,days,log,first,decisive},null,2));
