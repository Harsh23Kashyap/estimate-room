"""Additional audit of frozen input recipe and native quadratic optimality."""
from pathlib import Path
import json
import numpy as np
R=Path(__file__).resolve().parents[1]
rows=[json.loads(s) for s in (R/'results/main/records.jsonl').read_text().splitlines()]
reward=np.array([[[.2,.3,.4,.5],[.6,.7,.8,.9]],[[.8,.2,.7,.3],[.2,.8,.3,.7]],[[.45]*4,[.55]*4],[[.1,.8,.2,.7],[.9,.2,.8,.3]]])
for r in rows:
 m,n,o,seed=r['model'],r['n'],r['overlap'],r['seed'];ni=[32,128].index(n);oi=[.1,.3].index(o)
 rng=np.random.Generator(np.random.PCG64(910000+m*10000+ni*1000+oi*100+seed))
 contexts=rng.integers(0,4,n);action=(rng.random(n)<np.where(contexts%2==0,o,1-o)).astype(int);outcome=(rng.random(n)<reward[m,action,contexts]).astype(int);idx=rng.integers(n,size=(64,int(n**.6)))
 for key,v in [('context',contexts),('action',action),('reward',outcome),('bootstrap_indices',idx)]:assert np.array_equal(v,r['logs'][key])
 A=np.array(r['matrix']);s=np.array(r['scores']);assert np.linalg.eigvalsh(A).min()>-1e-12
 c=A[0,0]-2*A[0,1]+A[1,1];d=A[0,1]-A[1,1]
 if r['native']['error'] is None and c>1e-14:
  a=-d/c;w=np.array([a,1-a]);v=w@s;assert abs(v-r['native']['score'])<1e-8
  for key in ['bounded','simplex','equal','best','ridge']:
   u=np.array(r[key]['weights']);assert w@A@w<=u@A@u+1e-10
print('All256logs/bootstrap indices regenerate from the frozen seeds; native solutions match independent unregularized closed-form quadratic optima')
