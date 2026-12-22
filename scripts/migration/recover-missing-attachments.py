"""Download only the explicitly audited missing public WordPress attachments."""
import json,pathlib,os,subprocess,hashlib,mimetypes,csv,concurrent.futures
src=pathlib.Path.home()/'.local/share/kenvision-migration/20261217/editorial.json';out=pathlib.Path.home()/'.local/share/kenvision-migration/20261222';out.mkdir(parents=True,exist_ok=True,mode=0o700);out.chmod(0o700)
oldcsv=pathlib.Path('artifacts/site/wordpress-content-comparison.csv');missing={int(x['source_id']) for x in csv.DictReader(oldcsv.open(encoding='utf-8-sig')) if x['post_type']=='attachment' and x['cms_match']!='present'};data=json.load(open(src));posts={int(x['id']):x for x in data['posts']};meta={}
for x in data['metadata']:
 if x['key']=='_wp_attached_file':meta.setdefault(int(x['postId']),x['value'])
assets=[]
for i in sorted(missing):
 p=meta.get(i)
 if not p:continue
 path='/wp-content/uploads/'+p
 assets.append({'sourceId':i,'path':path,'url':'https://www.kenvisiontechniks.com'+path,'alt':posts[i]['title']})
def download(x):
 ext=pathlib.PurePosixPath(x['path']).suffix.lower();name=hashlib.sha256(x['path'].encode()).hexdigest()+ext;target=out/name;url=x['url']
 r=subprocess.run(['curl','--fail','--location','--silent','--show-error','--max-time','90','--user-agent','Kenvision-Migration/1.0',url,'--output',str(target)],capture_output=True,text=True)
 if r.returncode:return {**x,'error':r.stderr[-300:]}
 b=target.read_bytes()
 if not b or b.lstrip().lower().startswith((b'<!doctype',b'<html')):target.unlink();return {**x,'error':'Source returned HTML'}
 target.chmod(0o600);return {**x,'local':name,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'mime':mimetypes.guess_type(x['path'])[0] or 'application/octet-stream'}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:result=list(ex.map(download,assets))
(out/'missing-attachments.json').write_text(json.dumps(result,ensure_ascii=False));(out/'missing-attachments.json').chmod(0o600)
print(json.dumps({'requested':len(assets),'downloaded':sum('local'in x for x in result),'failed':[{'sourceId':x['sourceId'],'reason':x.get('error')} for x in result if 'local' not in x]}))
