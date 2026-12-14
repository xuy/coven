# Firm and protocol reference

## Charter

Begin with ::firm. One statement per line. # introduces a comment. Declare names before use. Identifiers are case-sensitive and begin with a letter. The interpreter accepts small, trusted descriptions.

    fact bid in 1 2 3
    view Sales sees bid
    view Registry sees -
    asset Placement 1
    effect Book uses Placement 1
    effect Pass uses -
    require Book + Pass == 1
    owe Book when bid >= 2
    maximize Book * (bid - 1)
    speak Sales
    seal Registry
    messages open
    depth 1

A fact has a finite integer domain. The engine considers every combination. A view defines the complete input tuple visible to one invocation. A dash denotes no private input. A speaking view can answer questions about its tuple. The seal list names the views allowed to bind the company. A view can do both. Use speak - when no public questions may be asked.

Effects are binary, 0 or 1, for a single logical opportunity. The compiler enumerates all subsets whose summed costs fit all assets. More than one effect can be selected. No implicit cost is attached to copying a digital output. A resource is scarce only if the charter explicitly says so. The order of declaration defines the corresponding bit positions from low to high.

Require takes a Boolean constraint over facts and effect flags. Owe takes an effect and a Boolean condition over facts only. An active obligation demands that effect. Maximize takes an integer expression. The expression grammar supports parentheses, unary minus, multiplication, addition, subtraction, numeric comparisons, and Boolean not, and, or. Parenthesize a comparison after not. Bounds on finite arithmetic reject overflow.

The no-conflict baseline maximizes the declared value over legal outcomes in each full input world. A tie in that reference result goes to the smaller bundle mask. In open mode either equal-valued legal outcome can attain zero loss. In outcome mode, the program must implement the canonical reference result and make its public transcript identical for every pair of inputs giving the same result. The public transcript includes the queried views, answers and identity of the final closer. The question itself is determined by the shared program and preceding answers. No arbitrary final message, timing signal or side channel is allowed. A private local closing input is invisible to other views and the public observer.

## Generated protocol

A file starts with ::protocol. The two possible instruction forms are recursive.

    ask Sales in 1 2
      seal Registry
        on * do Pass
      end
    else
      seal Registry
        on * do Book
      end
    end

This is a syntax illustration. Against the charter above it violates the bid-2 obligation. The verifier rejects it. A valid split asks whether the bid is 1 instead.

An ask tests membership in an explicit set of tuples. Separate tuples by spaces and coordinates by commas. Use * for the unique empty tuple. The first subtree follows a yes and the second follows a no. Each public answer costs one unit. At a seal, a local lookup table selects effects in declaration order. Use do - for an empty bundle. Public depth excludes final publication of the decision itself. The verifier parses the program, checks permissions and exhausts all charter inputs. It checks hard rules, coverage and any required transcript restriction, and computes the worst value shortfall.

The compiler invokes a worker on a single packet. The packet includes only the permitted tuple and the current local instruction. A worker can be supplied as a callback to run or prepare in lib/protocol.js. The interpreter checks that the local reply matches the prescribed rule. This is a model of deterministic execution, not a runtime sandbox or authenticated multi-party service. Its trusted compiler and testing harness see all possible inputs.

## Synthesis

At a reachable set of worlds S, a final view can act without another message if each class of worlds it cannot distinguish admits a common permitted bundle within the loss bound. Otherwise try any allowed local yes/no question that splits S into two nonempty parts. Both parts must be solvable at one smaller depth. Test all nontrivial subsets of distinct local inputs up to complementation. In outcome mode discard splits separating two worlds with the same canonical decision. This local condition suffices inductively because all later instructions depend on the public path and the specified local tuple.

The search memoizes by reachable worlds, remaining depth and allowed loss. It prunes branches that cannot beat the best known size at that loss. It binary-searches the finite list of possible value shortfalls for each depth. Previously attained equal loss at a smaller depth is retained. The ordering minimizes worst loss, then required depth, then number of question nodes within the selected search. No probability distribution is assumed. Limits include 64 worlds, 10 facts, nine effects, 16 views, eight possible observations per speaking view and eight public answers. Exceeding a search or input limit is an error. Some small legal programs can still exhaust the search budget.

For the 120-layout study, examples/press.coven supplies the starting facts and goals. The delegated example substitutes seal North South. The joint example adds view Joint sees north south, sets speak - and seal Joint. The joint view can have sixteen tuples because it closes locally without speaking. The CLI --designs option is specialized to the two-field publisher template. It considers each subset of the two original speakers and each nonempty subset of four closers, including the joined view, under two record rules. It does not search over arbitrary organizations.

## Evolution and state

The office abstraction models one opportunity under one fixed fact assignment. It stores a policy revision, asset balances and a single committed receipt. A proposal is valid only for that revision before sale. Publishing checks its content against the active program and atomically records one effect bundle. A subsequent attempt receives the original receipt irrespective of policy revision. This is a serialized in-memory transition, with no external I/O, database recovery or legal enforcement. Replacing a program under a charter requires verification. Separately, the charter audit compares allowed actions under matching input, action and resource interfaces. It does not auto-install proposals.

The finite rewrite audit checks nonemptiness and set inclusion. Automatic repair restores a minimum-cardinality subset of omitted prior conditions, retaining the new objective, and checks for an exact implementable protocol. It does not infer a general program repair outside these alternatives.

The --vary extension interprets one fact as any nonnegative integer. All other facts remain finite. The varied fact must not enter hard conditions. In each remaining context, each possible action must have an affine value a·x + b in that fact. For each newly permitted breach i, the checker intersects the integer inequalities

    (a_i − a_j) · x ≥ b_j − b_i + t

for every other legal j in the new charter, with t = 1 when j wins an objective tie and 0 otherwise. A positive slope difference imposes a lower bound, a negative difference an upper bound and zero a constant check. BigInt arithmetic gives exact integer endpoints. The resulting intervals describe when the full-information optimizer selects a breach. That calculation does not establish that every future price can be communicated with the same finite protocol. Nonlinear expressions and changing eligibility are rejected.
