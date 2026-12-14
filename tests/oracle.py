"""Independent full-subset DP over price pairs. No JS parser or score table.
Return the smallest achievable maximum shortfall with d public replies."""
import json,functools,itertools
from pathlib import Path
def optimum(a,b,send,sign,privacy,depth):
 @functools.lru_cache(None)
 def go(aa,bb,d):
  pairs=list(itertools.product(aa,bb))
  exact=lambda x,y: int(x<y)
  def leaf(k):
   obs={'North':lambda x,y:x,'South':lambda x,y:y,'Registry':lambda x,y:0,'Joint':lambda x,y:(x,y)}[k]
   groups={}
   for x,y in pairs:groups.setdefault(obs(x,y),[]).append((x,y))
   # Outcome-only ties have a preannounced, public rule, first-listed wins.
   # A uniformly accurate action may still violate that rule when prices tie.
   if privacy:return int(any(len({exact(x,y) for x,y in z})>1 for z in groups.values()))
   return max(min(max(max(v)-v[side] for v in members)for side in (0,1))for members in groups.values())
  val=min(leaf(k) for k in sign)
  if not d or val==0:return val
  for k in send:
   seq=aa if k=='North' else bb
   for r in range(1,len(seq)):
    for subset in itertools.combinations(seq,r):
     other=tuple(x for x in seq if x not in subset)
     left=(subset,bb) if k=='North' else (aa,subset)
     right=(other,bb) if k=='North' else (aa,other)
     if privacy:
      outs=lambda order:{exact(x,y) for x,y in itertools.product(*order)}
      if outs(left)&outs(right):continue
     val=min(val,max(go(*left,d-1),go(*right,d-1)))
  return val
 losses=[go(tuple(a),tuple(b),d) for d in range(depth+1)]
 return [l if not privacy or l==0 else None for l in losses]

def main():
 a=[1000,3000,5000,7000];b=[2000,4000,6000,8000]
 table=json.loads(Path('logs/layouts.json').read_text())['results']
 for row in table:
  l=optimum(a,b,row['speak'],row['seal'],row['messages']=='outcome',4)
  assert l[-1]==row['loss'] and (l.index(0) if 0 in l else None)==row['exact'],(l,row)
  assert l==row['curve']
 checks=json.loads(Path('logs/random.json').read_text())
 for row in checks:
  l=optimum(row['a'],row['b'],row['speak'],row['seal'],row['private'],3)
  assert l==row['curve'],(l,row)
 print('Python matched',len(table),'organization designs and',len(checks),'further price schedules at every depth.')
if __name__=='__main__':main()
