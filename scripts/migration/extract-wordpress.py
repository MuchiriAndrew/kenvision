"""Extract editorial data from an isolated restored WordPress database over SSH.
Never extracts users, password hashes, orders or private form submissions into content files.
"""
import subprocess,shlex,json,pathlib,argparse
p=argparse.ArgumentParser();p.add_argument('--host',default='root@77.216.226.65');p.add_argument('--container',default='kenvision-wordpress-extract');p.add_argument('--prefix',default='f5asvt3xb7_');p.add_argument('--output',required=True);a=p.parse_args()
if not a.prefix.replace('_','').isalnum():raise ValueError('Invalid table prefix')
pre=a.prefix
remote='docker exec -i '+shlex.quote(a.container)+' sh -c '+shlex.quote('exec mariadb -uroot -p"$MARIADB_ROOT_PASSWORD" --default-character-set=utf8mb4 --raw -B -N wordpress')
def query(sql):
 r=subprocess.run(['ssh','-o','BatchMode=yes',a.host,remote],input=sql,text=True,capture_output=True,check=True)
 return [json.loads(line) for line in r.stdout.splitlines() if line.strip()]
# All post types are retained in the protected export so tables/menus/shortcodes can be resolved.
# Customer records and revisions are deliberately excluded from this editorial dataset.
content_where="post_type NOT IN ('revision','shop_order','shop_order_refund','oembed_cache','monsterinsights_note','condition_group') AND post_status NOT IN ('auto-draft','trash')"
posts=query(f"SELECT JSON_OBJECT('id',ID,'type',post_type,'status',post_status,'slug',post_name,'parent',post_parent,'title',post_title,'content',post_content,'excerpt',post_excerpt,'date',post_date,'modified',post_modified,'guid',guid,'passwordProtected',post_password<>'') FROM {pre}posts WHERE {content_where};")
ids=','.join(str(p['id']) for p in posts)
metadata=query(f"SELECT JSON_OBJECT('postId',post_id,'key',meta_key,'value',meta_value) FROM {pre}postmeta WHERE post_id IN ({ids}) AND (meta_key IN ('_wp_attached_file','_wp_attachment_metadata','_thumbnail_id','_wp_old_slug','_wp_old_date','_yoast_wpseo_title','_yoast_wpseo_metadesc','_elementor_data','__wpdm_files','__wpdm_access','__wpdm_link_label','__wpdm_package_size','_EventStartDate','_EventEndDate','_EventVenueID','_EventCost','_EventCurrencySymbol','_EventTimezone','_EventURL','_VenueAddress','_VenueCity','_VenueCountry','_VenuePhone','_VenueURL','_OrganizerPhone','_OrganizerEmail','_OrganizerWebsite','_price','_regular_price','_sale_price','_product_image_gallery','_downloadable_files') OR meta_key LIKE '%table%' OR meta_key LIKE '%ninja%') ORDER BY meta_id;")
terms=query(f"SELECT JSON_OBJECT('id',t.term_id,'taxonomyId',tt.term_taxonomy_id,'name',t.name,'slug',t.slug,'taxonomy',tt.taxonomy,'description',tt.description,'parent',tt.parent,'count',tt.count) FROM {pre}terms t JOIN {pre}term_taxonomy tt ON t.term_id=tt.term_id;")
relationships=query(f"SELECT JSON_OBJECT('postId',object_id,'taxonomyId',term_taxonomy_id) FROM {pre}term_relationships WHERE object_id IN ({ids});")
canonical=query(f"SELECT JSON_OBJECT('objectId',object_id,'type',object_type,'subtype',object_sub_type,'url',permalink,'title',title,'description',description) FROM {pre}yoast_indexable WHERE permalink IS NOT NULL AND (object_type='post' OR object_type='post-type-archive' OR (object_type='term' AND object_sub_type IS NOT NULL));")
options=query(f"SELECT JSON_OBJECT('name',option_name,'value',option_value) FROM {pre}options WHERE option_name IN ('home','siteurl','page_on_front','page_for_posts','permalink_structure','woocommerce_permalinks','rewrite_rules','tablepress_tables','tablepress_options');")
# Ninja table rows contain only the selected editorial table data.
ninja=query(f"SELECT JSON_OBJECT('tableId',table_id,'value',value,'position',position) FROM {pre}ninja_table_items ORDER BY table_id,position;")
out=pathlib.Path(a.output);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps({'posts':posts,'metadata':metadata,'terms':terms,'relationships':relationships,'canonical':canonical,'options':options,'ninjaRows':ninja},ensure_ascii=False));out.chmod(0o600)
print(json.dumps({'posts':len(posts),'metadata':len(metadata),'terms':len(terms),'canonical':len(canonical),'ninjaRows':len(ninja),'output':str(out)}))
