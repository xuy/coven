'use strict';
const fs=require('fs'),P=require('../lib/policy'),data=require('../data/dev.json'),split=require('../data/split.json'),r=require('../logs/06.json');
const src=fs.readFileSync('examples/reviews.coven','utf8'),staff=P.staffing(src);
const contenders=P.candidates(r.finalists);
const development=P.replay(data,split.train,r.finalists,[...P.baseline.map(P.single),...contenders],staff);
const ranked=development.policy.slice(P.baseline.length).sort((a,b)=>b.hits-a.hits);
const win=ranked[0];
const policies=[...P.baseline,'winner','greedy'].map(P.single).concat([{name:'portfolio',models:win.models,method:win.method}]);
const audit=P.audit(development.days);
const lock={chosen:win.name,policies,validation:development.policy,possible:development.hindsight,misses:development.misses,audit};
fs.writeFileSync('logs/07-lock.json',JSON.stringify(lock,null,2)+'\n');
console.log(development.n,development.misses,development.hindsight,win.name,win.models);
console.table(development.policy.map(({name,hits,slots})=>({name,hits,slots})));
console.log(audit.tree.cost,audit.fixed,audit.tree.obstruction)
