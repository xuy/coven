const assert=require('node:assert/strict'),fs=require('fs');
const {compile,verify}=require('../lib/operations');
const read=x=>fs.readFileSync('examples/'+x+'.coven','utf8');
const run=x=>verify(compile(x));
const base=read('departure'),race=read('race');
const search=run(base)[2].results;
assert.deepEqual(search.filter(r=>r.ok).map(r=>r.patch),[['assign Payroll Ben','assign Vendor Cy']]);
assert.deepEqual(run(race).map(s=>s.results.map(r=>[r.passed,r.count])),[[[1,1]],[[2,6]],[[2,2]]]);
const prefix=base.split('scenario')[0];
const one=(x,p=prefix)=>run(p+'scenario Test { '+x+' }')[0].results[0];
const fulfill='settle(Wages,Payroll) ',both=fulfill+'settle(Rent,Vendor) ';
const cases=[
 [both,null],[both+'advance',null],[fulfill,'OPEN'],[both+fulfill,'REPLAY'],
 ['advance '+both,'MISSED'],['leave Ada '+both,'VACANT'],
 ['assign Vendor Eli '+both,'CONFLICT'],
 ['leave Cy assign Vendor Cy '+both,'ABSENT'],
 ['fulfill Wages by Vendor for Buyer','OWNER'],
 ['fulfill Wages by Payroll for Audit','REQUEST'],
 ['assign Payroll Dev assign Buyer Cy '+both,'SELF'],
 ['assign Payroll Cy '+both,'LIMIT'],
 ['assign Vendor Ben assign Payroll Ben '+both,'CAPACITY'],
 [both+'assert balance(Cash) > 0','ASSERT'],
 [both+'assert open(Wages) == 0 assert day == 1 assert amount(Rent) == 5000',null],
 ['atomic { '+both+fulfill+' }','REPLAY'],
 ['parallel { '+fulfill+' | '+fulfill+' }','REPLAY'],
 [both,'FUNDS',prefix.replace('14000','13999')],
 [both,'LIMIT',prefix.replace('Payroll 9000','Payroll 8999')],
 [both,null,prefix.replace('14000','14001')]
];
for(const [s,c,p] of cases){
 const r=one(s,p);if(c)assert(r.codes.includes(c),s+' expected '+c+' got '+r.codes);else assert(r.ok,s);
}
const rollback=one('atomic { '+both+fulfill+' }').witness;
assert.equal(rollback.cash.Cash,14000);assert.equal(rollback.paid.size,0);assert.equal(rollback.slots.Ada,2);
const bad=['settle(Ada,Vendor)','settle(Wages)','settle(Wages,Vendor,Ada)','x()','leave Vendor','advance !','assign Vendor ?()','assert day == -1','fulfill Rent by Buyer for Unknown'];
for(const b of bad)assert.throws(()=>one(b),/Line/);
assert.throws(()=>verify(compile(base),1),/budget/);
console.log('Fixtures passed:',cases.length,'semantic,',bad.length,'invalid programs, rollback, budget, search and race');
// Independent oracle for a complete tiny domain. No interpreter calls in expected().
let total=0,safe=0;
function expected(a,b,cap,cash,grant,due){
 return a==='Ben' && b!=='Eli' && (a!==b||cap>=2) && cash>=14000 && grant>=9000 && due>=1;
}
for(const cap of [1,2])for(const cash of [13999,14000,14001])
for(const grant of [8999,9000,9001])for(const due of [1,2]){
 const p=base.replace('Ben 1','Ben '+cap).replace('14000',cash).replace('Ben Payroll 9000','Ben Payroll '+grant).replaceAll('by 1','by '+due);
 const results=run(p)[2].results;
 assert.equal(results.length,9);
 for(const r of results){
   const [a,b]=r.patch.map(x=>x.split(' ').pop());
   assert.equal(r.ok,expected(a,b,cap,cash,grant,due));
   assert.equal(r.count,2);
   total++;safe+=+r.ok;
 }
}
console.log('Oracle agreement',total,'plans;',safe,'safe;',total-safe,'unsafe');
// Regression cases for five surviving mutants.
assert(one(both,prefix.replace('grant Ada Vendor 5000','')).codes.includes('LIMIT'));
assert.equal(run(race)[1].results[0].ok,false);
const later=prefix.replace('Rent Vendor for Buyer Cash 5000 by 1','Rent Vendor for Buyer Cash 5000 by 2');
assert(one('assign Payroll Ben assign Vendor Ben '+fulfill+'advance settle(Rent,Vendor)',later).ok);
assert(one(both+'assign Vendor Eli').codes.includes('CONFLICT'));
assert(one('leave Ada').codes.includes('VACANT'));
for(const r of search){
 let source=base;
 for(const [a,b,v] of r.edits.slice().reverse())source=source.slice(0,a)+v+source.slice(b);
 const fixed=run(source)[2].results;
 assert.equal(fixed.length,1);assert.equal(fixed[0].ok,r.ok);
}
assert.deepEqual(run(read('coverage'))[0].results.map(r=>r.ok),[true,false]);
console.log('All nine synthesized patches replayed. Clinic checks passed.');
