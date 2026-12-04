# Attrition Risk

**Status:** present. This is a bonus feature from the CDC's Section 3 bonus list ("Prédiction d'attrition : membres à risque d'inactivité — modèle ML simple").

**What question it answers:** how closely does an *active* member's profile resemble the members who have already gone inactive? It is shown as an "Attrition risk" card on the member profile page.

**What it does not answer:** whether a member *will* go inactive by a given date. It is a similarity indicator, not a forecast in time, for the reason given below.

## Why it is not a real forecast

A true forecast needs a timeline like this:

```
join ... [ features measured here ] | cutoff | [ label: active in the next 90 days? ] ... today
```

The schema cannot support it:
- `members` stores only **cumulative counters**, such as `events_attended`, plus `join_date` and `last_activity_date`.
- `activity_log` exists but is **empty**. The only generator, `backend/scripts/generate_activity_log.py`, produces random dates that don't match the counters.

So the features "as of a past cutoff" cannot be reconstructed. Rather than fake a timeline, the model compares profiles at a single point in time, `REFERENCE_DATE`. If dated activity history is ever collected, a temporal version becomes possible.

## Label

A member is **inactive** when `last_activity_date` is missing or more than `INACTIVITY_THRESHOLD_DAYS` (90) days before `REFERENCE_DATE`. This is the same rule as `/stats/overview`. On the seeded data, 34 of 45 members are inactive.

## Features, and what is deliberately excluded

The features are:
- `events_attended`
- `committee_roles`
- the number of certifications
- the number of skills
- `travel_grant_applications`
- `tenure_days` (`REFERENCE_DATE − join_date`)
- `year` (one-hot)
- `specialty` (one-hot)

**Excluded because they leak the label:**
- `last_activity_date`: it *is* the label.
- `engagement_score` and `raw_score`: both contain the −1 inactivity penalty.
- `is_inactive`: a stored copy of the label.

`tests/test_attrition_model.py` checks this. It changes every one of these columns and asserts that the feature frame stays identical.

## Who is scored

- **Already inactive:** no prediction (`status: already_inactive`).
- **Joined less than 90 days before `REFERENCE_DATE`, or in the future:** excluded from training and from scoring (`insufficient_history`). A member this new *cannot* be inactive under the 90-day rule. Keeping them would teach the model that "new = safe".
- **Fewer than 10 eligible training members, or fewer than 5 in either class:** the model refuses to train (`insufficient_data`).

## Method

The code is in `backend/app/attrition.py`, and the route is `GET /members/{id}/attrition-risk`.

1. Standardize the numeric features and one-hot encode `year` and `specialty`.
2. Train a `LogisticRegression(class_weight="balanced")`. The weighting compensates for the ~3:1 inactive/active imbalance.
3. **Leave-one-out:** the model that scores a member is trained on every eligible member *except* that member.
4. **Quality:** run 5-fold stratified cross-validation on the same training set. It reports the AUC and the accuracy, with the accuracy of always guessing the majority class shown beside it.
5. **Factors:** for each feature, compute `coefficient × standardized value`. The top 3 that push *toward* inactive are returned. For numeric features, the output also says whether the member is above or below average.
6. **Band:** low < 0.33 ≤ medium < 0.66 ≤ high. These thresholds were invented; see [constants.md](../constants.md).
7. Everything is refit on every request with `random_state=42`, like clustering. Nothing is persisted.

## Current quality (seeded data, 2026-09-18)

These figures come from scoring member 1, with the model trained on the other 44 members:

| Metric | Value | For comparison |
|---|---|---|
| Cross-validated AUC | 0.64 | 0.50 = chance |
| Cross-validated accuracy | 66% | 77% for always guessing "inactive" |

The **AUC** is the relevant metric for a ranking indicator. At 0.64 the model is weak but better than chance. The card shows a warning whenever it falls below 0.6.

The **accuracy** sits below the majority baseline by construction. Balanced class weights trade accuracy for noticing the minority class. It is displayed anyway so nobody reads the probability as more reliable than it is.

Some of the learned directions are counter-intuitive. For example, more committee roles push *toward* inactive. That is what 44 rows of synthetic data say. It is not a finding about real members.

## Privacy

A per-member risk estimate is an inference that no member consented to. It carries the same disclosure concern as the [collaboration graph](collaboration-graph.md), so it sits behind `require_officer` like every member route.

## Frontend

`frontend/src/components/AttritionRiskCard.jsx` is a pure presentation
component — it owns none of the band thresholds or scoring logic, only how
to render whatever `status`/`risk_level`/`top_factors` the endpoint returns.
`MemberProfilePage.jsx` fetches `/members/{id}/attrition-risk` and passes the
response straight through as `data`. Three non-`predicted` statuses
(`already_inactive`, `insufficient_history`, `insufficient_data`, see "Who is
scored" above) each render as a plain explanatory message instead of the
prediction UI; `AttritionRiskCard.test.jsx` covers all four states.
