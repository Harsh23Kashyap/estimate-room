# OPERA finite-bandit diagnostic

This authored contextual-bandit diagnostic found no benefit from the registered L1≤3 weight constraint. It preserved the original result across all 256 datasets. Exact and near-duplicate probes were numerically stable; this run did not expose the hypothesized aggregation instability.

## What actually ran

The prospective protocol was committed at cb17b33; the runner and independent checker were committed at 5300ae3 before scoring. Four authored Bernoulli reward models, two sample sizes, two behaviour-overlap settings and sixteen seeds produced 256 datasets. Each uses 64 shared bootstrap subsamples and two conventional IS/WIS estimators. The official supplemental Graph script's unchanged `create_mse_matrix` and `solve_for_alpha` function ASTs ran on those arrays. All 1,024 original/duplicate/near-duplicate solver calls returned finite outputs. No original Sepsis/Graph/D4RL saved results were available or fabricated; none of those published benchmark scores were reproduced.

## Primary result

Native and bounded-weight MSE were both 0.027893773846279474. There were 0 wins, 256 ties and 0 losses at the registered 1e-12 squared-error tolerance. The paired mean difference was approximately 1.70e-18, with bootstrap interval [-8.78e-19,4.59e-18]; these floating-point values describe a numerical tie, not a measurable benefit. The cap was not binding in these inputs.

Other controls had MSE: simplex 0.02624936622507375; equal weights 0.02532070922782001; best estimated diagonal MSE 0.02661461307060088; ridge 0.027700296513158976. Equal weighting was better overall in this authored set, but not in every reward-model, sample-size or overlap stratum. These descriptive control comparisons are not a general superiority or safety guarantee.

## Duplicate probes

No exact duplicate IS, exact duplicate WIS or near-duplicate IS probe exceeded the registered 1e-6 score-drift tolerance. Maximum drifts were 3.33e-16, 2.22e-16 and 3.33e-16 respectively. Maximum observed L1 norm was about 2.45547, below the candidate's budget of 3. The paper already proves redundant-estimator invariance under its stated conditions; this is a numerical implementation check, not a new theorem.

## Validation and chronology

The frozen independent checker reconstructed the full-data scores, every bootstrap matrix, exact known policy values, constrained-control optima, native weight sums, stratified summaries and the registered 10,000-resample paired interval. Maximum native KKT residual was 3.89e-16. A supplementary post-execution input-generation checker reproduced all saved logs and indices from the frozen recipe and verified native solutions against the independent two-variable closed-form optimum. It changed no scores or primary definitions. All four fresh-run artifacts matched byte for byte. No scientific execution/check failures occurred.

## Limits and useful application

The two estimators share the same weighted rewards, so they are closely related. These authored finite bandits do not cover complex learned or misspecified neural OPE estimators, original benchmark domains, realistic harms or clinical/educational deployments. The aggregate is a point estimate, not a confidence interval or deployment certificate. The simple candidate and diagnostic are conventional, with no novelty claim.

The planned application is a source-bound review desk: show a dataset's policy estimates, signed weights, bootstrap matrix, known authored truth, stronger controls, duplicate probes and a downloadable review. Its useful contribution is making disagreements and the limits of this null result inspectable. At this scientific checkpoint the application is not implemented or deployed.
