# Earlier Coven experiments

The [current language](../README.md) starts with a charter and searches for a protocol that agents can execute. These earlier experiments asked different questions. Each includes its own compiler, examples, offline lab, tests and research notes.

| Version | Question | Start here |
| --- | --- | --- |
| [0.12](0.12/README.md) | Can we promise a Friday launch while keeping an existing customer commitment? | [Launch lab](0.12/Coven-012.html) |
| [0.1 through 0.7](0.12/legacy/README.md) | Which organizational theories can we turn into executable tests, and when does the evidence justify acting? | [Research lab](0.12/legacy/Coven-07.html) |

Run both suites from the repository root with Node.js 22 or later.

```sh
cd archive/0.12
node check.js --legacy
```

The 0.7 replay passes when it reproduces the original decision. The review rule found 13 low-output team-days against a required 18, so the recommendation remains to abstain. See the [research notes](0.12/legacy/docs/) for methods, data sources and limitations.
