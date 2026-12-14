'use strict';
function check(ok,reason){if(!ok)throw Error(reason)}
const unique=a=>[...new Set(a)];
function int(x,lo=0,hi=1000000){
 check(/^-?\d+$/.test(x)&&+x>=lo&&+x<=hi,'Expected an integer in ['+lo+', '+hi+']');return +x
}
function identifier(x){
 check(/^[A-Za-z][A-Za-z0-9_]{0,35}$/.test(x)&&!Object.hasOwn(Object.prototype,x)&&!['and','or','not'].includes(x),'Invalid name '+x);return x
}
const safe=x=>{check(Number.isSafeInteger(x)&&Math.abs(x)<2**51,'Unsafe arithmetic');return x};
const rank={'or':1,'and':2,'==':3,'!=':3,'<':3,'>':3,'<=':3,'>=':3,'+':4,'-':4,'*':5};
const apply={'+':(a,b)=>safe(a+b),'-':(a,b)=>safe(a-b),'*':(a,b)=>safe(a*b),'==':(a,b)=>a===b,'!=':(a,b)=>a!==b,'<':(a,b)=>a<b,'>':(a,b)=>a>b,'<=':(a,b)=>a<=b,'>=':(a,b)=>a>=b,and:(a,b)=>a&&b,or:(a,b)=>a||b};
function expression(text,names,want){
 const toks=text.match(/\d+|[A-Za-z_]\w*|==|!=|>=|<=|\S/g)||[];
 check(toks.length<180,'Expression limit');let i=0;
 const node=(t,f,ast)=>({t,f,ast}),refs=new Set();
 function expr(min=0){
  const s=toks[i++];let a;
  if(s==='('){a=expr();check(toks[i++]===')','Expected )')}
  else if(s==='-'||s==='not'){
    const x=expr(6);check(x.t===(s==='-'?'num':'bool'),'Invalid unary operator');
    a=node(x.t,e=>s==='-'?-x.f(e):!x.f(e),{op:'neg',x:x.ast})
  }else if(/^\d+$/.test(s)){const v=int(s);a=node('num',()=>v,{number:v})}
  else{check(names.has(s),'Expected numeric name, got '+s);refs.add(s);a=node('num',e=>e[s],{name:s})}
  while(Object.hasOwn(rank,toks[i])&&rank[toks[i]]>min){
    const op=toks[i++],r=rank[op],left=a,b=expr(r),t=r<3?'bool':'num';
    check(left.t===t&&b.t===t,'Type mismatch around '+op);
    a=node(r<=3?'bool':'num',e=>apply[op](left.f(e),b.f(e)),{op,l:left.ast,r:b.ast})
  }
  return a
 }
 const x=expr();check(i===toks.length&&x.t===want,'Expected '+want+' expression');x.f.refs=refs;x.f.ast=x.ast;return x.f
}
function compile(text){
 check(typeof text==='string'&&text.length<=16000,'Charter length limit');
 const lines=text.split(/\r?\n/).map((s,i)=>[s.split('#')[0].trim(),i+1]).filter(([s])=>s);
 check(lines.shift()?.[0]==='::firm','Expected ::firm');
 const kinds=new Map(),facts={},assets={},views={},effects={},conditions=[],variables=new Set();
 let depth=null,speakers,sealers,privacy,score;
 for(const [s,line]of lines)try{
   const [op,...a]=s.split(/\s+/);
   const ref=(x,t)=>{check(kinds.get(x)===t,'Expected '+t+' name, got '+x);return x};
   const name=t=>{const x=identifier(a[0]);check(!kinds.has(x),'Duplicate '+x);kinds.set(x,t);return x};
   function list(xs,t){if(xs.length===1&&xs[0]==='-')return [];check(xs.length>0&&unique(xs).length===xs.length,'Expected distinct '+t+' names');return xs.map(x=>ref(x,t))}
   let k;
   switch(op){
    case 'fact':{
     k=name('fact');check(a[1]==='in'&&a.length>=3,'Expected fact F in ...');
     const domain=a.slice(2).map(x=>int(x,-1000000));check(unique(domain).length===domain.length,'Repeat in domain');
     facts[k]=domain;variables.add(k);break
    }
    case 'view':k=name('view');check(a[1]==='sees','Expected view V sees ...');views[k]=list(a.slice(2),'fact');break;
    case 'asset':k=name('asset');check(a.length===2,'Expected asset R quantity');assets[k]=int(a[1]);break;
    case 'effect':{
     k=name('effect');check(a[1]==='uses','Expected effect E uses ...');
     const consumption={};effects[k]=consumption;variables.add(k);
     if(a[2]==='-'&&a.length===3)break;
     check(a.length>=4&&a.length%2===0,'Expected asset and positive amount pairs');
     for(let i=2;i<a.length;i+=2){let key=ref(a[i],'asset');check(!Object.hasOwn(consumption,key),'Repeated asset');consumption[key]=int(a[i+1],1)}
     break
    }
    case 'require':conditions.push({line,test:expression(a.join(' '),variables,'bool'),s});break;
    case 'owe':{
     const id=ref(a[0],'effect');check(a[1]==='when','Expected when');
     const pred=expression(a.slice(2).join(' '),new Set(Object.keys(facts)),'bool');
     conditions.push({line,test:e=>!pred(e)||e[id]===1,s,refs:pred.refs});break
    }
    case 'maximize':check(!score,'Duplicate objective');score=expression(a.join(' '),variables,'num');break;
    case 'speak':check(!speakers,'Duplicate speak');speakers=list(a,'view');break;
    case 'seal':check(!sealers,'Duplicate seal');sealers=list(a,'view');break;
    case 'messages':check(!privacy&&a.length===1&&['open','outcome'].includes(a[0]),'Expected messages open or outcome');privacy=a[0];break;
    case 'depth':check(depth===null&&a.length===1,'Expected one depth');depth=int(a[0],0,8);break;
    default:throw Error('Unknown statement '+op)
   }
 }catch(e){throw Error('Line '+line+' · '+e.message)}
 check(score&&speakers&&sealers&&privacy&&depth!==null,'Declare maximize, speak, seal, messages and depth');
 const ids=Object.keys(effects),cols=Object.entries(facts),resources=Object.keys(assets);
 check(ids.length&&ids.length<=9&&cols.length<=10&&Object.keys(views).length<=16,'Use 1–9 effects, at most 10 facts and 16 views');
 const size=cols.reduce((n,[,v])=>n*v.length,1);check(size<=64,'Limit of 64 input worlds');
 const plans=[];
 for(let mask=0;mask<2**ids.length;mask++){
  const bundle=ids.filter((k,i)=>mask&(1<<i));
  const cost=Object.fromEntries(resources.map(r=>[r,bundle.reduce((n,k)=>n+(effects[k][r]||0),0)]));
  if(resources.some(r=>cost[r]>assets[r]))continue;
  plans.push({bundle,cost,mask,flags:Object.fromEntries(ids.map(k=>[k,+bundle.includes(k)]))})
 }
 const inputs=cols.reduce((rows,[key,domain])=>rows.flatMap(x=>domain.map(v=>({...x,[key]:v}))),[{}]);
 const observations={};
 for(const [k,keys] of Object.entries(views)){
   observations[k]=unique(inputs.map(input=>keys.map(f=>input[f]).join(',')||'*'));
   if(speakers.includes(k))check(observations[k].length<=8,'A speaking view can have at most eight distinct tuples. '+k+' has '+observations[k].length)
 }
 const worlds=inputs.map((input,id)=>{
  const values=plans.map(p=>{const env={...input,...p.flags};return conditions.every(c=>c.test(env))?score(env):null});
  const ok=values.filter(x=>x!==null);
  const best=ok.length?Math.max(...ok):null,ideal=best===null?-1:values.indexOf(best);
  const obs=Object.fromEntries(Object.entries(views).map(([k,keys])=>[k,keys.map(f=>input[f]).join(',')||'*']));
  return {id,input,obs,values,best,ideal}
 });
 return {text,facts,assets,views,effects,plans,speakers,sealers,privacy,depth,observations,worlds,conditions,objective:score.ast}
}
module.exports={compile,unique,check,int};
