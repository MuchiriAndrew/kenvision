from pathlib import Path
import secrets,os
root=Path('/opt/kenvision-v4/shared')
root.mkdir(parents=True,exist_ok=True)
if (root/'postgres.env').exists():raise SystemExit('Environment files already exist; preserve them.')
secret=lambda:secrets.token_hex(32)
db,form,preview,revalidate=secret(),secret(),secret(),secret()
site='https://kenvision.mkbuilds.live';cms='https://kenvision-cms.mkbuilds.live'
files={
'postgres.env':{'POSTGRES_DB':'kenvision','POSTGRES_USER':'kenvision','POSTGRES_PASSWORD':db},
'cms.env':{'NODE_ENV':'production','DATABASE_URL':f'postgres://kenvision:{db}@postgres:5432/kenvision','PAYLOAD_SECRET':secret(),'PAYLOAD_PREVIEW_SECRET':preview,'CMS_FORM_SECRET':form,'CMS_URL':cms,'SITE_URL':site,'NUXT_REVALIDATE_URL':'http://site:3000/api/revalidate','NUXT_REVALIDATE_SECRET':revalidate,'RESEND_API_KEY':'','EMAIL_FROM':'no-reply@kenvisiontechniks.com','NEXT_TELEMETRY_DISABLED':'1'},
'site.env':{'NODE_ENV':'production','NUXT_PUBLIC_SITE_URL':site,'NUXT_PUBLIC_PAYLOAD_URL':cms,'NUXT_PAYLOAD_INTERNAL_URL':'http://cms:3001','NUXT_CMS_FORM_SECRET':form,'NUXT_PAYLOAD_PREVIEW_SECRET':preview,'NUXT_REVALIDATE_SECRET':revalidate,'NUXT_TURNSTILE_SECRET':'','NUXT_PUBLIC_TURNSTILE_SITE_KEY':''}}
for name,values in files.items():
 p=root/name;p.write_text(''.join(f'{k}={v}\n' for k,v in values.items()));p.chmod(0o600)
print('Created restricted environment files; integration keys remain unset.')
