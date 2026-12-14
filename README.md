# Coven 0.13 · An agent-run firm

Coven is an experimental programming language for organizations. Write a charter describing what each agent can see, what the firm promises and who can commit its resources. The compiler searches for a decision protocol that respects those rules and measures how much value the firm can lose in the worst case.

**Try the lab.** Download [Coven-013.html](Coven-013.html) using GitHub’s **Download raw file** button and open it in a modern browser. The lab runs offline without an account, model API or installation. If local files are disabled, serve the repository with `python3 -m http.server 8765 --bind 127.0.0.1` and open http://127.0.0.1:8765/Coven-013.html.

**Try the compiler** with Node.js 22 or later.

```sh
git clone https://github.com/xuy/coven.git
cd coven
node cli.js examples/press.coven
node check.js
```

In [the publisher example](examples/press.coven), two agents each know one private bid for a single cover. A registry must choose the winner. With two public yes/no replies, even the best protocol can leave $1,000 on the table. Three replies suffice to pick the higher bid for all 16 pairs. The command prints the decision tree so you can follow each branch.

## Start here

1. Open **Change the rules**. Keep the loyalty score. The replacement firm chooses the same deals across six inputs, yet the audit rejects it. Click **Try the first breach**. A new bid of $10,001 makes the difference visible. Restore the promise. The same high offer can no longer displace the renewing customer.
2. Open **The firm**. Restrict the publisher to two public yes/no answers. A neutral registry can lose $1,000 on the worst deal. Delegate closing and the loss disappears. Combine both private bids in one authorized context and even zero answers suffice. Toggle **Winner only** to see which organizational forms can satisfy a stronger information rule.
3. Open **Copy the agents**. Execute up to 1,000 proposals for one issue and replace the decision program. The sale remains recorded exactly once in the simulated ledger. Compare the old staffing example at one, two, four and sixteen copies.
4. In **Code**, choose *Refund with missing evidence*. A promise requires issuing a refund in one world and forbids it in another. With the return record missing, the agents cannot distinguish those worlds. Choose *Refund obligation* to restore the evidence. An arbitrary number of copies of the original observation could not have supplied the new fact.

## Design

Agents execute the protocol with strictly local inputs. You can replace an agent without erasing the firm's earlier commitments. The [baseline](baseline/) contains the scheduling code used in a control experiment. The [archive](archive/) preserves the earlier languages, research and runnable labs.

Coven studies organizational design under perfect computation and explicit information boundaries. A deterministic interpreter supplies the agent behavior. No language model, customer, payment processor or external registry is invoked. These are consequences of executable assumptions. They do not establish that real agents are truthful, privately isolated, reliable or economically rational.

See [the design argument](docs/architecture.md), [language and algorithms](docs/language.md), [results and limitations](docs/evidence.md) and [original search plan](docs/design.md).

## Run or modify

Use Node 22 or later from the root of the kit. Tested on Node 24.22.3. Standard library only.

    node check.js
    node check.js --independent
    node cli.js examples/press.coven
    node cli.js examples/press.coven --depth 2 --exact
    node cli.js examples/press.coven --depth 3 --emit > my.protocol
    node cli.js examples/press.coven --verify my.protocol --exact
    node cli.js examples/press.coven --designs
    node cli.js examples/reserved.coven --audit examples/loyalty.coven --vary offer

The independent option adds Python 3 without extra packages. Exit 0 means success for the requested check. Exit 1 means no acceptable program, a failed exactness gate, or a rejected rewrite. Exit 2 means an error and no certificate. The depth-two exactness check and the example rewrite should return 1. Run the commands separately. The finite rewrite audit checks permitted sets. The optional unbounded analysis separately checks the value-maximizing decision when one integer fact varies.

The original example inputs and design memo have local checksums in logs/plan.sha256. The loyalty and symbolic checks came later. For custom work, copy an example to another name and use cli.js. Use `node scripts/study.js` in a working copy to regenerate the shipped analyses, programs and logs. Use `node scripts/build.js` to rebuild the interactive file. Explanatory prose in the lab refers to the supplied examples. Use the Code page for independent edits.

- lib/charter.js parses and type-checks firms. lib/search.js synthesizes branching programs.
- lib/protocol.js emits, reparses and executes those programs and models a replaceable service around a single ledger.
- lib/rewrite.js compares legal outcome sets, repairs omissions and enumerates information and authority arrangements.
- lib/threshold.js uses exact integer arithmetic to extend certain audits beyond a finite price grid.
- logs/ contains results, generated alternatives, failed branches, receipt checks and migration witnesses. programs/ contains executable protocol listings. Each .protocol file in programs/ comes with the matching .coven charter. The delegated and joined variants are described in docs/language.md.
