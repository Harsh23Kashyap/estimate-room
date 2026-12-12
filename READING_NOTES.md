# OPERA reading checkpoint

Full arXiv v2 and the conference version have been read; the conference adds the checklist, with pages 2–22 identical after whitespace normalization. Algorithm 1 was inspected as a rendered page.

The paper already permits negative weights, discusses the limitations of inaccurate bootstrap MSE estimates, includes a self-centred and consistent-IS-centred variant, and proves duplicate-estimator invariance under its stated positive-definite original-matrix condition. None of those ideas alone should be presented as a new contribution.

The official supplemental ZIP contains source. Its README calls the release pseudocode and says some data links are absent. The Graph script depends on precomputed pickle results and leaves result_path/env_names undefined in its entry point. This is a source observation, not a runtime reproduction failure. No author code has run.

Read source: graph_eval.py through EOF (MSE matrix and equality-constrained CVXPY aggregator, fixed 10 datasets/100 bootstrap copies), importance_sampling.py through EOF, README and requirements. Other dependencies and source remain unread. Do not claim complete source coverage or original benchmark reproduction.

Potential question, not registered or scored: how much numerical aggregate stability is lost when bootstrap matrices are nearly singular or contain repeated/near-repeated estimates, and can a transparent stability diagnostic help a reviewer? Must retain the exact unregularized author solver and strong constrained/regularized controls. Do not tune a regularizer on evaluation outcomes. Additional source/license review and prospective protocol are required before execution.
