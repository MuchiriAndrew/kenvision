"""Compare the complete protected WordPress editorial export against staging Payload."""
import json,csv,pathlib,collections,sys
source=pathlib.Path(sys.argv[1]).expanduser();dest=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);posts=json.load(open(source))['posts']
wp={int(x['id']):x for x in posts};attachment_path={int(x['postId']):x['value'] for x in json.load(open(source))['metadata'] if x['key']=='_wp_attached_file'}
manifest=json.load(open(dest/'manifest.json'));aliases={int(r['sourceId']):r for r in manifest['records'] if str(r.get('sourceKey','')).startswith('wp:post:') and r.get('sourceId') is not None}
# Use the raw database result, with values encoded as one JSON document per line.
rows=[]
for line in (dest/'staging.jsonl').read_text().splitlines():
 if line.strip():rows.append(json.loads(line))
byid=collections.defaultdict(list)
for r in rows:
 if r.get('source_id') is not None:byid[int(r['source_id'])].append(r)
bykey={r['source_key']:r for r in rows if r.get('source_key')}
assetrows=[]
for line in (dest/'assets-cms.jsonl').read_text().splitlines():
 if line.strip():assetrows.append(json.loads(line))
assetbyid={int(r['source_id']):r for r in assetrows if r.get('source_id') is not None}
alltypes=collections.Counter(x['type'] for x in posts);represented=collections.Counter(x.get('sourceType') for x in manifest['records'] if str(x.get('sourceKey','')).startswith('wp:post:'))
counts=collections.Counter();output=[]
for p in sorted(posts,key=lambda x:(x['type'],x['id'])):
 rid='wp:post:'+str(p['id']);expected=aliases.get(int(p['id']));found=bykey.get(rid)
 # Source IDs can repeat across post types only in old aliases; prefer stable source key.
 if not found:
  found=next((x for x in byid.get(int(p['id']),[]) if x.get('source_type')==p['type']),None)
 if p['type']=='attachment' and (int(p['id']) in assetbyid or any(x.get('path')=='/wp-content/uploads/'+attachment_path.get(int(p['id']), '') for x in assetrows)):state='present'
 elif found:state='present'
 elif expected:state='missing from CMS'
 else:state='excluded by import rules'
 counts[(p['type'],p['status'],state)]+=1
 canonical=(expected or {}).get('sourceUrl','')
 target=(assetbyid.get(int(p['id'])) or next((x for x in assetrows if x.get('path')=='/wp-content/uploads/'+attachment_path.get(int(p['id']),'')),{} ) if p['type']=='attachment' else (found or {})).get('path','')
 note=''
 if p['type']=='attachment':note='Media attachment is mapped through the public legacy-assets file path.' if state=='present' else 'No imported public legacy-assets mapping found.'
 elif not expected:note='Not in supported editorial type allowlist; inspect and map if client expects this plugin content.'
 elif p['status'] not in ('publish','future'):note='Imported as unpublished editorial draft; review before publishing.'
 elif expected.get('sourceType') in ['event','event_listing','event_organizer','wc_product_table']:note='Source URL canonical was query-based or plugin-specific; migrated to a safe fallback path.'
 output.append({'source_id':p['id'],'post_type':p['type'],'wp_status':p['status'],'title':p['title'],'canonical_url':canonical,'cms_match':state,'cms_path':target,'cms_published':(found or {}).get('published',''),'migration_note':note})
# Report taxonomy rows separately in the same CSV, preserving a single machine-readable audit.
for r in rows:
 if str(r.get('source_key','')).startswith('wp:term:'):
  output.append({'source_id':'','post_type':'taxonomy:'+str(r.get('source_type')),'wp_status':'publish','title':r.get('title',''),'canonical_url':'','cms_match':'present','cms_path':r.get('path',''),'cms_published':r.get('published',''),'migration_note':'Imported taxonomy archive'})
fields=['source_id','post_type','wp_status','title','canonical_url','cms_match','cms_path','cms_published','migration_note'];out.parent.mkdir(parents=True,exist_ok=True)
with out.open('w',newline='',encoding='utf-8') as f:w=csv.DictWriter(f,fields,lineterminator='\n');w.writeheader();w.writerows(output)
print(json.dumps({'sourcePosts':len(posts),'cmsLegacyRows':len(rows),'cmsAssetMappings':len(assetrows),'statusCounts':{f'{t} | {s} | {m}':n for (t,s,m),n in counts.items()},'rowsWritten':len(output),'output':str(out)},ensure_ascii=False,indent=2))
