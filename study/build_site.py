from pathlib import Path
import hashlib,json
R=Path(__file__).resolve().parents[1]
rows=[json.loads(s) for s in (R/'results/main/records.jsonl').read_text().splitlines()]
W=R/'website';groups=[]
for m in range(4):
 for n in [32,128]:
  for o in [.1,.3]:
   rr=[r for r in rows if (r['model'],r['n'],r['overlap'])==(m,n,o)];name=f'cases/model-{m}-n{n}-o{int(o*10)}.json';body=(json.dumps(rr,separators=(',',':'))+'\n').encode();(W/name).write_bytes(body);groups.append({'model':m,'n':n,'overlap':o,'file':name,'sha256':hashlib.sha256(body).hexdigest()})
body=(json.dumps({'groups':groups,'summary':json.loads((R/'results/main/summary.json').read_text()),'paper':'https://arxiv.org/abs/2405.17708v2','scope':'256 authored finite bandits; not a reproduction of original Sepsis/Graph/D4RL benchmarks.'},separators=(',',':'))+'\n').encode();(W/'index.json').write_bytes(body);(W/'index-pin.json').write_text(json.dumps({'sha256':hashlib.sha256(body).hexdigest()})+'\n')
print('Projected',len(rows),'records into',len(groups),'verified lazy groups')
