from pathlib import Path
import subprocess
base=['docker','compose','--env-file','/var/www/kenvision/release.env','-f','/var/www/kenvision/deploy/client-compose.yml','exec','-T','postgres']
query='select (select count(*) from users),(select count(*) from students),(select count(*) from enrollments),(select count(*) from content_pages),(select count(*) from media)'
name='kenvision_restore_check'
latest=sorted(Path('/var/backups/kenvision').glob('*.database.dump'))[-1]
subprocess.run(base+['createdb','-U','kenvision',name],check=True)
try:
 with latest.open('rb') as f:subprocess.run(base+['pg_restore','-U','kenvision','-d',name,'--no-owner','--no-privileges'],stdin=f,check=True)
 def counts(db):return subprocess.check_output(base+['psql','-U','kenvision','-d',db,'-Atc',query]).decode().strip()
 restored,live=counts(name),counts('kenvision');assert restored==live,(restored,live)
 print('PASS restored backup matches live users|students|enrollments|pages|media: '+live)
finally:subprocess.run(base+['dropdb','-U','kenvision',name],check=True)
