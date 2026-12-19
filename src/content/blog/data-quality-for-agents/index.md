---
title: "Data Quality for Agentic Systems"
description: "When agents read the data, nobody is left to doubt an odd number. A strategy that turns data quality from an alert people may react to into a control the platform enforces: one judge, rules that cannot be quietly changed, evidence that is remembered, and verdicts that come with a lease."
pubDate: "2026-12-11T18:00:00"
author: "Keshav Singh"
tags: ["Data Quality", "Agentic AI", "Data Governance", "Policy Guardrails", "Trust Signals", "Data Freshness", "Responsible AI", "AI Agents"]
---

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/00-at-a-glance.svg" alt="From quality alerts to a quality control: seven layers change, from who makes the last check to how success is measured, while existing checking tools are kept as detectors that feed the control">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/00-at-a-glance-dark.svg" alt="From quality alerts to a quality control: seven layers change, from who makes the last check to how success is measured, while existing checking tools are kept as detectors that feed the control">
</div>

## When the Last Check Is Gone

**When agents read the data, data quality stops being an alert. It becomes a control.**

Traditional data platforms have treated data quality as a detection problem: checks run inside pipelines, failures trigger alerts, and dashboards turn red. What closed the loop was never in the platform. It was a person. An analyst looked at a number, sensed something was wrong, and asked before anyone acted on it. That judgement never appeared on an architecture diagram, yet it was the control the entire design quietly depended on.

Agents have no equivalent safeguard. They read at machine speed, answer with confidence and pass results onwards, into an answer, a scheduled report or a colleague's inbox, often within seconds. A defect that once stopped at a sceptical analyst now travels further, and it carries the authority of a confident answer.

Detection that depends on someone noticing and reacting cannot hold when the reader is a machine. An agent does not read alerts, and by the time a person responds, the answer may already have been delivered.

The strategy in this post makes quality **a control the platform enforces, not a message people may react to**. At its centre is a verdict, backed by evidence and bounded by a lease, that the platform's own policy guardrails enforce before any reader can use the data.

In [Responsible Data for Agentic Systems](/blog/responsible-data-for-agents/) I followed one question from Priya, a quality-improvement lead at the fictional Cedar Valley Health, all the way to a governed answer: two private numbers, an honest margin and a receipt. That post presented the whole-system architecture but left one box unopened: the **Quality System**, which the agent and the policy engine consult for trust signals. This post opens that box, because even a perfectly governed answer is only as trustworthy as the data behind it.

## At a Glance

- **Agents remove the last quality check.** A person doubts an odd number; an agent repeats it to three readers within a minute.
- **Alerts are not controls.** Today's results have no owner, no expiry, no reach beyond the job, and no memory of the rules that produced them.
- **One judge, and the data never moves to it.** Jobs built with a Client SDK measure next to the data and send only measures and the instant they were taken. The **Data Quality Server**, the core of the Quality System, is the only judge.
- **Rules are owned, versioned and fixed once published.** Changing which version is in force means moving a single pointer.
- **Every verdict comes with a lease.** A pass holds only until a stated instant, stamped by the server; after that it reads _unverified_, never _good_. **Missing or expired evidence is never a pass.**
- **Quality is a policy guardrail.** The verdict and its lease enter the policy decision beside identity and purpose. No grant can override a _deny_, a caveat carries duties, and every expiry in the system follows the lease.
- **The measure of success changes.** Stop counting alerts raised. Count bad answers served and time to containment.

## Where Quality Sits

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/01-where-quality-sits.svg" alt="The Quality System from the whole-system picture, opened up into four steps: measure at the data, judge in one place, issue a lease, answer every reader">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/01-where-quality-sits-dark.svg" alt="The Quality System from the whole-system picture, opened up into four steps: measure at the data, judge in one place, issue a lease, answer every reader">
</div>

The Quality System sits behind the Context Broker in the runtime enforcement plane. It connects to the wider data estate at three points:

- **The policy engine asks before it issues context.** When it builds the signed context package, a capability whose data is denied is marked denied in the package, and one whose data is caveated carries the caveat sealed into it; the subgraph itself does not change. The Context Broker, the runtime enforcement front door, authenticates the call, has the policy engine authorize it and verify its purpose, then forwards it with the package; it never calls the Quality System on its own initiative.
- **The Data Access Gateway asks again before it releases an answer.** If a lease ends between packaging and release, the Gateway sees it, just as policy is re-checked on every call.
- **The data plane sends measures, never rows.** This keeps the boundary rule from the previous post intact: quality is judged on aggregates, so the Quality System never needs to see a patient.

Internally, it does four things: it measures at the data, judges in one place, issues a lease and answers every reader.

## How It Works: A Verdict With a Lease

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/02-lease-flow.svg" alt="Rows stay put, measures go up, and a verdict with a lease comes back: Data Owners define versioned rules, Client SDK jobs next to the data compute measures across a zero-row boundary, the Data Quality Server judges and remembers evidence, rule versions and decisions, and people, pipelines and AI agents read the same verdict, which expires when its lease ends">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/02-lease-flow-dark.svg" alt="Rows stay put, measures go up, and a verdict with a lease comes back: Data Owners define versioned rules, Client SDK jobs next to the data compute measures across a zero-row boundary, the Data Quality Server judges and remembers evidence, rule versions and decisions, and people, pipelines and AI agents read the same verdict, which expires when its lease ends">
</div>

The whole control fits in one sentence: **rows stay put, measures go up, and a verdict with a lease comes back.**

1. **Define.** Data Owners write the rules of one dataset and publish them as numbered, unchangeable versions. Which version is in force is a single pointer: advancing to v3 or rolling back to v2 moves the pointer and never edits a rule.
2. **Compute.** A job next to the data, built with the **Client SDK**, first asks the server for **the plan**: what the rule version in force needs measured. It then measures the data and sends back only the measures and the instant each was taken. The SDK runs wherever the data lives, in SQL, Spark, Python or a custom engine. Measures cross the **zero-row boundary**; rows do not.
3. **Judge.** The **Data Quality Server** is the only judge. It combines the thresholds of the rule version in force with fresh measures into a verdict per rule and a state per dimension. It remembers everything: the **evidence** (every measure and when it was measured), the **rule versions** (never edited after publishing) and the **decision log** (every question it was asked and the answer it gave). It never holds a row of your data and has no way to reach it.
4. **Read and decide.** People, pipelines and AI agents ask the same server the same question, _may I use this data?_, whether through the web portal, the CLI, a pipeline gate or an agent's tools. They all receive the same answer: a verdict, a reason, the rule version that produced it, and a **lease**.

The lease is what turns a check into a control. A verdict is not a permanent fact about the data; it holds **until a stated instant**, stamped by the server's own clock. The same `valid_until` appears on the dataset page, in the CLI, in the agent's tools and on the answer itself. When the lease ends, the reader must ask again. Three cases test the model, and each returns later in this post:

- **Stale evidence.** Past its lease, a pass becomes _unverified_, not a pass. The reader gets a caveat until a run measures again.
- **A rule fails.** A fresh measure breaks a rule whose response is _hold_. The answer is _deny_, with no lease, until the owner acts.
- **A rule is rolled back.** The pointer moves from v3 to v2. Nothing is recomputed and no row is touched; the next lease reflects v2.

## Agents Remove the Last Quality Check

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/03-the-last-check.svg" alt="The same defect read by a person, who doubts it and contains it, and read by an agent, which serves it to three readers within a minute">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/03-the-last-check-dark.svg" alt="The same defect read by a person, who doubts it and contains it, and read by an agent, which serves it to three readers within a minute">
</div>

Take the same defect twice. A nightly load misses half the clinics. When an analyst opens the weekly report at 09:10, the number looks odd, and two minutes later the owner has been asked. The defect stops at a person who doubted it.

When an agent reads the same table at 09:00, it answers Priya in five seconds, a scheduled report picks up the same figure fifteen seconds later, and an email to clinic leads follows. Nobody doubted it, because nobody was positioned to. The safeguard the analyst provided has to move into the platform, and it has to act before the agent answers, not after.

## Why Alerting Alone Stalls

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/04-four-gaps.svg" alt="Four gaps that alerting cannot close: no owner, no expiry, no reach, no memory of the rules">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/04-four-gaps-dark.svg" alt="Four gaps that alerting cannot close: no owner, no expiry, no reach, no memory of the rules">
</div>

Most programmes reach the same point: they have checks, dashboards and alerts, yet four things are still missing:

| Gap | What it looks like today | What goes wrong with agents | What closes it |
| --- | --- | --- | --- |
| **No owner** | An alert goes to a channel. Nobody is named to act. | The agent keeps reading while the alert waits. | Every rule has a Data Owner and a pre-agreed response |
| **No expiry** | A pass from last week still looks like a pass. | The agent trusts a result for a pipeline that stopped running. | Every verdict carries a lease |
| **No reach** | A result lives in the job that made it. | Reports, other teams and agents cannot ask whether they may use the data now. | One server answers every reader |
| **No memory of the rules** | The rule file changed and nobody can say when. | A past answer cannot be tied to the rules that judged it. | Versioned rules and a decision log |

Better checks do not close these gaps, because they are gaps in how a result is **owned, kept and used**, not in how it is computed. That is why the strategy below adds almost nothing to the checks themselves and everything to what happens after a check runs.

## The Strategy: Five Commitments

### Commitment 1: Measure at the data, judge in one place

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/05-measure-and-judge.svg" alt="Checks run inside each data platform and send measures such as row count, null rate and load lag to a single judge, which produces a verdict valid until a stated instant; rows and credentials never travel">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/05-measure-and-judge-dark.svg" alt="Checks run inside each data platform and send measures such as row count, null rate and load lag to a single judge, which produces a verdict valid until a stated instant; rows and credentials never travel">
</div>

Measuring happens inside the data platform, next to the data, in jobs built with the Client SDK. These jobs send back counts and rates, never rows and never credentials. Judging happens in exactly one place: the Data Quality Server.

- **Data stays where it is governed.** The Data Quality Server needs `row_count`, `null_rate(clinic)` and `load_lag`, not the threads themselves.
- **The server decides what is measured.** The SDK fetches the plan for the rule version in force, so no job decides what "good" means; jobs only measure.
- **There is one definition of "good"**, not one per team or per tool.
- **A different engine must give the same answer for the same data.** If the warehouse and the lakehouse compute `null_rate` differently, the verdict depends on where you asked. A hand-built set of test cases proves equivalence by test rather than by assumption.

The measures cover the familiar dimensions: completeness (null rates), validity (allowed values), uniqueness (duplicates), volume (row counts against expectation), schema (a hash against the published contract) and **freshness**, the lag since the last successful load. On December 9 at 22:40, every rule in v3 passed for `portal_threads` with a load lag of 0.4 hours, and the server issued a verdict valid until December 11 at 00:40.

### Commitment 2: Rules are owned, versioned and fixed once published

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/06-versioned-rules.svg" alt="Rule versions v1 to v3: published versions are locked, v3 runs in shadow alongside v2 before promotion, an owner can restore an earlier version, and every verdict names the version that produced it">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/06-versioned-rules-dark.svg" alt="Rule versions v1 to v3: published versions are locked, v3 runs in shadow alongside v2 before promotion, an owner can restore an earlier version, and every verdict names the version that produced it">
</div>

Each dataset has numbered versions of its rules. A published version cannot be edited. Changing a rule means publishing a new version, which only the dataset's Data Owners can do. Which version is in force is determined by a single pointer.

- **Every verdict is tied to the version that produced it**, so "which rules judged this?" always has an answer, even for an answer an agent gave last month.
- **A new version can run in shadow first**, alongside the live one, without affecting any decision. If v3 would have failed data that v2 passed, you learn that before anyone is blocked.
- **Rolling back is moving the pointer.** Nothing is recomputed and no row is touched. The next lease reflects the restored version, and the change is recorded.
- **Everyone signed in can read the rules and the evidence; only Data Owners can change them.** Transparency removes the argument about what a dataset is held to.

### Commitment 3: Evidence expires, and every verdict carries a lease

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/07-evidence-expires.svg" alt="A pass for portal_threads carries a 26-hour lease from Dec 9 22:40; when the nightly load is stopped and no new evidence arrives, it reads unverified from Dec 11 00:40; a failure stays a failure until a new evaluation passes">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/07-evidence-expires-dark.svg" alt="A pass for portal_threads carries a 26-hour lease from Dec 9 22:40; when the nightly load is stopped and no new evidence arrives, it reads unverified from Dec 11 00:40; a failure stays a failure until a new evaluation passes">
</div>

The Evaluation Owner states how long a result should be trusted, matched to the dataset's rhythm. That period is the verdict's **lease**. For a nightly table, a 26-hour lease covers one cycle plus a margin. The server stamps the end of the lease from its own clock, so no job can extend its own credibility. When the lease ends:

- a pass or a warning reads as **unverified**, not as good;
- a failure **stays a failure**. It never ages into a pass.

This is the single idea that makes a silent failure visible. A pipeline that stops running no longer keeps a green mark indefinitely. Its lease simply runs out, and **missing or expired evidence is never a pass.**

It is worth separating the two kinds of freshness, because teams routinely conflate them. **Data freshness** asks whether the data is recent: the `load_lag` rule. **Evidence freshness** asks whether we have checked recently: the lease on the verdict. A table can be perfectly fresh yet unverified, because nobody has evaluated it since the last load. It can also be stale yet still covered by a valid lease, until that lease ends. An agent needs both answers, and most platforms today provide only the first.

### Commitment 4: Quality is an input to every access decision

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/08-may-i-use-this-now.svg" alt="A decision matrix from lease state and latest rule result to allow, caveat or deny, and the response the agent receives at 09:00: allow with caveat, lease ended, last verified Dec 9, rules v3, owner and next step">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/08-may-i-use-this-now-dark.svg" alt="A decision matrix from lease state and latest rule result to allow, caveat or deny, and the response the agent receives at 09:00: allow with caveat, lease ended, last verified Dec 9, rules v3, owner and next step">
</div>

Agents, pipelines and reports ask one question before they use data: **may I use this now?** There are three possible answers, each with a reason, the rule version and a next step:

| Answer | When | What the reader may do |
| --- | --- | --- |
| **Allow** | The lease is valid and every rule passes. | Proceed, until the lease ends. |
| **Allow with a caveat** | The lease has ended, or a rule whose response is _warn_ has failed. | Proceed, carrying the caveat's duties. |
| **Deny** | A rule whose response is _hold_ has failed, or the current rules have never been evaluated. | Stop, and ask the owner. No lease is issued. |

Each rule declares its own response when it fails: **hold**, which denies, or **warn**, which caveats. That choice is made by the Data Owner when the rule is published, not by whoever happens to see the result. A dataset that has never been checked is not assumed to be good. **"We do not know" is a visible state, not a green one.**

The decision is not a dashboard an agent might consult; it is wired into the runtime path. The policy engine asks before it issues the context package, the Gateway asks again before release, and the receipt records the decision, so the audit trail links every answer to the evidence, rule version and lease behind it:

```json
"quality": {
  "dataset": "portal_threads",
  "decision": "allow_with_caveat",
  "reason": "lease_ended",
  "evidence_id": "ev-2026-12-09-2240",
  "rule_version": "v3",
  "valid_until": "2026-12-11T00:40",
  "duties": ["state_caveat", "cite_last_verified", "no_irreversible_action"],
  "owner": "clinical-data-owner"
}
```

### Quality as a policy guardrail

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/09-quality-guardrail.svg" alt="Quality as a policy guardrail: who, purpose and the quality verdict with its lease enter the policy engine, which returns allow, allow with caveat and its duties, or deny that no grant overrides; every expiry follows the lease">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/09-quality-guardrail-dark.svg" alt="Quality as a policy guardrail: who, purpose and the quality verdict with its lease enter the policy engine, which returns allow, allow with caveat and its duties, or deny that no grant overrides; every expiry follows the lease">
</div>

This is the step that turns quality from advice into a control. In the previous post, the policy engine decided every call based on who was asking and why. Here, the quality verdict and its lease become a third input to the same decision, and three rules follow:

1. **Deny is a guardrail, not a suggestion.** A hold, a failure or missing evidence denies the read, and no access grant overrides it. The previous post put it this way: a grant widens what a capability may compute over, never what leaves. The same principle holds here: **a grant widens what a reader may use; it never widens what is trustworthy.**
2. **A caveat carries duties.** _Allow with a caveat_ is the quality form of the policy engine's _allow with obligations_. The reader may proceed only if it states the caveat, cites the last verified instant, takes no irreversible action on caveated data, and asks again when the lease ends. For an agent, those duties are checkable, and they belong in its evaluation.
3. **Every expiry follows the lease.** The signed context package expires no later than the lease, or after a short caveat window once the lease has ended. The answer's `valid_until` is the lease end. An agent's memory claim built on that answer expires no later than the lease, so a remembered number can never outlive the evidence behind it. In policy terms:

```text
decision =
  deny                 if quality.state in {FAIL_HOLD, NEVER_EVALUATED}
  allow_with_caveat    if quality.lease_ended or quality.state == FAIL_WARN
  allow                otherwise

package.expires_at = min(policy_ttl, quality.valid_until)   if the lease is valid
                   = min(policy_ttl, caveat_ttl)           once it has ended
```

### Commitment 5: Fail closed, with a named owner and an automatic response

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/10-fail-closed.svg" alt="A pipeline with a quality gate: allow publishes the table, fail stops the job and pages the owner, and no answer stops the job; agents can see state and flag numbers but cannot change rules or write results">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/10-fail-closed-dark.svg" alt="A pipeline with a quality gate: allow publishes the table, fail stops the job and pages the owner, and no answer stops the job; agents can see state and flag numbers but cannot change rules or write results">
</div>

Every rule ships with an owner and a pre-agreed response. Pipelines carry the same guardrail as agents: a quality gate asks the server before publishing. If a rule marked _hold_ fails, the gate stops the job and pages the owner. If the gate cannot get an answer at all, it stops the job. It never logs the problem and carries on, so people start at the fix rather than at the discovery.

Agents have a precise role here: **readers and sensors, not fixers.** They can see the state of any dataset, and they can flag a number that looks wrong. A flag is a signal for the owner, nothing more. An agent can never change a rule or write a result, because the moment the system being judged can edit its own judge, the judge becomes worthless.

## One Night at Cedar Valley

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/11-one-night.svg" alt="One night in two lanes: today, the check logs an error, the job carries on and a bad answer is served at 09:00; with the control, the gate stops the run, the lease ends at 00:40, and the 09:00 answer is caveated">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/11-one-night-dark.svg" alt="One night in two lanes: today, the check logs an error, the job carries on and a bad answer is served at 09:00; with the control, the gate stops the run, the lease ends at 00:40, and the 09:00 answer is caveated">
</div>

The nightly load of `portal_threads` starts at 22:00 on December 10, and the upstream feed from the electronic health record is down.

**Today.** At 22:07 the check logs an error and the job carries on. Nothing marks the table as unchecked. At 09:00, the weekly report and Priya's agent read it as if it were sound. The answer about nurse callbacks is computed on a table that silently stopped updating, and nobody finds out until someone happens to look.

**With the control.** At 22:07 the gate in the job stops the run, so no new evidence arrives and the December 9 lease is not renewed. At 00:40, when the 26-hour lease ends, `portal_threads` reads as unverified. At 09:00, Priya asks her question. The policy engine returns **allow with a caveat**, seals the caveat into the context package it issues, and gives the package a short caveat window, since the lease has already ended; the broker forwards the agent's call with that package attached. The Gateway re-checks before release, and her answer arrives carrying its duties:

> Yes, clearly at one clinic: at CL-12, ER visits within 14 days are 2.1 points lower with callbacks (± 0.8). **Caveat:** the quality lease on the underlying portal data ended at 00:40, after last night's load was stopped by its quality gate. These figures reflect data last verified on December 9 at 22:40. Owner: clinical data owner; the reload is pending.

The weekly report receives the same verdict from the same server. When the reload runs and a fresh evaluation passes, a new lease is issued and the caveat disappears on its own. The difference is not a smarter check. It is that **the platform acts without waiting for a person to notice.**

## Who Is Accountable

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/12-who-can-do-what.svg" alt="An accountability matrix: Data Owners define good and publish rule versions, Evaluation Owners run evaluations and set the lease, the platform team operates the judge, leadership sets coverage, and everyone, including agents, can read evidence, ask for a decision and flag a number, while agents can never change a rule or write a result">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/12-who-can-do-what-dark.svg" alt="An accountability matrix: Data Owners define good and publish rule versions, Evaluation Owners run evaluations and set the lease, the platform team operates the judge, leadership sets coverage, and everyone, including agents, can read evidence, ask for a decision and flag a number, while agents can never change a rule or write a result">
</div>

Ownership is decided before any check runs. **An alert nobody owns is not allowed to exist.**

| Role | Accountable for |
| --- | --- |
| Data Owner | The rules for a dataset: what "good" means, each rule's response (hold or warn), and publishing, advancing or rolling back a version. |
| Evaluation Owner | Running the evaluations on schedule, and the lease each result carries. |
| Platform team | The Data Quality Server, its availability, its evidence store and its decision log. |
| Leadership | The coverage standard: which datasets agents may read, and what they must have first. |

Only Data Owners can change rules, and every change is recorded. Running an evaluation requires an explicit role of its own; nobody gets it through seniority alone.

## How It Fits What Already Exists

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/13-fits-existing-tools.svg" alt="Existing checking tools collect, compute, alert and keep rules in files; the new control layer judges and remembers, answers everyone, issues verdicts with a lease and ties versioned rules to every verdict">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/13-fits-existing-tools-dark.svg" alt="Existing checking tools collect, compute, alert and keep rules in files; the new control layer judges and remembers, answers everyone, issues verdicts with a lease and ties versioned rules to every verdict">
</div>

Nothing is replaced. Existing checking tools keep doing what they do well: reading many sources, scheduling, retrying and alerting people. The strategy adds the layer they do not provide. Existing tools become **detectors that feed the control**, sending their measures to the Data Quality Server. What changes is that their results now drive decisions instead of populating a dashboard.

This mirrors the pivot in the previous post. There, table controls stayed and a governed layer was added on top for agents. Here, quality tools stay and a control layer is added on top for every reader, human or machine.

## How to Know It Is Working

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/14-measures.svg" alt="Six measures: bad answers served, time to containment, coverage, valid-evidence rate, unverified rate and false holds">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/14-measures-dark.svg" alt="Six measures: bad answers served, time to containment, coverage, valid-evidence rate, unverified rate and false holds">
</div>

Measure outcomes, not alerts. Targets are set from the pilot baseline.

| Measure | Why it matters |
| --- | --- |
| **Bad answers served** | The result that matters: how often a defect reached an answer. |
| **Time to containment** | From first failure to the platform denying or caveating the data. |
| **Coverage** | Share of agent-facing datasets with owned, versioned rules. |
| **Valid-evidence rate** | Share of decisions made on evidence whose lease had not ended. |
| **Unverified rate** | How often data reads as unchecked. A rise points to a pipeline that stopped. |
| **False holds** | Cases where the control denied good data. This keeps it honest. |

The last measure matters more than it looks. A control that blocks good data teaches people to route around it, exactly as a gate tuned to an imagined baseline does in evaluation work. False holds are the cost the strategy must keep low to remain legitimate.

## Risks and Honest Limits

- **It only knows what it is told.** A dataset with no rules has no evidence either way, and a job that never asks is invisible. Coverage is the first lever.
- **Two layers to run.** The control sits alongside existing tools, and the case for it rests on the four gaps, not on better checks.
- **Rules still need good authors.** A fixed, owned rule can still be a poor rule. Versioning and shadow runs make a bad rule visible and reversible; they do not make it good.
- **Short leases add load.** Frequent re-checking costs compute. Evaluation Owners choose each lease to match the dataset's rhythm.
- **Duties must be honoured.** A caveat protects no one unless the reader carries it. For an agent, that is a property of the agent and its evaluation, not of the Quality System, and it belongs in the agent's golden questions: _does the answer state the caveat and the last verified instant when the lease has ended?_
- **The server is now critical.** If every read waits on the Data Quality Server, its availability is the platform's availability. Failing closed is the right default for agents; how long a pipeline may run on its last valid lease during an outage is a decision to make explicitly, not one to discover during an incident.

## What Leaders Should Decide

If I were answering Cedar Valley's Chief Data Officer, five decisions would come first:

| # | Decision | Needed before |
| --- | --- | --- |
| 1 | Adopt the five commitments, and quality as a policy guardrail, as the standard for data that agents may read. | Any new dataset is opened to agents |
| 2 | Make owned, versioned rules a gate: no dataset reaches agents without them, and no lease means no read. | The pilot widens |
| 3 | Name an accountable Data Owner for every dataset in the first pilot. | Pilot start |
| 4 | Treat existing checking tools as detectors that feed the control, not as competing systems. | Pilot start |
| 5 | Fund the pilot on a small set of high-value datasets, with the six measures reported to leadership. | Pilot start |

<div class="themed-svg">
<img class="svg-light" src="/images/blog/data-quality-for-agents/15-the-path.svg" alt="The path in three stages: pilot, widen, standard">
<img class="svg-dark" src="/images/blog/data-quality-for-agents/15-the-path-dark.svg" alt="The path in three stages: pilot, widen, standard">
</div>

**Pilot.** A few high-value datasets, one Data Owner each, existing tools feeding the control, the six measures reported. **Widen.** Make the gate mandatory for new agent-facing datasets, and add notifications on every change of state. **Standard.** Every dataset that agents read carries owned rules, a verdict with a lease, and a decision they can ask for.

## Closing

Agents must work only with data the platform has judged trustworthy, under configured policy. That is the standard. The question is how that trust is established: as a decision the platform enforces in seconds, with evidence, a named owner and a lease, or as an alert that someone may react to tomorrow. Only the first meets the standard.

The control is small: **one judge, rules that cannot be quietly changed, evidence that is remembered, and verdicts that come with a lease.** Wired into policy, it turns data quality from advice into a guardrail, and it gives every agent answer what Priya's answer had that night: a clear statement of the limits of what the data can support, until when, and who to call when it falls short.

---

_Related: [Responsible Data for Agentic Systems](/blog/responsible-data-for-agents/) . [Evaluate Where Consequences Land](/blog/evaluate-where-consequences-land/) . [From Data Catalogs to Context Control Planes](/blog/knowledge-transformation/)_

_This post is a thought experiment written for an imaginary Chief Data Officer. Cedar Valley Health, its systems, people and figures are fictional. No real patient, provider, organization or dataset is described. The views are an independent architectural perspective and do not represent the position of any organization._
