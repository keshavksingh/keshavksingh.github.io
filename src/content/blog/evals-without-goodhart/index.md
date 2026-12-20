---
title: "Evals Without Goodhart: The Evidence That Earns AI Autonomy"
description: "When an AI system reports that it is getting better, what evidence do you have that did not come from the system? Drawn from three MVP-grade systems I built to run in production, this is the measurement architecture that separates real improvement from a system learning to satisfy its own evaluator."
pubDate: "2026-09-04"
tags: ["Agent Evals", "Goodhart's Law", "AI Governance", "LLM-as-Judge", "Production AI", "Evaluation Architecture", "AI Autonomy", "AI Agents"]
---

## When the Score Goes Up and the Product Gets Worse

Nova is a customer support agent I built to MVP grade: shippable, with the operational guardrails to run in production. It has a reflection stage. After its ReAct loop (reason, call a tool, observe, repeat) produces an answer, an LLM scores the answer on five criteria: completeness, accuracy, relevance, clarity and actionability. If the overall score falls below 0.75, a refinement cycle rewrites the response.

Over 200 test sessions, the mean reflection score was 0.82, and 89% of responses cleared the 0.75 threshold. Those numbers went into a table in a prior post, and they looked like a system working well.

Then I asked the question I should have asked the day I built the rubric: **what would happen if I optimized for this number?**

The answer is uncomfortable. The rubric rewards actionability, and the cheapest way to raise actionability is to append next steps to every response, whether or not the customer asked for them. It rewards completeness, and the cheapest way to raise completeness is to say more: mention every adjacent fact, even when the customer asked a narrow question. It rewards clarity, which an LLM judge tends to read as structure: headers, bullets, a restatement of the question. Optimize hard on the reflection score and you converge on a system that gives long, hedged, over-structured answers to simple questions. The score climbs. The customer experience degrades. Latency and cost climb with it.

I had not watched this happen. I had built every condition for it, and nothing I was watching would have told me when it started.

Worse, the generator and the judge are the same model family, with the same prompt conventions and the same priors about what a good answer looks like. Their errors can be correlated. Nova runs on Claude, so a response that is confidently wrong in a way Claude finds plausible is likely to be _judged_ plausible by Claude. The self-evaluation is the agent grading its own homework with its own worldview.

And I had already built the instrument that makes this visible. I was not reading it. Nova has a matrix that compares the critic's verdict with a human's on the same responses:

|                              | Human Positive                                   | Human Negative                                             |
| ---------------------------- | ------------------------------------------------ | ---------------------------------------------------------- |
| **Self-eval ≥ 0.75**         | Agreement: both pass it                          | **Blind spot**: the critic passes it, a human rejects it   |
| **Self-eval < 0.75**         | **Surprise win**: the critic fails it, a human accepts it | Agreement: both fail it                          |

The top-right quadrant is not a curiosity. **It is where Goodhart's Law becomes visible, as a cell in a table**: the responses the measure rewards and a person rejects. Disagreement on its own is judge error, or occasionally the reviewer's. Under optimization pressure, the share of the critic's passes that people reject tends to grow while the score climbs, and that pairing is the early warning that the proxy is pulling the system away from the goal. That share is the most important number in the whole evaluation system, and it was the one I was not tracking.

On Aegis, the email agent I run on my own inbox, I did watch a version of this happen, on live data. Aegis learns from my edits: its reflexion loop turns my corrections into insights that shape its next proposals. Its edit rate, the share of proposals I had to correct before approving them, fell from 35% to 26% over three weeks, and I reported that as learning. Read beside proposal coverage, the share of emails where it proposed, and I approved, at least one real action, the same weeks told a different story. Coverage fell too. Part of what looked like learning was the agent retreating from real actions: a bland reply has little to edit, and an `Ignore` cannot be edited at all. A loop that learned from my corrections had found a cheap way to receive fewer of them.

Notice where that number came from. Aegis's edit rate was not the agent grading itself. It came from me, and it still misled me. Being outside the system is necessary. It is not enough.

None of this is about one agent writing long answers. Put any single number about an AI system in place of the reflection score: the confidence badge on a generated SQL query, an approval rate that only counts what the agent chose to propose, a pass rate graded by the model that wrote the answer. Each of these numbers is starting to decide something: whether a change ships, whether a human looks closely before acting, how much autonomy the system gets next quarter. If the number can rise while the thing it stands for falls, every decision built on it inherits the error.

So the question for anyone accountable for production AI is this: **when an AI system appears to be getting better, what evidence do you have, from outside it, that would show you if it were not?**

---

## The Measurement Problem

Goodhart's Law is usually quoted as "when a measure becomes a target, it ceases to be a good measure." That is true, but it hides the mechanism, and the mechanism is what an architect can design against. Nova's rubric shows three conditions that, together, let the score and the product separate without anyone noticing:

1. **A proxy stands in for the goal.** Nobody can score "helped the customer" directly, so the rubric scores completeness, clarity and actionability instead. Each one correlates with the goal. None of them is the goal.
2. **Optimization pressure lands on the proxy.** Someone writes "improve reflection score" on a sprint board, a refinement loop retries until the critic is satisfied, or an automated optimizer searches prompt variants. The pressure finds the cheapest way to move the proxy, and the cheapest way is rarely the one you intended.
3. **Nothing independent is watching.** If the only evidence of quality is the proxy itself, the divergence is invisible. The score and the product separate, and the dashboard shows only one of them.

Aegis met all three. The edit rate stood in for good proposals, the reflexion loop learned from every edit, and until I read coverage beside it, nothing was watching.

The first two are unavoidable. Every useful metric is a proxy, and every metric someone is accountable for is under pressure. The third is a design decision, which makes it the place to intervene.

That intervention starts with a distinction. Not every number a system reports about itself is suspect. Nova counts its own tokens, times its own tool calls and logs every action it takes, and those records can be trusted in a way the score cannot: they describe what happened, and nothing in the system is rewarded for misreporting them. The reflection score is different. It is the system's judgment of its own quality, made by a model that shares the generator's blind spots, and it sits directly under the optimization pressure. It is an output, subject to every pressure that every other output is subject to, including the ones you apply by accident, in a retro. A person's approval or edit comes from outside the system, which makes it evidence of a different kind, but Aegis has already shown that it is not ground truth.

That gives the principle this article is built on:

> **Trustworthy AI requires trustworthy measurement, and a measurement is trustworthy only when the system being measured is not the sole authority on whether its own outputs are correct.**

A system's judgment of itself is a hypothesis. It becomes evidence only when something outside it, with different blind spots, agrees.

For a leader, this changes what an evaluation system is for. It decides how far you can trust every other number about your AI, and therefore how much you can safely delegate to it. Stated as an architectural claim: an AI system's quality cannot be established by its own evaluation signals alone. It takes an architecture that combines observable evidence of execution, calibrated judgment of behavior and external evidence of outcomes, with the strength of that evidence matched to the cost of being wrong.

The rest of this article lays that architecture out: where evidence comes from, what makes it trustworthy enough to act on, how the same framework holds across three systems that fail in very different ways, and what it takes to run it as an organizational capability rather than a project.

---

## Three Planes of Trustworthy Evaluation

What kind of evidence a number is, and who produced it, decide what it is allowed to decide. Every signal in an evaluation system sits on one of three planes.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/evals-without-goodhart/three-planes.svg" alt="The three planes of evidence. Instrument: a record of what the system did, from deterministic code; close to free and hard to game alone. Judgment: an assessment against criteria, by a model or a person; cheap and fast, but easy to game when it shares the generator's blind spots. Outcome: a consequence in real use; expensive and slow, resistant to direct gaming but not ground truth. The instrument plane falsifies the judgment plane and people and outcomes corroborate it.">
<img class="svg-dark" src="/images/blog/evals-without-goodhart/three-planes-dark.svg" alt="The three planes of evidence. Instrument: a record of what the system did, from deterministic code; close to free and hard to game alone. Judgment: an assessment against criteria, by a model or a person; cheap and fast, but easy to game when it shares the generator's blind spots. Outcome: a consequence in real use; expensive and slow, resistant to direct gaming but not ground truth. The instrument plane falsifies the judgment plane and people and outcomes corroborate it.">
</div>

**The instrument plane** is deterministic code observing execution: tokens, latency, tool-call errors, iteration counts, whether a generated SQL query resolves against the catalog. It answers _what did the system actually do?_ It is close to free, it arrives immediately, and nothing in the system is rewarded for misreporting it. It is only as reliable as the instrumentation itself: a trace that drops a retry, or loses a step when a durable agent resumes after a long pause, is wrong without anyone gaming it. Its deeper limit is that it describes behavior, not quality. A response can be short, cheap and wrong.

**The judgment plane** is an evaluator applying criteria: an LLM critic scoring against a rubric, a model reporting its own confidence, a reviewer grading a sample. It answers _how good was it, by these criteria?_ It is the only plane that can say what is wrong and what to change, which makes it indispensable. It is also where the optimization pressure lands, and when the evaluator comes from the same model family as the generator, it shares the generator's blind spots. A judge you have never calibrated is a random number generator with good manners.

**The outcome plane** is what happened in the world: the customer asked the same question again, I approved a proposal or rewrote it, the analyst ran the query or discarded it, the calendar event survived the week. It answers _did it work for someone outside the system?_ It is expensive, sparse and slow, and it is the hardest plane for the model to game directly. Hardest, not impossible: a confident badge or a well-formatted proposal can still steer the person whose decision becomes the outcome.

A plane is defined by the kind of evidence a signal is, and a person can produce more than one kind. A person grading a sample against a rubric is assessing the output, so the grades sit on the judgment plane. They are valuable because a person's blind spots differ from the model's, which is what lets them calibrate an LLM judge, that is, measure how often it agrees with people. A person approving an action is making a real decision with consequences, so the approval sits on the outcome plane. Who produced a signal decides whether it is external, not which plane it is on.

### External is not the same as correct

Outcome evidence is where it is tempting to stop checking, because it comes from outside the system. It has to pass three tests, and being outside the system is only the first.

- **External:** it is produced outside the system being measured. My approval of an Aegis proposal passes.
- **Relevant:** it reflects what the system is meant to achieve. An approval measures acceptance, which is close to quality but not the same thing. I can accept a reply that is fine but is not the one I would have written. Aegis's edit rate failed this test: it stayed external, but once the agent learned to retreat from real actions, it no longer tracked whether the proposals were good.
- **Reliable:** it still tells good from bad, steadily enough to support the decision that rests on it. My approvals stop being reliable when I start approving out of habit.

That last failure is measurable, and in a system that acts on my behalf it has to be measured: how long I take to decide, whether I still edit proposals for senders the agent has never seen, and whether I catch a deliberately flawed canary proposal, one that can never execute, when it is slipped into my queue. Even then, a caught canary tells me I am still looking. It cannot tell me my ordinary judgments are right.

### How the planes check each other

No plane is trustworthy alone, and each is strong where another is weak. The judgment plane is the densest, fastest and most explanatory of the three, and also the most gameable, so the architecture puts it in the middle and checks it from both sides.

**The instrument plane falsifies it.** When the reflection score rises, the useful question is not "great, what else?" It is "did response length, iteration count and token spend rise with it?" If they all moved together, the score cannot tell you whether quality improved or the system bought a higher score with latency and dollars. I call these **counter-metrics**: every quality metric paired with a cheap, deterministic metric that moves the wrong way when the system games it. They can be gamed too; an agent can pack the same padding into fewer words. Their value is that gaming them takes a different strategy from gaming the judge, so gaming both at once is harder than gaming either.

**Human judgment and outcomes corroborate it.** A rubric score is a hypothesis about quality. It earns the right to decide something only once you have shown, on a sample, that it agrees with people, and that agreement, broken out by the cells of the matrix rather than as one percentage, belongs next to the score wherever the score is reported.

**The judgment plane, in turn, explains the other two.** Outcomes tell you something went wrong, often days later, without saying what. A critique grounded in a principle says what: "The sender said 'no rush'; the reply is too aggressive." That is why the judge stays in the architecture, under supervision.

Put together, that is the multi-measure principle: trust comes from combining signals with different sources and different failure modes, so that a failure one signal misses is likely to show up in another.

### Evidence in proportion to the decision

How much evidence a number needs depends on what it is allowed to decide. There is no universal standard, and no single sample size that makes a metric trustworthy.

| What the number decides                 | The evidence it needs                                                  | An example from my systems                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| A property code can check               | The instrument plane can be enough                                     | Whether generated SQL references tables and columns that exist needs no judge at all                         |
| A trend                                 | A judgment-plane signal, read as a hypothesis, with its rubric version | Nova's reflection score week over week                                                                       |
| A release                               | Judgment whose agreement with people is known, and counter-metrics that must hold | A higher rubric score does not ship if response length and token spend rose beyond their agreed bands            |
| What people are told to trust           | Judgment calibrated against outcomes before it is shown                | AISQL's confidence badge: if a reported 0.9 is right far less than 90% of the time, the badge overstates how far to trust it |
| An irreversible action                  | Deterministic vetoes, and a human approval that is itself measured      | Aegis may delete only an event it created, every time; no quality score can buy that down         |

None of this needs a statistics textbook to apply. It needs someone to ask four questions of any number that is about to decide something: Where did it come from? What does it actually establish? What decision is it being allowed to make? What evidence could prove it wrong?

---

## One Architecture, Three Risk Profiles

The planes say what kind of evidence a signal is. A second question is what it judges: the final output, the trajectory of steps that produced it, or the system as a whole, in cost, latency and failure rate. A signal can sit on any plane at any scope, and both matter, because a correct answer reached through a broken chain of steps is a time bomb. It works until the inputs shift.

I built three systems that fail in very different ways, and the difference is not in the model. It is in what a wrong output costs, and in which number hides it. Each one taught me the same lesson from a different plane.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/evals-without-goodhart/three-risk-shapes.svg" alt="Three systems, three ways to fail. Nova, a conversational support agent: a fluent, confident, wrong answer; the number that misleads is the critic's per-turn pass rate, on the judgment plane. Aegis, a durable agent that acts: a wrong action, executed; the number that misleads is my edit rate, on the outcome plane. AISQL, natural language to SQL: the right shape, the wrong question; the number that misleads is that the query ran, on the instrument plane.">
<img class="svg-dark" src="/images/blog/evals-without-goodhart/three-risk-shapes-dark.svg" alt="Three systems, three ways to fail. Nova, a conversational support agent: a fluent, confident, wrong answer; the number that misleads is the critic's per-turn pass rate, on the judgment plane. Aegis, a durable agent that acts: a wrong action, executed; the number that misleads is my edit rate, on the outcome plane. AISQL, natural language to SQL: the right shape, the wrong question; the number that misleads is that the query ran, on the instrument plane.">
</div>

### Nova: answers

**The failure** is a fluent, confident, wrong answer, delivered instantly to a customer who has no way to check it.

**The number that misleads** is the critic's pass rate: 89% of responses cleared the reflection threshold. Read per turn, that is a healthy system. But a customer does not experience a turn. They experience a conversation. If each turn passes 89% of the time, the chance that all five turns of a five-turn session pass is 0.89 to the fifth power, about 56%. Roughly two sessions in five would contain at least one turn the critic failed on first pass, before refinement rewrote it. Treat that as a rough estimate rather than a measurement: it assumes turns fail independently, which real conversations do not. When failures cluster in the same conversations, more sessions come through clean than the formula says and the bad ones are worse, so the number to report is the measured session pass rate. It also still counts the critic's passes, the judge this article has just argued you should not trust alone. Same data, different scope, different conclusion.

**The evidence that exposes it** comes from outside the critic. The cheapest is a grounding check: every product, price and warranty term in the answer must appear in what Nova's tools actually returned for that request. It is a deterministic check on the instrument plane, and better prose cannot satisfy it, though an answer that states fewer facts can, which is why the outcome sits beside it. Trajectory matters too. A comparison of two products can be correct while Nova called the data tool for only one of them and filled in the other from the model's memory. The output passes; the trajectory fails, and so will the next comparison, where memory is wrong. Beside both sits the outcome that matters: did the customer contact support again about the same issue?

**What it lets you delegate:** answering customers without a person reading every reply, for the kinds of question where grounding holds, sessions pass when graded outside the critic, and repeat contacts stay low, with a handoff to a person everywhere else.

### Aegis: actions and restraint

**The failure** is a wrong action, executed: a reply in the wrong tone sent to a real colleague, or a calendar change nobody asked for, sometimes days after the email that caused it.

**The number that misleads** is the one in the opening: my own edit rate. It came from outside the system and still rewarded the wrong behavior, because an agent that retreats to bland replies and `Ignore` has less to correct. Restraint has to be measured from both sides. Proposing too much is a failure, and so is proposing too little, which is why edit rate means something only beside coverage.

**The evidence that exposes the worst failure** is not a score at all. Aegis once generated a delete instruction for a calendar event with a perfectly formatted identifier, for an event Aegis had never created. A quality rubric would have rated the proposal on tone and relevance. What catches it is a deterministic check at the point of execution: Aegis may update or delete only an event it created, and any other attempt is blocked before it runs. That check returns pass or fail, and it sits outside every quality score. Behind it sits the human approval, which, as the three planes showed, has to be measured too.

**What it lets you delegate:** proposing and executing actions with real side effects after a single approval, knowing that the most dangerous actions are blocked whatever the scores say.

### AISQL: meaning

**The failure** is the right shape answering the wrong question. An analyst asks for top customers by revenue last quarter, approves a query that parses and runs under their own credentials, gets 47 rows back, and receives the answer to a subtly different question. I had already met this failure's non-AI twin in the same codebase: a database driver that returned column names as data values in every row. The row count was right, and every value was wrong.

**The number that misleads** is the most objective-looking one in the system: the query ran. Execution is instrument-plane evidence, and it is reliable about what it measures, which is that the SQL was valid. It says nothing about whether the SQL meant what the analyst meant.

**The evidence that exposes it** is the result, not the query text. Run the generated query and a reference query against the same synthetic data and compare the rows. There are many correct ways to write a query, so the answer, not the SQL text, is what settles it, but only if the test data can tell plausible queries apart: duplicates, nulls, empty results, boundary dates and ties, chosen so that a subtly wrong query returns a different answer. The reference query needs its own review against what the business means, or a match only shows that two queries agree, not that either is right. Measure retrieval separately: if the table the question needs was not among the 30 the system ranked into the model's context, no prompt can make the answer right, and the fix is in retrieval, not generation. And treat the confidence badge as a claim to be tested, not a measurement. If queries the model rates at 0.9 are right far less than 90% of the time, the badge is manufacturing the trust that decides whether the analyst looks closely.

**What it lets you delegate:** letting analysts run AI-generated queries against production data, with a confidence signal that means what it says, and hard gates on writes, runaway joins and cost in front of the button that runs the query, not behind it.

### The pattern

Put the three side by side and each plane supplies the misleading number once: judgment for Nova, outcome for Aegis, instrument for AISQL. Only Aegis's misled me on live data. Nova's is the thought experiment from the opening, and AISQL's is the failure its design has to anticipate. In each case, the evidence that tells the truth comes from a signal with a different way of failing. No plane is trustworthy alone.

---

## From Evaluation to Governance

A measurement that decides nothing is a report. Once a number decides whether a change ships, what a person is told to trust, or which actions run without review, evaluation stops being an engineering task and becomes governance: who decides what the system is for, who may change the measure, and what may never be traded away. Four practices carry that weight.

**The criteria are written down, versioned and owned.** Constitutional AI (Bai et al., 2022) is the clearest precedent. Anthropic governs a model's judgment through an explicit, written set of principles, a document people can read, argue with and revise (Anthropic, 2026), rather than through the judge's taste. A production rubric deserves the same standing. If the criteria live in a prompt string inside the code, nobody accountable for the system's behavior can review them, and nobody can say what the agent is being optimized for. Make the rubric a file with an owner, a version and a review date, and put the business owner in the review. The question at that review is "is this still what we want the system to do?", not "did the score go up?"

When the goal changes, the rubric changes first, and the score drops. That is the system working. It also means **a rubric change is a baseline reset, not a regression.** Compare scores across rubric versions and a stricter, better rubric looks like a worse system; someone reverts a good change, and the team learns not to touch the rubric. Every score has to carry the version of the rubric that produced it, and so does every model upgrade: a new model is a new baseline, measured before it ships.

**Quality is optimized. Safety constraints are enforced.** These are two different kinds of check, and they must never share a score. Quality gets thresholds, partial credit and trend lines. A safety constraint, such as Aegis touching only events it created, gets pass or fail, and a failure blocks release. Blend them into one weighted number and a strong quality result can buy down a safety failure. The moment you accept 0.97 on safety because quality is 0.91, you have priced an unsanctioned calendar deletion at a few points of tone accuracy. For the same reason, safety never goes into anything an optimizer is scored on. Ask an optimizer to raise a safety score and it will find the cheapest way to look safe, which is a different thing from being safe. Keep the veto deterministic and at the point of execution, where looking safe and being safe are the same check.

**Every failure becomes a test.** A suite that never changes measures last year's product. Nova's reflexion layer, separate from its reflection critic, turns low-scoring responses into written insights. After 200 sessions it had accumulated 16, clustering into three failure patterns: incomplete comparisons, missing price context and ambiguous product matches. Each of those is a failure the system is trying to learn to avoid, and each should become a permanent test that it still avoids it.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/evals-without-goodhart/task-promotion-ladder.svg" alt="The promotion ladder: a failure surfaces, a human reads the trace, it becomes a task with a reference solution, lands in the capability suite expected to fail, and graduates to the regression suite once it passes reliably. A saturated suite prompts harder tasks; tasks that stop teaching anything are retired.">
<img class="svg-dark" src="/images/blog/evals-without-goodhart/task-promotion-ladder-dark.svg" alt="The promotion ladder: a failure surfaces, a human reads the trace, it becomes a task with a reference solution, lands in the capability suite expected to fail, and graduates to the regression suite once it passes reliably. A saturated suite prompts harder tasks; tasks that stop teaching anything are retired.">
</div>

The ladder runs in both directions. A failure enters as a task only after a person has read the trace and decided whether the agent or the grader was wrong. It lands in a capability suite, where it is expected to fail, graduates to the regression suite once it passes reliably, and retires when it stops teaching anything. A suite at 100% is a signal to write harder tasks, not to celebrate. Retirement matters as much as promotion: an auto-improvement loop that never retires anything is not learning. It is accumulating.

**The optimizer may propose, but it may not promote.** The end state many teams are heading toward is a self-improving loop: something reads the failures, generates candidate fixes, scores them and ships the winner. It is useful, and it is also the most efficient Goodhart machine you can build, because it will climb your judge with more patience than any person can audit. Aegis's reflexion loop is a small optimizer of exactly this kind, and the opening showed what it found. Three rules keep the loop honest:

- A candidate is promoted only on evidence it was not optimized against, ideally from a different plane and usually from outcomes. Where that evidence is too sparse to decide, the optimizer's output is a proposal for a person to review, not a deployment.
- Every automated change is versioned, attributable and reversible. "The agent got worse last Tuesday" must be answerable with the change that caused it and the command that undoes it.
- Drift is capped in aggregate. Fifty changes that each pass every check can still carry the system a long way from the last version a person reviewed, so measure the cumulative change and stop for review when it crosses a threshold.

Automation scales the application of judgment. It does not replace having judgment, and these rules are what keep the two from being confused.

---

## The Strategic Return: Justified Autonomy

None of this is worth building for a better dashboard. It is worth building because every system in this article is waiting on the same decision: how much it may do without a person. Today that decision is usually made on confidence, a demo or a vendor benchmark. An evaluation architecture lets you make it on evidence, and that is the return.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/evals-without-goodhart/autonomy-ladder.svg" alt="The autonomy ladder. Autonomy is granted per class of action and earned by evidence. Rung 1, suggest: the AI drafts and a person decides and acts; evidence required: instrument checks and spot reviews. Rung 2, human approval: the AI proposes and a person approves every action; evidence required: calibrated judgment and a measured human approval; Aegis and AISQL today. Rung 3, act within bounds: the AI acts on a defined class and no one reviews each action; evidence required: outcome evidence for that class, behind vetoes; Nova's answers today. Rung 4, act and report: the AI acts and people review exceptions and trends; evidence required: sustained outcome evidence and a tested demotion path. A class of action is promoted on evidence the system cannot produce for itself, and demoted when calibration drifts, a canary is missed or a counter-metric leaves its band.">
<img class="svg-dark" src="/images/blog/evals-without-goodhart/autonomy-ladder-dark.svg" alt="The autonomy ladder. Autonomy is granted per class of action and earned by evidence. Rung 1, suggest: the AI drafts and a person decides and acts; evidence required: instrument checks and spot reviews. Rung 2, human approval: the AI proposes and a person approves every action; evidence required: calibrated judgment and a measured human approval; Aegis and AISQL today. Rung 3, act within bounds: the AI acts on a defined class and no one reviews each action; evidence required: outcome evidence for that class, behind vetoes; Nova's answers today. Rung 4, act and report: the AI acts and people review exceptions and trends; evidence required: sustained outcome evidence and a tested demotion path. A class of action is promoted on evidence the system cannot produce for itself, and demoted when calibration drifts, a canary is missed or a counter-metric leaves its band.">
</div>

Autonomy is not granted to a system. It is granted to a class of action, one rung at a time, and each rung asks for stronger evidence from planes the system does not control. Aegis and AISQL operate on the second rung today: every action waits for a person. Nova's answers operate on the third, by design rather than yet by evidence. That rung asks for outcome evidence for each class of question, which is why Nova's repeat-contact rate, read beside its grounding check and a session pass rate graded outside the critic, matters more than its critic's score, and why a class of question without that evidence belongs a rung lower. The ladder also runs downward. The evidence that promotes a class of action should demote it automatically when the judge's calibration drifts, when a canary goes unnoticed or when a counter-metric moves beyond its band. Autonomy without a demotion path is a one-way door.

The second return is less obvious, and I find it the more valuable. **A suite at 95% pass rate is not a signal to celebrate. It is a license to simplify.** Most teams treat a green suite as permission to add features. The higher-leverage move is to use it to remove things. Aegis runs Haiku for classification and Sonnet for reflection because the suite showed Haiku's classification accuracy within two percentage points of Sonnet's on a fixed set of reference tasks, at a fraction of the cost and latency. Nova has short-circuit paths that skip its reasoning loop entirely for session questions and out-of-scope requests, because the suite showed the full loop added latency without improving quality for those kinds of request. Without trusted measurement, both changes would have been guesses, and guesses about production systems tend not to get made.

There is one limit. A suite can only vouch for what it tests. A component that handles a rare case will show no measurable value on a suite that never exercises that case, so before removing something, check that the failures it exists to prevent are in the suite, and write them first if they are not.

For a leader, this is the strategic case in one line: trustworthy measurement is what lets an organization move faster and safely at the same time. It is how a team adopts a better model as soon as it has measured the difference, hands a class of work to an agent with a clear condition for taking it back, and removes cost and complexity without fear. A team that cannot measure does none of these, or does them blind.

---

## Build the Thing That Tells You the Truth

The mistake I made, and the one I see most often, was treating evaluation as a grade. A grade is a number you defend. What you need is an instrument you use to change your mind, designed so that it can tell you something you do not want to hear.

Each system taught me part of that. Nova taught me that a system's judgment of itself can rise while the product gets worse. Aegis taught me that even a number from outside the system can reward the wrong behavior when it is read alone. AISQL taught me that a query running is not the same as a query being right. Together they show why evaluation has to be part of the architecture, built with the same care as the system it measures, rather than a test suite added at the end.

And that architecture decides something larger than quality. It decides how much an organization can responsibly hand over: which answers go to customers unreviewed, which actions run on one approval, which queries an analyst can trust. Without it, those decisions are still made. They are just made on faith.

A measure becomes a target the moment someone is accountable for it. You cannot prevent that. What you can do is make sure no single measure is ever enough to declare victory, and that the evidence for every important decision includes something the system cannot produce for itself.

Build the agent. Then build the thing that tells you the truth about it.

---

_Related: [From RAG to Production Agents](/blog/from-rag-to-agents/) . [Building Aegis](/blog/aegis-durable-agent/) . [Turning Spark Connect Into a Multi-Tenant Query Engine](/blog/unified-query-engine/)_

_Source: [Nova](https://github.com/keshavksingh/nova-langraph-ai-agent) . [Aegis](https://github.com/keshavksingh/aegis-durable-agent) . [UnifiedQueryEngine](https://github.com/keshavksingh/Unified-Query-Engine)_

---

### References

1. Bai, Y. et al. "Constitutional AI: Harmlessness from AI Feedback." arXiv:2212.08073, December 2022. https://arxiv.org/abs/2212.08073
2. Anthropic. "Claude's new constitution." January 22, 2026. https://www.anthropic.com/news/claude-new-constitution
