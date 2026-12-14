"""Independent allocation replay. No use of the JS feasibility predicate.
Two specialized reviewers plus one flexible reserve, with single absences,
imply that exactly one team from each half must be chosen."""
import itertools,json,math,collections,sys
def audit(report):
 result={}
 for policy in report['policy']:
  name=policy['name']
  totals=[0,0,0];ties=0;changes=[];excess=0;capture=0;winners=[];distribution={0:1.}
  for d in report['days']:
   rows=sorted(d['rows'],key=lambda r:r['team'])
   pairs=[(a,b)for a,b in itertools.combinations(rows,2)if a['team']<=6<b['team']]
   assert len(pairs)==d['allowed']
   if not pairs:
    assert d["picks"][name] is None
    continue
   scores=[[a['risk'][k]+b['risk'][k]for k in policy['models']]for a,b in pairs]
   hi=[max(s[i]for s in scores)for i in range(len(policy['models']))]
   def value(s):
    return {'mean':sum(s)/len(s),'minimum':min(s),'regret':min(v-w for v,w in zip(s,hi))}[policy['method']]
   vs=[float('%.12f'%value(s))for s in scores]
   selected=[pairs[i]for i in range(len(vs)) if vs[i]==max(vs)]
   ids=[r['team']for r in selected[0]]
   assert ids==d['picks'][name]['pair'], (ids,d['picks'][name]['pair'])
   hits=[a['flag']+b['flag'] for a,b in selected]
   new=collections.defaultdict(float)
   for x,p in distribution.items():
    for y,n in collections.Counter(hits).items():new[x+y]+=p*n/len(hits)
   distribution=new
   assert hits[0]==d['picks'][name]['hits']
   capture+=hits[0];ties+=len(selected)>1;excess+=max(hits)-min(hits)>0
   totals=[x+y for x,y in zip(totals,[min(hits),sum(hits)/len(hits),max(hits)])]
   changes.append(dict(date=d['date'],pairs=len(selected),least=min(hits),mean=sum(hits)/len(hits),most=max(hits)))
  assert capture==policy['hits']
  result[name]=dict(tiedDates=ties,datesThatChange=excess,low=totals[0],expected=totals[1],high=totals[2],actual=capture,days=changes,distribution=distribution)
  print(name,ties,excess,*totals,capture)
 return result
if __name__=='__main__':
 result=audit(json.load(open(sys.argv[1] if len(sys.argv)>1 else 'logs/final.json')))
 json.dump(result,open(sys.argv[2]if len(sys.argv)>2 else 'logs/ties.json','w'),indent=1)
