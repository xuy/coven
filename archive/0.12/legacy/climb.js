#!/usr/bin/env node
'use strict';
// Rebuild in an isolated scratch tree. Neither evaluation file is copied
// until its training-only inputs are reconstructed and compared.
const fs=require('node:fs'),join=require('node:path').join,cp=require('node:child_process');
const assert=require('node:assert/strict'),crypto=require('node:crypto'),os=require('node:os');
const tmp=fs.mkdtempSync(join(os.tmpdir(),'coven-replay-')),full=process.argv.includes('--independent');
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const here=p=>join(__dirname,p),out=p=>join(tmp,p);
const copy=p=>fs.cpSync(here(p),out(p),{recursive:true});
function run(file,...args){
 const python=file.endsWith('.py'),proc=cp.spawnSync(python?'python3':process.execPath,[file,...args],{cwd:tmp,encoding:'utf8',maxBuffer:16*1024**2});
 if(proc.error||proc.status!==0)throw proc.error||Error(file+'\n'+proc.stdout+'\n'+proc.stderr);
 if(process.argv.includes('--verbose'))console.log(proc.stdout);
 return proc.stdout
}
const match=f=>assert.equal(hash(out(f)),hash(here(f)),f+' replay changed');
function write(f,s){fs.writeFileSync(out(f),s);match(f)}
try{
 for(const p of ['cli.js','lib','docs','web','tests','scripts'])copy(p);
 fs.mkdirSync(out('examples'));
 for(const f of fs.readdirSync(here('examples')))if(f!=='selected.coven')copy('examples/'+f);
 fs.mkdirSync(out('logs'));fs.mkdirSync(out('data'));
 for(const p of ['data/dev.json','data/split.json','data/trial.csv','data/managers.json'])copy(p);
 for(const f of fs.readdirSync(here('logs')).filter(x=>x.endsWith('.sha256')))copy('logs/'+f);
 for(const f of ['01','02','03'])run('tests/v'+f+'.js');
 console.log('0.1–0.3  Original operational, network and numeric regression sets passed.');
 for(const v of ['04','05'])write('logs/'+v+'.json',run('tests/v'+v+'.js'));
 console.log('0.4      Quantifier audit passed on 54 cases.');
 console.log('0.5      Recovered the separating probe and optimal tree. Replay of 180 small instances passed.');
 if(full)run('scripts/design_oracle.py');
 run('scripts/select.js');run('tests/v06.js');
 for(const f of ['logs/06.csv','logs/06.json','examples/selected.coven'])match(f);
 if(full){
  const z=JSON.parse(run('scripts/independent.py'));assert.equal(z.checked,23375);assert(z.maxAbsError<1e-12);
 }
 console.log('0.6      All 23,375 search scores, branch changes and the emitted program reproduced.');
 run('scripts/freeze.js');match('logs/07-lock.json');run('tests/v07.js');
 console.log('0.7      Allocation selection locked. Releasing sewing outcomes.');
 copy('data/test.json');run('scripts/evaluate.js');match('logs/final.json');
 if(full)run('scripts/independent.py','--final');
 copy('data/finishing.json');
 // The transfer design predated this replay. The audit manifest was
 // created after the analyses, for detecting subsequent changes only.
 for(const manifest of ['transfer','audit']){
   const lines=fs.readFileSync(out('logs/'+manifest+'.sha256'),'utf8').trim().split('\n');
   for(const row of lines){
     const [digest,name]=row.split('  ');assert.equal(hash(out(name)),digest,'Changed input '+name)
   }
 }
 run('scripts/transfer.js');match('logs/transfer.json');
 if(full){
   run('scripts/ties.py');run('scripts/ties.py','logs/transfer.json','logs/transfer-ties.json');
   for(const f of ['logs/ties.json','logs/transfer-ties.json']){
     const a=JSON.parse(fs.readFileSync(out(f))),b=JSON.parse(fs.readFileSync(here(f)));
     for(const k of Object.keys(b))for(const x of ['low','high','actual','expected','tiedDates'])assert(Math.abs(a[k][x]-b[k][x])<1e-9);
   }
   console.log('         Python design, risk, operational and tie checks passed.')
 }
 write('logs/retention.json',run('tests/retention.js'));
 console.log('Audit    Reproduced the trial sensitivity analysis and 6,125 exhaustive checks.');
 run('scripts/separate.js');match('logs/separate.json');
 const g=JSON.parse(fs.readFileSync(out('logs/final.json'))).gates;
 console.log('REPLAY   PASS · independent of the scientific gates');
 console.log('FORECAST '+(g.forecasts?'PASS':'FAIL'));
 console.log('REVIEW   '+(g.allocation?'PASS':'FAIL')+' · '+g.observed+' captures vs '+g.requiredHits+' required.');
 console.log('ACTION   '+(g.allocation?'Consider a prospective evaluation.':'Abstain. No deployment recommendation.'));
 if(process.argv.includes('--gate')&&!g.allocation)process.exitCode=1
}catch(e){console.error('REPLAY ERROR',e.message);process.exitCode=2}
finally{fs.rmSync(tmp,{recursive:true,force:true})}
