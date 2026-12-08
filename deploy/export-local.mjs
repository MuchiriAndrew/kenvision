import {spawnSync} from 'node:child_process'
import {mkdirSync,chmodSync} from 'node:fs'
const u=new URL(process.env.DATABASE_URL)
const env={...process.env,PGHOST:u.hostname,PGPORT:u.port||'5432',PGUSER:decodeURIComponent(u.username),PGPASSWORD:decodeURIComponent(u.password),PGDATABASE:u.pathname.slice(1)}
mkdirSync('/tmp/kenvision-v4-transfer',{recursive:true,mode:0o700})
let r=spawnSync('/opt/homebrew/opt/postgresql@17/bin/pg_dump',['-Fc','-f','/tmp/kenvision-v4-transfer/local.dump'],{env,stdio:'inherit'});if(r.status)process.exit(r.status)
chmodSync('/tmp/kenvision-v4-transfer/local.dump',0o600)
r=spawnSync('psql',['-c',"select 'users' collection,count(*) from users union all select 'students',count(*) from students union all select 'enrollments',count(*) from enrollments union all select 'applications',count(*) from applications union all select 'enquiries',count(*) from enquiries union all select 'content_pages',count(*) from content_pages union all select 'media',count(*) from media"],{env,stdio:'inherit'})
