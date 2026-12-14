'use strict';
// Coven experiment mode. Only compiler-owned symbols and checked numeric
// literals reach generated JS. Identifiers in user programs are table keys.
function randomR(seed){
 if(!Number.isSafeInteger(seed))throw Error('Integer seed required');
 const mt=new Uint32Array(624);
 let k=624,x=seed;
 for(let j=-51;j<624;j++){x=(Math.imul(69069,x)+1)>>>0;if(j>=0)mt[j]=x}
 return ()=>{
   if(k===624){
     for(let i=0;i<624;i++){
       const y=(mt[i]&0x80000000)|(mt[(i+1)%624]&0x7fffffff);
       mt[i]=mt[(i+397)%624]^(y>>>1)^((y&1)?0x9908b0df:0);
     }
     k=0;
   }
   let y=mt[k++];y^=y>>>11;y^=(y<<7)&0x9d2c5680;y^=(y<<15)&0xefc60000;y^=y>>>18;
   return ((y>>>0)||.5)/4294967296;
 };
}
function compile(src){
 const tokens=[];
 src.split('\n').forEach((s,i)=>{
   for(const m of s.split('#')[0].matchAll(/[a-zA-Z_]\w*|\d+(?:\.\d+)?|\.\d+|==|!=|<=|>=|\S/g))tokens.push([m[0],i+1])
 });
 let p=0,serial=0,phase='init',dims=0,work=0,peak=0,readCount=0;
 const vars=new Map(),axes=new Map(),bound=new Set(),params=[],latents=[],inputs=[],names=[],updates=new Map();
 // Record direct read dependencies, including both branches of conditionals.
 // State updates can be cyclic, so follow edges to a fixed point after parsing.
 const dependencies=new Map(),outputs=[];
 let deps;
 const code={init:[],step:[],measure:[]};
 const peek=()=>tokens[p]?.[0],line=()=>tokens[p]?.[1]||tokens.at(-1)?.[1]||1;
 function fail(msg){throw Error('Line '+line()+' · '+msg)}
 function take(s){if(!peek()||s&&s!==peek())fail('Expected '+(s||'expression')+', found '+(peek()||'end'));return tokens[p++][0]}
 const eat=s=>peek()===s&&take();
 function id(){if(!/^[a-zA-Z_]\w*$/.test(peek()||''))fail('Expected name');return take()}
 function number(){const n=Number(take());if(!Number.isFinite(n))fail('Finite number required');return n}
 function sym(){return 'v'+serial++}
 const reserved=new Set('axis input param latent state let next step measure estimate if sum count max argmax sqrt abs pow coin uniform true false and or not'.split(' '));
 function name(){const x=id();if(axes.has(x)||vars.has(x)||reserved.has(x))fail('Unavailable name '+x);return x}
 function dimension(x){if(!axes.has(x))fail('Unknown axis '+x);return axes.get(x)}
 function enter(x){dimension(x);if(bound.has(x))fail('Repeated binder '+x);bound.add(x)}
 function charge(){
   let size=1;for(const x of bound)size*=dimension(x).n;
   work+=size;peak=Math.max(peak,size);if(work>80000000)fail('Expression budget exceeded')
 }
 function list(){const a=[];if(eat('[')){do{a.push(id())}while(eat(','));take(']')}return a}
 const N='number',B='boolean';
 function typed(a,t){if(a.t!==t)fail('Expected '+t+', got '+a.t);return a.s}
 const n=s=>({t:N,s}),b=s=>({t:B,s});
 const prec=new Map([['or',1],['and',2],['==',3],['!=',3],['>',3],['<',3],['>=',3],['<=',3],['+',4],['-',4],['*',5],['/',5]]);
 function expr(min=0){
   let a=atom();
   while((prec.get(peek())||0)>min){
     const op=take(),z=expr(prec.get(op)),r=prec.get(op);
     const t=r<3?B:N;
     const sign=op==='and'?'&&':op==='or'?'||':op;
     const left=typed(a,t),right=typed(z,t);
     a=(r<4?b:n)(op==='/'?'div('+left+','+right+')':'('+left+sign+right+')')
   }
   return a
 }
 function offset(xs){return xs.reduce((s,x)=>'('+s+'*'+dimension(x).n+'+'+dimension(x).v+')','0')}
 function atom(){
   charge();
   if(/^[.0-9]/.test(peek()||''))return n(String(number()));
   if(eat('(')){const a=expr();take(')');return a}
   if(eat('-'))return n('(-'+typed(atom(),N)+')');
   if(eat('not'))return b('(!'+typed(atom(),B)+')');
   const x=id();
   if(x==='true'||x==='false')return b(x);
   if(bound.has(x))return n(dimension(x).v);
   if(vars.has(x)){
     deps.add(x);
     const v=vars.get(x),xs=list();
     if(v.phase==='step'&&phase!=='step')fail('Step-local name '+x);
     if(xs.join()!==v.xs.join()||xs.some(y=>!bound.has(y)))fail('Expected bound axes ['+v.xs+'] for '+x);
     return {t:v.t,s:v.v+(xs.length?'['+offset(xs)+']':'')}
   }
   take('(');
   if(['sum','count','max','argmax'].includes(x)){
     const y=id();enter(y);take(',');
     const a=typed(expr(),x==='count'?B:N);take(')');bound.delete(y);
     const {n:size,v:i}=dimension(y),acc=sym(),best=sym(),z=sym();
     const mx=x==='max'||x==='argmax';
     return n('(()=>{let '+acc+'='+(mx?'-Infinity':'0')+','+best+'=0;for(let '+i+'=0;'+i+'<'+size+';'+i+'++){const '+z+'='+a+';'+
       (mx?'if('+z+'>'+acc+'){'+acc+'='+z+';'+best+'='+i+'}':acc+'+=Number('+z+');')+'}return '+(x==='argmax'?best:acc)+'})()')
   }
   if(x==='uniform'||x==='coin'){
     deps.add('@random');
     if(phase==='measure')fail('Measures cannot sample');
     if(x==='uniform'){take(')');return n('rng()')}
     const a=typed(expr(),N);take(')');return b('draw('+a+')')
   }
   if(x==='if'){
     const test=typed(expr(),B);take(',');const a=expr();take(',');const z=typed(expr(),a.t);take(')');
     return {t:a.t,s:'('+test+'?'+a.s+':'+z+')'}
   }
   if(['sqrt','pow','abs'].includes(x)){
     let a=typed(expr(),N);if(x==='pow'){take(',');a+=','+typed(expr(),N)}take(')');
     return n('finite(Math.'+x+'('+a+'))')
   }
   fail('Unknown expression '+x)
 }
 function decl(){
   const op=take();
   if(op==='step'){
     if(phase!=='init')fail('One step block allowed before measures');
     phase='step';take('{');while(!eat('}'))decl();
     for(const [x,tmp]of updates)code.step.push(vars.get(x).v+'='+tmp+';');
     phase='after';return
   }
   if(op==='measure'||op==='estimate'){
     if(phase==='step')fail('Measures belong outside step');
     phase='measure';const key=name();if(names.includes(key))fail('Duplicate measure');take('=');
     outputs.push({key,op,refs:deps=new Set()});
     code.measure.push('finite('+typed(expr(),N)+')');take(';');names.push(key);return
   }
   if(phase==='measure'||phase==='after')fail('Only measures follow the step block');
   if(phase==='step'&&!['let','next'].includes(op))fail('Expected let or next');
   const x=op==='next'?id():name(),v=sym();
   if(!dependencies.has(x))dependencies.set(x,new Set());
   deps=dependencies.get(x);
   if(op==='latent'){
     take('=');take('{');const choices=[];
     do{choices.push((eat('-')?-1:1)*number())}while(eat(','));
     take('}');take(';');
     if(new Set(choices).size<2)fail('At least two distinct alternatives required');
     deps.add('@latent '+x);code.init.push('const '+v+'=hidden['+latents.length+'];');
     latents.push({name:x,choices:[...new Set(choices)]});vars.set(x,{v,xs:[],t:N});return
   }
   if(op==='axis'||op==='param'){
     take('=');const value=(eat('-')?-1:1)*number();take(';');
     if(op==='axis'){
       if(!Number.isInteger(value)||value<1||value>100000)fail('Axis size out of range');
       axes.set(x,{v,n:value})
     }else{
       deps.add('@parameter '+x);code.init.push('const '+v+'=args['+params.length+'];');params.push({name:x,value});vars.set(x,{v,xs:[],t:N})
     }
     return
   }
   if(!['input','let','state','next'].includes(op))fail('Unknown declaration '+op);
   const xs=list();for(const i of xs)enter(i);
   const size=xs.reduce((t,i)=>t*dimension(i).n,1);
   dims+=size;if(dims>2000000)fail('Storage budget exceeded');
   if(op==='input'){
     if(xs.length!==1)fail('Inputs require one row axis');take(';');
     deps.add('@input '+x);code.init.push('const '+v+'=data['+(readCount++)+'];');inputs.push({name:x,size});vars.set(x,{v,xs,t:N})
   }else{
     take('=');const a=expr();take(';');
     if(op==='next'){
       const old=vars.get(x);
       if(phase!=='step'||old?.op!=='state'||old.xs.join()!==xs.join()||old.t!==a.t||updates.has(x))fail('Invalid update '+x);
       updates.set(x,v)
     }else vars.set(x,{op,phase,v,xs,t:a.t});
     const value=a.t===N?'finite('+a.s+')':a.s;
     if(xs.length){
       const loops=xs.map(i=>{const d=dimension(i);return 'for(let '+d.v+'=0;'+d.v+'<'+d.n+';'+d.v+'++)'}).join('');
       code[phase].push('let '+v+'=new Array('+size+');'+loops+v+'['+offset(xs)+']='+value+';')
     }else code[phase].push('let '+v+'='+value+';')
   }
   for(const i of xs)bound.delete(i)
 }
 while(peek())decl();
 if(!names.length)fail('Expected measure');
 const provenance=outputs.map(({key,op,refs})=>{
   const seen=new Set(refs);
   for(const ref of seen)for(const v of dependencies.get(ref)||[])seen.add(v);
   const tags=[...seen].filter(x=>x.startsWith('@')).map(x=>x.slice(1)).sort();
   const observed=tags.some(t=>t.startsWith('input ')),sampled=tags.includes('random');
   const hidden=tags.some(t=>t.startsWith('latent '));
   if(op==='estimate'&&(!observed||sampled||hidden))
     throw Error(key+' requires a recorded input without draws or latent choices');
   return {key,kind:hidden?'conditional':sampled?(observed?'mixed':'simulation'):observed?'records':'model',tags};
 });
 const js='"use strict";'+code.init.join('\n')+'\nreturn {step(){'+code.step.join('\n')+'},read(){return ['+code.measure.join(',')+']}}';
 const factory=Function('args','data','hidden','rng','finite','draw','div',js);
 return {params,latents,inputs,names,provenance,work,peak,create(values={},data={},seed=501,world={}){
   function finite(x){if(!Number.isFinite(x))throw Error('Nonfinite quantity');return x}
   const rng=randomR(seed),draw=p=>{if(!(p>=0&&p<=1))throw Error('Invalid probability '+p);return rng()<p};
   for(const key of Object.keys(values))if(!params.some(a=>a.name===key))throw Error('Unknown parameter '+key);
   const args=params.map(a=>finite(Object.hasOwn(values,a.name)?values[a.name]:a.value));
   const cols=inputs.map(a=>{
     const col=data[a.name];if(!Array.isArray(col)||col.length!==a.size||!Array.from(col).every(Number.isFinite))throw Error('Missing or invalid column '+a.name);
     return col.slice()
   });
   const hidden=latents.map(({name,choices})=>{
     if(!choices.includes(world[name]))throw Error('Specify a valid latent choice for '+name);
     return world[name]
   });
   return factory(args,cols,hidden,rng,finite,draw,(a,b)=>finite(a/b))
 }}
}
function compareWorlds(model,values={},data={}){
 const count=model.latents.reduce((n,l)=>n*l.choices.length,1);
 if(count>4096||count*model.work>80000000)throw Error('Too many worlds');
 if(model.provenance.some(x=>x.tags.includes('random')))throw Error('Requires a deterministic observation model');
 const rows=[];
 function visit(i,w){
   if(i<model.latents.length){
     const {name,choices}=model.latents[i];
     for(const x of choices)visit(i+1,{...w,[name]:x});
   }else{
     const state=model.create(values,data,501,w);
     rows.push({world:w,measures:state.read()})
   }
 }
 visit(0,{});
 return model.names.map((name,j)=>{
   let lo=rows[0],hi=lo;
   for(const r of rows){
     if(r.measures[j]<lo.measures[j])lo=r;
     if(r.measures[j]>hi.measures[j])hi=r;
   }
   return {name,worlds:count,low:lo.measures[j],high:hi.measures[j],a:lo.world,b:hi.world}
 })
}
if(typeof module!=='undefined')module.exports={compile,randomR,compareWorlds};
