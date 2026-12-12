"""Frozen authored bandits; unchanged official aggregation function ASTs."""
from pathlib import Path
import ast, contextlib, hashlib, io, json, platform, sys
import numpy as np
import cvxpy as cp
R=Path(__file__).resolve().parents[1]
REWARDS=[[[.2,.3,.4,.5],[.6,.7,.8,.9]],[[.8,.2,.7,.3],[.2,.8,.3,.7]],[[.45]*4,[.55]*4],[[.1,.8,.2,.7],[.9,.2,.8,.3]]]
PI=np.array([.8,.2,.7,.3])
def native_functions():
    recipe=json.loads((R/'INPUT_RECIPE.json').read_text())
    path=R/'sources/supplement'/recipe['source_path'];body=path.read_bytes()
    assert hashlib.sha256(body).hexdigest()==recipe['source_sha256']
    tree=ast.parse(body);names={'create_mse_matrix','solve_for_alpha'}
    nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in names]
    assert len(nodes)==2
    scope={'np':np,'cp':cp};exec(compile(ast.Module(body=nodes,type_ignores=[]),str(path),'exec'),scope)
    return scope

def scores(x,a,y,overlap):
    beh=np.where(x%2==0,overlap,1-overlap)
    w=np.where(a==1,PI[x]/beh,(1-PI[x])/(1-beh))
    total=float(w.sum());return np.array([np.mean(w*y),np.dot(w,y)/total if total else 0.]),int(total==0)

def bounded(A,lo,hi):
    curvature=float(A[0,0]-2*A[0,1]+A[1,1]);linear=float(A[0,1]-A[1,1])
    if curvature==0 and linear==0:return np.array([.5,.5])
    options=[lo,hi,.5]
    if curvature>0:options.append(float(np.clip(-linear/curvature,lo,hi)))
    a=min(options,key=lambda a:np.array([a,1-a])@A@np.array([a,1-a]))
    return np.array([a,1-a])

def summarize(records):
    good=[r for r in records if r['native']['error'] is None]
    methods=['native','bounded','simplex','equal','best','ridge']
    def stats(rows):
        mse={m:float(np.mean([(r[m]['score']-r['truth'])**2 for r in rows])) for m in methods}
        d=np.array([(r['bounded']['score']-r['truth'])**2-(r['native']['score']-r['truth'])**2 for r in rows])
        return {'cases':len(rows),'mse':mse,'paired_difference':float(d.mean()),'wins':int((d < -1e-12).sum()),'ties':int((abs(d)<=1e-12).sum()),'losses':int((d>1e-12).sum())}
    out={'cases':len(records),'native_failures':len(records)-len(good),'zero_wis_denominators':sum(r['zero_wis_denominators'] for r in records),'overall':stats(good),'strata':{}}
    for key in ['model','n','overlap']:
        out['strata'][key]={str(v):stats([r for r in good if r[key]==v]) for v in sorted({r[key] for r in good})}
    delta=np.array([(r['bounded']['score']-r['truth'])**2-(r['native']['score']-r['truth'])**2 for r in good]);rng=np.random.default_rng(991100)
    means=np.array([delta[rng.integers(len(delta),size=len(delta))].mean() for _ in range(10000)])
    out['paired_ci95']=np.quantile(means,[.025,.975]).tolist()
    out['secondary']={}
    for name in ['duplicate_is','duplicate_wis','near_duplicate_is']:
        valid=[r for r in good if r['probes'][name]['error'] is None]
        drift=[abs(r['probes'][name]['score']-r['native']['score']) for r in valid]
        out['secondary'][name]={'valid':len(valid),'failures':len(records)-len(valid),'drift_over_1e6':sum(v>1e-6 for v in drift),'max_score_drift':max(drift,default=None),'max_l1':max((sum(abs(v) for v in r['probes'][name]['weights']) for r in valid),default=None)}
    return out

def main(folder):
    folder.mkdir(parents=True,exist_ok=False);native=native_functions();records=[]
    def aggregate(s,b):
        A,*_=native['create_mse_matrix'](s,b)
        try:
            with contextlib.redirect_stdout(io.StringIO()):w,v=native['solve_for_alpha'](s,A,verbose=False)
            assert np.isfinite(w).all() and np.isfinite(v)
            return {'weights':w.tolist(),'score':float(v),'error':None},A
        except Exception as e:return {'weights':None,'score':None,'error':repr(e)},A
    for model,reward in enumerate(REWARDS):
      for ni,n in enumerate([32,128]):
       for oi,overlap in enumerate([.1,.3]):
        for seed in range(16):
            rng=np.random.default_rng(910000+model*10000+ni*1000+oi*100+seed)
            x=rng.integers(4,size=n);beh=np.where(x%2==0,overlap,1-overlap);a=(rng.random(n)<beh).astype(int);mu=np.array(reward);y=(rng.random(n)<mu[a,x]).astype(int)
            sample_idx=rng.integers(n,size=(64,int(n**.6)));s,zeros=scores(x,a,y,overlap);boot=[]
            for idx in sample_idx:
                v,z=scores(x[idx],a[idx],y[idx],overlap);boot.append(v);zeros+=z
            b=np.array(boot).T;original,A=aggregate(s,b)
            row={'id':len(records),'model':model,'n':n,'overlap':overlap,'seed':seed,'logs':{'context':x.tolist(),'action':a.tolist(),'reward':y.tolist(),'bootstrap_indices':sample_idx.tolist()},'truth':float(np.mean((1-PI)*mu[0]+PI*mu[1])),'scores':s.tolist(),'bootstrap_scores':b.tolist(),'matrix':A.tolist(),'zero_wis_denominators':zeros,'native':original,'probes':{}}
            for name,w in [('bounded',bounded(A,-1,2)),('simplex',bounded(A,0,1)),('equal',np.array([.5,.5])),('best',np.eye(2)[np.argmin(np.diag(A))])]:row[name]={'weights':w.tolist(),'score':float(w@s)}
            ridge=A+.01*np.trace(A)/2*np.eye(2)
            rw=bounded(ridge,-1e100,1e100) if np.trace(A)>0 else np.array([.5,.5]);row['ridge']={'weights':rw.tolist(),'score':float(rw@s)}
            for name,v,col in [('duplicate_is',s[0],b[0]),('duplicate_wis',s[1],b[1]),('near_duplicate_is',s[0]+1e-8*(s[1]-s[0]),b[0]+1e-8*(b[1]-b[0]))]:
                result,_=aggregate(np.r_[s,v],np.vstack([b,col]));row['probes'][name]=result
            records.append(row)
            with (folder/'records.jsonl').open('a') as f:f.write(json.dumps(row,allow_nan=False)+'\n')
            if len(records)%32==0:print('Completed datasets',len(records),flush=True)
    (folder/'summary.json').write_text(json.dumps(summarize(records),indent=2,allow_nan=False)+'\n')
    (folder/'environment.json').write_text(json.dumps({'python':sys.version,'platform':platform.platform(),'numpy':np.__version__,'cvxpy':cp.__version__,'installed_solvers':cp.installed_solvers(),'native_default':'CVXPY chooses installed default QP solver; no solver argument changed'},indent=2)+'\n')
    (folder/'COMPLETE.json').write_text(json.dumps({'complete':True,'datasets':len(records),'native_calls':len(records)*4,'protocol_sha256':hashlib.sha256((R/'PROTOCOL.md').read_bytes()).hexdigest(),'recipe_sha256':hashlib.sha256((R/'INPUT_RECIPE.json').read_bytes()).hexdigest()},indent=2)+'\n')
if __name__=='__main__':main(Path(sys.argv[1]) if len(sys.argv)>1 else R/'results/main')
