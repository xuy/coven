'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),P=require('../lib/policy'),L=require('../lib/link');
const src=fs.readFileSync('examples/reviews.coven','utf8'),staff=P.staffing(src);
const read=txt=>L.execute(txt,require('../examples/morning.json'));
const ok=read(src);assert.deepEqual(ok.pick.pair,[1,7]);
assert.equal(ok.certificate.staticPlan,null);
for(const b of ok.certificate.branches){
 assert(b.feasible&&b.schedules===18&&b.paths===36);
 assert(b.evidence.checks.every(x=>!x.failed.length))
}
const no=[src.replace('Minutes 120','Minutes 119'),src.replace('0,15','0,16'),src.replace('grant M3 Second 45',''),src.replace('grant M1 First 45',''),src.replace('roster Full;','roster Full M1 M2;')];
for(const t of no)assert.equal(read(t).pick,null);
assert.throws(()=>read(src.replace('qualify M3','qualify Z')));
for(let a=1;a<=12;a++)for(let b=a+1;b<=12;b++){
 const t=staff.verify(a,b);assert.equal(t.allowed,a<=6&&b>6);
 assert(!t.staticPlan);
 for(const r of t.branches){
  const people=[1,2,3].filter(x=>r.roster!=='Missing'+x);
  const can=(p,t)=>p===3||p===(t<=6?1:2);
  const possible=people.flatMap(x=>people.filter(y=>x!==y&&can(x,a)&&can(y,b)).map(y=>['assign First M'+x,'assign Second M'+y]));
  assert.deepEqual(r.passing,possible);
 }
}
const rows=require('../data/dev.json'),split=require('../data/split.json'),finalists=require('../logs/06.json').finalists;
const lock=require('../logs/07-lock.json'),evalRows=r=>P.replay(r,split.train,finalists,lock.policies,staff);
const replay=evalRows(rows);
const ids=d=>Object.values(d.picks).map(p=>p.pair);
for(let i=0;i<replay.days.length;i++){
 const altered=rows.map(r=>r.date>=replay.days[i].date?{...r,y:r.y<.7?.9:.2}:r);
 assert.deepEqual(ids(replay.days[i]),ids(evalRows(altered).days[i]));
}
console.log('66 pairs × 4 rosters, five deliberately infeasible variants and 105 future-poisoning comparisons passed.');
