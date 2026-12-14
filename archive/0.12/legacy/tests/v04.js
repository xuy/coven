'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),{execute}=require('../lib/link');
const read=f=>fs.readFileSync('examples/'+f+'.coven','utf8');
const data=require('../data/managers.json');
const src=read('continuity'),run=(s=src,d=data)=>execute(s,d).reports[0].results;
const candidates=run(),ok=r=>r.filter(x=>x.ok).map(x=>x.patch[0]);
assert.deepEqual(ok(candidates),['assign Liaison M2']);
assert.equal(execute(src,data).paths,60);
assert.equal(execute(read('handover'),data)[0].results.filter(x=>x.ok).length,4);
const old=['departure','race','coverage'].map(f=>execute(read(f)).map(s=>s.results.filter(r=>r.ok).length));
assert.deepEqual(old,[[1,0,1],[1,0,1],[1]]);
assert.equal(execute(read('learning'),{},{steps:80})[0].value,.958);
assert.equal(execute(fs.readFileSync('examples/joint.study','utf8'),data).results[1].rows[0].score,29);
assert.throws(()=>run(src.replace('reached;','bogus;')));
assert.throws(()=>run(src.replace('measure coverage = available / demand;', 'let u = uniform(); measure coverage = u;')),/sampled/);
assert.throws(()=>run(src,{...data,ids:data.dept.map(()=> 'M1')}),/one-to-one/);
assert.throws(()=>run(src.replace('link contacts = reached','link contacts = present'),data),/numeric study/);
assert.throws(()=>execute('axis i=2; input t[i]; estimate result=sum(i,t[i]);',{t:Array(2)}));
assert(execute('proc p() {} scenario S { p() }')[0].results[0].ok);
const rows={dept:[1,2,3],ids:['A','B','C']};
const race=`::operations
person A 1 person B 1 person C 1 role Desk A
scenario Order { parallel { assign Desk A | assign Desk B } }
::study
show deptOfOwner = sum(x,dept(x)*holds_Desk(x));
::numeric
param rank = 0;
latent offset = {0,1};
measure load = rank + offset;
::contract
link rank = deptOfOwner;
require load <= 2;`;
for(const d of [rows,{ids:['C','A','B'],dept:[3,1,2]}]){
 const r=run(race,d)[0];assert.equal(r.passed,1);assert.equal(r.count,2);
 assert.equal(r.witness.audit.checks[1].failed.length,1)
}
assert.equal(run(race.replace('<= 2','<= 3'),rows)[0].ok,true);
assert.equal(run(race.replace('<= 2','<= 1'),rows)[0].passed,0);
// Generate all two-assignment races (same-owner repeats included), offsets and thresholds.
// Compare simplified decision rules against a closed-form oracle.
const branches={first:{},some:{},all:{}};
let n=0;
for(let x=1;x<=3;x++)for(let y=1;y<=3;y++)for(let k=0;k<=5;k++){
 const s=race.replace('Desk A | assign Desk B','Desk '+rows.ids[x-1]+' | assign Desk '+rows.ids[y-1]).replace('<= 2','<= '+k);
 const r=run(s,rows)[0],truth=Math.max(x,y)+1<=k;
 const tests={first:x<=k,some:Math.min(x,y)<=k,all:r.ok};
 for(const [b,v]of Object.entries(tests)){
   const result=branches[b];result.wrong=(result.wrong||0)+Number(v!==truth);
   if(v!==truth)result.witness??={x,y,k,truth,got:v}
 }
 n++
}
assert.equal(branches.all.wrong,0);assert(branches.first.wrong&&branches.some.wrong);
console.log(JSON.stringify({n,branches,kept:'all',handover:ok(candidates)},null,2));
