'use strict';
const fs=require('fs'),read=p=>fs.readFileSync(p,'utf8');
const examples=Object.fromEntries(fs.readdirSync('examples').filter(x=>x.endsWith('.coven')).sort().map(f=>[f.split('.')[0],read('examples/'+f)]));
const libs=['company','operations','brief','roster'].map(k=>k+':(module,require)=>{\n'+read('lib/'+k+'.js')+'\n}').join(',\n');
const script='(()=>{const lib={'+libs+'},cache={};function req(n){let k=n.split("/").pop();if(!cache[k]){cache[k]={};lib[k](cache[k],req)}return cache[k].exports}\nconst src='+JSON.stringify(examples).replace(/</g,'\\u003c')+',tests='+read('logs/checks.json')+';\n'+read('web/app.js')+'\n})();';
fs.writeFileSync('Coven-012.html',read('web/index.html').replace('/*JS*/',()=>script).replace('/*CSS*/',()=>read('web/style.css')));
