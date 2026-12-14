#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),F=require('./lib/firm'),C=require('./lib/charter'),P=require('./lib/protocol'),R=require('./lib/rewrite');
const read=p=>fs.readFileSync(p,'utf8'),args=process.argv.slice(2),arg=k=>args[args.indexOf(k)+1];
try{
 if(!args.length)throw Error('Use node cli.js CHARTER [--depth N] [--emit | --json | --verify FILE | --audit CHARTER | --designs]');
 const text=read(args[0]);
 if(args.includes('--audit')){
  const r=R.audit(text,read(arg('--audit')));
  if(args.includes('--vary'))r.extension=require('./lib/threshold').extend(text,read(arg('--audit')),arg('--vary'));
  console.log(JSON.stringify(r,null,2));if(!r.ok)process.exitCode=1
 }else if(args.includes('--verify')){
  const m=C.compile(text),program=P.parse(m,read(arg('--verify'))),r=P.verify(m,program);
  console.log(r.cases.length+' cases verified. Worst loss '+r.worst+'. Max replies '+r.depth+'.');
  if(args.includes('--exact')&&r.worst>0)process.exitCode=1
 }else if(args.includes('--designs'))console.log(JSON.stringify(R.designs(text),null,2));
 else{
  const {m,r}=F.evaluate(text),n=args.includes('--depth')?C.int(arg('--depth'),0,m.depth):m.depth;
  const best=r.frontier[n];
  if(args.includes('--json'))console.log(JSON.stringify(r,null,2));
  else if(args.includes('--emit')){
   if(best?.program)process.stdout.write(best.program);else console.error(r.reason||'No admissible program at this depth.')
  }else{
   console.log(m.worlds.length+' possible inputs. '+m.plans.length+' resource-feasible bundles.');
   for(const f of r.frontier)console.log(f.budget+' replies · '+(f.loss===null?'impossible':'worst foregone value '+f.loss));
   if(r.reason)console.log(r.reason,r.witness||'');
   if(best?.program)console.log('\n'+best.program);
  }
  if(!best?.program||(args.includes('--exact')&&best.loss>0))process.exitCode=1
 }
}catch(e){console.error('No certificate · '+e.message);process.exitCode=2}
