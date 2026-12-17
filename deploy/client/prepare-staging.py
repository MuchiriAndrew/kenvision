"""Create private staging configuration from client server settings. Never prints secrets."""
from pathlib import Path
import secrets,urllib.parse
source=Path('/var/www/kenvision/shared');dest=Path('/var/www/kenvision-staging/shared')
if (dest/'cms.env').exists():raise SystemExit('Staging config already exists; preserving it.')
def read(path):return dict(l.split('=',1) for l in path.read_text().splitlines() if l and not l.startswith('#') and '=' in l)
def write(path,data):path.write_text('\n'.join(k+'='+v for k,v in data.items())+'\n');path.chmod(0o600)
dest.mkdir(parents=True,exist_ok=True);dest.chmod(0o700)
cms=read(source/'cms.env');site=read(source/'site.env')
for key in list(cms):
 if key.startswith(('SMTP_','TUMIZI_','RESEND_')):cms.pop(key)
u=urllib.parse.urlsplit(cms['DATABASE_URL']);cms['DATABASE_URL']=urllib.parse.urlunsplit(u._replace(path='/kenvision_staging'))
form=secrets.token_hex(32);preview=secrets.token_hex(32);revalidate=secrets.token_hex(32)
cms.update(CMS_URL='https://staging-cms.kenvisiontechniks.com',SITE_URL='https://staging.kenvisiontechniks.com',PAYLOAD_SECRET=secrets.token_hex(32),PAYLOAD_PREVIEW_SECRET=preview,CMS_FORM_SECRET=form,EMAIL_TRANSPORT='console',NUXT_REVALIDATE_URL='http://stage-site:3000/api/revalidate',NUXT_REVALIDATE_SECRET=revalidate,STAGING='true')
site.update(NUXT_PUBLIC_SITE_URL=cms['SITE_URL'],NUXT_PUBLIC_PAYLOAD_URL=cms['CMS_URL'],NUXT_PAYLOAD_INTERNAL_URL='http://stage-cms:3001',PAYLOAD_INTERNAL_URL='http://stage-cms:3001',NUXT_CMS_FORM_SECRET=form,CMS_FORM_SECRET=form,NUXT_PAYLOAD_PREVIEW_SECRET=preview,PAYLOAD_PREVIEW_SECRET=preview,NUXT_REVALIDATE_SECRET=revalidate,NUXT_PUBLIC_ANALYTICS_DOMAIN='',NUXT_PUBLIC_STAGING='true')
write(dest/'cms.env',cms);write(dest/'site.env',site)
print('Isolated staging configuration created; email console-only and Tumizi credentials excluded.')
