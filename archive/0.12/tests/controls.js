'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),C=require('../lib/company'),B=require('../lib/brief'),sheet=require('../lib/roster').inspectSheet;
const src=fs.readFileSync('examples/juniper.coven','utf8');
const ok={...B.initial(),start:3,by:'Nia',bids:2};
const base=B.create(src,ok);
assert(!base.normal&&!base.all);assert.equal(base.repair.hours,16);
let n=0;
for(const length of [1,2,3])for(const capacity of [1,10])for(const training of Object.keys(B.modes)){
 const x=B.create(src,{...ok,length,capacity,training});
 const chosen=x.selected;
 const row=chosen&&x.r.ledger.find(y=>y.ids.join()===chosen.ids.join());
 if(chosen){
  assert.equal(x.normal,!row.failed.includes('(full)')&&row.hours<=14);
  assert.equal(x.all,!row.failed.length&&row.hours<=14);
  assert.equal(x.missed.length,row.failed.length)
 }else assert(!x.all&&!x.normal);
 assert.equal(C.run(x.source).scenarios.every(s=>s.status==='pass'),x.all);
 n++
}
assert.equal(B.create(src,{...ok,training:'robust',budget:13}).all,false);
assert.equal(B.create(src,{...ok,training:'robust',budget:14}).all,true);
const sample=sheet('Account\tOwner\tStart\tEnd\nAlpha\tPat\t1\t2\nAlpha\tSam\t3\t5\nBeta\tPat\t?\tFri\nGamma\t-\tMon\tFri\nDelta\tPat\t1\t3\nDelta\tSam\t3\t5');
assert.deepEqual(sample.reports.map(x=>x.status),['pass','unknown','blocked','blocked']);
assert.equal(sample.reports[3].first.d,3);assert(!/Alpha|Pat|Sam/.test(sample.program));
assert.deepEqual(C.run(sample.program).scenarios[0].reports,sample.reports);
for(const bad of ['', 'A,B,0,2','A,B,3,1','No commas','A,B,1,3\nA,B,4,5','A,-,1,5\nA,B,3,5','A,B,1,5\nA,-,1,5','A,-,3,4','A,B,Wed,?'])assert.throws(()=>sheet(bad));
console.log('Replayed '+n+' exported training and calendar variants. Budget, roster round trip and nine rejection tests passed.')
