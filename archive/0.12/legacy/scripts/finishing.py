import csv,datetime,zipfile,json,hashlib,collections,sys,pathlib
from decimal import Decimal
p=pathlib.Path(sys.argv[1])
assert hashlib.sha256(p.read_bytes()).hexdigest()=='446026846b37d73800d1fd01b852ceaf95f086f15a626802d784154f63885bc2'
rows=csv.DictReader(zipfile.ZipFile(p).read('garments_worker_productivity.csv').decode().splitlines())
td=collections.defaultdict(list)
for r in rows:
 if r['department'].strip()=='finishing':
  td[datetime.datetime.strptime(r['date'],'%m/%d/%Y').date().isoformat(),int(r['team'])].append(Decimal(r['actual_productivity']))
data=[dict(date=d,team=t,y=float(sum(y)/len(y)),n=len(y),outliers=sum(x<0 or x>1 for x in y)) for (d,t),y in sorted(td.items())]
json.dump(data,open('data/finishing.json','w'),separators=(',',':'))
print(len(data),sum(x['n']for x in data),sum(x['outliers']for x in data))
