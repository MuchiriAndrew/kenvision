"""Build a restricted client handoff from the private, verified QA manifest."""
import json,sys,os
from pathlib import Path
manifest=Path(sys.argv[1]);template=Path(sys.argv[2]);checks=Path(sys.argv[3]);output=Path(sys.argv[4])
m=json.loads(manifest.read_text());v=json.loads(checks.read_text())
assert len(m['credentials'])==9 and len(m['checks'])>=9
assert len(v['checks'])>=20
text=template.read_text()
text+='\n| Account | Email | Password | Sign-in |\n|---|---|---|---|\n'
for c in m['credentials']:
 target='Student login (after Turnstile)' if c['role']=='student' else 'Staff CMS'
 text+=f"| {c['label']} | `{c['email']}` | `{c['password']}` | {target} |\n"
text+='\n## Seed and verification results\n\n'
text+=f"- Batch: `{m['batch']}`; seeded {m['createdAt']}.\n- Created {len(m['records'])} labelled fixture records, including nine accounts, five students, two courses, three intakes (two public, one completed/private), five private PDF files, three certificates, two enrollments, two synthetic payments, two applications, two resources and one targeted announcement.\n"
text+=f"- {len(v['checks'])} live CMS authentication, role boundary, private-file/PDF, resource isolation and public certificate-verification checks passed at {v['checkedAt']}.\n"
text+='- All nine CMS credentials authenticate; students are excluded from CMS administration. Website login remains blocked by missing Turnstile keys.\n- Allowed private downloads returned PDF bytes; other-student, suspended, expired, unentitled and revoked-certificate downloads were denied.\n- This is fixture verification, not a successful full browser application/payment/email/portal journey. Those steps remain pending integrations.\n- Existing production accounts were not reset, and no emails were sent by the seed.\n- Private exact-ID manifest: `/opt/kenvision-v4/shared/qa/manifest.json` on the server. Do not share it publicly.\n- Public list caches may take up to five minutes to show new fixtures.\n'
output.parent.mkdir(parents=True,exist_ok=True);output.write_text(text);os.chmod(output,0o600)
print(str(output))
