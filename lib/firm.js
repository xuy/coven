'use strict';
const {compile,check}=require('./charter'),{synthesize}=require('./search'),P=require('./protocol');
function evaluate(source,options){
 const m=compile(source),r=synthesize(m,options);
 const frontier=r.frontier.map(row=>{
  if(!row.tree)return {...row,program:null};
  const program=P.emit(m,row.tree),parsed=P.parse(m,program),audit=P.verify(m,parsed);
  check(audit.worst===row.loss&&audit.depth===row.depth,'Compiler and replay disagree');
  return {budget:row.budget,depth:row.depth,nodes:row.nodes,loss:row.loss,program,audit}
 });
 return {m,r:{...r,frontier}}
}
function adjust(src,edits){
 // All design variants are expressible as source-level edits.
 return src.split('\n').map(line=>{
  const k=line.trim().split(/\s+/)[0];return Object.hasOwn(edits,k)?k+' '+edits[k]:line
 }).join('\n')
}
module.exports={evaluate,adjust};
