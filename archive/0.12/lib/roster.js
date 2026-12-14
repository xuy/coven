// Local conversion of a simple weekly ownership sheet to Coven.
// Emit opaque names, with a separate local display legend for the sheet.
'use strict';
const C=require('./company');
function inspectSheet(text){
 const names=new Map(),accounts=new Map(),lines=[],seen=new Set();
 const days=['Mon','Tue','Wed','Thu','Fri'];
 const assign=(map,prefix,s)=>{
  if(!map.has(s))map.set(s,prefix+(map.size+1));
  return map.get(s)
 };
 const slot=(str,question)=>{
  const v=days.findIndex(n=>n.toLowerCase()===str.toLowerCase())+1;
  return v||(/^[1-5]$/.test(str)?Number(str):question&&str==='?'?'?':null)
 };
 const rows=text.trim().split(/\r?\n/);
 if(rows.length>201||text.length>20000)throw Error('Try up to 200 rows and 20,000 characters.');
 let any=false;
 for(const [i,row] of rows.entries()){
  const parts=row.split(row.includes('\t')?'\t':',').map(x=>x.trim());
  const [a,p,start,end]=parts;
  if(!i&&parts.join('|').toLowerCase()==='account|owner|start|end')continue;
  if(!row.trim())continue;
  const fail=t=>{throw Error('Row '+(i+1)+' · '+t)};
  if(parts.length!==4||parts.some(s=>!s))fail('Supply account, owner, start and end.');
  if(/[\r\n\t]/.test(a+p)||a.length>80||p.length>80)fail('Use short labels.');
  const l=slot(start,true),r=slot(end,false);
  if(!l||!r||l>r)fail('Use Mon through Fri in order, or ? for an unknown start.');
  const acc=assign(accounts,'Account',a);
  if(p==='-'){
   if(l!==1||r!==5)fail('Use a dash only for a whole account with no listed owner, Mon to Fri.');
   if(lines.some(k=>k.startsWith('owner '+acc+' ')))fail('This account already lists an owner.');
   seen.add(acc);any=true;continue
  }
  if(seen.has(acc))fail('Remove the dash row when assigning owners.');
  const owner=assign(names,'Person',p);
  const key=acc+'|'+owner;
  if(seen.has(key))fail('Only one interval per person and account. Check for duplicate rows.');
  seen.add(key);any=true;
  lines.push('owner '+acc+' '+owner+' from '+l+' to '+r)
 }
 if(!any)throw Error('Enter at least one assignment.');
 if(names.size>40)throw Error('Use at most 40 different people.');
 const program=['::company','calendar 5',...[...names.values()].map(n=>'person '+n),...[...accounts.values()].map(n=>'account '+n+' through 5'),...lines,'scenario Week {',...[...accounts.values()].map(n=>' inspect '+n),'}'].join('\n');
 const reports=C.run(program).scenarios[0].reports;
 const people=Object.fromEntries([...names].map(([a,b])=>[b,a]));
 return {program,accounts:[...accounts.keys()],people,reports}
}
module.exports={inspectSheet}
