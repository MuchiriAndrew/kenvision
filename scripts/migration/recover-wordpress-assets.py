"""Recover guest downloads via WordPress' public handler and missing image variants via their original image."""
import argparse,json,pathlib,concurrent.futures,urllib.request,ssl,re,hashlib,shutil
p=argparse.ArgumentParser();p.add_argument('directory');a=p.parse_args();root=pathlib.Path(a.directory);items=json.loads((root/'assets.json').read_text());indexed={x['path']:x for x in items};ctx=ssl.create_default_context()
def recover(x):
 if x.get('local'):return x
 source=None;fallback=None
 if '/download-manager-files/' in x['path'] and x.get('sourceId'):
  source='https://www.kenvisiontechniks.com/?wpdmdl='+str(x['sourceId'])
 else:
  fallback=re.sub(r'^/(?:kenwp|new|old_website)/','/',x['path']);fallback=re.sub(r'-\d+x\d+(?=\.[a-zA-Z]+$)','',fallback)
  if fallback==x['path']:return x
  original=indexed.get(fallback)
  if original and original.get('local'):return dict(x,local=original['local'],bytes=original['bytes'],sha256=original['sha256'],mime=original.get('mime',''),status=200,recoveredFrom=fallback)
  source='https://www.kenvisiontechniks.com'+urllib.request.quote(fallback,safe='/()!,-_.~')
 try:
  with urllib.request.urlopen(urllib.request.Request(source,headers={'User-Agent':'Kenvision-Content-Migration/1.0'}),timeout=45,context=ctx) as r:
   kind=r.headers.get('Content-Type','').split(';')[0]
   if kind in ['text/html','application/xhtml+xml']:return x
   data=r.read(500*1024*1024+1)
   if not data or len(data)>500*1024*1024:return x
   file=hashlib.sha256(x['path'].encode()).hexdigest()+pathlib.PurePosixPath(x['path']).suffix.lower();(root/file).write_bytes(data);(root/file).chmod(0o600)
   return dict(x,local=file,bytes=len(data),sha256=hashlib.sha256(data).hexdigest(),mime=kind,status=200,recoveredFrom=fallback or 'public-download-handler')
 except:return x
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:result=list(pool.map(recover,items))
(root/'assets.json').write_text(json.dumps(result,ensure_ascii=False));(root/'assets.json').chmod(0o600)
print(json.dumps({'total':len(result),'available':sum('local' in x for x in result),'missing':sum('local' not in x for x in result),'recovered':sum('recoveredFrom' in x for x in result)}))
