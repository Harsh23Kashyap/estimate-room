"""Independent reconstruction; does not import the execution runner."""
from pathlib import Path
import hashlib,json,sys
import numpy as np
R=Path(__file__).resolve().parents[1]
def main(folder):
 rows=[json.loads(s) for s in (folder/'records.jsonl').read_text().splitlines()];assert len(rows)==256
 rewards=[[[.2,.3,.4,.5],[.6,.7,.8,.9]],[[.8,.2,.7,.3],[.2,.8,.3,.7]],[[.45]*4,[.55]*4],[[.1,.8,.2,.7],[.9,.2,.8,.3]]];pi=np.array([.8,.2,.7,.3])
 keys=set()
 for i,r in enumerate(rows):
  assert r['id']==i;key=(r['model'],r['n'],r['overlap'],r['seed']);assert key not in keys;keys.add(key)
  x,a,y=[np.array(r['logs'][k]) for k in ['context','action','reward']];n=r['n'];idx=np.array(r['logs']['bootstrap_indices']);assert idx.shape==(64,int(n**.6))
  assert len(x)==len(a)==len(y)==n and (x>=0).all() and (x<4).all() and np.isin(a,[0,1]).all() and np.isin(y,[0,1]).all()
  assert (idx>=0).all() and (idx<n).all()
  beh=np.array([r['overlap'] if v%2==0 else 1-r['overlap'] for v in x]);weights=np.array([pi[c]/p if action else (1-pi[c])/(1-p) for c,p,action in zip(x,beh,a)])
  def evaluate(j):
   w=weights[j];out=y[j];den=sum(w);return np.array([sum(w*out)/len(j),sum(w*out)/den if den else 0.])
  s=evaluate(np.arange(n));boot=np.array([evaluate(j) for j in idx]).T;diff=boot-s[:,None];A=np.einsum('ib,jb->ij',diff,diff)/64
  assert np.allclose(s,r['scores'],atol=1e-13,rtol=0);assert np.allclose(boot,r['bootstrap_scores'],atol=1e-13,rtol=0);assert np.allclose(A,r['matrix'],atol=1e-13,rtol=0)
  mu=np.array(rewards[r['model']]);truth=sum((1-pi)*mu[0]+pi*mu[1])/4;assert abs(truth-r['truth'])<1e-14
  def check_method(name,lower,upper,matrix):
   z=r[name];w=np.array(z['weights']);assert abs(sum(w)-1)<1e-9;assert lower-1e-9<=w[0]<=upper+1e-9;assert abs(w@s-z['score'])<1e-10
   grad=2*((matrix@w)[0]-(matrix@w)[1]);assert (abs(grad)<1e-8 or (abs(w[0]-lower)<1e-8 and grad>=-1e-8) or (abs(w[0]-upper)<1e-8 and grad<=1e-8)),(i,name,grad)
  check_method('bounded',-1,2,A);check_method('simplex',0,1,A)
  if np.trace(A)>0:check_method('ridge',-float('inf'),float('inf'),A+.01*np.trace(A)/2*np.eye(2))
  assert r['equal']['weights']==[.5,.5] and abs(r['equal']['score']-s.mean())<1e-12
  assert r['best']['weights']==np.eye(2)[np.argmin(np.diag(A))].tolist();assert abs(r['best']['score']-s[np.argmin(np.diag(A))])<1e-12
  if r['native']['error'] is None:
   w=np.array(r['native']['weights']);assert abs(w.sum()-1)<1e-5 and abs(w@s-r['native']['score'])<1e-9
   # Unmodified default solver accuracy is an observation; save its KKT residual instead of concealing it.
   r['native_kkt']=float(abs((A@w)[0]-(A@w)[1]))
  for name,extra,extra_boot in [('duplicate_is',s[0],boot[0]),('duplicate_wis',s[1],boot[1]),('near_duplicate_is',s[0]+1e-8*(s[1]-s[0]),boot[0]+1e-8*(boot[1]-boot[0]))]:
   z=r['probes'][name]
   if z['error'] is None:
    w=np.array(z['weights']);assert abs(w.sum()-1)<1e-5;assert abs(w@np.r_[s,extra]-z['score'])<1e-9
  if (i+1)%64==0:print('Checked',i+1,flush=True)
 expected={(m,n,o,s) for m in range(4) for n in [32,128] for o in [.1,.3] for s in range(16)};assert keys==expected
 summary=json.loads((folder/'summary.json').read_text());good=[r for r in rows if r['native']['error'] is None];assert summary['native_failures']==256-len(good)
 def stats(rr):
  methods=['native','bounded','simplex','equal','best','ridge'];mse={m:float(np.mean([(r[m]['score']-r['truth'])**2 for r in rr])) for m in methods};d=np.array([(r['bounded']['score']-r['truth'])**2-(r['native']['score']-r['truth'])**2 for r in rr]);return {'cases':len(rr),'mse':mse,'paired_difference':float(d.mean()),'wins':int((d < -1e-12).sum()),'ties':int((abs(d)<=1e-12).sum()),'losses':int((d>1e-12).sum())}
 assert stats(good)==summary['overall']
 for key in ['model','n','overlap']:
  for value in sorted({r[key] for r in good}):assert stats([r for r in good if r[key]==value])==summary['strata'][key][str(value)]
 d=np.array([(r['bounded']['score']-r['truth'])**2-(r['native']['score']-r['truth'])**2 for r in good]);rng=np.random.default_rng(991100);means=[np.mean(d[rng.integers(len(d),size=len(d))]) for _ in range(10000)];assert np.allclose(np.quantile(means,[.025,.975]),summary['paired_ci95'],atol=1e-14)
 for name in ['duplicate_is','duplicate_wis','near_duplicate_is']:
  valid=[r for r in good if r['probes'][name]['error'] is None];drift=[abs(r['probes'][name]['score']-r['native']['score']) for r in valid];assert summary['secondary'][name]=={'valid':len(valid),'failures':256-len(valid),'drift_over_1e6':sum(v>1e-6 for v in drift),'max_score_drift':max(drift,default=None),'max_l1':max((sum(abs(v) for v in r['probes'][name]['weights']) for r in valid),default=None)}
 done=json.loads((folder/'COMPLETE.json').read_text());assert done['complete'] and done['datasets']==256 and done['native_calls']==1024;assert done['protocol_sha256']==hashlib.sha256((R/'PROTOCOL.md').read_bytes()).hexdigest();assert done['recipe_sha256']==hashlib.sha256((R/'INPUT_RECIPE.json').read_bytes()).hexdigest()
 print('Independent logs, bootstrap matrices, policy truths, constrained optima, native sums, strata and interval checked; max native KKT residual',max(r.get('native_kkt',0) for r in rows))
if __name__=='__main__':main(Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/main')
