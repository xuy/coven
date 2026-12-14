'use strict';
const fs=require('fs'),F=require('../lib/firm'),R=require('../lib/rewrite'),P=require('../lib/protocol');
const read=k=>fs.readFileSync('examples/'+k+'.coven','utf8');
function study(){
 const receipts=[],press=read('press'),forms=R.variants(press),layouts=R.designs(press);
 let seed=732;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/2**32)};
 const random=[];
 for(let i=0;i<160;i++){
  const sample=()=>Array.from(new Set(Array.from({length:rand(4)+1},()=>1+rand(12)))).sort((x,y)=>x-y);
  const a=sample(),b=sample(),speak=[[],['North'],['South'],['North','South']][rand(4)];
  const seal=[['North'],['South'],['North','South'],['Registry']][rand(4)],priv=rand(2)===1;
  const s=press.replace(/^fact north .+$/m,'fact north in '+a.join(' ')).replace(/^fact south .+$/m,'fact south in '+b.join(' '));
  const r=F.evaluate(F.adjust(s,{speak:speak.join(' ')||'-',seal:seal.join(' '),messages:priv?'outcome':'open',depth:3})).r;
  random.push({a,b,speak,seal,private:priv,curve:r.frontier.map(row=>row.loss)})
 }
 const a=F.evaluate(press),code=a.r.frontier[3].program,partial=a.r.frontier[1].program;
 for(const w of a.m.worlds)for(const n of [1,2,10,1000]){
  const office=P.office(a.m,partial,w.input),stale=office.prepare();
  office.replace(code);
  const old=office.publish(stale);
  const replies=Array.from({length:n},()=>office.prepare(packet=>P.worker(packet)));
  let committed=0,repeated=0;
  for(const t of replies.reverse()){
   const status=office.publish(t).status;
   if(status==='committed')committed++;if(status==='replay')repeated++
  }
  office.replace(partial);
  const retry=office.publish(office.prepare()),final=office.snapshot();
  receipts.push({world:w.id,n,stale:old.status,committed,repeated,balance:final.balance.Cover,choice:final.receipt.bundle,late:retry.status,receipt:retry.receipt.bundle,commits:final.notes.filter(x=>x.event==='commit').length})
 }
 const old=read('reserved'),proposal=old.replace(/^owe .*$/m,'');
 const loyalty=read('loyalty');
 const rewrite={proposal,audit:R.audit(old,proposal),repair:R.repair(old,proposal),
   loyalty:{audit:R.audit(old,loyalty),repair:R.repair(old,loyalty)}};
 const extension=require('../lib/threshold').extend;
 rewrite.loyalty.extension=extension(old,loyalty,'offer');
 rewrite.loyalty.afterRepair=extension(old,rewrite.loyalty.repair.source,'offer');
 const prior=require('./bridge');
 const suite={...forms,refunds:read('refunds'),reserved:old,loyalty,copies:read('copies'),portfolio:read('portfolio'),strict:F.adjust(press,{messages:'outcome'})};
 const generated=Object.fromEntries(Object.entries(suite).map(([key,s])=>[key,F.evaluate(s).r]));
 return {layouts,random,receipts,rewrite,prior,generated}
}
if(require.main===module){
 const out=study();
 const inputs={...R.variants(read('press'))};
 for(const id of ['loyalty','refunds','reserved','copies','portfolio'])inputs[id]=read(id);
 for(const [id,src] of Object.entries(inputs))fs.writeFileSync('programs/'+id+'.coven',src);
 for(const [name,obj]of Object.entries(out))fs.writeFileSync('logs/'+name+'.json',JSON.stringify(obj,null,2)+'\n');
 for(const [k,v]of Object.entries(out.generated)){
  if(v.exact!==null)fs.writeFileSync('programs/'+k+'.protocol',v.frontier[v.exact].program)
 }
 console.log(Object.fromEntries(Object.entries(out.generated).map(([k,r])=>[k,r.frontier.map(x=>x.loss)])));
 console.log(out.layouts.results.filter(r=>r.loss===0).length+' exact layouts.')
}
module.exports=study;
