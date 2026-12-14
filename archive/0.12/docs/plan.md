# Acceptance tests for the enterprise edition

Chosen before implementing the new solver. These are local engineering goals. No empirical holdout or organizational outcome is claimed. The four examples describe one fictional customer onboarding. Each answer must have a small explanation that can be checked without inspecting a score. All positive schedules must reconstruct legal calendars. Never award partial success for silently dropping an existing promise.

| Version | Manager's decision | Cheap shortcut | Check |
| --- | --- | --- | --- |
| 0.8 | Agree on the facts | Treat missing evidence as a zero | Type-check names, time ranges and quantities. Expose uncertainties. Keep the previous runner. |
| 0.9 | Let two teams transfer an account | Check only the final owner | Inspect every in-scope workday for gaps, overlap and incomplete evidence. Check all pairs of handoff dates. |
| 0.10 | Let a manager sign a purchase | Inspect each line separately | Aggregate one declared commitment, preserve requester independence, test authority, available funds and bid evidence. Check boundary values and unknown evidence. |
| 0.11 | Commit to a launch date | Add up the longest dependency chain and ignore contention | Schedule every job with actual capacity and deadlines. Return the earliest alternative for the target without moving any other deadline. Compare to a brute-force solver on small instances. |
| 0.12 | Buy backup training before a known absence is reported | Count names on each task | Search all course bundles. Each candidate must work at full staffing and under each listed single absence, with rescheduling after the absence becomes known. Independently check minimum hours. If over budget, report the shortfall. |

Tests also compare the independent scheduler and the portfolio solver on changed durations, available dates, deadlines, capacities and qualifications. Preserve failures, report explored alternatives and refuse to return a verdict on search exhaustion. The public anchors check selected rules and published worked examples. They do not validate the fictional inputs. No authority, staffing or spending changes occur outside the model.
