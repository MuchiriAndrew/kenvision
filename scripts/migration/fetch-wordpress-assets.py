"""Fetch only manifest-listed public editorial assets. Resumable, bounded and independently auditable."""
import argparse,concurrent.futures,hashlib,json,pathlib,urllib.request,urllib.error,ssl,os,time
p=argparse.ArgumentParser();p.add_argument('manifest');p.add_argument('directory');a=p.parse_args();root=pathlib.Path(a.directory);root.mkdir(parents=True,exist_ok=True,mode=0o700);manifest=json.load(open(a.manifest));ctx=ssl.create_default_context()
def get(x):
 key=hashlib.sha256(x['path'].encode()).hexdigest();ext=pathlib.PurePosixPath(x['path']).suffix.lower();file=root/(key+ext)
 if file.exists() and file.stat().st_size:return dict(x,local=file.name,bytes=file.stat().st_size,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),status=200)
 try:
  req=urllib.request.Request(x['url'],headers={'User-Agent':'Kenvision-Content-Migration/1.0'})
  with urllib.request.urlopen(req,timeout=45,context=ctx) as r:
   kind=r.headers.get('Content-Type','').split(';')[0]
   if r.status!=200 or kind in ['text/html','application/xhtml+xml']:return dict(x,status=r.status,error='Unexpected content type '+kind)
   # Bound individual files to 500MB; source backup remains the archival copy.
   tmp=file.with_suffix(file.suffix+'.part');size=0
   with tmp.open('wb') as f:
    while b:=r.read(1024*1024):
     size+=len(b)
     if size>500*1024*1024:raise ValueError('File exceeds 500MB migration limit')
     f.write(b)
   tmp.replace(file);file.chmod(0o600)
   return dict(x,local=file.name,bytes=size,sha256=hashlib.sha256(file.read_bytes()).hexdigest(),status=200,mime=kind)
 except Exception as e:return dict(x,status=getattr(e,'code',0),error=str(e))
results=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
 for result in pool.map(get,manifest['assets']):
  results.append(result)
  if len(results)%100==0:print(json.dumps({'processed':len(results),'downloaded':sum(x.get('status')==200 and 'local' in x for x in results)}),flush=True)
out=root/'assets.json';out.write_text(json.dumps(results,ensure_ascii=False));out.chmod(0o600)
print(json.dumps({'total':len(results),'downloaded':sum('local' in x for x in results),'missing':sum('local' not in x for x in results)}))
