'use strict';
const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8');
process.chdir(__dirname+'/..');
const examples=Object.fromEntries(fs.readdirSync('examples').filter(f=>f.endsWith('.coven')).sort().map(f=>[f.split('.')[0],read('examples/'+f)]));
const layers=['charter','search','protocol','firm','rewrite','threshold'].map(k=>k+':(module,require)=>{\n'+read('lib/'+k+'.js')+'\n}').join(',\n');
const script='(()=>{"use strict";const libs={'+layers+'},cache={};function req(n){let k=n.split("/").pop();if(!cache[k]){cache[k]={};libs[k](cache[k],req)}return cache[k].exports}\nconst ex='+JSON.stringify(examples).replace(/</g,'\\u003c')+',prior='+read('logs/prior.json')+';const designs=req("rewrite").designs(ex.press);\n'+read('web/app.js')+'\n})();';
fs.writeFileSync('Coven-013.html',read('web/index.html').replace('/*APP*/',()=>script).replace('/*STYLE*/',()=>read('web/style.css')));
