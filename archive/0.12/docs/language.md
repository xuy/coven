# Company programs in Coven 0.12

The 0.8 bridge gives the new forms a common typed program and replay interface. The later forms introduce dated accountability, aggregate authority, resource-constrained scheduling and contingency planning. These are cumulative milestones in this release. The root CLI also recognizes prior programs and delegates them to legacy/cli.js.

## Program shape

One statement per line, # to end of line for comments. Start with ::company. Names are case-sensitive ASCII identifiers starting with a letter. Declare each name before use. Declare the calendar first. Named declarations share a namespace. Put scenarios last, each with a unique name, opening brace on its header and closing brace on a separate line. Each starts from a fresh copy. Apply changes before queries. A scenario passes when every query passes. A known failure blocks even if evidence elsewhere is missing.

    ::company
    calendar 5
    person Pat
    person Sam
    account North through 5
    owner North Pat from 1 to 2
    owner North Sam from 4 to 5
    scenario Before {
      inspect North
    }
    scenario After {
      start North Sam 3
      inspect North
    }

Slots are working days by convention. A program can use another equal time unit consistently, as in the rotation example. The CLI JSON also supplies day labels for ordinary weekly displays. Count slots from one. Integers only. Up to 60 slots, 40 people, 24 tasks, 12 candidate courses, 12 single absences, 30 scenarios. The solver uses a finite node budget and returns an error on exhaustion. Use trusted small programs. Learning or access permissions in one scenario have no effect on another.

## 0.9 · Inspecting responsibility

    calendar N
    person NAME [capacity N]
    account ACCOUNT through LAST
    owner ACCOUNT PERSON from FIRST to LAST
    away PERSON from FIRST to LAST

The interval includes both endpoints. An account is in scope from day 1 through its declared last day. One continuous interval per owner per account. No assumption about willingness or response time. Only declared ownership counts. Leave suppresses that person's coverage. A start of ? means coverage remains unconfirmed through the stated end, including the possibility that the person never started. Two confirmed owners constitute an overlap. Evidence of a possible additional or missing owner yields unknown unless a violation is already certain. Only inspected accounts are tested.

In a scenario, start ACCOUNT PERSON FIRST and end ACCOUNT PERSON LAST modify an existing interval. The command inspect ACCOUNT returns each day's owner set, gaps, overlaps and uncertainty. away may also be used inside a scenario. A capacity limit constrains planned work across the whole horizon. It does not remove ownership.

## 0.10 · Checking a purchase

    fund FUND AMOUNT
    reserve FUND AMOUNT
    require COUNT bids from THRESHOLD
    limit PERSON AMOUNT
    order ORDER for ACCOUNT requested PERSON using FUND
    item ORDER LABEL AMOUNT
    bids ORDER COUNT

Each order is one declared commitment. The program sums all its items. It does not infer whether two different orders should have been grouped together. Whole money units must be consistent. The signer must differ from the requester and have a ceiling at least as high as the total. Omitted limits confer no signing authority. Available funds equal the fund less reservations. Bid requirements apply at and above the threshold. An absent bid count or ? is unknown if bids are required. Zero means none received.

Use check ORDER by PERSON. The company compiler generates a small operational program to independently replay authority, requester and funds. The bid check is extra. Each query is hypothetical. Even two passing checks against the same fund do not spend money or reserve it. To test a later commitment include earlier reservations. Scenario changes are record ORDER COUNT, amount ORDER LABEL AMOUNT and hold FUND TOTAL_RESERVED. These replace inputs in that scenario, including hypothetical evidence. They do not verify actual records.

## 0.11 · Scheduling promises

    promise PROMISE for ACCOUNT by SLOT
    task TASK for PROMISE days COUNT by PERSON ... [after TASK ...]
    course COURSE hours COUNT teach PERSON TASK

Each task needs one eligible person for consecutive slots. Each person is available for one task per slot up to their total capacity, initially the horizon. No job splitting or simultaneous work by one person. All listed dependencies must finish before a task starts. Refer to prior tasks only. A promise finishes when its final job is done. All tasks, including other promises, participate in every schedule. Qualification alone does not confer spending or ownership authority.

Scenario changes include duration TASK COUNT, deadline PROMISE SLOT, capacity PERSON COUNT, away PERSON from FIRST to LAST and take COURSE ... . A completed course expands the eligible set for its task.

Use schedule PROMISE. Coven first computes a lower bound using precedence alone. It tries candidate deadlines in increasing order while preserving every other promise's deadline. Each search works backward to propagate the latest finishes, checks for provable staff overload, and then backtracks over start dates and workers for ready tasks. A candidate is feasible only with a complete assignment. An overloaded pool provides a short explanation when available. Absence of such a shortcut never establishes feasibility. A late alternative still yields a blocked original promise. If nothing fits through the horizon, no claim is made about a later calendar. The schedule ignores account and procurement checks unless the scenario also asks them.

## 0.12 · Preparing for unavailability

    protect PROMISE against PERSON ... within HOURS

Pick courses before absence is revealed. Then require a feasible schedule with everyone and another feasible schedule under each listed single-person absence. Each absence lasts the full horizon. Different assignments are allowed after the roster is known. No midweek surprise or simultaneous absences are assumed. Existing leave remains in force.

All subsets of uncompleted courses are ranked by additional hours, fewer courses and then the listed identifier sequence. Already taken courses are sunk and consume no further hours in this search. Compare the cheapest plan with two names for every task, the cheapest covering every tested roster, and the plan covering the most rosters within budget. Equal roster counts are not probabilities. A pass means an affordable solution exists. It does not apply the courses. Use take explicitly to replay a chosen plan. The lab emits named scenarios for that purpose.

Training occurs before work starts and is charged in person-hours, separate from the delivery calendar. The model does not schedule instructors, assess skill quality or make commitments on anyone’s behalf. To inspect a single contingency in the exported example, run `node cli.js examples/friday.coven --case JulesOut`.
