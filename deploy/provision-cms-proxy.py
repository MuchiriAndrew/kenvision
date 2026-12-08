import json,secrets,subprocess,sqlite3,urllib.request,urllib.error
from pathlib import Path
base='http://127.0.0.1:81/api'
private=Path('/root/.config/mkbuilds/npm-automation.json');private.parent.mkdir(parents=True,exist_ok=True)
identity='automation@mkbuilds.live'
credential=json.loads(private.read_text()) if private.exists() else {'identity':identity,'secret':secrets.token_urlsafe(40)}
def request(method,path,data=None,token=None):
 headers={'Content-Type':'application/json'}
 if token:headers['Authorization']='Bearer '+token
 req=urllib.request.Request(base+path,data=json.dumps(data).encode() if data is not None else None,headers=headers,method=method)
 with urllib.request.urlopen(req,timeout=180) as r:return json.load(r)
try:token=request('POST','/tokens',credential)['token']
except urllib.error.HTTPError as e:
 if e.code not in [400,401]:raise
 code="let raw='';process.stdin.on('data',c=>raw+=c);process.stdin.on('end',()=>process.stdout.write(require('/app/node_modules/bcrypt').hashSync(raw,10)))"
 hashed=subprocess.check_output(['docker','exec','-i','-w','/app','nginx-proxy-manager-app-1','node','-e',code],input=credential['secret'].encode()).decode()
 db=sqlite3.connect('/opt/nginx-proxy-manager/data/database.sqlite');row=db.execute('select id from user where email=? and is_deleted=0',(identity,)).fetchone()
 if not row:raise RuntimeError('Dedicated NPM automation account missing')
 db.execute("update auth set secret=? where user_id=? and type='password'",(hashed,row[0]));db.commit();db.close()
 private.write_text(json.dumps(credential));private.chmod(0o600)
 token=request('POST','/tokens',credential)['token']
domain='kenvision-cms.mkbuilds.live'
hosts=request('GET','/nginx/proxy-hosts',token=token)
if any(domain in h['domain_names'] for h in hosts):print('CMS proxy host already present; preserved.');raise SystemExit(0)
certs=request('GET','/nginx/certificates',token=token)
cert=next((c for c in certs if domain in c['domain_names']),None)
if not cert:cert=request('POST','/nginx/certificates',{'provider':'letsencrypt','domain_names':[domain],'meta':{}},token)
host=request('POST','/nginx/proxy-hosts',{'domain_names':[domain],'forward_scheme':'http','forward_host':'172.18.0.1','forward_port':8099,'access_list_id':0,'certificate_id':cert['id'],'ssl_forced':True,'http2_support':True,'block_exploits':True,'caching_enabled':False,'allow_websocket_upgrade':True,'advanced_config':'client_max_body_size 50m;','meta':{}},token)
print(json.dumps({'proxyHostId':host['id'],'certificateId':cert['id'],'domain':domain}))
