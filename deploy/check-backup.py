from pathlib import Path
import subprocess
compose=['docker','compose','-f','/opt/kenvision-v4/compose.yml','exec','-T','postgres']
name='kenvision_v4_restore_check'
latest=sorted(Path('/opt/kenvision-backups/v4').glob('*.database.dump'))[-1]
subprocess.run(compose+['createdb','-U','kenvision',name],check=True)
try:
 with latest.open('rb') as f:subprocess.run(compose+['pg_restore','-U','kenvision','-d',name,'--no-owner','--no-privileges'],stdin=f,check=True)
 output=subprocess.check_output(compose+['psql','-U','kenvision','-d',name,'-Atc','select (select count(*) from users),(select count(*) from students),(select count(*) from enrollments),(select count(*) from content_pages),(select count(*) from media)']).decode().strip()
 expected=subprocess.check_output(compose+['psql','-U','kenvision','-d','kenvision','-Atc','select (select count(*) from users),(select count(*) from students),(select count(*) from enrollments),(select count(*) from content_pages),(select count(*) from media)']).decode().strip()
 assert output==expected,(output,expected)
 print('PASS deployed backup restore (users|students|enrollments|content_pages|media): '+output)
finally:subprocess.run(compose+['dropdb','-U','kenvision',name],check=True)
