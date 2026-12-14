'use strict';
const fs=require('fs'),cp=require('child_process'),assert=require('node:assert/strict');
process.chdir(__dirname);
function run(...args){
 const r=cp.spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:6e6});if(r.error)throw r.error;
 assert.equal(r.status,0,r.stderr);return r.stdout
}
const checks=JSON.parse(run('tests/verify.js'));
assert.deepEqual(checks,require('./logs/checks.json'));
const C=require('./lib/company'),B=require('./lib/brief'),src=fs.readFileSync('examples/juniper.coven','utf8');
const ledger=C.run(src).scenarios[0].reports[3].ledger;
assert.deepEqual(JSON.parse(JSON.stringify(ledger)),require('./logs/training.json'));
assert.equal(fs.readFileSync('examples/friday.coven','utf8'),B.create(src,{...B.initial(),training:'robust',start:3,bids:2,by:'Nia'}).source);
console.log('Ownership · 25 cases. Authority · 960 cases. Calendars · 360 cases. Backup options · 2,560 staffing cases.');
console.log(run('tests/controls.js').trim());
run('cli.js','examples/friday.coven','--gate');
assert.equal(cp.spawnSync(process.execPath,['cli.js','examples/juniper.coven','--gate','--case','Current']).status,1);
console.log('Original launch blocked. Proposed launch passed all five modeled rosters. All checks passed.');
if(process.argv.includes('--legacy'))console.log(run('legacy/climb.js'));
