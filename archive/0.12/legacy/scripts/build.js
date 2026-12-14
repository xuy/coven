'use strict';
const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8');
const load=(keys,fn)=>Object.fromEntries(keys.split(' ').map(k=>[k,fn(k)]));
const sources=load('reviews search selected panel continuity retention',k=>read('examples/'+k+'.coven'));
const logs=load('final ties transfer separate',k=>JSON.parse(read('logs/'+k+'.json')));
for(const [k,f] of Object.entries({transferTies:'transfer-ties',lock:'07-lock',search:'06'}))logs[k]=JSON.parse(read('logs/'+f+'.json'));
const data=load('morning dev managers',k=>JSON.parse(read((k==='morning'?'examples/':'data/')+k+'.json')));
data.trial=require('../lib/csv')(read('data/trial.csv'));
const modules=Object.entries(load('operations numeric study link design stream policy',k=>read('lib/'+k+'.js'))).map(([k,v])=>k+':(module,require)=>{\n'+v+'\n}').join(',\n');
const bundle='(()=>{"use strict"; const factories={'+modules+'},moduleCache={};\n'+
 'function req(k){k=k.split("/").pop();if(!moduleCache[k]){moduleCache[k]={};factories[k](moduleCache[k],req)}return moduleCache[k].exports}\n'+
 'const pack='+JSON.stringify({sources,logs,data}).replace(/</g,'\\u003c')+';\n'+read('web/app.js')+'\n})();';
fs.writeFileSync('Coven-07.html',read('web/lab.html').replace('/*BUNDLE*/',()=>bundle));
