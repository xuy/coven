// Coven study expressions. No host-language eval. Two scalar sorts plus Actor.
function study(source,data,limit=35000000){
 const ts=[];
 source.split('\n').forEach((l,i)=>{
   for(const m of l.split('#')[0].matchAll(/[A-Za-z_]\w*|\d+|==|!=|>=|<=|\S/g))ts.push([m[0],i+1]);
 });
 let pos=0,fuel=limit;
 const peek=()=>ts[pos]?.[0],line=()=>ts[pos]?.[1]||ts.at(-1)?.[1]||1;
 function fail(m,n=line()){throw Error('Line '+n+' · '+m)}
 function take(s){
   if(!peek()||s&&peek()!==s)fail('Expected '+(s||'expression')+', found '+(peek()||'end'));
   return ts[pos++][0]
 }
 const eat=s=>peek()===s&&take();
 function id(){if(!/^[A-Za-z_]\w*$/.test(peek()||''))fail('Expected a name');return take()}
 function check(t,v,n){if(t!==v)fail('Expected '+v+', got '+t,n)}
 const A='Actor',N='Number',B='Boolean';
 const domain=data.dept.map((_,i)=>i+1),defs=new Map(),results=[],assumptions=[];
 const edges=new Map(),attrs=new Map(),types=new Map();
 for(const [k,v] of Object.entries(data)){
   if(!Array.isArray(v))fail('Invalid column '+k);
   if(Array.isArray(v[0])||!v.length){
     const arity=v[0]?.length||2;
     if(v.some(e=>e.length!==arity||e.some(x=>!domain.includes(x))))fail('Bad relation '+k);
     edges.set(k,new Set(v.map(e=>e.join(','))));types.set(k,arity);
   }else{
     if(v.length!==domain.length||!v.every(Number.isSafeInteger))fail('Bad attribute '+k);
     attrs.set(k,v);
   }
 }
 attrs.set('index',domain);
 const reserved=new Set(['count','sum','some','all','base','omit','add','cut','within','if','true','false','and','or','not','where','by','absent','input','need','def','rank','assume','show']);
 if(!domain.length)fail("Expected at least one row");
 const root={actors:domain,edges,cache:new Map()};
 function tick(){if(--fuel<0)fail('Study limit reached. No verdict.')}
 function fresh(s,scope=[]){
   if(scope.includes(s)||reserved.has(s)||/^M\d+$/.test(s)||defs.has(s)||attrs.has(s)||edges.has(s))fail('Name unavailable '+s);
   return s;
 }
 function params(){
   const xs=[];take('(');if(peek()!==')')do{xs.push(fresh(id(),xs))}while(eat(','));
   take(')');return xs;
 }
 function distance(w,k,a,b){
   if(!w.actors.includes(a)||!w.actors.includes(b))return Infinity;
   const key=k+':'+a;
   if(!w.cache.has(key)){
     const d=new Map([[a,0]]),q=[a];
     for(const x of q)for(const y of w.actors){
       tick();
       if(!d.has(y)&&w.edges.get(k).has(x+','+y)){d.set(y,d.get(x)+1);q.push(y)}
     }
     w.cache.set(key,d);
   }
   return w.cache.get(key).get(b)??Infinity;
 }
 const node=(type,run)=>({type,run});
 const precedence=new Map([['or',1],['and',2],['==',3],['!=',3],['>',3],['<',3],['>=',3],['<=',3],['+',4],['-',4],['*',5]]);
 function expression(scope,min=0){
   let x=atom(scope);
   while((precedence.get(peek())||0)>min){
     const n=line(),op=take(),a=x,b=expression(scope,precedence.get(op));
     check(b.type,a.type,n);
     if(['and','or'].includes(op))check(a.type,B,n);
     else if(!['==','!='].includes(op))check(a.type,N,n);
     x=node(['+','-','*'].includes(op)?N:B,(w,e)=>{
       const l=a.run(w,e);
       if(op==='and')return l&&b.run(w,e);
       if(op==='or')return l||b.run(w,e);
       const r=b.run(w,e);
       switch(op){
         case '==':return l===r;case '!=':return l!==r;case '<':return l<r;case '>':return l>r;
         case '<=':return l<=r;case '>=':return l>=r;
         default:return safe(op==='+'?l+r:op==='-'?l-r:l*r,n)
       }
     });
   }
   return x;
 }
 function safe(v,n){if(!Number.isSafeInteger(v))fail('Unsafe integer',n);return v}
 function atom(scope){
   const n=line(),s=take(),expr=()=>expression(scope);
   const typed=t=>{const a=expr();check(a.type,t,n);return a};
   if(s==='('){const r=expr();take(')');return r}
   if(s==='not'){const a=expression(scope,5);check(a.type,B,n);return node(B,(w,e)=>!a.run(w,e))}
   if(s==='true'||s==='false')return node(B,()=>s==='true');
   if(/^\d+$/.test(s)){const v=safe(+s,n);return node(N,()=>v)}
   if(/^M\d+$/.test(s)){
     const v=+s.slice(1);if(!domain.includes(v))fail('No actor '+s,n);
     return node(A,()=>v);
   }
   if(scope.includes(s)){const j=scope.indexOf(s);return node(A,(_,e)=>e[j])}
   const d=defs.get(s);
   if(d?.constant)return d.body;
   take('(');
   if(['count','sum','some','all'].includes(s)){
     const name=fresh(id(),scope);take(',');
     const body=expression([...scope,name]);check(body.type,s==='sum'?N:B,n);take(')');
     return node(s==='some'||s==='all'?B:N,(w,e)=>{
       let total=0;
       for(const x of w.actors){
         tick();const v=body.run(w,[...e,x]);
         if(s==='some'&&v)return true;
         if(s==='all'&&!v)return false;
         if(s==='sum'||s==='count')total=safe(total+Number(v),n);
       }
       return s==='all'?true:s==='some'?false:total;
     })
   }
   if(s==='if'){
     const t=typed(B);take(',');const a=expr();take(',');const b=typed(a.type);take(')');
     return node(a.type,(w,e)=>(t.run(w,e)?a:b).run(w,e))
   }
   if(s==='base'){const b=expr();take(')');return node(b.type,(_,e)=>b.run(root,e))}
   if(s==='omit'){
     const a=typed(A);take(',');const b=expr();take(')');
     return node(b.type,(w,e)=>{
       const x=a.run(w,e);
       return b.run({actors:w.actors.filter(y=>y!==x),edges:w.edges,cache:new Map()},e)
     })
   }
   if(['within','add','cut'].includes(s)){
     const k=id();if(types.get(k)!==2)fail('Expected binary relation '+k,n);
     take(',');const a=typed(A);take(',');const b=typed(A);take(',');const body=expr();take(')');
     if(s==='within')check(body.type,N,n);
     return node(s==='within'?B:body.type,(w,e)=>{
       const x=a.run(w,e),y=b.run(w,e);
       if(s==='within')return distance(w,k,x,y)<=body.run(w,e);
       if(!w.actors.includes(x)||!w.actors.includes(y))fail('Cannot edit an absent endpoint',n);
       const rel=new Map(w.edges),ties=new Set(rel.get(k));
       ties[s==='add'?'add':'delete'](x+','+y);rel.set(k,ties);
       return body.run({actors:w.actors,edges:rel,cache:new Map()},e)
     })
   }
   const args=[];if(peek()!==')')do{args.push(typed(A))}while(eat(','));
   take(')');
   const arity=d?.params.length??types.get(s)??(attrs.has(s)?1:undefined);
   if(arity===undefined)fail('Unknown function or missing data '+s,n);
   if(arity!==args.length)fail('Wrong arity for '+s,n);
   if(d)return node(d.body.type,(w,e)=>{tick();return d.body.run(w,args.map(a=>a.run(w,e)))});
   if(attrs.has(s))return node(N,(w,e)=>attrs.get(s)[args[0].run(w,e)-1]);
   return node(B,(w,e)=>{
     const vs=args.map(a=>a.run(w,e));
     return vs.every(x=>w.actors.includes(x))&&w.edges.get(s).has(vs.join(','));
   })
 }
 while(peek()){
   const op=take();
   if(op==='need'){
     const key=id(),kind=take(); take(';');
     if(!['attribute','pair','triple'].includes(kind))fail('Unknown evidence type '+kind);
     if(!(kind==='attribute'?attrs.has(key):types.get(key)===(kind==='pair'?2:3))){
       const e=Error('Unobserved · '+key+' ('+kind+')');
       e.missing=key;throw e;
     }
     continue;
   }
   const name=fresh(id());
   if(op==='input'){
     take('=');const key=id();take(';');
     if(!data.dept.length||!attrs.has(key))fail('Missing numeric attribute '+key);
     attrs.set(name,attrs.get(key));continue;
   }
   if(op==='assume'){
     take('=');const body=expression([]);take(';');
     const value=body.run(root,[]);
     assumptions.push({name,value});defs.set(name,{constant:true,body:node(body.type,()=>value)});continue;
   }
   if(op==='def'){
     const xs=params();take('=');const body=expression(xs);take(';');defs.set(name,{params:xs,body});continue;
   }
   if(op==='show'){
     take('=');const exp=expression([]);take(';');results.push({name,value:exp.run(root,[]),type:exp.type});continue;
   }
   if(op==='rank'){
     const xs=params(),filter=eat('where')?expression(xs):node(B,()=>true);check(filter.type,B);
     take('by');const score=expression(xs);check(score.type,N);take(';');const rows=[];
     function visit(e){
       tick();
       if(e.length<xs.length){for(const x of domain)visit([...e,x]);return}
       if(filter.run(root,e))rows.push({actors:e,score:score.run(root,e)});
     }
     visit([]);rows.sort((a,b)=>b.score-a.score);results.push({name,xs,rows});continue;
   }
   fail('Unexpected declaration '+op);
 }
 if(!results.length)fail('Expected show or rank');
 return {assumptions,results}
}
if(typeof module!=='undefined')module.exports=study;
