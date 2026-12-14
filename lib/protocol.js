'use strict';
const {check,unique}=require('./charter');
function emit(m,tree){
 check(tree,'No program could be emitted');
 function print(t,indent){
  const inner=indent+'  ';
  if(t.op==='ask')return [indent+'ask '+t.view+' in '+t.yes.join(' '),print(t.left,inner),indent+'else',print(t.right,inner),indent+'end'].join('\n');
  return [indent+'seal '+t.view,...t.rows.map(({key,plan})=>inner+'on '+key+' do '+(m.plans[plan].bundle.join(' ')||'-')),indent+'end'].join('\n')
 }
 return '::protocol\n'+print(tree,'')+'\n'
}
function parse(m,text){
 check(text.length<=100000,'Program too large');
 const rows=text.split(/\r?\n/).map(x=>x.split('#')[0].trim()).filter(Boolean);
 let i=0;
 const keyword=k=>check(rows[i++]===k,'Expected '+k+' at instruction '+i);
 keyword('::protocol');
 function node(d){
  check(d<=m.depth,'Public answer limit exceeded');
  const [op,view,...args]=(rows[i++]||'').split(/\s+/);
  const allowed=m.observations[view];
  if(op==='ask'){
   check(m.speakers.includes(view),'Question outside a speaking view');
   const yes=args.slice(1);
   check(args[0]==='in'&&yes.length&&unique(yes).length===yes.length&&yes.every(x=>allowed.includes(x)),'Invalid local predicate');
   const left=node(d+1);keyword('else');const right=node(d+1);keyword('end');
   return {op,view,yes,left,right}
  }
  check(op==='seal'&&m.sealers.includes(view)&&!args.length,'Invalid closing authority');
  const table=[];
  while(rows[i]?.startsWith('on ')){
   const [on,key,sep,...ids]=rows[i++].split(/\s+/);
   check(on==='on'&&sep==='do'&&allowed.includes(key)&&!table.some(t=>t.key===key),'Invalid or repeated observation');
   check(ids.length>0,'Missing effect');
   const plan=m.plans.findIndex(p=>(p.bundle.join(' ')||'-')===ids.join(' '));
   check(plan>=0,'Unknown or overdrawn bundle. List effects in declaration order.');
   table.push({key,plan})
  }
  keyword('end');check(table.length,'Empty closing table');
  return {op,view,rows:table}
 }
 const root=node(0);check(i===rows.length,'Trailing instructions');return root
}
// A pure worker. Its complete private input is the single tuple in packet.
// There is no worker directory, shared conversation or authority on the worker.
function worker(packet){
 if(packet.op==='ask')return packet.yes.includes(packet.tuple);
 return packet.rows.find(x=>x.key===packet.tuple)?.plan
}
function run(m,tree,input,agent=worker){
 check(Object.keys(input).length===Object.keys(m.facts).length&&Object.entries(m.facts).every(([k,v])=>v.includes(input[k])),'Input outside charter');
 let t=tree,path=[],transcript=[];
 for(let i=0;i<=m.depth;i++){
  const tuple=m.views[t.view].map(k=>input[k]).join(',')||'*';
  const packet=t.op==='ask'?{op:'ask',view:t.view,yes:t.yes,tuple}:{op:'seal',view:t.view,rows:t.rows,tuple};
  const expected=worker(packet);
  check(expected!==undefined,'Uncovered local observation at '+t.view);
  const reply=agent===worker?expected:agent(structuredClone(packet));
  check(reply===expected,'Worker reply differs from the certified local rule');
  if(t.op==='ask'){
   transcript.push(t.view+' '+(reply?'yes':'no'));
   path.push({view:t.view,op:'ask',yes:t.yes,answer:reply});t=reply?t.left:t.right
  }else{
   transcript.push('seal '+t.view);path.push({view:t.view,op:'seal'});
   return {plan:reply,bundle:m.plans[reply].bundle.slice(),path,transcript:transcript.join(' / ')}
  }
 }
 throw Error('Too many questions')
}
function verify(m,tree){
 let worst=-1,depth=0,witness;const cases=[],byChoice=new Map();let leak=null;
 for(const w of m.worlds){
  check(w.ideal>=0,'No legal result in world '+w.id);
  const result=run(m,tree,w.input),value=w.values[result.plan];
  check(value!==null,'Hard rule violated in world '+w.id);
  const loss=w.best-value,record={id:w.id,input:w.input,...result,value,loss,best:w.best,ideal:w.ideal};
  cases.push(record);depth=Math.max(depth,result.path.length-1);
  if(loss>worst){worst=loss;witness=record}
  const prev=byChoice.get(result.plan);
  if(prev&&prev.transcript!==result.transcript&&!leak)leak={a:prev.id,b:w.id};
  if(!prev)byChoice.set(result.plan,record);
  if(m.privacy==='outcome'){
   check(w.ideal===result.plan,'Outcome rule requires the canonical optimum');
   check(!leak,'Different public transcripts for the same decision')
  }
 }
 return {worst,depth,witness,cases,leak}
}
// Single-process model of one company's durable opportunity. prepare may be
// run repeatedly. Only publish can change the ledger. Replacement is prospective.
function office(m,code,input,key='Issue1'){
 let policy,revision=0,receipt=null,balance={...m.assets};
 const notes=[],facts={...input};
 const replace=newCode=>{
  const parsed=parse(m,newCode);verify(m,parsed);policy=parsed;revision++;
  notes.push({event:'replace',revision})
 };
 replace(code);
 function prepare(agent=worker){
  const result=run(m,policy,facts,agent);
  return {key,revision,plan:result.plan,transcript:result.transcript}
 }
 function publish(ticket){
  check(ticket.key===key,'Wrong opportunity');
  if(receipt)return {status:'replay',receipt:structuredClone(receipt)};
  if(ticket.revision!==revision)return {status:'stale'};
  const checked=prepare();
  check(ticket.plan===checked.plan&&ticket.transcript===checked.transcript,'Proposal differs from program');
  const p=m.plans[checked.plan],next={...balance};
  for(const [asset,amount] of Object.entries(p.cost)){check(next[asset]>=amount,'Overdrawn');next[asset]-=amount}
  // One logical transaction with no interleaving in this interpreter.
  balance=next;receipt={key,revision,bundle:p.bundle.slice()};
  notes.push({event:'commit',...receipt});
  return {status:'committed',receipt:structuredClone(receipt)}
 }
 return {prepare,publish,replace,snapshot:()=>structuredClone({revision,balance,receipt,notes})}
}
module.exports={emit,parse,worker,run,verify,office};
