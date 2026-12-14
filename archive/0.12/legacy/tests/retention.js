'use strict';
// Independent exhaustive check. Enumerate the four joint cells, instead of
// using the program's overlap bounds. For caps use units of 1/(100*nH*nO).
const fs=require('node:fs'),assert=require('node:assert/strict');
const numeric=require('../lib/numeric'),read=f=>fs.readFileSync(f,'utf8');
const src=read('examples/retention.coven'),trial=require('../lib/csv')(read('data/trial.csv'));
const evaluate=(m,d,penalty)=>Object.fromEntries(numeric.compareWorlds(m,{penalty},d).map(x=>[x.name,[x.low,x.high]]));
const m=numeric.compile(src),close=(a,b)=>assert(Math.abs(a-b)<1e-10,a+' != '+b);
assert(trial.exit.every(x=>x===0||x===1)&&trial.treatment.every(x=>x===0||x===1));
const r=evaluate(m,trial,200);
assert.deepEqual(r.largestPositivePrice,[149,149]);assert.deepEqual(r.largestPositiveCapPct,[49,49]);
assert.equal(r.inducedPct[0],0);close(r.inducedPct[1],3800/792);close(r.preventedPct[0],5900/820-3800/792);
assert(evaluate(m,trial,149).valuePer100[0]>0&&evaluate(m,trial,150).valuePer100[0]<0);
assert.throws(()=>numeric.compile(src.replace('measure inducedPct','estimate inducedPct')),/latent/);
const a=n=>Array.from({length:n},(_,j)=>j);
const cached=new Map(),prices=[100,149,150,200,300];let margins=0,decisions=0,worlds=0;
for(let u=1;u<=7;u++)for(let v=1;v<=7;v++){
 const N=u+v;
 if(!cached.has(N))cached.set(N,numeric.compile(src.replace('1612',N)));
 const mod=cached.get(N);
 for(const x of a(u+1))for(const y of a(v+1)){
  const data={treatment:a(N).map(j=>+(j<u)),exit:[...a(u).map(j=>+(j<x)),...a(v).map(j=>+(j<y))]};
  const D=u*v,h=x*v,o=y*u;
  const cells=[];
  for(const b of a(D+1))for(const c of a(D-b+1)){
    const both=h-c,neither=D-b-c-both;
    if(both>=0&&neither>=0&&b+both===o)cells.push([b,c]);
  }
  margins++;worlds+=cells.length;
  const maxPrice=a(201).map(j=>j+100).filter(p=>cells.every(([b,c])=>100*b>p*c)).at(-1)??-1;
  for(const p of prices){
    const z=evaluate(mod,data,p),scores=cells.map(([b,c])=>(100*b-p*c)/D);
    close(z.valuePer100[0],Math.min(...scores));close(z.valuePer100[1],Math.max(...scores));
    assert.equal(z.largestPositivePrice[0],maxPrice);
    // Brute-force every fractional induced mass that can coincide with a cap.
    // A cap is positive exactly when some joint table is admitted and every
    // joint table admitted thus far has strictly positive value.
    let cap=-1,seen=false,good=true,i=0;
    for(let k=0;k<=100;k++){
     for(;i<=k*h;i++){
       const both=100*h-i,benefit=100*o-both,neither=100*D-both-benefit-i;
       if(both<0||benefit<0||neither<0)continue;
       seen=true;if(benefit*100<=i*p)good=false
     }
     if(seen&&good)cap=k;
    }
    assert.equal(z.largestPositiveCapPct[0],cap);decisions++
  }
 }
}
console.log(JSON.stringify({margins,worlds,decisions,penaltyGrid:[100,300],capGrid:[0,100],trialAt200:r},null,2));
