# Coven · 20 research tests

These are selected operationalizations. Observed means that a specified structural quantity is calculated on field data. Proxy substitutes an imperfect indicator. Missing studies require additional evidence and show synthetic calculations only. Each design decision is a proposal by the implementer.

## 1. Whose network? — Missing

Krackhardt (1987). [Cognitive social structures](<https://doi.org/10.1016/0378-8733(87)90009-8>).

**Research idea**  Two people can disagree about the same relationship. An observer is a third index on a social relation.

**Gap in v1**  One global state erases disagreements. Store observer, sender and receiver separately.

**Operational test**  Compare two observers on one directed tie, then count endorsements.

**Result in the supplied example**  Two of three invented observers endorse the tie and two named observers disagree.

**Limit**  The archive supplies nominations, not every manager’s view of every pair. Collect a complete perception survey. Unlisted triples in the fixture mean explicit negatives.

**Language decision**  Add observer-indexed facts. Distinguish a negative report from an unanswered item before modeling real perception data.

```coven
need believes triple;
show disagreement = believes(M1,M2,M3) != believes(M2,M2,M3);
show endorsements = count(p,believes(p,M2,M3));
```

## 2. Boundary roles — Proxy

Tushman (1977). [Special Boundary Roles in the Innovation Process](<https://doi.org/10.2307/2392402>).

**Research idea**  Special communication roles connect an innovation system with information beyond its boundaries.

**Gap in v1**  Roles in v1 carry authority. Actual cross-boundary communication needs a separate relation.

**Operational test**  Count distinct other operating departments from which each manager seeks advice. Count each target group once using its lowest ID.

**Result in the supplied example**  At least one manager reaches all three other operating departments directly.

**Limit**  Internal departments stand in for boundaries. No external sources, innovation stages or gatekeeping outcomes were measured.

**Language decision**  Keep a reusable boundary predicate in the library. Add external actors and channels only if the study observes them.

```coven
def external(x,y) = dept(y) > 0 and dept(x) != dept(y);
def first(y) = not some(z,dept(z)==dept(y) and index(z)<index(y));
rank range(x) where dept(x)>0 by
 count(y,first(y) and external(x,y) and
   some(z,dept(z)==dept(y) and advice(x,z)));
```

## 3. Which centrality? — Observed

Freeman (1978). [Centrality in social networks conceptual clarification](<https://doi.org/10.1016/0378-8733(78)90021-7>).

**Research idea**  Degree, closeness and betweenness describe different kinds of structural position.

**Gap in v1**  Role labels have no neighborhood. Add graph measures and specify the relation and direction.

**Operational test**  Compare incoming nominations on two networks. These are directed degree variants.

**Result in the supplied example**  M14 leads direct reports (7), M2 incoming advice (18), M15 outgoing advice (20).

**Limit**  The highest count need not imply brokerage, decision control or effectiveness. Only the degree family is evaluated here.

**Language decision**  Keep centrality measures in the library. Require direction and a named network in the analysis.

```coven
rank formal(x) by count(y,reports(y,x));
rank adviceIn(x) by count(y,advice(y,x));
rank adviceOut(x) by count(y,advice(x,y));
```

## 4. Overlap and tie strength — Proxy

Granovetter (1973). [The Strength of Weak Ties](<https://doi.org/10.1086/225469>).

**Research idea**  Stronger interpersonal ties tend to have more overlapping friendship neighborhoods.

**Gap in v1**  Distinguish an edge from the neighborhood in which it sits.

**Operational test**  Among friendship nominations, split mutual from one-way nominations and count common outgoing friends. Compare totals divided by ties.

**Result in the supplied example**  132 shared-friend counts over 46 mutual nominations versus 87 over 56 one-way nominations.

**Limit**  Reciprocity is a proxy for strength. Mutual dyads contribute twice. Survey intensity and duration would allow a closer test.

**Language decision**  Model strength as a measured attribute of a tie. Reciprocity alone is insufficient.

```coven
def shared(x,y) = count(z,friends(x,z) and friends(y,z));
def mutual(x,y) = friends(x,y) and friends(y,x);
def oneWay(x,y) = friends(x,y) and not friends(y,x);
show reciprocal = sum(x,count(y,mutual(x,y)));
show sharedReciprocal = sum(x,sum(y,if(mutual(x,y),shared(x,y),0)));
show single = sum(x,count(y,oneWay(x,y)));
show sharedSingle = sum(x,sum(y,if(oneWay(x,y),shared(x,y),0)));
```

## 5. Structural holes — Proxy

Burt (2004). [Structural Holes and Good Ideas](<https://doi.org/10.1086/421787>).

**Research idea**  People spanning disconnected groups may encounter alternatives that support valuable ideas.

**Gap in v1**  Measure connections among an actor’s contacts, not just the number of contacts.

**Operational test**  Count unordered pairs of nominated advisers with no observed advice tie either way.

**Result in the supplied example**  M15 has 65 disconnected adviser pairs, with 20 nominations. The high degree matters.

**Limit**  This is an open-neighborhood statistic. It is sensitive to degree and differs from Burt’s constraint. No idea ratings are available.

**Language decision**  Use neighborhood queries. A claim about idea quality needs an independent outcome table.

```coven
def openPair(x,y,z) = advice(x,y) and advice(x,z) and
 index(y)<index(z) and not advice(y,z) and not advice(z,y);
rank gaps(x) by sum(y,count(z,openPair(x,y,z)));
```

## 6. Five brokerage roles — Observed

Gould & Fernandez (1989). [Structures of Mediation: A Formal Approach to Brokerage in Transaction Networks](<https://doi.org/10.2307/270949>).

**Research idea**  A partition of actors distinguishes five forms of brokerage in directed exchange.

**Gap in v1**  Represent directed triples and equality of group membership independently of formal job titles.

**Operational test**  Count open two-step directed advice requests x → b → y with x != y and no x → y. Use the four operating departments only.

**Result in the supplied example**  406 open triples split into 28 coordinator, 62 itinerant, 84 representative, 60 gatekeeper and 172 liaison opportunities.

**Limit**  Raw opportunities, without chance correction. Representative and gatekeeper are oriented along the request, which may be opposite to information flow.

**Language decision**  Keep brokerage roles as derived functions. Baking five roles into the grammar would confuse opportunities with jobs.

```coven
def path(x,b,y) = dept(x)>0 and dept(b)>0 and dept(y)>0
 and x!=y and advice(x,b) and advice(b,y) and not advice(x,y);
def eq(x,y) = dept(x)==dept(y);
show coordinator = sum(b,sum(x,count(y,path(x,b,y) and eq(x,b) and eq(b,y))));
show itinerant = sum(b,sum(x,count(y,path(x,b,y) and eq(x,y) and not eq(x,b))));
show representative = sum(b,sum(x,count(y,path(x,b,y) and eq(x,b) and not eq(b,y))));
show gatekeeper = sum(b,sum(x,count(y,path(x,b,y) and not eq(x,b) and eq(b,y))));
show liaison = sum(b,sum(x,count(y,path(x,b,y) and not eq(x,b) and not eq(b,y) and not eq(x,y))));
show total = sum(b,sum(x,count(y,path(x,b,y))));
```

## 7. Key players under removal — Observed

Borgatti (2006). [Identifying sets of key players in a social network](<https://doi.org/10.1007/s10588-006-7084-x>).

**Research idea**  The best set of actors to remove or seed depends on the network objective. Individual popularity alone can mislead.

**Gap in v1**  Leave vacates a role in v1. We also need a counterfactual over the paths among people who stay.

**Operational test**  Rank single absences by lost cross-department reach, then rank all feasible single additions by recovered pairs.

**Result in the supplied example**  M18 leads at two steps. M21 leads at three. M10 and M18 together lose 29 pairs at two steps.

**Limit**  A custom bounded-distance objective inspired by key-player analysis. No behavioral adaptation, feasibility or original paper score is assumed.

**Language decision**  Add scoped counterfactuals to the language. Leave path budget, eligible endpoints and intervention costs to the study.

```coven
# Include the CEO as an endpoint? Dept 0 has one member.
assume includeCEO = false;
assume hops = 2;
assume away = M18;
def eligible(x,y) = dept(x) != dept(y) and
  (includeCEO or (dept(x) > 0 and dept(y) > 0));
def access(x,y) = within(advice,x,y,hops);
def lost(x,y) = eligible(x,y) and base(access(x,y)) and not access(x,y);
def gap() = sum(x,count(y,lost(x,y)));
show reachable = sum(x,count(y,eligible(x,y) and access(x,y)));
rank exposure(h) by omit(h,gap());
rank replacements(a,b) where a != b and a != away and b != away
  and not advice(a,b)
  by omit(away,gap() - add(advice,a,b,gap()));
```

## 8. Cohesion and range — Proxy

Reagans & McEvily (2003). [Network Structure and Knowledge Transfer: The Effects of Cohesion and Range](<https://doi.org/10.2307/3556658>).

**Research idea**  Cohesion around ties and access to varied knowledge pools can each facilitate transfer.

**Gap in v1**  Track local embedding separately from the variety of connections.

**Operational test**  Rank shared advisers per nomination and count cross-department advisers per actor.

**Result in the supplied example**  The largest overlap is 16 common advisers. The largest count of outside-department advisers is 14.

**Limit**  Neither measure is a transfer outcome. Range here counts contacts, not the diversity of knowledge. Collect transfer difficulty and knowledge domains.

**Language decision**  Separate measures of embeddedness and variety. Link them to observed transfer episodes before modeling learning.

```coven
rank overlap(x,y) where advice(x,y) by count(z,advice(x,z) and advice(y,z));
rank outside(x) where dept(x)>0 by count(y,advice(x,y) and dept(y)>0 and dept(x)!=dept(y));
```

## 9. Search versus transfer — Missing

Hansen (1999). [The Search-Transfer Problem: The Role of Weak Ties in Sharing Knowledge across Organization Subunits](<https://doi.org/10.2307/2667032>).

**Research idea**  Weak interunit ties can speed search while slowing transfer of complex knowledge.

**Gap in v1**  A reachable party and a successful transfer are separate outcomes. Complexity changes the comparison.

**Operational test**  Compare observed durations for a two-by-two design. The fixture sets one project in each cell.

**Result in the supplied example**  The invented duration comparison reverses between simple and complex work.

**Limit**  The projects are synthetic. A project table, tie strength, knowledge complexity and timing are required. Cell totals only compare durations if the cell sizes match.

**Language decision**  Add typed projects, durations and tie attributes. Keep the hypothesized interaction in the study.

```coven
need strong attribute;
need complex attribute;
need days attribute;
def total(s,c) = sum(p,if(strong(p)==strong(s) and complex(p)==complex(c),days(p),0));
show simpleWeak = total(M1,M1);
show simpleStrong = total(M2,M1);
show complexWeak = total(M1,M3);
show complexStrong = total(M2,M3);
show reversal = total(M1,M1)<total(M2,M1) and total(M1,M3)>total(M2,M3);
```

## 10. Homophily — Observed

McPherson, Smith-Lovin & Cook (2001). [Birds of a Feather: Homophily in Social Networks](<https://doi.org/10.1146/annurev.soc.27.1.415>).

**Research idea**  Similarity structures affiliation. Available opportunities affect the amount of similarity expected.

**Gap in v1**  Comparing counts alone conflates opportunity and preference. Add denominators over possible dyads.

**Operational test**  Compare within-department and between-department nomination rates, excluding the CEO. Test the rate inequality by cross multiplication.

**Result in the supplied example**  46/94 within-group versus 123/286 cross-group ties. The difference is modest under label permutation.

**Limit**  Department is one dimension of similarity. Work assignment can explain sorting. No causal preference or significance test follows.

**Language decision**  Add quantification over possible pairs. A defensible null model needs a separate statistical design.

```coven
def pair(x,y) = x!=y and dept(x)>0 and dept(y)>0;
def same(x,y) = pair(x,y) and dept(x)==dept(y);
def other(x,y) = pair(x,y) and dept(x)!=dept(y);
def inside() = sum(x,count(y,same(x,y) and advice(x,y)));
def outside() = sum(x,count(y,other(x,y) and advice(x,y)));
show withinTies = inside();
show withinPairs = sum(x,count(y,same(x,y)));
show acrossTies = outside();
show acrossPairs = sum(x,count(y,other(x,y)));
show higherInside = inside()*sum(x,count(y,other(x,y))) >
 outside()*sum(x,count(y,same(x,y)));
```

## 11. Formal and real authority — Missing

Aghion & Tirole (1997). [Formal and Real Authority in Organizations](<https://doi.org/10.1086/262063>).

**Research idea**  The right to decide and effective control can diverge as information and initiative change.

**Gap in v1**  Grant is permission. A decision record needs separate rights, proposals and outcomes.

**Operational test**  Count decisions where the designated authority and the recorded effective controller differ. The relation runs from actor to decision ID.

**Result in the supplied example**  One of two invented decision records separates the right holder from the coded controller.

**Limit**  Who actually controlled a decision requires a defensible coding protocol. Advice nominations cannot establish control. A disagreement is not evidence of misconduct.

**Language decision**  Separate decision rights, information, proposals and enacted decisions. Treat effective control as an inference requiring evidence.

```coven
need entitled pair;
need controls pair;
show divergent = count(d,some(x,entitled(x,d)) and some(y,controls(y,d))
 and not some(z,entitled(z,d) and controls(z,d)));
```

## 12. Information load — Missing

Galbraith (1974). [Organization Design: An Information Processing View](<https://doi.org/10.1287/inte.4.3.28>).

**Research idea**  Task uncertainty changes information processing needs. Organizations can reduce demand or expand capacity.

**Gap in v1**  Daily slots in v1 bound known tasks. They have no independent measure of unexpected exceptions.

**Operational test**  Compute local shortfalls before and after a hypothetical increase in capacity.

**Result in the supplied example**  A hypothetical addition of two capacity units per site reduces local unmet load from three to one.

**Limit**  Comparable loads, processing rates and task uncertainty need measurement. This is a one-period diagnostic with no queue or substitution.

**Language decision**  Reuse capacity for known tasks. Add an arrival process and queues to simulate uncertainty.

```coven
need exceptions attribute;
need capacity attribute;
assume extra = 2;
show unmet = sum(x,if(exceptions(x)>capacity(x),exceptions(x)-capacity(x),0));
show after = sum(x,if(exceptions(x)>capacity(x)+extra,exceptions(x)-capacity(x)-extra,0));
```

## 13. Differentiation and integration — Proxy

Lawrence & Lorsch (1967). [Differentiation and Integration in Complex Organizations](<https://doi.org/10.2307/2391211>).

**Research idea**  Subsystems can differ in goals, time horizons and orientations while needing integration appropriate to their environments.

**Gap in v1**  A single parallel block cannot establish that differentiated units coordinate.

**Operational test**  Count operating-department pairs with at least one advice nomination in each direction. Then count pairs where the same two people reciprocate.

**Result in the supplied example**  All six department pairs have advice in both directions. Five have a reciprocal dyad.

**Limit**  Membership stands in for differentiation. Reciprocal nominations do not establish effective integration. Collect joint work outcomes and unit orientations.

**Language decision**  Keep groups and relations distinct. Add measures of goals, time horizons and coordination outcomes.

```coven
def first(x) = dept(x)>0 and not some(z,dept(z)==dept(x) and index(z)<index(x));
def linked(x,y) = some(a,dept(a)==dept(x) and some(b,dept(b)==dept(y) and advice(a,b)));
def paired(x,y) = some(a,dept(a)==dept(x) and some(b,dept(b)==dept(y) and advice(a,b) and advice(b,a)));
def pair(x,y) = first(x) and first(y) and dept(x)<dept(y);
show possible = sum(x,count(y,pair(x,y)));
show bothWays = sum(x,count(y,pair(x,y) and linked(x,y) and linked(y,x)));
show sameDyad = sum(x,count(y,pair(x,y) and paired(x,y)));
```

## 14. Satisficing — Missing

Simon (1955). [A Behavioral Model of Rational Choice](<https://doi.org/10.2307/1884852>).

**Research idea**  Search can stop at an acceptable alternative rather than optimizing over everything available.

**Gap in v1**  v1 can script a fixed if-chain. A general comparison needs an ordered set of candidates and an aspiration level.

**Operational test**  Compare the first acceptable option with the highest scored option for a declared threshold.

**Result in the supplied example**  The first adequate option scores 6 while the best scores 9 in the fixture.

**Limit**  A list of options, evaluation order and elicited adequacy threshold are needed. This rule has no learning or changing aspirations.

**Language decision**  A fixed search fits a v1 procedure. Add ordered collections and explicit stopping policies for general search.

```coven
need order attribute;
need quality attribute;
assume threshold = 6;
def accepts(x) = quality(x)>=threshold;
rank first(x) where accepts(x) and not some(y,accepts(y) and order(y)<order(x)) by quality(x);
rank best(x) by quality(x);
```

## 15. Exploration and exploitation — Missing

March (1991). [Exploration and Exploitation in Organizational Learning](<https://doi.org/10.1287/orsc.2.1.71>).

**Research idea**  Fast refinement of current knowledge can crowd out exploration and undermine long-run adaptation.

**Gap in v1**  A finite schedule of known obligations lacks adaptive search, belief updates and an organizational code.

**Operational test**  Compare early and late cumulative performance rankings for two policies.

**Result in the supplied example**  The fixture changes leader across horizons because its outcome numbers were chosen to do so.

**Limit**  A crossover test on invented policy outcomes. It does not generate learning. A closer implementation needs repeated stochastic interaction, feedback and retention.

**Language decision**  Needs a stateful learning model with repeated updates and a stochastic runtime. Endpoint comparisons cannot implement March’s model.

```coven
need early attribute;
need late attribute;
rank short(x) by early(x);
rank long(x) by early(x)+late(x);
```

## 16. Absorptive capacity — Missing

Cohen & Levinthal (1990). [Absorptive Capacity: A New Perspective on Learning and Innovation](<https://doi.org/10.2307/2393553>).

**Research idea**  Prior related knowledge helps an organization recognize, assimilate and apply external knowledge.

**Gap in v1**  Add prior knowledge and successful application as separate observations, independent of network access.

**Operational test**  Cross-tabulate prior knowledge with successful application among exposed records.

**Result in the supplied example**  Among exposed records in the fixture, application occurs in 2/2 trained and 1/2 untrained cases.

**Limit**  Exposure, prior expertise and transfer outcomes need independent coding. The toy table cannot identify a cause or a firm-level capability.

**Language decision**  Add time-indexed knowledge and application events. Model exposure separately from acquisition.

```coven
need exposed attribute;
need prior attribute;
need applied attribute;
show trained = count(x,exposed(x)==1 and prior(x)==1);
show trainedUse = count(x,exposed(x)==1 and prior(x)==1 and applied(x)==1);
show new = count(x,exposed(x)==1 and prior(x)==0);
show newUse = count(x,exposed(x)==1 and prior(x)==0 and applied(x)==1);
```

## 17. Psychological safety — Missing

Edmondson (1999). [Psychological Safety and Learning Behavior in Work Teams](<https://doi.org/10.2307/2666999>).

**Research idea**  Team psychological safety was associated with learning behavior in a field study of 51 teams.

**Gap in v1**  No graph statistic identifies a shared belief. Team measurement and aggregation validity matter.

**Operational test**  Compare the ordering of measured team safety and learning scores, leaving ties out.

**Result in the supplied example**  The example has two concordant pairs and one discordant pair. No field result follows.

**Limit**  Use validated team-level measures, evidence of within-team agreement and an appropriate research design. This toy contrast does not estimate mediation or causal effects.

**Language decision**  Use a validated measurement model outside the core. Never infer psychological safety from network density alone.

```coven
need safety attribute;
need learning attribute;
show concordant = sum(x,count(y,safety(x)>safety(y) and learning(x)>learning(y)));
show discordant = sum(x,count(y,safety(x)>safety(y) and learning(x)<learning(y)));
```

## 18. Rewarding the wrong behavior — Missing

Kerr (1975). [On the Folly of Rewarding A, While Hoping for B](<https://doi.org/10.2307/255378>).

**Research idea**  The conduct an organization rewards may differ from the conduct it says it wants.

**Gap in v1**  v1 can mark a promise complete without evaluating conflicting performance measures.

**Operational test**  Find actions that win more reward while producing a worse result than another available action.

**Result in the supplied example**  One pair of invented actions inverts reward and outcome by five outcome units.

**Limit**  Requires comparable alternatives and explicit reward and objective metrics. An inversion is a design warning, not a prediction of choice.

**Language decision**  Add multiple objective functions and comparisons. Keep the definition of success outside the runtime.

```coven
need bonus attribute;
need outcome attribute;
rank inversions(x,y) where bonus(x)>bonus(y) and outcome(x)<outcome(y) by outcome(y)-outcome(x);
```

## 19. Multitask incentives — Missing

Holmström & Milgrom (1991). [Multitask Principal–Agent Analyses: Incentive Contracts, Asset Ownership, and Job Design](<https://doi.org/10.1093/jleo/7.special_issue.24>).

**Research idea**  Incentives on easily measured work can divert effort from other tasks when effort allocation interacts.

**Gap in v1**  Capacity limits constrain feasible plans. Predicting a response requires a choice rule, payoffs and costs.

**Operational test**  Rank feasible bundles by assumed net payoff under a low and high piece rate. Compare quality of the winning bundles.

**Result in the supplied example**  Raising the piece rate changes the winning bundle from 1 to 3 in the example.

**Limit**  A deterministic finite best response. Risk, monitoring, substitution and the paper’s contract solution are omitted. Costs and feasible alternatives need evidence.

**Language decision**  Use a policy for response to incentives. Endogenous effort, uncertainty and optimal contracts need a richer model.

```coven
need volume attribute;
need care attribute;
need cost attribute;
assume rate = 4;
rank flat(x) by care(x)-cost(x);
rank piece(x) by rate*volume(x)+care(x)-cost(x);
```

## 20. Hidden profiles — Missing

Stasser & Titus (1985). [Pooling of unshared information in group decision making: Biased information sampling during discussion.](<https://doi.org/10.1037/0022-3514.48.6.1467>).

**Research idea**  Groups can overrepresent shared information in discussion even when pooling unique facts would improve the decision.

**Gap in v1**  An atomic decision has no model of who knows a fact and whether it reaches discussion.

**Operational test**  Enumerate all eight speaking subsets of three members. A fact held by all three has seven chances in eight to surface versus four for a fact held by one.

**Result in the supplied example**  Seven of eight possible speaking sets surface the shared fact and four surface the unique fact.

**Limit**  The fixture assumes independent equiprobable speaking and that speakers share everything. No discussion transcripts, preferences or recall dynamics are observed.

**Language decision**  Use separate private and shared information states. A process model needs explicit disclosure and belief updates.

```coven
need speaks pair;
need knows pair;
def heard(s,f) = some(p,speaks(p,s) and knows(p,f));
show shared = count(s,heard(s,M1));
show unique = count(s,heard(s,M2));
```
