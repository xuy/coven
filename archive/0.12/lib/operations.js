"use strict";
// Coven: finite, first-order programs. All symbols live in a single namespace.
function compile(source){
 const tokens=[], defs=new Map(), scenarios=[], rules=[], grants=[];
 let i=0;
 let offset=0;
 source.split('\n').forEach((line,n)=>{
   for(const m of line.split('#')[0].matchAll(/[A-Za-z_]\w*|\d+|>=|<=|==|!=|\S/g))
     tokens.push({s:m[0],n:n+1,pos:offset+m.index});
   offset+=line.length+1;
 });
 const peek=()=>tokens[i]?.s, line=()=>tokens[i]?.n||tokens.at(-1)?.n||1;
 function fail(msg,n=line()){throw Error('Line '+n+' · '+msg)}
 function take(w){
   const s=peek();
   if(!s||w&&w!==s)fail('Expected '+(w||'token')+', found '+(s||'end'));
   i++;return s;
 }
 const eat=w=>peek()===w&&take();
 function id(){if(!/^[A-Za-z_]\w*$/.test(peek()||''))fail('Expected name');return take()}
 function num(){if(!/^\d+$/.test(peek()||'')||!Number.isSafeInteger(+peek()))fail('Expected safe whole number');return +take()}
 function positive(){let v=num();if(!v)fail('Expected positive integer');return v}
 function define(type){
   const n=line(),name=id();
   if(defs.has(name))fail('Duplicate '+name,n);
   const d={type,name,n};defs.set(name,d);return d;
 }
 function ref(type,env=new Map()){
   const n=line(),s=id(),t=env.get(s)||defs.get(s)?.type;
   if(t!==type)fail(s+' must be '+type+', got '+(t||'unknown'),n);
   return s;
 }
 function list(fn){take('(');const a=[];if(peek()!==')')do{a.push(fn())}while(eat(','));take(')');return a}
 function expr(env){
   if(/^\d/.test(peek()||''))return {value:num()};
   const op=take(),type=new Map([['amount','Job'],['balance','Fund'],['slots','Role'],['open','Job'],['day','Day']]).get(op);
   if(!type)fail('Unknown expression '+op);
   if(op==='day')return {op};
   take('(');const x=ref(type,env);take(')');return {op,x};
 }
 function block(env,top=false){
   take('{');let a=[];
   while(!eat('}'))a.push(stmt(env,top));
   return a;
 }
 function stmt(env,top){
   const n=line(),op=take(),s={op,n},r=t=>ref(t,env);
   switch(op){
     case 'if':case 'assert':
       s.l=expr(env);s.c=take();
       if(!['==','!=','>','<','>=','<='].includes(s.c))fail('Expected comparison',n);
       s.r=expr(env);
       if(op==='if'){s.y=block(env);s.no=eat('else')?block(env):[]}
       break;
     case 'atomic':s.body=block(env);break;
     case 'parallel':
       take('{');s.arms=[stmt(env)];while(eat('|'))s.arms.push(stmt(env));take('}');
       if(s.arms.length<2)fail('Need two or more arms',n);break;
     case 'advance':break;
     case 'leave':s.p=r('Person');break;
     case 'assign':
       s.role=r('Role');
       if(eat('?')){
         s.start=tokens[i-1].pos;
         if(!top)fail('Choices belong directly in a scenario',n);
         take('(');s.options=[];do{s.options.push(r('Person'))}while(!eat(')'));s.end=tokens[i-1].pos+1;
       }else s.p=r('Person');
       break;
     case 'fulfill':
       s.job=r('Job');take('by');s.role=r('Role');take('for');s.request=r('Role');break;
     default:{
       const f=defs.get(op);
       if(f?.type!=='Proc'||!f.body)fail('Unknown or recursive procedure '+op,n);
       let j=0;s.args=list(()=>r(f.params[j++]?.[1]||'no further arguments'));
       if(j!==f.params.length)fail('Wrong arity for '+op,n);
       s.op='call';s.f=f;
     }
   }
   return s;
 }
 let started=false;
 while(peek()){
   const n=line(),k=take();
   if(started&&k!=='scenario')fail('Scenarios must come last',n);
   switch(k){
     case 'person':define('Person').cap=positive();break;
     case 'fund':define('Fund').cash=num();break;
     case 'role':{let d=define('Role');d.p=ref('Person');break}
     case 'apart':rules.push([ref('Role'),ref('Role'),n]);break;
     case 'grant':grants.push([ref('Person'),ref('Role'),num(),n]);break;
     case 'promise':{
       let d=define('Job');d.role=ref('Role');take('for');d.request=ref('Role');d.fund=ref('Fund');d.amount=positive();take('by');d.due=positive();break}
     case 'proc':{
       const d=define('Proc'),env=new Map();
       if(['if','assert','parallel','atomic','advance','leave','assign','fulfill'].includes(d.name))fail('Reserved procedure name',n);
       d.params=list(()=>{let x=id();take(':');let t=id();
         if(!['Role','Job','Person','Fund'].includes(t)||env.has(x))fail('Invalid parameter '+x,n);
         env.set(x,t);return [x,t]});
       d.body=block(env);break}
     case 'scenario':{
       started=true;let d=define('Scenario');d.body=block(new Map(),true);scenarios.push(d);break}
     default:fail('Unexpected declaration '+k,n);
   }
 }
 if(!started)fail('Expected scenario');
 const all=t=>[...defs.values()].filter(d=>d.type===t);
 return {defs,scenarios,rules,grants,people:all('Person'),roles:all('Role'),jobs:all('Job'),funds:all('Fund')};
}

function verify(m,limit=100000,postcondition){
 const {defs,jobs,rules,grants,people,roles,funds}=m;
 const table=(ds,key)=>Object.fromEntries(ds.map(d=>[d.name,d[key]]));
 const fresh=()=>({day:1,owners:table(roles,'p'),cash:table(funds,'cash'),slots:table(people,'cap'),paid:new Set(),gone:new Set(),errors:[],trace:[]});
 let fuel=limit;
 function tick(){if(--fuel<0)throw Error('Search budget exhausted. Reduce branching or raise the limit. No verdict.')}
 function structure(w,at){
   const err=[];
   for(const [a,b,n] of rules)if(w.owners[a]&&w.owners[a]===w.owners[b])
     err.push('CONFLICT '+w.owners[a]+' holds '+a+' and '+b+' (L'+n+')');
   for(const j of jobs)if(!w.paid.has(j.name)){
     if(!w.owners[j.role])err.push('VACANT '+j.role+' owns '+j.name);
     if(w.day>j.due)err.push('LATE '+j.name+' due day '+j.due);
   }
   for(const e of err)if(!w.errors.some(x=>x.endsWith(' · '+e)))w.errors.push(at+' · '+e);
 }
 const seq=(body,env)=>body.map(s=>({s,env}));
 // A procedure call is transparent. Each guard and primitive is a scheduling point.
 function* step(q,w,depth=0){
   tick();if(depth>120)throw Error('Expansion limit. No verdict.');
   if(!q.length){yield [[],w];return}
   const [h,...rest]=q,{s,env}=h,get=x=>env.get(x)||x;
   if(s.op==='call'){
     let local=new Map(s.f.params.map(([x],i)=>[x,get(s.args[i])]));
     yield* step([...seq(s.f.body,local),...rest],w,depth+1);return;
   }
   if(s.op==='parallel'){
     const arms=h.arms||s.arms.map(a=>seq([a],env));
     for(let i=0;i<arms.length;i++){
       for(const [tail,v] of step(arms[i],w,depth+1)){
         let left=arms.slice();left[i]=tail;left=left.filter(a=>a.length);
         yield [left.length?[{...h,arms:left},...rest]:rest,v];
       }
     }
     return;
   }
   if(s.op==='atomic'){
     const pending=[[seq(s.body,env),w]];
     while(pending.length){
       tick();
       const [inner,u]=pending.pop();
       if(u.trace.length>300)throw Error('Trace limit. No verdict.');
       if(inner.length){for(const z of step(inner,u,depth+1))pending.push(z);continue}
       const end=structuredClone(u);
       structure(end,'L'+s.n);
       if(end.errors.length>w.errors.length){
         const aborted=structuredClone(w);
         aborted.errors=end.errors;
         aborted.trace.push('L'+s.n+' · Rolled back · '+end.errors[w.errors.length]);
         yield [rest,aborted];
       }else{
         end.trace.push('L'+s.n+' · Committed');
         yield [rest,end];
       }
     }
     return;
   }
   let v=structuredClone(w),at='D'+v.day+' L'+s.n;
   const role=get(s.role),p=get(s.p),actor=v.owners[role];
   const log=t=>v.trace.push(at+' · '+t);
   const reject=t=>{v.errors.push(at+' · '+t);log('Denied · '+t)};
   function val(e){
     const x=get(e.x);
     switch(e.op){
       case 'amount':return defs.get(x).amount;
       case 'day':return v.day;
       case 'balance':return v.cash[x];
       case 'slots':return v.slots[v.owners[x]]||0;
       case 'open':return +!v.paid.has(x);
       default:return e.value;
     }
   }
   switch(s.op){
     case 'if':case 'assert':{
       let a=val(s.l),b=val(s.r),ok=({'==':a===b,'!=':a!==b,'>':a>b,'<':a<b,'>=':a>=b,'<=':a<=b})[s.c];
       let t=a+' '+s.c+' '+b;
       if(s.op==='assert'&&!ok)reject('ASSERT '+t);
       else log(s.op+' '+t+' → '+ok);
       if(s.op==='if')rest.unshift(...seq(ok?s.y:s.no,env));
       break}
     case 'assign':
       if(v.gone.has(p))reject('ABSENT '+p);
       else {v.owners[role]=p;log(role+' ← '+p)}
       break;
     case 'leave':
       v.gone.add(p);
       for(const r of roles)if(v.owners[r.name]===p)v.owners[r.name]=null;
       log(p+' leaves');break;
     case 'advance':
       structure(v,at);
       for(const j of jobs)if(!v.paid.has(j.name)&&j.due===v.day)reject('MISSED '+j.name);
       v.day++;v.slots=table(people,'cap');log('Close day');break;
     case 'fulfill':{
       structure(v,at);
       const j=defs.get(get(s.job)),buyer=defs.get(j.request).p;
       const g=grants.find(([a,r,c])=>a===actor&&r===role&&c>=j.amount);
       if(v.paid.has(j.name))reject('REPLAY '+j.name);
       else if(j.request!==get(s.request))reject('REQUEST '+j.name+' requires '+j.request);
       else if(j.role!==role)reject('OWNER '+j.name+' requires '+j.role);
       else if(!actor)reject('VACANT '+role);
       else if(actor===buyer)reject('SELF '+actor);
       else if(rules.some(([a,b])=>v.owners[a]&&v.owners[a]===v.owners[b]))reject('CONFLICT at payment');
       else if(!g)reject('LIMIT '+actor+' lacks '+role+' grant for '+j.amount);
       else if(!v.slots[actor])reject('CAPACITY '+actor+' cannot review '+j.name);
       else if(v.cash[j.fund]<j.amount)reject('FUNDS '+j.fund+' short by '+(j.amount-v.cash[j.fund]));
       else {
         v.paid.add(j.name);v.cash[j.fund]-=j.amount;v.slots[actor]--;
         log(actor+' as '+role+' fulfills '+j.name+' '+j.amount+' for '+buyer+' · grant L'+g[3]+' ≤ '+g[2]+' · '+j.fund+' left '+v.cash[j.fund]);
       }
       break}
   }
   yield [rest,v];
 }
 function* plans(body,idx=0,patch=[],program=[]){
   tick();
   if(idx===body.length){yield {patch,program};return}
   const s=body[idx];
   if(s.options)for(const p of new Set(s.options))
     yield* plans(body,idx+1,[...patch,'assign '+s.role+' '+p],[...program,{...s,p}]);
   else yield* plans(body,idx+1,patch,[...program,s]);
 }
 return m.scenarios.map(d=>{
   const results=[];
   for(const {patch,program} of plans(d.body)){
     const stack=[[seq(program,new Map()),fresh()]];
     let count=0,passed=0,example,failure,codes=new Set();
     while(stack.length){
       tick();let [q,w]=stack.pop();
       if(w.trace.length>300)throw Error('Trace limit. No verdict.');
       if(q.length){for(const next of step(q,w))stack.push(next);continue}
       count++;structure(w,'End');
       for(const j of jobs)if(!w.paid.has(j.name))w.errors.push('End · OPEN '+j.name);
       if(postcondition)postcondition(w);
       if(!w.errors.length)passed++;else failure??=w;
       example??=w;
       for(const e of w.errors)codes.add(e.split(' · ')[1].split(' ')[0]);
     }
     if(!count)throw Error('Empty search. No verdict.');
     results.push({edits:program.filter(s=>s.options).map(s=>[s.start,s.end,s.p]),patch,count,passed,ok:count===passed,codes:[...codes],witness:failure||example});
   }
   return {name:d.name,results};
 });
}
if(typeof module!=='undefined')module.exports={compile,verify};
