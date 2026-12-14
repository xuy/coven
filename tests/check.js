'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
process.chdir(require('node:path').join(__dirname,'..'));
const F=require('../lib/firm'),P=require('../lib/protocol'),C=require('../lib/charter'),R=require('../lib/rewrite'),S=require('../lib/search'),study=require('../scripts/study');
const read=f=>fs.readFileSync(f,'utf8'),example=k=>read('examples/'+k+'.coven');
for(const line of read('logs/plan.sha256').trim().split('\n')){
 const [expected,p]=line.split('  ');assert.equal(crypto.createHash('sha256').update(read(p)).digest('hex'),expected)
}
const data=study();
for(const [k,v] of Object.entries(data))assert.deepEqual(JSON.parse(JSON.stringify(v)),JSON.parse(read('logs/'+k+'.json')),k+' changed');
const g=data.generated,curve=k=>g[k].frontier.map(f=>f.loss);
assert.deepEqual(curve('registry'),[5000,3000,1000,0,0]);
assert.deepEqual(curve('delegated'),[3000,1000,0,0,0]);
assert.equal(g.joined.exact,0);assert.equal(g.strict.exact,null);assert.equal(g.strict.blocked.length,14);
assert.equal(g.refunds.exact,2);assert.equal(g.portfolio.exact,2);assert.equal(g.copies.exact,0);
for(const [key,v] of Object.entries(g))if(v.exact!==null)assert.equal(read('programs/'+key+'.protocol'),v.frontier[v.exact].program);
for(const [id,r] of Object.entries(g))if(r.exact!==null){
 const compiled=C.compile(read('programs/'+id+'.coven'));
 const parsed=P.parse(compiled,read('programs/'+id+'.protocol'));
 assert.equal(P.verify(compiled,parsed).worst,0);
}
const m=C.compile(example('press')),strict=F.adjust(m.text,{messages:'outcome'});
assert(g.registry.frontier[3].audit.leak);
for(const x of g.strict.blocked)assert.equal(m.worlds[x.left].ideal,m.worlds[x.right].ideal);
const incomplete=example('refunds').replace('view Warehouse sees returned','view Warehouse sees -');
assert(F.evaluate(incomplete).r.frontier.every(f=>f.loss===null));
assert.equal(F.evaluate(example('copies').replace('effect SendJuniper','asset Pool 1\neffect SendJuniper').replaceAll('uses -','uses Pool 1')).r.witness.harbor,1);
assert.deepEqual(data.prior.map(x=>x.earliest),[6,5,5,5,7,6,6,6]);
for(const r of data.receipts){
 assert.equal(r.commits,1);assert.equal(r.balance,0);assert.equal(r.repeated,r.n-1);assert.equal(r.stale,'stale');
 assert.deepEqual(r.receipt,r.choice);assert.deepEqual(r.choice,m.plans[m.worlds[r.world].ideal].bundle);
}
const old=example('reserved'),renewal=data.rewrite;
assert.equal(renewal.audit.violations.length,3);assert.equal(renewal.audit.winners.length,2);
assert(!R.audit(old,renewal.proposal.replace('offer * NewDeal','0 * NewDeal')).ok);
assert(R.audit(old,renewal.repair.source).ok);
assert.equal(renewal.loyalty.audit.changed.length,0);
assert.equal(renewal.loyalty.audit.violations.length,3);
assert.equal(renewal.loyalty.audit.winners.length,0);
assert(!renewal.loyalty.audit.ok);
assert(R.audit(old,renewal.loyalty.repair.source).ok);
const realized=k=>g[k].frontier[g[k].exact].audit.cases.map(w=>w.bundle);
assert.deepEqual(realized('reserved'),realized('loyalty'));
assert.deepEqual(realized('delegated'),realized('registry'));
assert.deepEqual(realized('joined'),realized('registry'));
for(const k of ['reserved','loyalty']){
 const withLarge=example(k).replace('500 3000 6000','500 3000 6000 12000');
 const w=F.evaluate(withLarge).r.frontier.at(-1).audit.cases.at(-1);
 assert.deepEqual(w.bundle,k==='reserved'?['Incumbent']:['NewDeal'])
}
const src=g.registry.frontier[3].program;
const book=P.office(m,src,{north:3000,south:2000});
assert.throws(()=>book.prepare(()=>42),/differs/);
assert.throws(()=>book.publish({...book.prepare(),plan:0}),/differs/);
assert.equal(book.snapshot().balance.Cover,1);
const ticket=book.prepare();assert.equal(book.publish(ticket).status,'committed');assert.equal(book.publish(ticket).status,'replay');
const snap=book.snapshot();snap.balance.Cover=8;assert.equal(book.snapshot().balance.Cover,0);
for(const text of [
 m.text.replace('north *','typo *'),m.text.replace('require BookNorth','require (north == 1) + BookNorth'),
 m.text.replace('effect BookNorth','effect Cover'),m.text.replace('uses Cover 1','uses Unknown 1'),
 m.text.replace('in 1000','in 1000 1000'),m.text.replace('view North sees north','view North sees north south'),
 m.text.replace('seal Registry','seal BookNorth'),m.text.replace('depth 4','depth 28'),m.text.replace('require BookNorth + BookSouth == 1','require 1'),
 m.text.replace('maximize north * BookNorth + south * BookSouth','maximize north > south')
])assert.throws(()=>C.compile(text));
assert.throws(()=>S.synthesize(m,{limit:1}),/limit/);
assert.throws(()=>P.verify(C.compile(strict),P.parse(C.compile(strict),src)),/transcripts/);
assert.throws(()=>P.parse(m,src.replace('ask North','ask Registry')));
assert.throws(()=>P.parse(m,src.replace('seal Registry','seal South')));
assert.throws(()=>P.parse(m,src.replace('do BookSouth','do BookNorth BookSouth')));
assert.throws(()=>P.verify(m,P.parse(m,src.replace('do BookSouth','do -'))),/violated/);
assert.throws(()=>P.parse(C.compile(F.adjust(m.text,{depth:2})),src),/limit/);
assert.throws(()=>P.run(m,P.parse(m,src),{north:555,south:4000}),/outside/);
assert.throws(()=>R.audit(old,old.replace('asset Cover 1','asset Cover 2')),/Migration/);
assert.equal(data.layouts.results.length,120);
console.log('PASS · all charters, 120 layouts, 160 price grids, eight staffing controls, 64 replacement and replay tests, negative tests and emitted protocols.');
