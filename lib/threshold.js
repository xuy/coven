'use strict';
// Outside the finite test grid, analyze a single nonnegative integer fact
// under the additional hypothesis that eligibility does not depend on it.
// The formulas and tie handling use exact BigInt throughout.
const {compile,check}=require('./charter');
function affine(ast,env,key){
 if('number' in ast)return [0n,BigInt(ast.number)];
 if(ast.name)return ast.name===key?[1n,0n]:[0n,BigInt(env[ast.name])];
 if(ast.op==='neg')return affine(ast.x,env,key).map(x=>-x);
 const [a,b]=affine(ast.l,env,key),[c,d]=affine(ast.r,env,key);
 if(ast.op==='+')return [a+c,b+d];if(ast.op==='-')return [a-c,b-d];
 check(ast.op==='*'&&a*c===0n,'Value is nonlinear in '+key+'. No unbounded verdict.');
 return [a*d+b*c,b*d]
}
function floor(x,d){return x/d-(x%d<0n?1n:0n)}
const ceil=(x,d)=>-floor(-x,d);
function extend(before,after,key){
 const a=compile(before),b=compile(after);
 for(const name of ['facts','effects','assets'])check(JSON.stringify(a[name])===JSON.stringify(b[name]),'Interface mismatch');
 check(Object.hasOwn(a.facts,key),'Unknown variable '+key);
 for(const m of [a,b])for(const c of m.conditions)check(!(c.refs||c.test.refs).has(key),'Eligibility depends on '+key+'. No unbounded verdict.');
 let contexts=0;const violations=[];
 for(const w of b.worlds){
  if(w.input[key]!==b.facts[key][0])continue;
  contexts++;const env={...w.input};delete env[key];
  check(w.ideal>=0&&a.worlds[w.id].ideal>=0,'Infeasible context. No unbounded verdict.');
  const allowed=b.plans.flatMap((p,i)=>w.values[i]===null?[]:[{i,p,line:affine(b.objective,{...env,...p.flags},key)}]);
  for(const x of allowed){
   if(a.worlds[w.id].values[x.i]!==null)continue;
   const tests=[];let feasible=true,lo=0n,hi=null;
   for(const y of allowed){
    if(y.i===x.i)continue;
    const coefficient=x.line[0]-y.line[0];
    const minimum=y.line[1]-x.line[1]+BigInt(y.i<x.i);
    tests.push({competitor:y.p.bundle,coefficient:String(coefficient),minimum:String(minimum)});
    if(coefficient>0n){const n=ceil(minimum,coefficient);if(n>lo)lo=n}
    else if(coefficient<0n){const n=floor(-minimum,-coefficient);if(hi===null||n<hi)hi=n}
    else if(minimum>0n)feasible=false;
   }
   if(feasible&&(hi===null||lo<=hi))violations.push({context:env,bundle:x.p.bundle,from:String(lo),through:hi===null?null:String(hi),tests})
  }
 }
 violations.sort((x,y)=>BigInt(x.from)<BigInt(y.from)?-1:BigInt(x.from)>BigInt(y.from)?1:0);
 return {variable:key,contexts,first:violations[0]?.from??null,violations}
}
module.exports={extend};
