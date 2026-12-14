# Coven 0.12 · Can we promise Friday?

Open **Coven-012.html** in a modern browser. The lab works offline. No account or data upload is required. If the browser blocks local files, run `python3 -m http.server 8765 --bind 127.0.0.1` in the extracted directory and open http://127.0.0.1:8765/Coven-012.html.

## Start with one customer promise

Juniper wants to go live Friday. Harbor already has a Tuesday renewal commitment. The example company has five working days to launch. It can prepare the week before, subject to a training budget. All company names, people and inputs in this launch are illustrative.

1. **Handoff.** Eli starts Thursday. Maya finishes Tuesday. Who responds on Wednesday? Try Tuesday, Wednesday and an unconfirmed start. Below the example, paste four spreadsheet columns to check your own roster.
2. **Purchase.** Setup is $18,000 and supplier training is $12,000. They are one order. Test Nia with one and then two bids. Try Maya, who requested it. The funding is sufficient in the original case.
3. **Deadline.** Without training, Jules alone has three days of work due by Tuesday. The earliest launch is the following Monday. Choose the cheapest full-team plan. Two hours of preparation let Rae handle Harbor.
4. **Backup.** Choose “Test two names” and try Jules away. Rae alone must handle both the two-day data move and the one-day renewal by Tuesday. The least expensive two-names plan spends 12 hours and fails. Full coverage costs 14 hours. Try restricting Rae to one available day.
5. **Brief.** Reset, then preview a fix. The proposed plan keeps both customer dates in all five modeled staffing cases. The preview assumes the handoff, second bid, independent signature and training happen before Monday. It grants no authority and changes no real record.

The launch needs 14 hours in advance to tolerate any *one* listed delivery absence. Those hours are spread over five courses. Train Tess for renewals, Rae for data moves, Ben for launches and checks, and Tess for customer training. Compare the 12-hour plan, which gives renewal training to Rae instead. Fixing that plan after buying it would cost another four hours. The exact hours are specific to the inputs.

See [the manager’s guide](docs/guide.md), [language reference](docs/language.md), [evidence and tests](docs/evidence.md), and [original evaluation plan](docs/plan.md).

## Run and verify

Node 22+ is sufficient for the main commands. Tested on Node 24. No npm install is needed.

    node cli.js examples/juniper.coven
    node cli.js examples/juniper.coven --case Current --gate
    node cli.js examples/friday.coven --gate
    node cli.js examples/rotation.coven --json
    node check.js
    node check.js --legacy
    node scripts/build.js

The second command intentionally returns 1 because the current plan is blocked. The third returns 0 if the preconditions and all staffing scenarios pass. A parse or search error returns 2. Without --gate, a successful evaluation can report a blocked example and return 0. --case filters the output and decision status of the evaluated program. --json includes full traces and the 256 training candidates. Keep edited programs separate from the regression fixtures.

The compiler and bounded scheduler are in lib/company.js. The purchase check also emits a program for the earlier authority engine in lib/operations.js. The calculator in lib/brief.js emits runnable scenarios from UI choices. lib/roster.js converts a small spreadsheet into executable handoff checks. logs/training.json lists every combination and its first failure, if any. logs/checks.json contains the independent comparisons. The 0.1–0.7 kit, earlier examples, data licenses, language forms and research record are included under legacy/. The earlier failed field decision remains failed. Use legacy/README.md for its independent Python checks.

**Scope.** Coven verifies consequences of declared facts under limited rules. It cannot authenticate records, estimate actual duration, prove training works, or bind either customer. Treat the results as reviewable planning evidence. No data connectors, outgoing actions or live approval workflows are enabled.
