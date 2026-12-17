#!/bin/bash
# Makes the site at staging.kenvisiontechniks.com the live site at kenvisiontechniks.com.
#   go-live.sh check      reads only; says what is ready and what is not
#   go-live.sh switch     builds with the live addresses, turns email on and points Nginx at this site
#   go-live.sh rollback   puts back the settings, images and Nginx files saved by the last switch
# Public DNS is changed by hand afterwards. Until then visitors keep seeing the old website.
set -euo pipefail
umask 077
LIVE=kenvisiontechniks.com; CMS=cms.$LIVE; SERVER=77.216.226.65; MAILHOST=169.255.59.76
ROOT=/var/www/kenvision-staging; OLD=/var/www/kenvision; NGINX=/etc/nginx/sites-available
SAVED=/var/backups/kenvision/go-live; COMPOSE="docker compose --env-file release.env -f deploy/staging-compose.yml"
cd $ROOT
value() { grep -E "^$2=" "$1" | head -1 | cut -d= -f2-; }
say() { printf '%-6s %s\n' "$1" "$2"; [ "$1" = FAIL ] && FAILED=1 || true; }

check() {
  FAILED=0
  for name in cms site; do
    [ "$(docker inspect -f '{{.State.Health.Status}}' kenvision-staging-stage-$name-1)" = healthy ] && say ok "$name is running" || say FAIL "$name is not healthy"
  done
  for key in TUMIZI_API_KEY TUMIZI_WEBHOOK_SECRET TUMIZI_WALLET_ID; do [ -n "$(value shared/tumizi.env $key)" ] && say ok "$key is set" || say FAIL "$key is missing"; done
  local code; code=$(curl -s -o /dev/null -w '%{http_code}' -X POST --resolve $CMS:443:127.0.0.1 -H 'content-type: application/json' -d '{}' https://$CMS/api/tumizi/webhook)
  [ "$code" = 401 ] && say ok "payment notifications reach the CMS and unsigned ones are refused" || say FAIL "payment notification address answered $code"
  for key in NUXT_PUBLIC_TURNSTILE_SITE_KEY NUXT_TURNSTILE_SECRET; do [ -n "$(value shared/site.env $key)" ] && say ok "$key is set" || say FAIL "$key is missing"; done
  # Signs in to the mail server without sending anything.
  if docker run --rm --env-file $OLD/shared/cms.env "$(value release.env KENVISION_CMS_IMAGE)" node -e "const e=process.env;require('node:module').createRequire(require('node:fs').realpathSync('node_modules/@payloadcms/email-nodemailer')+'/package.json')('nodemailer').createTransport({host:e.SMTP_HOST,port:+e.SMTP_PORT,secure:+e.SMTP_PORT===465,auth:{user:e.SMTP_USER,pass:e.SMTP_PASSWORD}}).verify().then(()=>process.exit(0),()=>process.exit(1))" >/dev/null 2>&1; then say ok 'mail server accepts our sign-in'; else say FAIL 'mail server sign-in failed'; fi
  openssl x509 -checkend 1209600 -noout -in /etc/letsencrypt/live/$LIVE/fullchain.pem >/dev/null && say ok "certificate for $LIVE is valid" || say FAIL "certificate for $LIVE expires within two weeks"
  find /var/backups/kenvision -maxdepth 1 -name '*.site.database.dump' -mtime -2 | grep -q . && say ok 'recent backup exists' || say FAIL 'no backup in the last two days'
  local mx; mx=$(dig +short MX $LIVE | awk '{print $2}' | head -1)
  if [ "$(dig +short "${mx%.}" A | tail -1)" = $MAILHOST ] && [ "${mx%.}" != $LIVE ]; then say ok "email is delivered through ${mx%.}, separate from the website"; else say FAIL "email is delivered to $LIVE itself: change MX first or moving the website will stop incoming email"; fi
  say info "website address now points at $(dig +short $LIVE A | tail -1) (this server is $SERVER)"
  return $FAILED
}

save() {
  rm -rf $SAVED.previous; [ -d $SAVED ] && mv $SAVED $SAVED.previous; mkdir -p $SAVED
  cp -p release.env shared/cms.env shared/site.env $SAVED/
  cp -p $NGINX/kenvision $SAVED/nginx-live; cp -p $NGINX/kenvision-staging $SAVED/nginx-staging
}

switch() {
  [ "$(value shared/cms.env STAGING)" = true ] || { echo 'Already switched.'; exit 1; }
  /usr/local/sbin/kenvision-backup >/dev/null 2>&1
  local tag; tag=$(date +%Y%m%d)-live
  local args="--memory=8g --build-arg SITE_URL=https://$LIVE --build-arg CMS_URL=https://$CMS"
  echo 'Building (about 10 minutes)'
  (cd build && docker build $args -t kenvision-stage-cms:$tag -f deploy/Dockerfile.cms . && docker build $args -t kenvision-stage-site:$tag -f deploy/Dockerfile.site .) >/tmp/kenvision-go-live.log 2>&1
  save
  OLD_ENV=$OLD/shared/cms.env LIVE=$LIVE CMS=$CMS python3 - <<'P'
import os
live, cms = 'https://' + os.environ['LIVE'], 'https://' + os.environ['CMS']
def read(path): return [l.rstrip('\n') for l in open(path)]
def write(path, changes):
    lines, seen = [], set()
    for line in read(path):
        key = line.split('=', 1)[0]
        if key in changes: seen.add(key); line = f'{key}={changes[key]}'
        lines.append(line)
    lines += [f'{k}={v}' for k, v in changes.items() if k not in seen]
    open(path, 'w').write('\n'.join(lines) + '\n')
mail = dict(l.split('=', 1) for l in read(os.environ['OLD_ENV']) if l.startswith(('SMTP_', 'EMAIL_')))
assert mail.get('SMTP_PASSWORD'), 'SMTP settings are missing'
write('shared/cms.env', {**mail, 'EMAIL_TRANSPORT': 'smtp', 'SITE_URL': live, 'CMS_URL': cms, 'STAGING': 'false'})
write('shared/site.env', {'NUXT_PUBLIC_SITE_URL': live, 'NUXT_PUBLIC_PAYLOAD_URL': cms, 'NUXT_PUBLIC_STAGING': 'false'})
p = '/etc/nginx/sites-available/kenvision'; s = open(p).read()
s = s.replace('proxy_pass http://127.0.0.1:3002;', 'proxy_pass http://127.0.0.1:3012;').replace('proxy_pass http://127.0.0.1:3003;', 'proxy_pass http://127.0.0.1:3013;')
open(p, 'w').write(s)
# The temporary addresses forward to the live ones.
p = '/etc/nginx/sites-available/kenvision-staging'; s = open(p).read()
for port, target in (('3012', live), ('3013', cms)):
    a = s.index('location / {', s.index('proxy_pass http://127.0.0.1:' + port) - 60); b = s.index('}', a) + 1
    s = s[:a] + 'location / { return 301 ' + target + '$request_uri; }' + s[b:]
open(p, 'w').write(s)
P
  printf 'KENVISION_CMS_IMAGE=kenvision-stage-cms:%s\nKENVISION_SITE_IMAGE=kenvision-stage-site:%s\n' "$tag" "$tag" > release.env
  if nginx -t 2>/dev/null && $COMPOSE up -d --wait; then systemctl reload nginx; else echo 'Something failed; putting everything back.'; rollback; exit 1; fi
  for path in / /schedule /events/ /sitemap.xml; do printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' --resolve $LIVE:443:127.0.0.1 https://$LIVE$path)" "$path"; done
  curl -s --resolve $LIVE:443:127.0.0.1 https://$LIVE/ | grep -qi noindex && echo 'WARNING: pages still ask search engines to stay away' || echo 'Search engines are allowed'
  echo "Ready. Now change the A record of $LIVE to $SERVER. Change nothing else."
}

rollback() {
  [ -d $SAVED ] || { echo 'Nothing to roll back to.'; exit 1; }
  # Settings and code only. The database is never rolled back, so new bookings are kept.
  cp -p $SAVED/release.env .; cp -p $SAVED/cms.env $SAVED/site.env shared/
  cp -p $SAVED/nginx-live $NGINX/kenvision; cp -p $SAVED/nginx-staging $NGINX/kenvision-staging
  nginx -t && $COMPOSE up -d --wait && systemctl reload nginx
  echo 'Rolled back.'
}

case "${1:-}" in check) check;; switch) switch;; rollback) rollback;; *) sed -n '2,7p' "$0"; exit 1;; esac
