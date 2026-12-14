#!/usr/bin/env node
'use strict';
const cp=require('node:child_process');
process.chdir(__dirname);
const run=(file,cmd=process.execPath)=>{
 const r=cp.spawnSync(cmd,[file],{stdio:'inherit'});
 if(r.error)throw r.error;
 if(r.status!==0)process.exit(r.status||2)
};
run('tests/check.js');run('tests/threshold.js');
if(process.argv.includes('--independent'))run('tests/oracle.py','python3');
