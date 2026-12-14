# Evidence ledger

## What was searched

The publisher has one exclusive sponsorship. North offers $1k, $3k, $5k or $7k. South offers $2k, $4k, $6k or $8k. All sixteen pairs are possible. The inputs are invented and intentionally small. This isolates information and authority. The buyer offering a price is assumed to be truthful. There is no model of negotiation or incentives for misreporting.

| Arrangement | Worst loss with 0 public answers | With 1 | With 2 | With 3 |
| --- | ---: | ---: | ---: | ---: |
| Separate registry with no bid input | $5,000 | $3,000 | $1,000 | $0 |
| Bidding sides may close | $3,000 | $1,000 | $0 | $0 |
| Authorized joint view | $0 | $0 | $0 | $0 |

A simple upper bound is for North to announce its bid using two binary answers and for South to compute the winner. The neutral registry needs the third answer to learn the comparison. These implementations can convey the complete North bid. Counting replies is a measure of communication, not a promise of privacy.

The lower bounds follow from exhaustive search over deterministic public binary questions and the allowed final deciders. When the transcript may reveal only the winner, every possible first nonconstant split by North distinguishes bids while holding South at $8k. South still wins. Every possible first split by South distinguishes bids while holding North at $1k. South still wins. Thus no informative first question is permitted. Neither side alone always knows the winner, and a blind registry cannot choose correctly without evidence. This proves impossibility in that model even beyond the depth cap. It does not rule out private channels or trusted joint computation.

Of 120 layouts, 47 of 60 open designs and 32 of 60 outcome-only designs implement exact choices within four answers. Every successful outcome-only layout allows a joint closer. Layouts with unused permissions are distinct candidates. See logs/layouts.json. The design comparison favors fewer joined views, fewer added closing permissions, lower depth and fewer permitted speakers. The program keeps nondominated designs including ties. No weights or preference for a particular organization were inferred.

## Checks and discoveries

- tests/oracle.py independently computes values using full price rectangles, complete subsets and direct scoring. It uses none of the JavaScript compiler or evaluator. The initial Python version accepted ties in either direction even in outcome mode. A generated grid exposed the difference. The final comparison fixes the public tie rule in that mode, and allows either equally valuable choice in open mode. It matches 120 layouts at five depth settings and 160 more generated price grids at four settings. These are checks of a model against another implementation.
- The renewal example has two states of renewal and three possible new offers. A score of 10,000 for the incumbent yields the same six preferred actions as the original rule. It allows three previously forbidden deals. The fourth bid, $12,000, is a stress test. The exact extension finds $10,001 as the first possible breach. The first offer was absent from the original inputs. tests/threshold.js checks interval membership against direct scoring for 360 generated three-action models at 101 integer values each. The exact reasoning is in language.md.
- The control in scripts/bridge.js reruns the previous 0.12 calendar with 1, 2, 4 and 16 instances sharing Jules's qualifications. The two-day move changes from slot 6 to 5. The three-day variant changes from 7 to 6. The extra instances alter labor supply only. The sequence durations, untouched staffing elsewhere and absence of any procurement delay are assumptions. No field estimate is made.
- For 16 deals and four replica counts the simulated ledger rejects an old pending proposal, accepts one current proposal, returns the same receipt to the other attempts and keeps it after another policy swap. Each attempt uses replaceable deterministic functions. The test simulates repeated submissions with a sequential commit boundary. It cannot validate the behavior of autonomous third parties or external APIs.
- The digital license example delivers two independent entitlements together. The refund case cannot satisfy both safety and service without the missing return evidence. The portfolio example chooses several compatible actions under two resource constraints. These are transfer checks on the same grammar.

## Research lineage

- Roy Radner (1962), [Team Decision Problems](https://doi.org/10.1214/aoms/1177704455). This motivates the separation of a shared objective and locally available information. Here the score is robust to the worst input, and the views are replaceable computations.
- Philippe Aghion and Jean Tirole (1997), [Formal and Real Authority in Organizations](https://doi.org/10.1086/262063). The distinction between formal decision rights and information motivates our access-versus-authority experiment. We do not model their effort incentives.
- Andrew C.-C. Yao (1979), [Some Complexity Questions Related to Distributive Computing](https://doi.org/10.1145/800135.804414). The communication model prices public answers while allowing arbitrary local computation.
- Andreas Haupt and Zoë Hitzig (2026), [Contextually Private Mechanisms](https://doi.org/10.1257/aer.20240579). The question of unnecessary disclosure motivates the transcript test. Identical conversations for identical winning sides is our chosen strong restriction. This is not a replication of the paper’s auction results.

The experiment combines prior ideas and supplies a new executable case. No result here is presented as a discovery about observed firms or current model accuracy.
