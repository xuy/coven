# Study mode

A program is a sequence of semicolon-terminated declarations. A # starts a line comment. Names are case-sensitive. All quantifiers and rank parameters range over a finite domain. No user program is evaluated as JavaScript.

    need advice pair;
    assume budget = 2;
    def reaches(x,y) = x != y and within(advice,x,y,budget);
    show reachablePairs = sum(x,count(y,reaches(x,y)));
    rank sources(x) by count(y,reaches(x,y));

- **need name attribute**, **need name pair** or **need name triple** checks presence and shape. Execution stops at the first missing declaration. This checks schema, not semantics, provenance, reliability or missing cells. A missing layer differs from a supplied empty binary relation. Within a supplied relation, omitted tuples are treated as false. Supply a separate observation mask to represent partial coverage. There is no automatic three-valued logic.
- **assume** binds an expression evaluated once against the initial world. **def** binds a function whose arguments are actors and whose return type is inferred. Definitions use prior declarations. Function bodies are evaluated against the current world. There is no recursion.
- **show** emits a scalar. **rank name(x,y) where condition by expression** enumerates the Cartesian product, filters it, then sorts descending by a numeric expression. Where is optional. Exclude self pairs and duplicates explicitly. Ties preserve row order. Neither ordering nor the first tied candidate implies preference.
- Scalars are Actor, Number (safe signed integers), and Boolean. M1 is the first actor. index(x) is its one-based row number. dept(x) is a numeric grouping code. Role and job types live in the operational mode. All rows in a study share one actor universe. The project and decision examples reuse it as a finite record index. A future many-sorted relational model should prevent accidental cross-domain joins.
- Operators from lowest to highest precedence are or, and, comparisons, addition/subtraction, multiplication, not. Comparisons use == != > >= < <=. Use if(condition,thenValue,elseValue) for lazy branches. Equality requires matching sorts. Rows are never silently converted to scores.
- **count(x,predicate)**, **some(x,predicate)**, **all(x,predicate)** and **sum(x,number)** bind a local variable over current rows. Nested binders cannot shadow names in the same scope.
- **within(relation,a,b,k)** checks directed shortest path length at most k, including the zero-step path to oneself for a present actor. Intermediaries must be present. Relations can have more than two arguments, but path queries require binary relations.
- **omit(a,expression)** temporarily removes a and incident edges. Quantifiers inside the expression range over survivors. Actor IDs and static attributes stay readable. **add(relation,a,b,expression)** and **cut(relation,a,b,expression)** insert or delete one directed edge in a scoped world. **base(expression)** returns to the original input while retaining local bindings. Nested edits never mutate siblings.
- The standalone engine exports study(text,data,limit). The data object requires a nonempty numeric dept vector and uses its length as the domain size. Other columns are integer vectors or arrays of equal-length actor tuples. Empty tuple lists default to binary. Do not encode missing observations as empty arrays. The interpreter counts internal operations and aborts large searches. The limit is a guard for small trusted experiments, not a sandbox. Rank products, nested edits and large input graphs can exhaust memory.

## Why order matters

    def gap() = sum(x,count(y,dept(x)!=dept(y)
      and base(within(advice,x,y,2))
      and not within(advice,x,y,2)));
    rank risk(h) by omit(h,gap());

The quantifiers run after removal, so the endpoints survive in both worlds. The baseline path may pass through h. Subtracting whole-network reach counts would include paths to or from h and answer another question. The shipped resilience.study also excludes the CEO as an endpoint by default.

## Planning

See examples/handover.coven and docs/operations.md. Place ensure alone on a line following the last scenario. It applies to every scenario. The operating rules execute first. Numeric diagnostics and Boolean requirements are evaluated against each terminal state. The policy treats a candidate who previously consulted M18 as covered only if that candidate nominated the new liaison, so self-coverage is excluded in the survey. Exempting the liaison would be a different policy.
