'use strict';
const fs=require('fs'),P=require('../lib/policy'),S=require('../lib/stream'),data=require('../data/finishing.json'),split=require('../data/split.json'),{finalists}=require('../logs/06.json'),{policies}=require('../logs/07-lock.json');
const staff=P.staffing(fs.readFileSync('examples/reviews.coven','utf8'));
const n=S.groups(data).filter(x=>x.date<split.test).length;
const results=P.replay(data,n,finalists,policies,staff);
fs.writeFileSync('logs/transfer.json',JSON.stringify(results,null,1)+'\n');
console.log('Transfer',n,results.days.length,results.n,results.misses,results.hindsight)
for(const p of results.policy)console.log(p.name,p.hits,p.noPlan,results.forecast[p.name]?.brier)
