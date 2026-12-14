'use strict';
const num=require('./numeric'),{clean,sections,worlds}=require('./link');
const check=(t,msg)=>{if(!t)throw Error(msg)};
const inf=Infinity;
// A design reuses numeric programs. Parameters describe a possible mechanism
// or a controllable probe. A latent may realize any listed value per probe.
function compile(source){
 const parts=sections(source);
 check([...parts.keys()].sort().join()==='design,numeric','Expected ::numeric and ::design');
 const model=num.compile(parts.get('numeric')),names=model.params.map(v=>v.name),all=worlds(model,128);
 const hypotheses=[],probes=[],seen=new Set(),owner=new Map();
 let observe=null,slips=0;
 for(const clause of clean(parts.get('design')).split(';').map(s=>s.trim()).filter(Boolean)){
   const words=clause.replace(/\s*=\s*/g,'=').split(/\s+/),[kind,label]=words;
   if(kind==='observe'){
     check(!observe&&words.length===2&&model.names.includes(label),'Unknown or repeated observe');observe=label;continue
   }
   if(kind==='slips'){
     check(words.length===2&&['0','1'].includes(label),'Use slips 0 or 1');slips=+label;continue
   }
   check(['probe','theory'].includes(kind)&&/^[a-zA-Z_]\w*$/.test(label||'')&&!seen.has(label),'Bad or repeated case '+label);
   seen.add(label);const params=Object.create(null);
   let cost=0;
   for(const token of words.slice(2)){
     const m=token.match(/^(\w+)=(-?(?:\d+\.?\d*|\.\d+))$/);
     check(m&&Number.isFinite(Number(m[2])),'Expected a numeric binding at '+token);
     const key=m[1],v=+m[2];
     if(kind==='probe'&&key==='cost'){check(!cost&&Number.isSafeInteger(v)&&v>0&&v<=100000,'Bad cost');cost=v;continue}
     check(names.includes(key)&&!Object.hasOwn(params,key),'Bad parameter '+key);
     check(!owner.has(key)||owner.get(key)===kind,'Cannot intervene on a theory parameter '+key);
     params[key]=v;owner.set(key,kind)
   }
   if(kind==='probe'){check(cost,'Expected cost');probes.push({label,cost,params})}
   else hypotheses.push({label,params})
 }
 check(observe&&hypotheses.length>=2&&hypotheses.length<=20&&probes.length&&probes.length<=18,'Expected 2–20 theories and 1–18 probes with an observation');
 const j=model.names.indexOf(observe);
 check(!model.inputs.length&&!model.provenance[j].tags.includes('random'),'A design needs a deterministic response per world without external inputs');
 check(model.work*all.length*probes.length*hypotheses.length<=25000000,'Design work budget exceeded');
 const matrix=hypotheses.map(h=>probes.map(p=>{
   const possible=new Set(all.map(world=>model.create({...h.params,...p.params},{},501,world).read()[j]));
   check([...possible].every(x=>x===0||x===1),'Response must be binary');
   return [...possible].sort()
 }));
 return {matrix,probes,hypotheses,observe,slips}
}
function solve(d,opts={}){
 const {probes,matrix,hypotheses}=d,slips=opts.slips??d.slips;
 check(slips===0||slips===1,'Invalid slips');
 const memo=new Map(),ledger=[],diagnostics={nodes:0,pruned:0,hits:0};
 const actions=probes.map((_,i)=>i),initial=hypotheses.map(()=>0);
 const possible=v=>v.flatMap((e,i)=>e<=slips?[i]:[]);
 const names=v=>possible(v).map(i=>hypotheses[i].label);
 const child=(v,j,o)=>v.map((e,i)=>Math.min(slips+1,e+Number(!matrix[i][j].includes(o))));
 const key=(v,js)=>v.join('')+'|'+js.join('.');
 function tasks(v,js){
   const live=possible(v);
   return js.flatMap(j=>{
     const vs=[child(v,j,0),child(v,j,1)];
     // If an answer can leave our information unchanged, nature can waste
     // this strictly positive cost. Skipping that test is weakly better.
     if(vs.some(w=>w.every((x,i)=>x===v[i])))return [];
     const mass=w=>live.reduce((s,i)=>s+Math.max(0,slips+1-w[i]),0);
     const gain=mass(v)-Math.max(...vs.map(mass));
     return [{j,vs,cost:probes[j].cost,priority:gain/probes[j].cost}]
   }).sort((a,b)=>b.priority-a.priority||a.cost-b.cost||a.j-b.j)
 }
 function search(v,js,greedy=false,depth=0){
   const ks=key(v,js),who=names(v);
   if(!greedy&&memo.has(ks)){diagnostics.hits++;return memo.get(ks)}
   if(++diagnostics.nodes>(opts.limit??150000))throw Error('Search budget exceeded. No optimality claim.');
   if(who.length<=1)return {cost:0,who};
   let best={cost:inf,who};
   // Two surviving hypotheses with overlapping possible answers on every
   // remaining test cannot be separated, even with adaptive ordering.
   const live=possible(v);
   for(const i of live)for(const k of live)if(i<k){
     const differing=js.filter(j=>!matrix[i][j].some(o=>matrix[k][j].includes(o))).length;
     if(differing<=2*slips-v[i]-v[k]){
       best.obstruction=[hypotheses[i].label,hypotheses[k].label];
       if(!greedy)memo.set(ks,best);return best
     }
   }
   for(const {j,vs,cost} of tasks(v,js)){
     const rest=js.filter(x=>x!==j);
     const log={who,depth,probe:probes[j].label,operation:'try'};
     const record=(status,value)=>{if(!greedy&&(depth===0||ledger.length<200))ledger.push({...log,status,cost:Number.isFinite(value)?value:null})};
     if(cost>=best.cost){diagnostics.pruned++;record('bound',cost);continue}
     const children=[];let score=cost,cut=false;
     for(const w of vs){
       const tree=search(w,rest,greedy,depth+1);
       children.push(tree);score=Math.max(score,cost+tree.cost);
       if(score>=best.cost&&children.length===1){cut=true;break}
     }
     if(cut){diagnostics.pruned++;record('backtrack',score)}
     else if(score<best.cost){
       best={cost:score,who,probe:probes[j].label,j,children};
       record('incumbent',score)
     }else record('discard',score);
     if(greedy)break;
   }
   if(!greedy)memo.set(ks,best);
   return best
 }
 const greedy=search(initial,actions,true);
 const tree=search(initial,actions);
 // A non-adaptive schedule must separate each pair in >2s tests.
 let fixed={cost:inf};
 const cover=[];
 for(let i=0;i<matrix.length;i++)for(let j=0;j<i;j++){
   let mask=0;
   for(const t of actions)if(!matrix[i][t].some(x=>matrix[j][t].includes(x)))mask|=1<<t;
   cover.push(mask)
 }
 const bits=x=>{let k=0;while(x){x&=x-1;k++}return k};
 for(let mask=1;mask<(1<<actions.length);mask++){
   if(!cover.every(x=>bits(x&mask)>2*slips))continue;
   const subset=actions.filter(i=>mask&(1<<i)),cost=subset.reduce((s,i)=>s+probes[i].cost,0);
   if(cost<fixed.cost)fixed={cost,probes:subset.map(i=>probes[i].label)}
 }
 return {kind:'design',...d,slips,tree,greedy,fixed,diagnostics,ledger}
}
module.exports={compile,solve};

// Buy the cheapest subset of optional probes that restores pairwise
// distinguishability. This is a fixed acquisition cost before running a tree.
function expand(source,slips,auto=true){
 const offers=[];
 const extract=/^\s*offer\s+([^;]+);/gm;
 const base=source.replace(extract,(whole,s)=>{offers.push('probe '+s+';');return ''});
 const first=compile(base);
 slips=slips??first.slips;
 if(offers.length>12)throw Error('Offer budget exceeded');
 const log=[];
 const options=offers.map(line=>{
   const c=compile(base+'\n'+line);
   return {line,p:c.probes.at(-1),col:c.matrix.map(row=>row.at(-1))}
 });
 check(new Set(options.map(x=>x.p.label)).size===options.length,'Duplicate offer');
 if(auto)for(let mask=0;mask<2**options.length;mask++){
   const tests=options.filter((x,i)=>mask&(1<<i));
   const cost=tests.reduce((s,x)=>s+x.p.cost,0);
   const block=[];
   for(let i=0;i<first.matrix.length;i++)for(let j=0;j<i;j++){
     let distance=first.matrix[i].filter((a,k)=>!a.some(x=>first.matrix[j][k].includes(x))).length;
     distance+=tests.filter(t=>!t.col[i].some(x=>t.col[j].includes(x))).length;
     if(distance<=2*slips)block.push({pair:[first.hypotheses[i].label,first.hypotheses[j].label],distance});
   }
   log.push({cost,offers:tests.map(x=>x.p.label),mask,block})
 }
 const win=log.filter(x=>!x.block.length).sort((a,b)=>a.cost-b.cost||a.mask-b.mask)[0];
 const patch=options.filter((x,i)=>win?.mask&(1<<i)).map(x=>x.line);
 const repaired=base+'\n'+patch.join('\n');
 const r=solve(compile(repaired),{slips});
 return {...r,repair:{log,patch,cost:win?.cost??0,source:repaired.replace(/slips\s+[01]\s*;/,'slips '+slips+';')}}
}
module.exports.expand=expand;
