# A trial audit with the existing language

Run `node cli.js examples/retention.coven data/trial.csv 0 penalty=200`. Change 200 to 100 for equal weighting. The controlled value is in hundredths. The program evaluates an entire second search over 201 possible costs regardless of the value supplied. No new compiler operation was needed.

This is a retrospective analysis after the dispatch test. It has no effect on the frozen garment results. The earlier four-world example in examples/bounds.coven asks what follows for the 1,612 actual participants from consistency alone. This exercise asks a different question. Even if an experiment told us the two population exit rates exactly, what could it say about the distribution of individual causal responses?

## What the trial supplies

Bloom, Han and Liang (2024), [Figure 2](https://doi.org/10.1038/s41586-024-07500-2). Six-month departures in the Trip.com trial were 59/820 under office assignment and 38/792 under the hybrid option. See [replication files](https://doi.org/10.7910/DVN/6X4ZZL) and experiment-sources.md for the transformation and CC BY 4.0 notice. The endpoint here is attrition by assignment. No attempt is made to infer how many days each employee actually spent at home. The analysis below and the preference function are new.

We use stable binary potential outcomes for the two assignment regimes, consistency, no interference, and comparability from randomized assignment. Use the two observed rates as plug-in marginal probabilities. This deliberately sets aside sampling error while asking the identification question. Two independent groups never reveal both outcomes of the same person. These calculations are population proportions under a model and do not reconstruct individual records. No claim is made that either extreme is likely.

## Why the endpoints are sharp

Write O and H for the two marginal probabilities of leaving, and B for the probability of leaving under both assignments. The following is a Fréchet bound for two binary variables.

| Potential outcomes | Mass | Most overlap | Least overlap |
| --- | --- | ---: | ---: |
| Stay under both | 1 − O − H + B | 92.805% | 88.007% |
| Exit under both | B | 4.798% | 0% |
| Exit only under office | O − B | 2.397% | 7.195% |
| Exit only under hybrid | H − B | 0% | 4.798% |

Every cell must be nonnegative. Thus max(0, O + H − 1) ≤ B ≤ min(O,H). Every B in this interval gives a valid table with the two chosen marginals. This proves both necessity and attainability. No distribution over B was chosen. In particular, setting B = O times H would add an untested independence assumption.

Value per person is exits prevented minus w times exits induced. It equals O − H − (w − 1)(H − B). Its extrema are attained at the endpoints, so a finite two-world evaluation suffices for this linear question. The compiler checks only the declared worlds. The endpoint argument justifies their use here. A nonlinear score could attain its minimum inside the interval and would require its own argument.

## Backtracking over the assumptions

- Equal weights give 2.397 fewer exits per 100 in both populations. This follows from the marginal rates alone under the stated premises.
- At w = 2, value is +2.397 or −2.401 per 100 at the two extremes. Either decision is consistent with the plug-in marginals. The double penalty is a hypothetical asymmetric objective, not an estimate of the costs of leaving or an assessment of the workers' interests.
- On the grid 1.00 to 3.00, the highest w with strictly positive worst-case value is 1.49. In this case O + H < 1, so for w ≥ 1 that worst case is O − wH. The analytic break-even weight is O/H = 1.499615. Exactly zero fails the positive-value criterion.
- At weight 2 the program searches for the weakest sufficient upper bound on the fraction of hybrid exits caused by assignment. Try each integer percentage from 0 to 100. Discard restrictions that admit no possible table, then require strictly positive value for all remaining overlaps. A cap of 49% suffices. A cap of 50% allows a negative score. The trial does not supply such a cap. It is possible to state the missing premise without inventing the evidence to support it.

No precision in the second decimal should be inferred. Treating the two groups as independent binomial samples gives an approximate log risk ratio standard error of sqrt(1/59 − 1/820 + 1/38 − 1/792) = .202. A rough 95% interval for the ratio is 1.01 to 2.23. It concerns sampling variation in the ratio, separate from the uncertainty about B. This is a sensitivity calculation, with no policy recommendation. A larger parallel trial can tighten the marginal estimates but will still leave B unidentified in general.

## Checks and limits

The numeric program uses a common denominator and integer comparisons for the two searches. The data rows and resulting products in this kit fit exact JavaScript integer arithmetic. Use only binary, complete assignments and binary outcomes with both arms represented. The shipped program is sized for the included trial. For different inputs verify the schema and the arithmetic range again.

Run `node tests/retention.js`. A separate enumeration tries all pairs of nonempty arm sizes 1 through 7 and every binary exit count. The 1,225 configurations include zero and unit rates, empty feasible restrictions, and upper as well as lower overlap boundaries. The oracle enumerates joint tables directly and checks value extrema, the 201-price search and the 101 possible caps at five prices per configuration. A negative test tries to label a latent-dependent response as an estimate. See logs/retention.json. These checks cover the program logic, never the suitability of the preference function.
