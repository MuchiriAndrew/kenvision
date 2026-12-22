"""Compare today's live published WordPress REST export with the staging Payload database snapshot."""
import pathlib,json,csv,urllib.parse,sys,collections
root=pathlib.Path(sys.argv[1]).expanduser();src=json.load(open(root/'wordpress-public.json'));cms=[json.loads(x) for x in (root/'staging.jsonl').read_text().splitlines() if x.strip()];byid=collections.defaultdict(list);bypath=collections.defaultdict(list)
def norm(s):
 p=urllib.parse.urlsplit(s or '/').path
 return p if p=='/' or p.endswith('/') or pathlib.PurePosixPath(p).suffix else p+'/'
for x in cms:
 if x.get('source_id') is not None:byid[int(x['source_id'])].append(x)
 bypath[norm(x.get('path'))].append(x)
rows=[]
for wp in src['records']:
 path=norm(wp.get('link'));t={'pages':'page','posts':'post'}.get(wp['type'],wp['type']);candidates=[x for x in byid.get(int(wp['id']),[]) if x.get('source_type')==t] or bypath.get(path,[])
 dest=candidates[0] if candidates else None
 rows.append({'source_post_id':wp['id'],'post_type':t,'status_today':wp['status'],'title_today':wp['title'],'url_today':wp['link'],'route_today':path,'staging_match':'present' if dest else 'missing','staging_path':dest.get('path','') if dest else '', 'match_basis':'source ID/type' if dest and int(wp['id']) in byid else ('URL path' if dest else '')})
out=pathlib.Path('artifacts/site/wordpress-public-comparison-2026-12-22.csv');out.parent.mkdir(parents=True,exist_ok=True)
with out.open('w',newline='',encoding='utf-8') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]) if rows else ['source_post_id'],lineterminator='\n');w.writeheader();w.writerows(rows)
print(json.dumps({'exportedAt':src['exportedAt'],'sourcePublishedRecords':len(rows),'matched':sum(x['staging_match']=='present' for x in rows),'missing':sum(x['staging_match']=='missing' for x in rows),'byType':{k:{'total':sum(x['post_type']==k for x in rows),'missing':sum(x['post_type']==k and x['staging_match']=='missing' for x in rows)} for k in sorted({x['post_type'] for x in rows})},'errors':src['errors'],'output':str(out)},ensure_ascii=False,indent=2))
