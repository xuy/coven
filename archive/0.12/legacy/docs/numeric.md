# Experiment mode

The experiment compiler supports standalone programs and supplies the numeric section of a composite file. See 04.md for link restrictions.

## Minimal executable program

    axis i = 8;
    param p = .4;
    state active[i] = false;
    step {
      next active[i] = active[i] or coin(p);
    }
    measure fraction = count(i,active[i])/8;

An axis defines integer indices from zero to size minus one. Axes double as bound index names. An input is one externally supplied numeric column with exactly the declared number of rows. A param is a numeric choice that can be overridden before initialization. A latent is one scalar with a finite set of possible numeric values, such as latent key = {-1,1}. Each declaration ends in a semicolon except a step block. # starts a comment. Use plain decimals without exponents.

A let is computed once at initialization or once per period inside step. Indexed declarations such as let cost[x,y] = ... evaluate the right side at every ordered pair, rightmost axis varying fastest. Only the declared axis names may index an array. A state persists. Each next computes an update using the old state and this step's let bindings. The compiler commits all next values together. A state without a next stays unchanged. Random draws happen in source order, only in evaluated branches. Measures recompute from the current state on read. A step-local let is unavailable after the step.

The expression language has numbers and Booleans. Use + - * /, comparisons, and, or, not, if(condition,yes,no), abs, sqrt, pow, uniform() and coin(p). sum(i,x), count(i,predicate), max(i,x) and argmax(i,x) bind i. An exact argmax tie takes the first index. Arithmetic uses double precision. The compiler rejects unbound axes, type errors, duplicate updates and sampled expressions directly inside measures. Finite checks apply to stored quantities, divisions, math calls and outputs. Axis and expression limits constrain size. Use trusted small programs only.

## Evidence contract

measure allows any numeric output. estimate adds a necessary dependency check. The compiler walks expression dependencies, including conditions, both sides of branches, initial values and next assignments, to a fixed point. Each result exposes its input columns, adjustable parameters, latent terms and random sources. A loop in state dependencies cannot hide an upstream draw. An estimate needs an input dependency and must have no reachable latent or random source.

This is a syntactic dependency discipline. It can overreject a dead random branch and accept an irrelevant input multiplied by zero. It does not certify provenance, construct validity, statistical identification, independence, data quality or the absence of confounding. Literals, grid choices and other assumptions still need source review. A records label describes dependence on supplied rows, including illustrative rows when explicitly labeled. It is not a claim that the data are real. A simulation cannot become an estimate just by averaging more seeds.

compareWorlds enumerates the declared Cartesian product of latent choices at the initial state, with common inputs and parameters. It returns lower and upper values and a witness assignment for each. It checks deterministic output dependencies and caps the enumeration at 4,096 worlds plus a work budget. The two endpoints are a counterexample to uniqueness when different. Equal endpoints establish invariance only in that enumerated domain. No prior probabilities are assigned.

## Implementation

lib/numeric.js contains the lexer, recursive-descent expression parser, scalar and index checks, dependency analysis, code generator and RNG. The compiler generates JavaScript from a closed vocabulary with compiler-generated local identifiers and numeric literals, then invokes the Function constructor. A browser forbidding dynamic compilation can block execution. Download the offline kit in that case. Do not host arbitrary untrusted programs. The interpreter has no observational access to real organizations without supplied inputs.
