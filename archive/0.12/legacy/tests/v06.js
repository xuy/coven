const fs=require('fs'),assert=require('node:assert/strict'),S=require('../lib/stream'),L=require('../lib/link'),rows=require('../data/dev.json'),split=require('../data/split.json');
const chosen=fs.readFileSync('examples/selected.coven','utf8'),m=S.compile(chosen);
const dates=S.groups(rows),timeline=S.walk(rows,[m],split.train);
const pred=d=>d.rows.map(r=>r.p[0]);
let untouched=0;
for(let k=split.train;k<split.cut;k++){
 const poison=rows.map(x=>x.date>=dates[k].date?{...x,y:x.y<.7?.99:0}:x);
 const other=S.walk(poison,[m],k);
 assert.deepEqual(pred(other[0]),pred(timeline[k-split.train]));
 untouched+=other[0].rows.length
}
assert.deepEqual(S.walk(rows.slice().reverse(),[m],split.train),timeline);
assert.deepEqual(L.execute(chosen,{rows,from:split.train}),timeline);
assert.throws(()=>S.compile(chosen.replace('transition','actual_productivity')));
assert.throws(()=>S.compile(chosen.replace('10,0','-1,0')));
assert.throws(()=>S.compile(chosen.replace('weekday','incentive')));
assert.throws(()=>S.compile(chosen.replace('0.75*a','uniform()*a')));
assert.throws(()=>S.groups(rows.concat(rows[0])));
assert.throws(()=>S.groups([{team:1,y:NaN,date:'2022-04-05'}]));
const c=S.clock(.7),a=c.open('2019-01-01',[1,2]);assert.equal(a[0].rate('self:0:0'),.5);
assert.throws(()=>c.close(new Map([[1,.7]])));c.close(new Map([[1,.7],[2,.69]]));
assert.throws(()=>a[0].rate('self:0:0'));
const b=c.open('2019-01-02',[1,2,3]);assert.deepEqual(b.map(x=>x.rate('self:0:0')),[0,1,.5]);
console.log('No same-day or future influence on',untouched,'predictions. Reordering, invalid fields, edge cases passed.');
