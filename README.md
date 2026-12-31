# Estimate Room

[Study website](https://harsh23kashyap.github.io/estimate-room/)

A review application and authored contextual-bandit diagnostic related to [OPERA](https://arxiv.org/abs/2405.17708v2), by Allen Nie, Yash Chandak, Christina J. Yuan, Anirudhan Badrinath, Yannis Flet-Berliac and Emma Brunskill (NeurIPS 2024).

The registered bounded-weight candidate tied unchanged OPERA in all256datasets. Exact and near-duplicate probes were stable. Equal weights had lower overall MSE, but not in every subgroup. No general improvement, deployment-safety or original-benchmark reproduction claim is made.

## Use the application

Serve `website/` with `python3 -m http.server 4553 --directory website`. Choose a dataset, compare six saved methods, inspect signed weights and bootstrap pairs, and export a JSON review or CSV data. The manual blend is a separate user calculation. Notes stay on the current device. No mail or model inference is triggered.

## Evidence and reproduction

The prospective protocol is `PROTOCOL.md`; input recipe is `INPUT_RECIPE.json`. Runner/checker commit5300ae3 preceded scoring. Results are saved under `results/main`. `FINDINGS.md` records the scientific checkpoint before the interface; `LOCAL_QA.md` records application work. All14scientific files in `EVIDENCE_SEAL.json` are unchanged.

Validate saved evidence (NumPy2.3.5, Node24):

```sh
python study/check.py
python study/check_generation.py
python study/check_site.py
python study/check_manifest.py
node study/check_engine.mjs
```

To reproduce the solver run, create a virtual environment and install the pinned `REQUIREMENTS_LOCK.txt` (original environment Python3.14/macOS ARM64). Run `python study/acquire_source.py` to retrieve the official supplement’s single hash-pinned source file. Then run `python study/run.py sources/reproduction`. The runner refuses an existing output directory. Default CVXPY solver selection and dependency/platform differences can affect numerical results; the supplied fresh run matched all four original artifacts byte for byte.

The public harness compiles only the two reviewed function ASTs from that source. The source file itself is not redistributed here. No pickle, archived Git metadata or bytecode is loaded. The official supplemental README calls the archive pseudocode and notes missing data; the original Sepsis/Graph/D4RL results were not reproduced. The authored logs and known policy values are used for this diagnostic alone.

## Interpretation

A point estimate and a bootstrap cloud are not a confidence region or policy-deployment certificate. The L1 constraint was never binding in this set. The paper already covers negative weights, bootstrap-estimation error and redundant-estimator invariance. This project adds an inspectable finite diagnostic and review workflow, not a new estimator theorem.
