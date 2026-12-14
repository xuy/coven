'use strict';
const {unique,check}=require('./charter');
// Exact minimax synthesis for the finite public decision-tree model.
function synthesize(m,{limit=200000}={}){
 const stats={states:0,partitions:0,pruned:0,memoHits:0,blockedByOutcome:0};
 const blocked=[],examples=[],memo=new Map(),questions=new Map(),terminals=new Map();
 const all=m.worlds.map(w=>w.id),W=m.worlds,strict=m.privacy==='outcome';
 const impossible=W.find(w=>w.ideal<0);
 if(impossible)return {frontier:[],stats,reason:'The charter itself has no legal outcome.',witness:impossible.input};
 if(!m.sealers.length)return {frontier:[],stats,reason:'No view has the right to commit.'};
 const losses=unique(W.flatMap(w=>w.values.filter(x=>x!==null).map(x=>w.best-x))).sort((a,b)=>a-b);
 const group=(ids,k)=>{
  const g=new Map();for(const i of ids){const v=W[i].obs[k];if(!g.has(v))g.set(v,[]);g.get(v).push(i)}
  return g
 };
 function leaves(ids){
  const tag=ids.join('.');
  if(terminals.has(tag))return terminals.get(tag);
  const candidates=[];
  for(const view of m.sealers){
   let loss=0,rows=[];
   for(const [key,part]of group(ids,view)){
    let current=Infinity,plan;
    for(let j=0;j<m.plans.length;j++){
     let worst=0;
     for(const i of part){
      const w=W[i],v=w.values[j];
      if(v===null||(strict&&w.ideal!==j)){worst=Infinity;break}
      worst=Math.max(worst,w.best-v)
     }
     if(worst<current){current=worst;plan=j}
    }
    if(!Number.isFinite(current)){loss=Infinity;break}
    loss=Math.max(loss,current);rows.push({key,plan})
   }
   if(Number.isFinite(loss))candidates.push({op:'seal',view,rows,loss,nodes:0,depth:0})
  }
  candidates.sort((a,b)=>a.loss-b.loss||a.rows.length-b.rows.length);
  terminals.set(tag,candidates);return candidates
 }
 function splits(ids){
  const tag=ids.join('.');
  if(questions.has(tag))return questions.get(tag);
  const found=new Set(),out=[];
  for(const view of m.speakers){
   const keys=[...group(ids,view).keys()];
   // Only test subsets containing the first local tuple. Negating a
   // question and exchanging both branches gives the same decision tree.
   for(let n=1;n<(1<<keys.length)-1;n+=2){
    const yes=keys.filter((v,i)=>n&(1<<i)),L=[],R=[];
    for(const i of ids)(yes.includes(W[i].obs[view])?L:R).push(i);
    const code=L.join('.');if(found.has(code))continue;
    found.add(code);
    if(strict){
     const y=L.find(i=>R.some(j=>W[j].ideal===W[i].ideal));
     if(y!==undefined){
      stats.blockedByOutcome++;
      if(ids.length===all.length)blocked.push({view,yes,left:y,right:R.find(j=>W[j].ideal===W[y].ideal)});
      continue
     }
    }
    out.push({view,yes,L,R})
   }
  }
  out.sort((a,b)=>Math.abs(a.L.length-a.R.length)-Math.abs(b.L.length-b.R.length));
  questions.set(tag,out);return out
 }
 function solve(ids,d,bound){
  const key=d+'/'+bound+'/'+ids.join('.');
  if(memo.has(key)){stats.memoHits++;return memo.get(key)}
  check(++stats.states<=limit,'Search limit reached. No verdict.');
  const direct=leaves(ids)[0];
  let best=direct&&direct.loss<=bound?direct:null;
  if(!best&&d){
   for(const {view,yes,L,R} of splits(ids)){
    stats.partitions++;
    check(stats.partitions<=limit*8,'Partition limit reached. No verdict.');
    const trace=ids.length===all.length&&examples.length<150;
    const record=status=>{if(trace)examples.push({bound,depth:d,view,yes,status})};
    const left=solve(L,d-1,bound);
    if(!left||(best&&1+left.nodes>=best.nodes)){stats.pruned++;record(!left?'left fails':'size bound');continue}
    const right=solve(R,d-1,bound);
    if(!right){record('right fails');continue}
    const nodes=1+left.nodes+right.nodes;
    if(!best||nodes<best.nodes){
     best={op:'ask',view,yes,left,right,nodes,depth:1+Math.max(left.depth,right.depth),loss:Math.max(left.loss,right.loss)};
     record('improved');if(nodes===1)break
    }else record('discarded')
   }
  }
  memo.set(key,best);return best
 }
 const frontier=[];
 for(let d=0;d<=m.depth;d++){
  const prev=frontier.at(-1);
  let best=prev?.tree||null;
  let lo=0,hi=strict?0:best?losses.indexOf(best.loss)-1:losses.length-1;
  if(best?.loss===0)hi=-1;
  while(lo<=hi){
   const j=(lo+hi)>>1,trial=solve(all,d,losses[j]);
   if(trial){best=trial;hi=j-1}else lo=j+1
  }
  frontier.push({budget:d,tree:best,loss:best?.loss??null,depth:best?.depth??null,nodes:best?.nodes??null})
 }
 const exact=frontier.find(f=>f.loss===0)?.budget??null;
 return {frontier,stats,exact,examples,blocked,reason:frontier.at(-1)?.tree?null:'No admissible protocol within the declared answer bound.'}
}
module.exports={synthesize};
