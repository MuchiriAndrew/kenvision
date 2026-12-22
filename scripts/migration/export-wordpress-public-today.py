"""Capture today's current public WordPress REST export for route-level comparison."""
import urllib.request,json,pathlib,datetime,email.utils,ssl
base='https://www.kenvisiontechniks.com/wp-json/wp/v2/';types=json.load(open('/tmp/wp-types.json'));names=['pages','posts','event_listing','wpdmpro','al_product','product','wc_product_table','tribe_venue','tribe_organizer','tribe_events']
rest_by_type={'pages':'page','posts':'post'}
ctx=ssl.create_default_context(cafile='/etc/ssl/cert.pem');out=[];errors=[]
for kind in names:
 if kind not in types and kind not in rest_by_type:continue
 print(json.dumps({'starting':kind}),flush=True)
 page=1
 while True:
  url=base+kind+'?context=view&per_page=100&page='+str(page)+'&orderby=id&order=asc'
  try:
   req=urllib.request.Request(url,headers={'User-Agent':'Kenvision content route comparison/1.0','Accept':'application/json'})
   with urllib.request.urlopen(req,timeout=60,context=ctx) as r:
    batch=json.load(r);total=int(r.headers.get('X-WP-Total','0'));pages=int(r.headers.get('X-WP-TotalPages','1'))
   for x in batch:
    out.append({'id':x.get('id'),'type':kind,'status':x.get('status'),'slug':x.get('slug'),'link':x.get('link'),'title':(x.get('title') or {}).get('rendered',''),'modified':x.get('modified'),'rest_base':types.get(kind,{}).get('rest_base')})
   if page>=pages or not batch:break
   page+=1
  except Exception as e:
   errors.append({'type':kind,'page':page,'error':str(e)});break
path=pathlib.Path.home()/'.local/share/kenvision-migration/20261222';path.mkdir(parents=True,mode=0o700,exist_ok=True);dest=path/'wordpress-public.json';dest.write_text(json.dumps({'exportedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'types':names,'records':out,'errors':errors},ensure_ascii=False));dest.chmod(0o600)
from collections import Counter
print(json.dumps({'exportedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'records':len(out),'byType':dict(Counter(x['type'] for x in out)),'errors':errors,'file':str(dest)},ensure_ascii=False))
