'use strict';
const fs=require('fs'),hash=require('node:crypto'),assert=require('node:assert/strict'),link=require('../lib/link'),S=require('../lib/stream');
const split=require('../data/split.json');
const read=f=>fs.readFileSync(f,'utf8');
const sha=x=>hash.createHash('sha256').update(x).digest('hex');
const text=read('data/dev.json');assert.equal(sha(text),split.devHash);
const rows=JSON.parse(text);
assert.equal(S.groups(rows).length,split.cut);
const grammar=read('examples/search.coven');
const {candidates,...report}=link.execute(grammar,{rows,from:split.train});
const refs=Object.values(report.finalists);
const obs=S.walk(rows,refs.map(r=>S.compile(r.source)),split.train).flatMap(t=>t.rows);
refs.forEach((r,j)=>{
 const {brier}=S.score(obs,obs.map(row=>row.p[j]));assert(Math.abs(brier-r.brier)<1e-12)
});
const scores='rank,program,brier,gap\n'+candidates.map((r,j)=>[j+1,r.key,r.brier,r.gap].join(',')).join('\n')+'\n';
report.digest={grammar:sha(grammar),scores:sha(scores),dev:split.devHash,test:split.testHash};
fs.writeFileSync('logs/06.csv',scores);
fs.writeFileSync('logs/06.json',JSON.stringify(report,null,2)+'\n');
fs.writeFileSync('examples/selected.coven',report.finalists.winner.source);
console.log(report.validationRows,report.atoms,report.leaves,report.changes.length);
for(const [name,v] of Object.entries(report.finalists))console.log(name,v.key,v.brier.toFixed(6));
