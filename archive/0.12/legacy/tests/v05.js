'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),D=require('../lib/design');
const src=fs.readFileSync('examples/panel.coven','utf8');
const strict=D.expand(src,0),failure=D.expand(src,1,false),best=D.expand(src,1);
assert.equal(strict.tree.cost,4);
assert.equal(failure.tree.cost,Infinity);
assert.deepEqual(failure.tree.obstruction,['Repeat','Public']);
assert.equal(best.repair.cost,2);
assert.equal(best.tree.cost,10);
assert.equal(best.greedy.cost,12);
assert.equal(best.fixed.cost,18);
assert.equal(D.expand(best.repair.source).tree.cost,10);
assert.throws(()=>D.solve(best,{limit:1}),/budget/);
const alias=D.expand(src+'theory Other repeat=3;');
assert(!isFinite(alias.tree.cost));
const maybe=D.expand(src.replace('param chair','latent tilt = {0,1};\nparam chair').replace('value > 0','value > tilt'));
assert(maybe.matrix.flat().some(os=>os.length>1));
let leaves=0;
function verify(d,t,used=[],errors=d.hypotheses.map(()=>0)){
 const live=errors.flatMap((e,i)=>e<=d.slips?[d.hypotheses[i].label]:[]);
 assert.deepEqual(live,t.who);
 if(!t.children){assert(live.length===1);leaves++;return 0}
 assert(!used.includes(t.j));
 const max=d.probes[t.j].cost+Math.max(...[0,1].map(o=>verify(d,t.children[o],[...used,t.j],
   errors.map((e,i)=>e+Number(!d.matrix[i][t.j].includes(o))))));
 assert.equal(t.cost,max);return max
}
verify(strict,strict.tree);verify(best,best.tree);
// Independent bounded-budget feasibility by exhaustive histories. No
// distance bound, greedy ranking, value memoization or pruning from solver.
function possible(d,cap,history=[]){
 const live=d.matrix.filter(row=>history.filter(([a,b])=>!row[a].includes(b)).length<=d.slips);
 if(live.length<=1)return true;
 return d.probes.some(({cost},i)=>cost<=cap&&!history.some(([a])=>a===i)&&
   [0,1].every(b=>possible(d,cap-cost,[...history,[i,b]])))
}
let seed=37;function random(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
let finite=0;
for(let i=0;i<180;i++){
 const p=3+random(3),n=2+random(3);
 const test={slips:i%2,probes:Array.from({length:p},(_,j)=>({label:'p'+j,cost:1+random(3)})),
  hypotheses:Array.from({length:n},(_,j)=>({label:'h'+j})),matrix:Array.from({length:n},()=>Array.from({length:p},()=>random(9)?[random(2)]:[0,1]))};
 const value=D.solve(test).tree.cost;
 if(isFinite(value)){assert(possible(test,value));finite++}
 assert(!possible(test,isFinite(value)?value-1:3*p))
}
assert.throws(()=>D.expand(src.replace('probe Dissent','probe Dissent repeat=2')),/intervene/);
console.log(JSON.stringify({finite,checked:180,leaves,clean:strict.tree.cost,blocked:failure.tree.obstruction,alias:alias.tree.obstruction,repair:best.repair.patch,ablation:{greedy:best.greedy.cost,fixed:best.fixed.cost,exact:best.tree.cost},diagnostics:best.diagnostics,offers:best.repair.log,branches:best.ledger.filter(x=>x.depth===0)},null,2))
