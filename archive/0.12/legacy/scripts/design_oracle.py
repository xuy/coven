"""Independent minimax decision oracle. Track histories using two bit masks,
one for zero discrepancies, one for exactly one. No greedy/distance cutoff."""
import json,functools,subprocess
d=json.loads(subprocess.check_output(['node','cli.js','examples/panel.coven','-','0','slips=1']))
cols=d['probes']
assert all(len(x)==1 for row in d['matrix']for x in row)
masks=[sum((row[j][0]==1)<<i for i,row in enumerate(d['matrix']))for j in range(len(cols))]
@functools.cache
def ok(budget,pristine,used,left):
 if (pristine|used).bit_count()<=1:return True
 if budget<=0 or not left:return False
 if (pristine|used).bit_count()>2**budget:return False
 for j,p in enumerate(cols):
  bit=1<<j
  if not left&bit or budget<p['cost']:continue
  for mask in (masks[j],~masks[j]):
   if not ok(budget-p['cost'],pristine&mask,(used&mask)|(pristine&~mask),left^bit):break
  else:return True
 return False
bound=d['tree']['cost']
assert bound==10
for b in (bound-1,bound):
 result=ok(b,(1<<len(d['matrix']))-1,0,(1<<len(cols))-1)
 print('Budget',b,'feasible',result)
 assert result==(b==bound)
print(ok.cache_info())
