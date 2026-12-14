# Coven 0.7 · From organizational theories to testable decisions

**Open Coven-07.html** in a modern browser. Select any release across the top. The source editor below each result runs real programs. Changes stay local. Use Save source to keep an edit. The fixed research panels stay tied to the original study. If local HTML is disabled, serve the extracted folder on loopback with python3 -m http.server 8765 --bind 127.0.0.1 and open http://127.0.0.1:8765/Coven-07.html. The lab needs a JavaScript environment that permits dynamic compilation.

**Result.** The software replay passes. The forecast gate passes on the primary sewing cohort. The review portfolio fails its decision gate. It found 13 low-output team-days and needed 18. Abstain from deploying it. Full search beat greedy search in validation and lost to greedy on later forecast error. This release retains the negative result.

**A separate trial audit.** Open Trial audit or see [the derivation](docs/retention.md). An executable sensitivity analysis of a published randomized hybrid-work trial shows how two populations can have the same observed exit rates and opposite scores under a stated value judgment. The analysis searches for the weakest sufficient assumption on a declared grid. The assumption remains unverified.

## Run the whole loop

Use Node 22+ from this folder. Tested with Node 24.22.3. No npm install, external service or data fetch is required for the main run.

    node climb.js
    node climb.js --gate
    node climb.js --independent --verbose

The first command verifies earlier regression sets, regenerates the compiler comparison, solves the experimental design, enumerates all 23,375 candidates, re-selects the review rule, then evaluates the locked choices. Rebuilds use an isolated temporary folder and compare with included results. Test outcomes are not copied to the scratch tree until validation selection matches. The archive reproduces an already consumed split. The original protocol and local hashes are for traceability, not proof of external preregistration.

Default exit status 0 means the software reproduced the run. With --gate a reproduced decision failure returns 1. Execution errors return 2. The independent option also runs Python 3 and NumPy checks of the program scores, question budget and tie sensitivity. The only optional browser smoke test uses jsdom via node tests/ui.js. Rebuild the self-contained lab with node scripts/build.js. To repeat individual commands, work in a copy of the kit because the selection and evaluation scripts write their reports under logs.

## Play with the four releases

| Release | Try | What can fail |
| --- | --- | --- |
| 0.4 | node cli.js examples/continuity.coven data/managers.json | A staffing plan can fail on one schedule or latent case. |
| 0.5 | node cli.js examples/panel.coven - 0 slips=1 | Two mechanisms can mimic one another. The program can acquire a separating probe. |
| 0.6 | node cli.js examples/selected.coven data/dev.json 29 | A rule can look excellent in validation and transfer poorly. |
| 0.7 | node cli.js examples/reviews.coven examples/morning.json | A high-scoring pair can have no feasible contingent staffing plan. |
| 0.7 audit | node cli.js examples/retention.coven data/trial.csv 0 penalty=200 | A favorable average can conceal two opposing response patterns. |

The command line accepts a source file, optional data file or dash, optional count, and numeric overrides. Count means warm-up dates for a stream or synthesis, otherwise numeric steps. Use node cli.js examples/learning.coven - 80 seed=501 copy=.07, node cli.js examples/trial.coven data/trial.csv, or node cli.js examples/joint.study data/managers.json. Standalone numeric columns can use simple unquoted CSV. Trial records are anonymized and are not part of the garment task. Intentional failing examples may return 1. Use only trusted small programs. Numeric expressions compile to JavaScript with the Function constructor.

## Research and code map

Start with [the decision ledger](docs/decisions.md) for the competing branches, fitness tests, limits and how to add a study.

- docs/protocol.md, 06-design.md, 07-design.md and transfer.md document the decisions and gates in order. They mark which experiments came after the original holdout.
- docs/04.md, 05.md, 06.md and 07.md describe semantics, assumptions, results and counterexamples. docs/operations.md, study.md and numeric.md cover the prior language forms. The earlier 20-work library is in docs/Studies.md. Source attribution is in docs/data.md, network-sources.md and experiment-sources.md.
- lib/link.js is a common entry point. Operations, studies and numeric expressions retain separate type systems and execution engines. The linker passes explicit state views and scalar results between them. This is a composite research language, not a single formal proof kernel. lib/design.js solves finite experiment design, lib/stream.js compiles history queries and explores forecast programs, and lib/policy.js optimizes assignments and policies.
- logs/04.json shows incorrect shortcuts. logs/05.json shows rejected offers and search backtracking. logs/06.csv is the entire ranked frontier. logs/06.json records improvements, selected sources and digests. logs/07-lock.json records nine competing allocation policies and the decision audit. logs/final.json is the date-by-date locked replay. logs/ties.json, transfer.json, transfer-ties.json and separate.json show sensitivity and counterexamples.
- scripts/prepare.py and finishing.py read the optional UCI zip. The reduced records are already included. See docs/data.md for transformations and licenses.

## Interpretation

The loader can verify declared evidence dependencies, not whether a supplied measure is valid. A hypothetical staffing certificate establishes feasibility only under its printed rules. The panel is an illustration of model discrimination under fixed response laws. Forecasts use outcomes available before the dated decision, assuming the morning roster was known. The archive does not include a randomized intervention. Review capture measures where low results were observed, never how many were prevented. No analyst should turn the synthetic staffing or error assumptions into employment policy.
