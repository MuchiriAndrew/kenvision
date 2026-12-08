import subprocess,json
old=json.load(open('/opt/kenvision-backups/pre-v4/legacy-data.json'))
for table,key in [('users','users'),('courses','courses'),('enrollments','enrollments'),('contact_inquiries','enquiries')]:
 raw=subprocess.check_output(['docker','exec','kenvision-postgres-1','psql','-U','postgres','-d','kenvision','-Atc',f'SELECT json_agg(row_to_json(x)) FROM {table} x'])
 current=json.loads(raw.strip() or b'null') or []
 assert sorted(current,key=lambda x:x['id'])==sorted(old.get(key) or [],key=lambda x:x['id']),f'Legacy data changed during deployment: {table}'
 print(table,'unchanged',len(current))
