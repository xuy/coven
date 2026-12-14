# Operations reference

Use node cli.js examples/departure.coven from the kit root. The original examples include expected failures.

## Language

Names are case sensitive ASCII identifiers. Use # for comments. Whitespace separates tokens. Declare dependencies first. Definitions share one namespace. Scenarios come last. The type checker traverses both arms of each conditional. Procedure parameters may shadow global names. Calls are by value on names, so passing a role preserves its identity and looks up its current holder at execution. No recursion or unbounded loops.

    person NAME positive_daily_slots
    fund NAME initial_units
    role NAME Person
    apart Role Role
    grant Person Role maximum_units
    promise NAME Role for Role Fund positive_units by positive_day
    proc NAME(x:Job, y:Role, z:Person, w:Fund) { statements }
    scenario NAME { statements }

Amounts, days, slots and balances use safe whole integers. Units are local conventions. The first role on a promise owns the work. The second identifies the requesting role and freezes its initial holder as requester. Even a subsequent transfer cannot let that requester approve their own work. All promises exist on day 1. Every scenario starts with the same fresh state.

    assign Role Person
    assign Role ?(Person Person ...)
    leave Person
    fulfill Job by Role for Role
    advance
    assert expression comparison expression
    if expression comparison expression { statements } else { statements }
    procedure_name(argument, ...)
    parallel { statement | statement | ... }
    atomic { statements }

The else clause is optional. Expressions are whole numbers, day, slots(Role), amount(Job), open(Job) or balance(Fund). Open returns 1 or 0. An empty role has zero slots. Comparisons are == != < <= > >=. A choice belongs directly inside a scenario. Each hole is independent. Assign replaces the old holder. Leave permanently vacates all roles held by the departing person. Multiple roles share a person's slots. A grant is a per-action ceiling and multiple grants combine by maximum. Assignment alone never grants a credential.

Fulfillment checks replay, requester role, accountable role, vacancy, self-approval, separation, grant, daily capacity and fund balance. Success debits one slot and the exact promised units together. Denials record a permanent failure and execution continues for diagnosis. A late fulfillment cannot erase a missed deadline. Advance closes the current day, records misses, then replenishes slots. End of scenario requires every promise fulfilled even if its deadline is later.

Separation and open-job ownership are checked at fulfillment, day close, transaction exit and scenario end. Temporary vacancies between administrative edits are allowed. A separation violation blocks all fulfillments. A vacant unrelated role with an open job still fails the schedule. Atomic executes without outside interleavings. New errors roll back the block's state while keeping diagnostic errors. A rollback trace summarizes the first error. A guard read is a scheduling point. Calls expand transparently. Parallel joins all arms before the continuation. Internal parallel branches inside atomic still explore their own orders.

## Fitness and limits

A plan passes iff every enumerated execution has zero errors. A scenario is solvable iff some plan passes. This order of quantifiers prevents a planner from changing assignments after seeing the schedule. Counts are paths, not probabilities or distinct final states. The checker enumerates a finite Cartesian product and explores all modeled interleavings. It retains one witness per plan. Default search fuel is 100000 internal operations, with separate expansion and trace bounds. Large programs can exhaust resources. Avoid untrusted large inputs.

The regression oracle independently predicts the finance result over 2 capacities × 3 balances × 3 grant ceilings × 2 deadlines × 9 assignments. It checks 324 verdicts, including 24 passes. Both deadline values are feasible for day-one work. Separate tests exercise lateness. The mutation harness changes one engine rule at a time in a disposable directory. The first suite caught 15/20. Five targeted cases raised this to 20/20. These are developer-selected defects, not a held-out reliability estimate.

This is bounded executable semantics, not a machine-checked proof of the interpreter. The model assumes trusted declarations, grants and administrative edits. It does not authenticate actors, authorize the reorganization itself, infer facts from company records, enforce real transactions, or model uncertain arrivals, partial work, currency types or legal compliance. A planner should be allowed to fill designated holes only. Changing the promises or the grants changes the question.
