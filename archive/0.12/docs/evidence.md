# Where the rules came from and how to challenge them

## Practice references

- [GitLab, Directly Responsible Individuals](https://handbook.gitlab.com/handbook/people-group/directly-responsible-individuals/), especially the RACI discussion and approval exceptions. The guide distinguishes the individual accountable for an outcome from other participants and recognizes further approvals. Our implementation requires a single person for every customer workday. That time rule is local.
- [GitLab, Procurement](https://handbook.gitlab.com/handbook/finance/procurement/), RFP process and final approvals. For new spend without an exception, the published quick-bid guidance lists no bid below $25K and two bids in the $25K–$100K band. The approvals example checks $24,999 and $30,000. The demonstration makes $25,000 inclusive and uses an illustrative simplified rule. It does not cover higher bands or implement GitLab's full policy. The named signers, amounts, reservations, independence rule and grouping are fictional. GitLab handbook material is linked under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- [Kramer and Jenkins (2006), Understanding the basics of CPM calculations](https://www.pmi.org/learning/library/critical-path-method-calculations-scheduling-8040), Exhibit 5. We transcribed durations and finish-to-start relationships into examples/project.coven with distinct workers. The reference schedule is 16 days along A → B → D → F. Adding five days to C retains 16. Adding one day to B requires 17. These two perturbations are additional tests. The company case adds shared workers and earlier promises.
- [Google SRE, Being On-Call](https://sre.google/sre-book/being-on-call/), single-site staffing discussion. With two people always required and a quarter of each person's time available for duty, a four-week cycle needs at least eight people. In examples/rotation.coven a slot represents a week, with a period capacity of one per person. Eight pass and seven fail. The chapter's broader recommendations are outside this model.

These are public practice anchors and one worked calculation. The launch is a new example, with no observed delivery outcome. The cases were deliberately chosen for inspectability. Passing the checks supplies no estimate of adoption, project success or financial return.

## Search and comparisons

| Check | Shortcut tested | Outcome |
| --- | --- | --- |
| 25 handoffs | Check Friday only | 16 disagreements with full-week coverage. All 25 full checks match the contiguous-boundary rule. |
| 960 purchase combinations | Compare authority to each line alone | 96 instances where individual lines fit an independent signer's limit but the sum exceeds it. Other controls can also fail. Full results match a separate arithmetic check. |
| 360 varied schedules | Compare only the longest task chain to the target | 51 disagreements with the complete calendar. Earliest finish agrees with independent source-order enumeration on all 360. |
| 256 training subsets × 5 rosters × 2 staffing settings | Count at least two qualified people on each task | The cheapest such list takes 12 hours and fails two staffing cases under the default calendar. The calendar solver and independent enumeration agree on all 2,560 feasibility decisions. |

The default search has 24 training packages covering every roster. Exactly one fits the 14-hour budget. Restricting Rae to one day changes the minimum to 16. The comparison minimizes training hours before counting courses and then using a deterministic name tie-break. Paying for a course makes the corresponding person eligible. It never creates extra time.

The checker in tests/verify.js uses source-order placement with no propagated deadlines or overloaded-team pruning. It shares the parsed data and checks calendars independently of the optimizer. This can catch scheduling mistakes but cannot detect every shared interpretation error. The workload variations use a fixed seed. No percentage here is a real-world probability.
