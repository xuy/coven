'use strict';
const ops=require('./operations'),study=require('./study'),num=require('./numeric');
const check=(b,t)=>{if(!b)throw Error(t)};
const clean=s=>s.replace(/#[^\n]*/g,'');
function worlds(m,limit=4096){
 const n=m.latents.reduce((v,x)=>v*x.choices.length,1);
 check(n<=limit,'World budget exhausted. No verdict.');
 return m.latents.reduce((ws,l)=>ws.flatMap(w=>l.choices.map(x=>({...w,[l.name]:x}))),[{}])
}
// The source remains in the three existing grammars. Only headers and
// explicit wires belong to the linker. Sections start in column one.
function sections(s){
 const parts=new Map();
 let current;
 for(const line of s.split(/\r?\n/)){
   const h=clean(line).trimEnd().match(/^::(\w+)$/);
   if(h){current=h[1];check(!parts.has(current),'Duplicate section '+current);parts.set(current,'')}
   else if(current)parts.set(current,parts.get(current)+line+'\n');
   else check(!clean(line).trim(),'Expected a ::section header');
 }
 return parts
}
function joinData(data,m,w){
 const ids=data.ids||data.dept?.map((_,i)=>'M'+(i+1));
 check(Array.isArray(ids)&&ids.length===data.dept?.length&&ids.length===m.people.length&&new Set(ids).size===ids.length&&ids.every(k=>m.defs.get(k)?.type==='Person'),'Expected a one-to-one person join');
 const d={...data};delete d.ids;
 for(const name of Object.keys(d))check(!/^(present$|free$|index$|holds_)/.test(name),'Reserved policy column '+name);
 d.present=ids.map(x=>+!w.gone.has(x));
 d.free=ids.map(x=>w.gone.has(x)?0:w.slots[x]);
 for(const [r,p] of Object.entries(w.owners))d['holds_'+r]=ids.map(x=>+(p===x));
 return d
}
const compare=(a,c,b)=>({'<':a<b,'<=':a<=b,'>':a>b,'>=':a>=b,'==':a===b,'!=':a!==b})[c];
function compile(source){
 const parts=sections(source);
 check([...parts.keys()].sort().join()==='contract,numeric,operations,study','Expected operations, study, numeric and contract');
 const op=ops.compile(parts.get('operations')),m=num.compile(parts.get('numeric'));
 const links=new Map(),rules=[],ws=worlds(m);
 let steps=0;
 for(const stmt of clean(parts.get('contract')).split(';').map(x=>x.trim()).filter(Boolean)){
   let a;
   if(a=stmt.match(/^link\s+(\w+)\s*=\s*(\w+)$/)){
     check(!links.has(a[1])&&m.params.some(x=>x.name===a[1]),'Expected a distinct parameter '+a[1]);links.set(a[1],a[2])
   }else if(a=stmt.match(/^require\s+(\w+)\s*(<=|>=|==|!=|>|<)\s*(-?\d*\.?\d+)$/)){
     const j=m.names.indexOf(a[1]);check(j>=0&&Number.isFinite(+a[3]),'Unknown or invalid requirement '+stmt);
     check(!m.provenance[j].tags.includes('random'),'A sampled result cannot certify every schedule');
     rules.push({j,op:a[2],value:+a[3],stmt});
   }else if(a=stmt.match(/^after\s+(\d+)$/))steps=+a[1];
   else throw Error('Unknown contract clause '+stmt)
 }
 check(rules.length&&links.size,'Expected a link and a requirement');
 check(!m.inputs.length,'Use explicit numeric parameter links for contract inputs');
 check(steps<=1000&&m.work*ws.length*(steps+1)<=1e8,'Contract work limit exceeded');
 // A policy verdict must never depend on a single observed witness.
 function evaluate(data,settings={}){
   let remaining=5e7,paths=0;
   const reports=ops.verify(op,100000,w=>{
     const d=joinData(data,op,w);
     const r=study(parts.get('study'),d);
     const vals=new Map(Object.entries(w.cash).map(([k,value])=>['balance_'+k,{type:'Number',value}]));
     for(const o of r.results){
       check(!vals.has(o.name)&&!o.rows,'Expected unique scalar study exports');
       vals.set(o.name,o)
     }
     const bindings=Object.create(null);
     for(const [to,from] of links){
       check(vals.get(from)?.type==='Number','Expected numeric study export '+from);
       bindings[to]=vals.get(from).value
     }
     w.audit={bindings,checks:[],source:'scenario + declared evidence'};
     for(const world of ws){
       remaining-=m.work*(steps+1);
       check(remaining>=0,'World/schedule budget exhausted. No verdict.');
       const t=m.create(bindings,{},501,world);
       for(let j=0;j<steps;j++)t.step();
       const out=t.read(),failed=rules.filter(x=>!compare(out[x.j],x.op,x.value)).map(x=>x.stmt);
       const values=Object.fromEntries(rules.map(x=>[m.names[x.j],out[x.j]]));
       w.audit.checks.push({world,values,failed});
       if(failed.length)w.errors.push('End · POLICY '+failed.join(', ')+' under '+JSON.stringify(world));
       paths++
     }
   });
   return {kind:'contract',paths,reports}
 }
 return {kind:'contract',evaluate,scenarioNames:op.scenarios.map(s=>s.name),worlds:ws,links:[...links],rules}
}
function legacy(src,data){
 const parts=src.split(/^\s*ensure\s*$/m);
 check(parts.length<=2,'Duplicate ensure');const org=ops.compile(parts[0]);
 return ops.verify(org,100000,parts.length===1?undefined:w=>{
   const checks=study(parts[1],joinData(data,org,w)).results;
   check(checks.some(t=>t.type==='Boolean')&&!checks.some(t=>t.rows),'Expected a Boolean show and no rank');
   for(const t of checks){
     w.trace.push('Study · '+t.name+' = '+t.value);
     if(t.value===false)w.errors.push('End · POLICY '+t.name)
   }
 })
}
function execute(src,data={},options={}){
 if(/^::dispatch\b/m.test(src))return require('./policy').dispatch(src,data);
 if(/^::synthesize\b/m.test(src))return require('./stream').search(src,data.rows,options.from??data.from);
 if(/^::stream\b/m.test(src)){const stream=require('./stream');return stream.walk(data.rows||data,[stream.compile(src)],options.from??data.from??0)}
 if(/^::design\b/m.test(src))return require('./design').expand(src,options.slips,options.repair!==false);
 const head=clean(src).trimStart();
 if(head.startsWith('::'))return compile(src).evaluate(data);
 if(/^(?:scenario|person|role|fund|proc|promise|grant|apart)\b/.test(head))return legacy(src,data);
 if(/^(?:show|rank|assume|def|need)\b/.test(head)||/^input\s+\w+\s*=/.test(head))return study(src,data,1e8);
 const m=num.compile(src);
 if(m.latents.length&&!options.world){
   check(!options.steps,'Provide a world for a stepped run');return num.compareWorlds(m,options.values||{},data)
 }
 const a=m.create(options.values||{},data,options.seed??501,options.world);
 const steps=options.steps??0;
 check(Number.isSafeInteger(steps)&&steps>=0&&steps<=10000,'Bad step count');
 for(let j=0;j<steps;j++)a.step();
 const v=a.read();return m.provenance.map((x,j)=>({...x,value:v[j]}))
}
module.exports={compile,execute,sections,worlds,clean,compare};
