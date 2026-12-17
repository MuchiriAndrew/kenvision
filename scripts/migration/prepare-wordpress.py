"""Prepare repeatable editorial import with canonical paths, compiled tables and safe asset inventory."""
import json,re,html,hashlib,pathlib,argparse,collections,urllib.parse
p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('--output',required=True);a=p.parse_args();s=json.load(open(a.source));posts={int(x['id']):x for x in s['posts']};meta=collections.defaultdict(dict)
multi=collections.defaultdict(lambda:collections.defaultdict(list))
for x in s['metadata']:
 meta[int(x['postId'])].setdefault(x['key'],x['value']);multi[int(x['postId'])][x['key']].append(x['value'])
class PHP:
 def __init__(self,s):self.b=s.encode();self.i=0
 def take(self,n):v=self.b[self.i:self.i+n];self.i+=n;return v
 def until(self,c):j=self.b.index(c,self.i);v=self.b[self.i:j];self.i=j+1;return v
 def val(self):
  t=self.take(1)
  if t==b'N':self.take(1);return None
  self.take(1)
  if t in [b'i',b'b',b'd']:v=self.until(b';');return int(v) if t!=b'd' else float(v)
  if t==b's':n=int(self.until(b':'));self.take(1);v=self.take(n).decode(errors='replace');self.take(2);return v
  if t==b'a':n=int(self.until(b':'));self.take(1);v={self.val():self.val() for _ in range(n)};self.take(1);return list(v.values()) if list(v)==list(range(n)) else v
  raise ValueError('Unsupported serialization')
def unser(v,default=None):
 try:return PHP(v).val()
 except:return default
opts={x['name']:x['value'] for x in s['options']};front=int(opts.get('page_on_front') or 0)
def norm(url):
 u=urllib.parse.urlsplit(html.unescape(url));path=urllib.parse.unquote(u.path or '/');path='/'+path.strip('/')
 return path if path=='/' or re.search(r'\.[a-zA-Z0-9]{2,5}$',path) else path+'/'
canon={int(x['objectId']):x for x in s['canonical'] if x['type']=='post' and x['objectId']}
public_types={'post','page','al_product','product','tribe_events','wpdmpro','event','event_listing','event_organizer','3d-flip-book','lp_course','lp_lesson','lp_quiz','lp_question','mep_events','tribe_venue','tribe_organizer','wc_product_table','ct_teams','eb_clients','ct_gallery','ct_slider','social_post'}
base={'al_product':'products','product':'product','tribe_events':'event','wpdmpro':'download','event_listing':'job-listing','event_organizer':'event-organizer','3d-flip-book':'3d-flip-book','lp_course':'courses','lp_lesson':'lessons','lp_quiz':'quizzes','lp_question':'questions','mep_events':'events','tribe_venue':'venue','tribe_organizer':'organizer','ct_teams':'team'}
def path_of(x):
 if x['id']==front:return '/'
 if x['id'] in canon and canon[x['id']].get('url') and not urllib.parse.urlsplit(canon[x['id']]['url']).query:return norm(canon[x['id']]['url'])
 if not x['slug']:return '/wordpress/'+str(x['id'])+'/'
 if x['type']=='page':
  names=[x['slug']];parent=x['parent'];seen={x['id']}
  while parent and parent in posts and parent not in seen:seen.add(parent);names.insert(0,posts[parent]['slug']);parent=posts[parent]['parent']
  return norm('/'+'/'.join(names))
 if x['type']=='post':return norm('/'+x['date'][:10].replace('-','/')+'/'+x['slug'])
 return norm('/'+base.get(x['type'],x['type'])+'/'+x['slug'])
paths={x['id']:path_of(x) for x in s['posts'] if x['type'] in public_types}
assets={};restricted_files=set()
def asset(url,source_id=None,alt=''):
 url=html.unescape(str(url)).strip()
 try:u=urllib.parse.urlsplit(url)
 except ValueError:return
 if u.scheme and u.scheme not in ['https','http']:return
 if u.hostname and u.hostname.lower() not in ['kenvisiontechniks.com','www.kenvisiontechniks.com']:return
 path=urllib.parse.unquote(u.path)
 if not path.startswith('/'):path='/'+path
 if not re.search(r'\.(?:jpe?g|png|gif|webp|svg|avif|pdf|docx?|xlsx?|pptx?|zip|mp4|webm|mp3|ogg|txt|csv)$',path,re.I):return
 if path in restricted_files:return
 assets.setdefault(path,{'path':path,'url':'https://www.kenvisiontechniks.com'+urllib.parse.quote(path,safe='/()!,-_.~'),'sourceId':source_id,'alt':alt})
# All published attachment media plus image variants found in article markup.
for x in s['posts']:
 if x['type']=='attachment' and not x['passwordProtected'] and (not x['parent'] or posts.get(x['parent'],{}).get('status')=='publish'):
  file=meta[x['id']].get('_wp_attached_file')
  if file:asset('/wp-content/uploads/'+file,x['id'],x['title'])
for x in s['posts']:
 if x['type']=='wpdmpro':
  access=unser(meta[x['id']].get('__wpdm_access',''),[]);files=unser(meta[x['id']].get('__wpdm_files',''),[])
  if not isinstance(files,list):files=list(files.values()) if isinstance(files,dict) else []
  for f in files:
   path=('/wp-content/uploads/download-manager-files/'+str(f).split('/')[-1]) if not str(f).startswith(('http','/')) else (norm(f) if str(f).startswith('http') else str(f).replace('/home/kenvisi1/public_html',''))
   if 'guest' not in (access or []):restricted_files.add(path)
   else:asset(path,x['id'],x['title'])
rows=collections.defaultdict(list)
for x in s['ninjaRows']:
 try:rows[x['tableId']].append(json.loads(x['value']))
 except:pass
tablepress=unser(opts.get('tablepress_tables',''),{}) or {};tablepress=tablepress.get('table_post',{}) if isinstance(tablepress,dict) else {}
unknown=collections.Counter()
def table_render(headers,data):
 out='<div class="legacy-table-scroll"><table><thead><tr>'+''.join('<th>'+str(h)+'</th>' for h in headers)+'</tr></thead><tbody>'
 return out+''.join('<tr>'+''.join('<td>'+str(v or '')+'</td>' for v in row)+'</tr>' for row in data)+'</tbody></table></div>'
def compile_body(body,depth=0):
 if depth>5:return ''
 def shortcode(m):
  name=m.group(1).lower();attrs=dict(re.findall(r'([\w-]+)\s*=\s*[\"\']([^\"\']*)[\"\']',m.group(2)))
  if name in ['caption','/caption','embed','/embed','/video','/audio','/wpdevart_youtube']:return ''
  if name in ['show_product_catalog']:return '<p><a href="/library?type=course">Browse the complete training catalogue</a></p>'
  if name in ['woocommerce_cart','woocommerce_checkout','wpdmpp_cart','tec_tickets_checkout','em_booking','em_booking_details','tec_tickets_success']:return '<p>For course enrolment and booking, <a href="/schedule">choose a current training intake</a> or <a href="/contact">contact our team</a>.</p>'
  if name in ['woocommerce_my_account','rm_login','learn_press_profile','em_profile','em_login','em_register','wpdmpp_purchases']:return '<p><a href="/login">Open the Kenvision student portal</a></p>'
  if name in ['contact-form','formidable']:return '<p><a href="/contact">Contact Kenvision</a></p>'
  if name in ['contact-field','/contact-form']:return ''
  if name=='ninja_tables':
   id=int(attrs.get('id','0'));columns=unser(meta[id].get('_ninja_table_columns',''),[]) or []
   return table_render([c.get('name','') for c in columns],[[r.get(c['key'],'') for c in columns] for r in rows[id]])
  if name=='table':
   id=tablepress.get(attrs.get('id'),tablepress.get(int(attrs.get('id','0')) if attrs.get('id','').isdigit() else 0)) if isinstance(tablepress,dict) else None
   if not id:return '<p>Training schedule: <a href="/schedule">View current intakes</a></p>'
   try:data=json.loads(posts[int(id)]['content']);return table_render(data[0],data[1:])
   except:return ''
  if name in ['contact-form-7','wpforms','forminator_form']:return '<p><a class="legacy-action" href="/contact#message">Contact Kenvision about this course or service</a></p>'
  if name in ['video','audio']:
   src=attrs.get('mp4') or attrs.get('src') or attrs.get('mp3') or ''
   return '<'+name+' controls preload="metadata" src="'+html.escape(src,quote=True)+'"></'+name+'>' if src else ''
  if name in ['wpdevart_youtube','youtube']:
   id=attrs.get('video_id') or attrs.get('id') or ''
   return '<iframe title="Kenvision training video" loading="lazy" src="https://www.youtube-nocookie.com/embed/'+html.escape(id,quote=True)+'" allowfullscreen></iframe>' if re.fullmatch(r'[\w-]{11}',id) else ''
  if name=='gallery':return ''.join('<img src="/wp-content/uploads/'+html.escape(meta[int(i)].get('_wp_attached_file',''),quote=True)+'" alt="'+html.escape(posts.get(int(i),{}).get('title',''),quote=True)+'">' for i in attrs.get('ids','').split(',') if i.strip().isdigit())
  if name in ['wpdm_package','wpdmpro']:
   id=int(attrs.get('id','0'));return '<p><a href="'+paths.get(id,'/user-downloads/')+'">'+html.escape(posts.get(id,{}).get('title','Download course information'))+'</a></p>'
  if name in ['sgmb','mashshare','google-map-v3']:return ''
  unknown[name]+=1;return m.group(0)
 # Strip Gutenberg comments and shortcodes while keeping their inner text/media.
 body=re.sub(r'<!--.*?-->','',body,flags=re.S)
 body=re.sub(r'\[(/?[a-zA-Z_][\w-]*)([^\]\n]*)\]',shortcode,body)
 body=re.sub(r'(?m)^\s*(https?://(?:www\.)?(?:youtube\.com/watch\?v=|youtu\.be/)([\w-]{11})[^\s<]*)\s*$',lambda m:'<iframe title="Kenvision training video" loading="lazy" src="https://www.youtube-nocookie.com/embed/'+m.group(2)+'" allowfullscreen></iframe>',body)
 # Preserve plain-text paragraph breaks without wrapping existing block containers.
 if not re.search(r'<(?:p|div|table|ul|ol|h[1-6])\b',body):body=''.join('<p>'+x.replace('\n','<br>')+'</p>' for x in re.split(r'\n\s*\n',body) if x.strip())
 for url in re.findall(r'(?:src|href|poster)\s*=\s*[\"\']([^\"\']+)',body,re.I):asset(url)
 for srcset in re.findall(r'srcset\s*=\s*[\"\']([^\"\']+)',body,re.I):
  for candidate in srcset.split(','):asset(candidate.strip().split(' ')[0])
 # Same-site links stay on the new/staging hostname, including query links resolved by the BFF.
 body=re.sub(r'https?://(?:www\.)?kenvisiontechniks\.com(?=[/\"\'])','',body,flags=re.I)
 return body
records=[];aliases=[];collisions=[];seen={}
for x in sorted(s['posts'],key=lambda x:(x['status']!='publish',x['type']!='page',x['type']!='tribe_events')):
 if x['type'] not in public_types:continue
 path=paths[x['id']]
 if path in seen:
  collisions.append({'path':path,'ids':[seen[path],x['id']]});path='/wordpress/'+str(x['id'])+'/'
 seen[path]=x['id'];m=meta[x['id']];c=canon.get(x['id'],{})
 image=posts.get(int(m.get('_thumbnail_id','0') or 0));featured='/wp-content/uploads/'+meta[image['id']].get('_wp_attached_file','') if image else None
 downloads=[]
 if x['type']=='wpdmpro':
  access=unser(m.get('__wpdm_access',''),[])
  for f in unser(m.get('__wpdm_files',''),[]) or []:
   pathfile='/wp-content/uploads/download-manager-files/'+str(f).split('/')[-1] if not str(f).startswith(('http','/')) else (norm(f) if str(f).startswith('http') else str(f).replace('/home/kenvisi1/public_html',''))
   if 'guest' in (access or []):downloads.append({'path':pathfile,'label':m.get('__wpdm_link_label') or pathlib.PurePosixPath(str(f)).name})
 body=compile_body(x['content'])
 details=[]
 for key,label in [('_EventStartDate','Original start date'),('_EventEndDate','Original end date'),('_EventTimezone','Timezone'),('_EventCost','Listed fee'),('_VenueAddress','Address'),('_VenueCity','City'),('_VenueCountry','Country'),('_VenuePhone','Phone'),('_OrganizerPhone','Phone'),('_OrganizerEmail','Email')]:
  if m.get(key):details.append('<dt>'+label+'</dt><dd>'+html.escape(m[key])+'</dd>')
 if x['type']=='product' and m.get('_price'):details.append('<dt>Originally listed fee</dt><dd>'+html.escape(m['_price'])+'</dd>')
 venue=posts.get(int(m.get('_EventVenueID') or 0))
 if venue:details.append('<dt>Venue</dt><dd><a href="'+paths.get(venue['id'],'/contact')+'">'+html.escape(venue['title'])+'</a></dd>')
 if details:body+='<section class="legacy-source-details"><h2>Published course information</h2><dl>'+''.join(details)+'</dl><p>Please confirm current dates, availability and fees with our team before booking.</p></section>'
 review=[]
 if x['type']=='wpdmpro' and not downloads:review.append('Original package has access restrictions; no public file link was published.')
 legacy_title=html.unescape(x['title']).strip() or x['slug'] or f"Unpublished {x['type']} #{x['id']}"
 record={'sourceKey':'wp:post:'+str(x['id']),'sourceId':x['id'],'path':path,'sourceType':x['type'],'title':legacy_title,'published':x['status']=='publish' and not x['passwordProtected'],'excerpt':html.unescape(re.sub('<[^>]+>','',x['excerpt'])).strip(),'bodyHtml':body,'publishedAt':x['date'],'sourceModifiedAt':x['modified'],'sourceUrl':c.get('url') or 'https://www.kenvisiontechniks.com'+path,'featuredPath':featured,'downloads':downloads,'reviewNotes':' '.join(review),'seo':{'title':m.get('_yoast_wpseo_title') or c.get('title') or html.unescape(x['title']),'description':m.get('_yoast_wpseo_metadesc') or c.get('description') or ''}}
 record['importHash']=hashlib.sha256(json.dumps(record,sort_keys=True,ensure_ascii=False).encode()).hexdigest();records.append(record)
 # Old slugs are also preserved as explicit redirects when WordPress recorded them.
 for old in set(multi[x['id']]['_wp_old_slug']):
  if not old or old==x['slug'] or not x['slug']:continue

  oldpath=path[:path.rfind(x['slug'])]+old+'/'
  aliases.append({'sourceKey':'wp:alias:'+str(x['id'])+':'+old,'path':oldpath,'title':record['title'],'sourceType':'redirect','published':record['published'],'redirectTo':path})
for alias in aliases:
 if alias['path'] not in seen:records.append(alias);seen[alias['path']]=alias['sourceKey']
# Taxonomy archive paths come from the actual SEO index rather than guessed slugs.
termcanon={int(x['objectId']):x for x in s['canonical'] if x['type']=='term' and x['objectId']}
relationships=collections.defaultdict(list)
for x in s['relationships']:relationships[x['taxonomyId']].append(x['postId'])
for term in s['terms']:
 if term['taxonomy'] in ['nav_menu','product_visibility','product_type','post_format'] or term['count']<=0:continue
 c=termcanon.get(term['id']);related=[i for i in relationships[term['taxonomyId']] if i in paths and posts[i]['status']=='publish' and not posts[i]['passwordProtected']]
 if not related or not c or not c.get('url'):continue
 path=norm(c['url'])
 if path in seen:continue
 seen[path]='term:'+str(term['id'])
 body=compile_body(term['description'])+'<ul>'+''.join('<li><a href="'+paths[i]+'">'+html.escape(posts[i]['title'])+'</a></li>' for i in related)+'</ul>'
 records.append({'sourceKey':'wp:term:'+str(term['taxonomyId']),'path':path,'title':html.unescape(term['name']),'sourceType':term['taxonomy'],'published':True,'bodyHtml':body,'sourceUrl':c['url'],'seo':{'title':html.unescape(term['name']),'description':c.get('description') or ''}})
for c in s['canonical']:
 if c['type']!='post-type-archive' or not c.get('url'):continue
 path=norm(c['url']);related=[x for x in records if x.get('sourceType')==c['subtype'] and x.get('published')]
 if path in seen or not related:continue
 seen[path]='archive:'+str(c['subtype']);records.append({'sourceKey':'wp:archive:'+str(c['subtype']),'path':path,'title':str(c['subtype']).replace('_',' ').title(),'sourceType':'archive','published':True,'bodyHtml':'<ul>'+''.join('<li><a href="'+x['path']+'">'+html.escape(x['title'])+'</a></li>' for x in related)+'</ul>','sourceUrl':c['url']})
for x in assets.values():
 if x['path'] in restricted_files:x['restricted']=True
assets=[x for x in assets.values() if not x.get('restricted')]
manifest={'records':records,'assets':assets,'collisions':collisions,'unknownShortcodes':dict(unknown),'sourceCounts':dict(collections.Counter(x['type'] for x in s['posts']))}
out=pathlib.Path(a.output);out.write_text(json.dumps(manifest,ensure_ascii=False));out.chmod(0o600)
print(json.dumps({'records':len(records),'published':sum(x.get('published',False) for x in records),'assets':len(assets),'collisions':collisions,'shortcodesNeedingReview':dict(unknown)},ensure_ascii=False))
