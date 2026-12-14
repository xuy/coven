#!/usr/bin/env node
'use strict';
const fs=require('fs'),link=require('./lib/link');
const read=x=>fs.readFileSync(x,'utf8');
function main(){
 const [file,path,rounds,...flags]=process.argv.slice(2);
 if(!file)throw Error('Usage: node cli.js source.coven [data.json, data.csv or -] [steps or warmup] [option=value ...]');
 const src=read(file);
 let data=path&&path!=='-'?(path.endsWith('.csv')?require('./lib/csv')(read(path)):JSON.parse(read(path))):{};
 const options={values:{}};
 for(const flag of flags){
   const [k,v]=flag.split('=');
   if(!v||!Number.isFinite(+v))throw Error('Expected option=value');
   if(['seed','slips'].includes(k))options[k]=+v;else options.values[k]=+v
 }
 if(/^::(synthesize|stream)\b/m.test(src)){
   if(Array.isArray(data))data={rows:data};
   options.from=Number(rounds??data.from??0);
   if(!Number.isSafeInteger(options.from)||options.from<0||!data.rows)throw Error('Expected rows and nonnegative warm-up');
 }else options.steps=Number(rounds??0);
 const out=link.execute(src,data,options);
 console.log(JSON.stringify(out,(_,x)=>x instanceof Set?[...x]:x===Infinity?"impossible":x,2));
 const reports=out.reports||out;
 if((Array.isArray(reports)&&reports.some(s=>s.results&&!s.results.some(r=>r.ok)))||out.pick===null||out.tree?.cost===Infinity)process.exitCode=1
}
try{main()}catch(e){console.error(e.message);process.exitCode=2}
