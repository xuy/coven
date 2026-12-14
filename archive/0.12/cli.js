#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),C=require('./lib/company');
const [file,...opts]=process.argv.slice(2);
try{
 if(!file)throw Error('Usage: node cli.js program.coven [--json] [--gate] [--case NAME]');
 const src=fs.readFileSync(file,'utf8');
 if(!/^\s*::company\s*(?:#.*)?$/m.test(src))require('./legacy/cli');
 else{
  const out=C.run(src);
  const rows=opts.includes('--case')?out.scenarios.filter(x=>x.id===opts[opts.indexOf('--case')+1]):out.scenarios;
  if(!rows.length)throw Error('No matching scenario');
  if(opts.includes('--json'))console.log(JSON.stringify({...out,scenarios:rows},null,2));
  else for(const b of rows){
   console.log('\n'+b.id+' · '+b.status.toUpperCase());
   for(const x of b.reports){
    console.log('  '+x.op+' '+x.name+' · '+x.status);
    if(x.op==='inspect')for(const d of x.days)console.log('    '+d.day+' '+d.status+' '+d.known.concat(d.maybe.map(p=>p+'?')).join(', '));
    if(x.op==='check'){
     console.log('    '+C.cash(x.amount)+' · checked '+x.who+' · independent authority: '+(x.signers.join(', ')||'none'));
     for(const t of x.checks)console.log('    '+t.status+' · '+t.message)
    }
    if(x.op==='schedule'){
     console.log('    Earliest finish '+(x.earliest?'slot '+x.earliest:'outside this horizon or impossible')+' · target '+x.by);
     if(x.reason)console.log('    Blocker '+JSON.stringify(x.reason));
     for(const t of x.plan||[])console.log('    '+t.task+' · '+t.worker+' · '+t.start+'–'+t.end)
    }
    if(x.op==='protect'){
     console.log('    '+x.robust+' of '+x.ledger.length+' combinations cover all cases. '+x.affordable+' within '+x.budget+' hours.');
     console.log(x.cheapest?'    Minimum '+x.cheapest.hours+' hours · '+(x.cheapest.ids.join(', ')||'no courses'):'    No solution within the listed courses.');
    }
   }
  }
  if(opts.includes('--gate')&&rows.some(x=>x.status!=='pass'))process.exitCode=1
 }
}catch(e){console.error('No verdict · '+e.message);process.exitCode=2}
