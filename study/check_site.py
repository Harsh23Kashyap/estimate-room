from pathlib import Path
import hashlib,json
R=Path(__file__).resolve().parents[1];rows=[json.loads(s) for s in (R/'results/main/records.jsonl').read_text().splitlines()];W=R/'website';index=json.loads((W/'index.json').read_text());assert hashlib.sha256((W/'index.json').read_bytes()).hexdigest()==json.loads((W/'index-pin.json').read_text())['sha256'];count=0
for g in index['groups']:
 b=(W/g['file']).read_bytes();assert hashlib.sha256(b).hexdigest()==g['sha256'];rr=json.loads(b);expected=[r for r in rows if (r['model'],r['n'],r['overlap'])==(g['model'],g['n'],g['overlap'])];assert rr==expected;assert len(rr)==16;count+=len(rr)
assert count==256 and len(index['groups'])==16;assert index['summary']==json.loads((R/'results/main/summary.json').read_text())
for p,h in json.loads((R/'EVIDENCE_SEAL.json').read_text()).items():assert hashlib.sha256((R/p).read_bytes()).hexdigest()==h,p
print('All256 source records,16lazy groups,summary and14scientific seals match')
