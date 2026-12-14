'use strict';
const fs=require('fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),P=require('../lib/policy');
const read=f=>fs.readFileSync(f,'utf8');
const hash=f=>crypto.createHash('sha256').update(read(f)).digest('hex');
for(const file of ['logs/protocol.sha256','logs/06-design.sha256','logs/06-freeze.sha256','logs/07-freeze.sha256']){
 for(const row of read(file).trim().split('\n')){
   const [digest,name]=row.split('  ');assert.equal(hash(name),digest,name)
 }
}
const split=JSON.parse(read('data/split.json'));
assert.equal(hash('data/dev.json'),split.devHash);
assert.equal(hash('data/test.json'),split.testHash);
const dev=JSON.parse(read('data/dev.json')),test=JSON.parse(read('data/test.json'));
assert(dev.every(x=>x.date<split.test)&&test.every(x=>x.date>=split.test));
const {finalists}=JSON.parse(read('logs/06.json')),{policies}=JSON.parse(read('logs/07-lock.json'));
const staff=P.staffing(read('examples/reviews.coven'));
const out=P.replay([...dev,...test],split.cut,finalists,policies,staff);
const {forecast,policy,days}=out;
const best=Math.max(...policy.filter(p=>P.baseline.includes(p.name)).map(x=>x.hits));
const primary=policy.find(p=>p.name==='portfolio');
out.gates={
 forecasts:forecast.winner.brier<Math.min(forecast.pooled.brier,forecast.own.brier),
 allocation:primary.hits>=best+2&&!primary.violations&&!primary.noPlan,
 requiredHits:best+2,observed:primary.hits
};
out.diagnostics={
 unguardedFailures:days.filter(d=>!d.unguarded.feasible).length,
 unguardedHits:days.reduce((s,d)=>s+d.unguarded.hits,0),
 outOfRange:[...dev,...test].reduce((s,r)=>s+r.outliers,0),
 testAboveRange:test.reduce((s,r)=>s+r.outliers,0),
 dailyWins:days.filter(d=>d.picks.portfolio.hits>d.picks.transition.hits).length,
 dailyLosses:days.filter(d=>d.picks.portfolio.hits<d.picks.transition.hits).length
};
fs.writeFileSync('logs/final.json',JSON.stringify(out,null,1)+'\n');
console.log(out.n,out.misses,out.hindsight,out.gates,out.diagnostics);
console.table(forecast);console.table(policy.map(({name,hits,slots,violations})=>({name,hits,slots,violations})));
