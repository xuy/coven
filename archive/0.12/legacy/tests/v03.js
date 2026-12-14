const assert=require('node:assert/strict'),fs=require('fs'),{compile,randomR,compareWorlds}=require('../lib/numeric'),load=()=>require('../lib/csv')(fs.readFileSync('data/trial.csv','utf8'));
const read=f=>fs.readFileSync('examples/'+f+'.coven','utf8'),model=f=>compile(read(f));
const m=model('learning'),a=model('incentives'),b=model('trial'),data=load();
assert.equal(randomR(1)(),.2655086631421);
for(const {seed,expected,...args} of require('./fixtures/reference.json')){
 const world=m.create(args,{},seed);
 let j=0;
 for(let t=0;t<=80;t++){
  if([0,5,20,80].includes(t))assert.deepEqual(world.read(),expected[j++]);
  world.step()
 }
}
console.log('12 independent NumPy trajectories × 4 checkpoints × 3 measures matched.');
const sweep=require('./fixtures/sweep.json'),at=(c,a)=>sweep.find(r=>r.copy===c&&r.adapt===a&&!r.priorVote).checkpoints[3];
for(const [p,q,published,agreement] of [[.06,.1,.756,.20],[.07,.5,.868,.27],[.07,.9,.901,.31]]){
 const v=at(p,q);
 assert(Math.abs(v.accuracy-published)<.005);
 assert.equal(+v.accuracy.toFixed(3),published);
 assert.equal(at(.1,q).consensus,agreement);
 assert.equal(v.accuracy,Math.max(...sweep.filter(z=>!z.priorVote&&z.adapt===q).map(z=>z.checkpoints[3].accuracy)));
}
assert.equal(+at(0,.5).accuracy.toFixed(3),.334);
assert.equal(+at(.5,0).accuracy.toFixed(3),.334);
console.log('3 anchors, 3 peak locations, consensus checks and two zero-rate controls passed.');
for(const cross of [-.5,0,.5])for(const rate of [1.5,3,5]){
 let x=(rate-2*cross)/(1-cross**2),y=(2-rate*cross)/(1-cross**2);
 if(y<0){x=rate;y=0}
 const [u,v]=a.create({cross,rate}).read();
 assert(Math.max(Math.abs(u-x),Math.abs(v-y))<=.0250001)
}
for(const r of require('./fixtures/field.json').groups){
 const x=b.create({subgroup:r.subgroup},data).read();
 for(const key of ['officeN','hybridN','officeExits','hybridExits','deltaPP','degrees','tOfficeMinusHybrid'])
  assert(Math.abs(x[b.names.indexOf(key)]-r[key])<1e-10)
}
assert.throws(()=>b.create({},{}),/Missing/);
console.log('9 analytic optima and 3 trial comparisons passed.');
const z=compareWorlds(model('bounds'),{},data);
assert.deepEqual(z.slice(0,4).map(x=>[x.low,x.high]),[[97,97],[0,0],[0,813],[0,799]]);
assert.deepEqual(compareWorlds(model('belief'),{},{answer:[1,1,1,1]}).map(x=>[x.low,x.high]),[[1,1],[0,1]]);
const failures=[
 'estimate x = 1;',
 'measure x = 1 and true;',
 'axis i=3; axis q=2; let x[i]=i; measure a=sum(q,x[q]);',
 'state a = 1; step { next a = 2; next a = 0; } measure x = a;',
 'axis i=2; input d[i]; let x = uniform(); estimate y=sum(i,d[i])+x;',
 'axis i=1; input d[i]; latent h={0,1}; estimate a = sum(i,d[i]) + h;',
 'axis i=1; input d[i]; state x=0; state y=1; step { next x=y;next y=uniform(); } estimate a=sum(i,d[i])+x;',
 'axis i=1; input d[i]; let x=coin(.5); estimate a=if(x,1,sum(i,d[i]));',
 'let v = 0; step {next v = 2;} measure t=v;',
 'axis i=2; let x[i]=i; measure a=x[i];'
];
for(const s of failures)assert.throws(()=>compile(s));
assert.throws(()=>compile('measure a=1/0;').create().read());
const q=compile('state x=1; state y=2; step {next x=y; next y=x;} measure a=x; measure b=y;').create();
q.step();assert.deepEqual(q.read(),[2,1]);
console.log('Countermodels, synchronous swap, 10 rejected programs and division check passed.');
