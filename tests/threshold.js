'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{extend}=require('../lib/threshold');
const get=k=>fs.readFileSync('examples/'+k+'.coven','utf8');
const a=get('reserved'),b=get('loyalty');
assert.equal(extend(a,b,'offer').first,'10001');
assert.equal(extend(a,a,'offer').first,null);
assert.throws(()=>extend(a,b.replace('offer * NewDeal','offer * offer * NewDeal'),'offer'),/nonlinear/);
assert.throws(()=>extend(a,b+'require offer <= 3000\n','offer'),/Eligibility/);
// Three competing actions. Vary slopes, intercepts and tie positions.
const head='::firm\nfact price in 0 2 9\nview V sees price\nasset R 1\neffect A uses R 1\neffect B uses R 1\neffect C uses R 1\nrequire A + B + C == 1\nspeak -\nseal V\nmessages open\ndepth 0\n';
let seed=91353;
const pick=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*n/4294967296)};
for(let i=0;i<360;i++){
 const lines=[0,1,2].map(()=>[pick(11)-5,pick(51)-25]),k=pick(3);
 const src=head+'maximize '+lines.map(([j,n],t)=>'(price * '+j+' + '+n+') * '+'ABC'[t]).join(' + ')+'\n';
 const found=extend(src+'require '+'ABC'[k]+' == 0\n',src,'price').violations;
 for(let p=0;p<=100;p++){
  const scores=lines.map(([j,n])=>j*p+n),winner=scores.indexOf(Math.max(...scores));
  const predicted=found.some(v=>p>=Number(v.from)&&(v.through===null||p<=Number(v.through)));
  assert.equal(predicted,winner===k,JSON.stringify({lines,k,p,found}))
 }
}
console.log('PASS · 36,360 comparisons of exact violation intervals with direct scoring, plus nonlinear and eligibility rejections.');
