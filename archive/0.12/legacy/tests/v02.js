'use strict';
const S=require('../lib/study'),D=require('../data/managers'),L=require('./fixtures/library.json'),assert=require('node:assert/strict'),run=require('../lib/link').execute,fs=require('fs');
const read=f=>fs.readFileSync('examples/'+f,'utf8');
const outcomes=[[true,2],[3],[7,18,20],[46,132,56,87],[65],[28,62,84,60,172,406],[250,15,5],[16,14],[3,5,12,6,true],[46,94,123,286,true],[1],[3,1],[6,6,5],[6,9],[8,12],[2,2,2,1],[2,1],[5],[4,11],[7,4]];
for(const c of L){
 if(c.mode==='Missing')assert.throws(()=>S(c.program,D),e=>!!e.missing);
 const r=S(c.program,c.fixture||D);
 assert.deepEqual(r.results.map(x=>x.rows?x.rows[0].score:x.value),outcomes[c.id-1]);
}
console.log('20 regression snapshots including 11 missing-input refusals.');
const R=require('./fixtures/network.json');
let checked=0;
for(const [k,ref] of Object.entries(R)){
 const [ceo,hops]=k.split('-');
 const p=read('resilience.study').replace('= false','= '+(ceo==='1')).replace('hops = 2','hops = '+hops);
 const [reach,loss,candidates]=S(p,D).results;
 assert.equal(reach.value,ref.reachable);
 for(const [r,key] of [[loss,'loss'],[candidates,'candidates']]){
   assert.deepEqual(Object.fromEntries(r.rows.map(x=>[x.actors.join(','),x.score])),ref[key]);
   checked+=r.rows.length;
 }
}
console.log('NetworkX comparison passed for',checked,'absence and candidate scores, plus eight reach counts.');
for(const s of ['show x = dept(1);','show x = M1+M2;','show x = missing(M2);','show x = advice(M1);','show x = true and 5;','show x = count(i,dept(i));','show x = M99;','show x = 99999999999999999;','show x = sum(x,true);','def a(x)=a(x); show v = a(M1);'])assert.throws(()=>S(s,D));
assert.throws(()=>S('show x = count(i,true);',D,1),/limit/);
const a=S('show x = omit(M2,not advice(M1,M2) and base(advice(M1,M2))); show y = cut(advice,M1,M2,not advice(M1,M2)); show z=advice(M1,M2);',D);
assert(a.results.every(z=>z.value));
const bridge=read('handover.coven');
function survivors(p){return run(p,D)[0].results.filter(r=>r.ok).map(r=>r.patch[0].split(' ').pop())}
assert.equal(survivors(bridge.split('ensure')[0]).length,20);
assert.deepEqual(survivors(bridge),['M1','M2','M11','M21']);
assert.deepEqual(survivors(bridge.replace('= 10','= 11')),['M2']);
assert.throws(()=>run(bridge.replace('person M3 1',''),D));
assert.throws(()=>run(bridge.split('ensure')[0]+'ensure\nshow x = 1;',D));
const j=S(read('joint.study'),D).results;
assert.deepEqual(Object.fromEntries(j[1].rows.map(r=>[r.actors.join(','),r.score])),require('./fixtures/joint.json'));
assert.deepEqual(j[2].rows.map(r=>r.actors[0]),[10,18]);
assert(j.slice(3).every(x=>x.value));
console.log('All 210 joint absences and the M4 to M5 witness passed.');
