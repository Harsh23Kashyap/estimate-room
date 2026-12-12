# Prospective OPERA aggregation stability diagnostic

Registered before any estimator outcomes or candidate scores are computed. This is an authored finite contextual-bandit diagnostic using the unchanged aggregation functions from the official NeurIPS 2024 supplement, not a reproduction of its Sepsis, Graph or D4RL results.

## Frozen design

256 datasets: four reward models × two sample counts (32,128) × two behaviour-overlap levels (0.1,0.3) × sixteen seeds (0..15). Four equiprobable contexts x=0..3 and two actions. Behaviour action-1 probability alternates overlap and 1-overlap by context parity. Evaluation action-1 probabilities are (0.8,0.2,0.7,0.3). Bernoulli rewards have model-specific probabilities:

1. action0=(.2,.3,.4,.5), action1=(.6,.7,.8,.9)
2. action0=(.8,.2,.7,.3), action1=(.2,.8,.3,.7)
3. action0=(.45,.45,.45,.45), action1=(.55,.55,.55,.55)
4. action0=(.1,.8,.2,.7), action1=(.9,.2,.8,.3).

Dataset RNG is NumPy PCG64 seed 910000+model*10000+sample-index*1000+overlap-index*100+seed. Each dataset produces IS and self-normalized WIS estimates. A zero WIS denominator returns zero and is counted explicitly. Bootstrap uses 64 shared resamples of size floor(n^.6), matching the supplement's chosen exponent. The full data and bootstrap row indices are saved. Known population policy value is used only for evaluation, never aggregation or method selection.

Native OPERA: unchanged `create_mse_matrix` and `solve_for_alpha` from official `graph_eval.py`; source SHA-256 recorded before execution. Its positive scalar normalization differs from the Sepsis script but does not change the unregularized optimum. Installed CVXPY default solver is retained and reported. Failure/nonfinite outputs are retained, not silently substituted. Missing benchmark files are not invented or loaded. No pickle is executed.

## Candidate and controls

For the two base estimators write weights (a,1-a). Candidate minimizes the same empirical quadratic with a in [-1,2] (L1 weight budget at most3). This conventional constraint limits extrapolation; no mathematical novelty is claimed. Strong controls: simplex a in[0,1], equal weights, lowest estimated diagonal MSE (first index on ties), and ridge regularization A+0.01*trace(A)/2*I (if trace zero return equal). Closed-form quadratic minimization uses exact endpoint comparison and a=0.5 for an exactly flat objective. No hyperparameter tuning.

Primary: paired mean squared-error difference candidate minus unchanged native on the 256 base datasets, reported overall and each frozen model/sample/overlap stratum. 95% paired bootstrap interval resamples dataset indices 10000 times with PCG64 seed991100; this describes this authored factorial/seeds, not humans or external tasks. Record wins/ties/losses at absolute squared-error tolerance1e-12. Claim an improvement only if upper interval endpoint is below zero and native has no missing outcomes. Otherwise retain uncertainty or negative result. Compare every control too; do not hide a stronger control.

Secondary invariance: on each dataset run the unchanged native aggregator with exact duplicate IS and exact duplicate WIS rows, sharing their bootstrap rows; compare aggregate scores to base at tolerance1e-6. Record solver exceptions independently. Duplicated matrices are singular; this is an implementation diagnostic with the paper's original-positive-definite invariance condition reported, not a contradiction of its theorem. A near-duplicate IS row adds 1e-8 times (WIS-IS), both in full score and all bootstrap scores; save score drift and L1 weights, with no performance selection.

## Gates and limitations

Freeze this protocol, input recipe, source hashes, runner and independent checker before first scoring. Save original errors and terminal completeness. Independent checker reconstructs all IS/WIS/bootstrap matrices from logs, checks constrained optimality, exact known policy values, weight sums, objectives, secondary cases, summary and interval. Fresh repeat must match numerical records within1e-9 or explain environment nondeterminism. No rerun for favourable outcomes. No original benchmark/MSE reproduction, clinical, educational, causal, safe-deployment, general RL or wall-clock advantage claim.

Application: a policy-estimate review desk showing native/candidate/strong-control estimates, known authored truth, bootstrap error geometry, signed weights, duplicate stress probes, sample support and an exportable review. Honest adverse cases first, exact dataset identity, progressively disclosed methods. Results are required before interface claims.
