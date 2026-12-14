'use strict';
const fs=require('node:fs'),C=require('../baseline/company');
const original=fs.readFileSync(__dirname+'/../baseline/juniper.coven','utf8');
function run(copies,days){
 const names=Array.from({length:copies-1},(_,i)=>'Replica'+(i+1));
 const program=original.replace('person Jules',['person Jules',...names.map(n=>'person '+n)].join('\n')).replace(/by Jules/g,'by '+['Jules',...names].join(' ')).replace('Import for Launch days 2','Import for Launch days '+days);
 const m=C.compile(program).base,x=C.schedule(m,'Launch');
 return {copies,days,earliest:x.earliest,lower:x.dependencyOnly,status:x.status,plan:x.plan}
}
const rows=[2,3].flatMap(d=>[1,2,4,16].map(n=>run(n,d)));
if(require.main===module)console.log(JSON.stringify(rows,null,2));
module.exports=rows;
