"""One local split. Keep embargoed outcomes outside the development files."""
import pathlib,datetime,zipfile,hashlib,collections,csv,json,sys
from decimal import Decimal
file=pathlib.Path(sys.argv[1]); assert hashlib.sha256(file.read_bytes()).hexdigest()=='446026846b37d73800d1fd01b852ceaf95f086f15a626802d784154f63885bc2'
out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
z=zipfile.ZipFile(file)
rows=list(csv.DictReader(z.read('garments_worker_productivity.csv').decode('utf-8-sig').splitlines()))
table=collections.defaultdict(list)
for r in rows:
 if r['department'].strip() not in ['sewing','sweing']:continue
 day=datetime.datetime.strptime(r['date'],'%m/%d/%Y').date().isoformat()
 team=int(r['team'])
 y=Decimal(r['actual_productivity'])
 assert y.is_finite()
 table[(day,team)].append(y)
dates=sorted(set(d for d,t in table));a=len(dates)//2;b=len(dates)*3//4
def block(days):
 return [dict(date=d,team=t,y=float(sum(v)/len(v)),n=len(v),outliers=sum(x<0 or x>1 for x in v))for (d,t),v in sorted(table.items()) if d in days]
def save(name,data):
 f=out/(name+'.json')
 f.write_text(json.dumps(data,separators=(',',':'))+'\n')
 return hashlib.sha256(f.read_bytes()).hexdigest()
meta=dict(dates=len(dates),train=a,cut=b,start=dates[0],validation=dates[a],test=dates[b],end=dates[-1],devHash=save('dev',block(dates[:b])),testHash=save('test',block(dates[b:])))
save('split',meta)
print(meta)
