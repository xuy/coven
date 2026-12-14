'use strict';
// Information available before outcomes are observed. No callbacks can see
// the current day's labels through the forecast language.
const {clean,sections}=require('./link'),numeric=require('./numeric');
const scopes=['all','self','other','weekday','transition'];
function check(b,msg){if(!b)throw Error(msg)}
function parse(body){return clean(body).split(';').map(s=>s.trim()).filter(Boolean)}
function event(line){
 const m=line?.match(/^event\s+below\s+(\d*\.?\d+)$/);
 check(m&&Number.isFinite(+m[1]),'Specify event below a finite number');return +m[1]
}
function literal(t){return t.split(':').join(',')}
function atom(key){
 const [s,n,k,...rest]=key.split(':');
 check(!rest.length&&scopes.includes(s)&&/^\d+$/.test(n)&&Number.isSafeInteger(+n)&&/^\d+([.]\d+)?$/.test(k)&&Number.isFinite(+k),'Unknown rate '+key);
 return {s,n:+n,k:+k}
}
function groups(rows){
 const out=new Map();
 for(const {team,date,y} of rows){
   check(Number.isSafeInteger(team)&&team>0&&/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(y),'Invalid record');
   if(!out.has(date))out.set(date,new Map());
   const day=out.get(date);
   check(!day.has(team),'Duplicate team-date');day.set(team,y)
 }
 return [...out].sort(([a],[b])=>a.localeCompare(b)).map(([date,map])=>({date,teams:[...map.keys()].sort((a,b)=>a-b),map}))
}
function clock(threshold){
 const history=[],last=new Map();
 let pending=null,previous='',t=0,count=0;
 function open(date,teams){
   check(!pending&&date>previous,'Close earlier date first');
   check(new Set(teams).size===teams.length&&teams.length,'Expected distinct active teams');
   const weekday=new Date(date+'T00:00:00Z').getUTCDay();
   check(Number.isFinite(weekday),'Bad date');
   const prior=history.length?count/history.length:.5;
   const cells=teams.map(team=>{
     const prev=last.get(team),memo=new Map();
     const rate=key=>{
       check(pending?.date===date,'Forecast is closed');
       const {s,n,k}=atom(key),index=s+':'+n;
       let tally=memo.get(index);
       if(!tally){
         let total=0,hits=0;
         for(let i=history.length-1;i>=0;i--){
           const r=history[i];if(n&&r.t<t-n)break;
           if(s==='self'&&r.team!==team||s==='other'&&r.team===team||
              s==='weekday'&&r.weekday!==weekday||s==='transition'&&(prev===undefined||r.prev!==prev))continue;
           total++;hits+=r.flag
         }
         tally={hits,total};memo.set(index,tally)
       }
       return tally.total?(tally.hits+k*prior)/(tally.total+k):prior
     };
     return {team,date,prev,weekday,rate}
   });
   pending={date,cells};return cells.slice()
 }
 function close(map){
   check(pending&&pending.cells.every(c=>Number.isFinite(map.get(c.team)))&&map.size===pending.cells.length,'Incomplete batch');
   for(const {date,team,weekday,prev} of pending.cells){
     const flag=+(map.get(team)<threshold);
     history.push({date,t,team,weekday,prev,flag});last.set(team,flag);count+=flag
   }
   previous=pending.date;pending=null;t++
 }
 return {open,close}
}
function compile(source){
 const parts=sections(source);check(parts.size===2&&parts.has('numeric')&&parts.has('stream'),'Expected stream and numeric');
 const lines=parse(parts.get('stream')),threshold=event(lines.shift()),m=numeric.compile(parts.get('numeric'));
 check(m.names.length===1&&m.names[0]==='risk'&&!m.inputs.length&&!m.latents.length&&!m.provenance[0].tags.includes('random'),'Expected a deterministic risk measure');
 const wires=new Map();
 for(const l of lines){
   const a=l.match(/^bind\s+(\w+)\s*=\s*rate\(([^)]+)\)$/);
   check(a&&m.params.some(x=>x.name===a[1])&&!wires.has(a[1]),'Expected distinct rate binding '+l);
   const key=a[2].replace(/\s/g,'').split(',').join(':');atom(key);wires.set(a[1],key)
 }
 check(wires.size>0&&m.params.length===wires.size,'Declare one binding per parameter');
 function predict(c){
   const params=Object.fromEntries([...wires].map(([k,key])=>[k,c.rate(key)]));
   const p=m.create(params).read()[0];check(p>=0&&p<=1,'Risk outside [0,1]');
   return p
 }
 return {threshold,predict,wires:[...wires]}
}
function walk(rows,models,from=0){
 check(models.length&&models.every(m=>m.threshold===models[0].threshold),'Different event definitions');
 const c=clock(models[0].threshold),timeline=[];
 for(const [i,{date,teams,map}]of groups(rows).entries()){
   const active=c.open(date,teams);
   const decisions=i<from?[]:active.map(a=>({team:a.team,p:models.map(m=>m.predict(a))}));
   // Freeze all forecasts before closing the date. Labels attach afterwards.
   c.close(map);
   if(i>=from)timeline.push({date,rows:decisions.map(r=>({...r,y:map.get(r.team),flag:+(map.get(r.team)<models[0].threshold)}))})
 }
 return timeline
}
function emit(rule,threshold){
 const {a,b,w}=rule;
 const bindings=b?'bind b = rate('+literal(b)+');\n':'';
 return '::stream\nevent below '+threshold+';\nbind a = rate('+literal(a)+');\n'+bindings+
  '::numeric\nparam a = 0;\n'+(b?'param b = 0;\n':'')+'measure risk = '+(b?w+'*a + '+(1-w)+'*b':'a')+';\n'
}
function grammar(source){
 const lines=parse(sections(source).get('synthesize')||''),threshold=event(lines.shift());
 const menu=Object.create(null);
 for(const line of lines){
   const [k,...v]=line.split(/\s+/);
   check(['window','scope','smooth','mix'].includes(k)&&!menu[k]&&v.length,'Bad grammar '+line);
   menu[k]=[...new Set(k==='scope'?v:v.map(Number))]
 }
 check(['window','scope','smooth','mix'].every(k=>menu[k])&&menu.mix.every(x=>x>0&&x<1),'Expected window, scope, smooth and mix with valid weights');
 const terms=[];
 for(const s of menu.scope)for(const n of menu.window)for(const k of menu.smooth){
   const key=[s,n,k].join(':');atom(key);
   if(s==='weekday'&&n&&n<5||s==='all'&&!n&&k)continue;
   terms.push(key)
 }
 terms.sort();check(terms.length>1&&terms.length<=180,'Use 2 to 180 terms');
 check(menu.mix.length<=12&&menu.mix.every(w=>Number(w.toFixed(6))===w),'Use up to 12 weights with up to six decimals');
 return {terms,weights:menu.mix.sort(),threshold}
}
function score(rows,p){
 const n=rows.length;let error=0,gap=0;
 for(let i=0;i<n;i++){const e=p[i]-rows[i].flag;error+=e*e;gap+=e}
 return {brier:error/n,gap:Math.abs(gap/n)}
}
const sort=(x,y)=>+x.brier.toFixed(12)- +y.brier.toFixed(12)||x.terms-y.terms||(x.key<y.key?-1:x.key>y.key?1:0);
function search(source,rows,from){
 const {threshold,terms,weights}=grammar(source);
 const timeline=walk(rows,terms.map(a=>({threshold,predict:c=>c.rate(a)})),from),obs=timeline.flatMap(d=>d.rows);
 check(obs.length,'Empty development block');
 const cache=terms.map((_,i)=>obs.map(r=>r.p[i]));
 const singles=terms.map((a,i)=>({a,key:a,terms:1,...score(obs,cache[i])})).sort(sort);
 const candidates=singles.slice(),greedy=singles.slice();
 let incumbent=singles[0];const changes=[incumbent];
 const preds=new Float64Array(obs.length);
 for(let i=0;i<terms.length;i++)for(let j=i+1;j<terms.length;j++)for(const w of weights){
   const a=terms[i],b=terms[j];
   for(let h=0;h<preds.length;h++)preds[h]=w*cache[i][h]+(1-w)*cache[j][h];
   const z={a,b,w,key:a+'@'+w+'+'+b,terms:2,...score(obs,preds)};
   candidates.push(z);if([a,b].includes(singles[0].a))greedy.push(z);
   if(sort(z,incumbent)<0){incumbent=z;changes.push(z)}
 }
 candidates.sort(sort);greedy.sort(sort);
 const member=a=>singles.find(v=>v.a===a);
 const targets={winner:incumbent,greedy:greedy[0],bestSingle:singles[0],pooled:member('all:0:0'),own:member('self:0:0'),recent:member('self:3:0'),shortPool:member('all:3:0'),weekday:member('weekday:0:0'),transition:member('transition:0:0')};
 for(const name of scopes)targets['best_'+name]=singles.find(x=>x.a.startsWith(name+':'));
 const finalists=Object.fromEntries(Object.entries(targets).filter(([,r])=>r).map(([name,r])=>[name,{...r,source:emit(r,threshold)}]));
 return {validationRows:obs.length,dates:timeline.length,threshold,leaves:candidates.length,atoms:terms.length,changes,finalists,candidates}
}
module.exports={clock,groups,compile,walk,emit,grammar,search,score};
