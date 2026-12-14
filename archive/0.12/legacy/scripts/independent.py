"""Independent vectorized reconstruction of the search from date comparisons."""
import json,datetime,csv,itertools,sys
import numpy as np
def get(f):return json.load(open(f))
r=get('data/dev.json')
split=get('data/split.json')
if '--final' in sys.argv:r+=get('data/test.json')
dates=sorted({x['date'] for x in r})
day=np.array([dates.index(x['date'])for x in r])
team=np.array([x['team']for x in r])
wd=np.array([datetime.date.fromisoformat(x['date']).weekday() for x in r])
flag=np.array([int(x['y']<.70)for x in r])
prev=np.full(len(day),-1)
for i in range(len(day)):
 ix=np.flatnonzero((day<day[i])&(team==team[i]))
 if len(ix):prev[i]=flag[ix[-1]]
keys=sorted(f'{s}:{n}:{k}'for s in ['self','all','weekday','other','transition']for n in (1,2,3,5,10,20,0)for k in (0,2,8,24)if not(s=='weekday' and 0<n<5 or s=='all' and n==0 and k))
def X(i):
 mask=day<day[i];prior=flag[mask].mean()
 out=[]
 for key in keys:
  s,n,k=key.split(':');k=int(k)
  m=mask.copy()
  if int(n):m &= day>=day[i]-int(n)
  if s=='self':m &= team==team[i]
  if s=='other':m &= team!=team[i]
  if s=='weekday':m &= wd==wd[i]
  if s=='transition':m &= (prev==prev[i]) & (prev[i]>=0)
  out.append((flag[m].sum()+k*prior)/(m.sum()+k) if m.any() else prior)
 return out
def matrix(use):
 return np.array([X(i)for i in np.flatnonzero(use)]).T
if '--final' not in sys.argv:
 use=day>=split['train'];P=matrix(use);Y=flag[use];days=day[use]
 programs=list(keys);probs=list(P)
 for i,j in itertools.combinations(range(len(keys)),2):
  for w in [.25,.5,.75]:
   programs.append(f'{keys[i]}@{w}+{keys[j]}')
   probs.append(w*P[i]+(1-w)*P[j])
 loss=(np.array(probs)-Y)**2
 scores=loss.mean(axis=1)
 byKey={x['program']:float(x['brier'])for x in csv.DictReader(open('logs/06.csv'))}
 assert len(byKey)==len(programs)
 err=max(abs(byKey[x]-y)for x,y in zip(programs,scores))
 assert err<1e-12
 counter={}
 for d in sorted(set(days)):
  left=programs[np.argmin(loss[:,days!=d].mean(axis=1))]
  counter[left]=counter.get(left,0)+1
 print(json.dumps(dict(checked=len(programs),maxAbsError=err,omittingOneValidationDate=counter),indent=2))
else:
 use=day>=split['cut'];P=matrix(use);days=day[use];Y=flag[use];teams=team[use]
 result=get('logs/final.json')
 pred={k:P[j]for j,k in enumerate(keys)}
 for name,rule in get('logs/06.json')['finalists'].items():
  p=pred[rule['a']]
  if 'b' in rule:p=p*rule['w']+(1-rule['w'])*pred[rule['b']]
  assert abs(result['forecast'][name]['brier']-np.mean((Y-p)**2))<1e-12
  exported=[x['risk'][name] for d in result['days'] for x in d['rows']]
  assert np.max(abs(exported-p))<1e-12
 print('Independent recomputation passed for all daily finalist predictions and losses.')
