---
title: "Building Aegis: A Durable Agent That Survives Restarts and Sleeps for Days"
description: "A technical walkthrough of building a durable email triage agent with Temporal workflows, LangGraph reasoning, and signal-based human-in-the-loop approval."
pubDate: "2026-07-05"
tags: ["Durable Agents", "Temporal", "LangGraph", "Human-in-the-Loop", "Stateful Workflows", "Reflexion", "Agent Engineering", "Email Automation", "AI Agents"]
---

## Why This Post Exists

In my [previous post](/blog/from-rag-to-agents/), I built two production AI agent systems — Piper and Nova — that reason, plan, use tools, and learn from their mistakes. Both systems share a limitation I called out explicitly: **they are request-scoped**. The agent wakes up when a message arrives, processes it through the harness, and goes back to sleep. The conversation is stateful, but the agent is reactive.

I ended that post with a question: _what does a durable, event-driven agent look like?_ An agent that persists state across days, initiates actions without being prompted, survives process restarts without losing context, and resumes mid-conversation after arbitrary delays.

This post answers that question. **Aegis** is a durable email triage agent I built to monitor Gmail, classify incoming emails using Claude, propose context-aware actions, wait for human approval, execute against Google APIs, and learn from user corrections over time. The entire system is built on Temporal workflows — every state transition survives process crashes, server restarts, and deployment rollbacks. A workflow can sleep for 7 days waiting for a follow-up email and reactivate with full context when one arrives.

Aegis is a polyglot system — Go REST API, TypeScript Temporal worker, Python LangGraph agent, Next.js dashboard — built to stress-test every pattern from my previous post against real durability requirements. Signal-based human-in-the-loop approval, episodic memory, and a reflection quality gate — all running against my own inbox.

> _If you read my last post and thought "this is great, but how do I make the agent survive a crash?" — this is the post I wish I had._

**Video walkthrough:**

<div class="video-embed">
<iframe src="https://www.youtube.com/embed/h90my8CrNQs?rel=0" title="Aegis: Durable Agent Walkthrough" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen loading="lazy"></iframe>
</div>

---

## The Gap Between Reactive Agents and Durable Agents

Piper and Nova solve a hard problem: given a customer query, reason across tools, self-correct, reflect, and learn. But they assume a synchronous request-response cycle. The customer sends a message, the agent processes it, the response is delivered. If the server restarts between the customer's message and the agent's response, the work is lost.

A durable agent operates in a fundamentally different mode. The lifecycle is not request-response — it is **event-driven and long-running**.

Consider a real email workflow:

> **Monday 9:00 AM:** A colleague emails asking to schedule a meeting next week.
> The agent classifies the email as a SchedulingRequest, proposes creating a Google Calendar event, and waits for your approval.
>
> **Monday 2:00 PM:** You open the dashboard, edit the proposed time from 10 AM to 2 PM, and approve.
> The agent creates the calendar event and sends a reply confirming the meeting.
>
> **Wednesday 3:00 PM:** The colleague replies to the same email thread, asking to move the meeting to Thursday.
> The same workflow reactivates — with full context of the original email, the calendar event it created, and the reply it sent — and proposes updating the existing event rather than creating a duplicate.

Three interactions. Two days apart. One continuous workflow. If any server restarts between Monday and Wednesday, the workflow resumes exactly where it left off. This is what durability means in practice — and it is the gap that Piper and Nova, despite their sophisticated reasoning, cannot bridge.

---

## What Aegis Does

Here is the processing pipeline:

<div class="themed-svg">
<img class="svg-light" src="/images/blog/aegis-durable-agent/01-system-architecture.svg" alt="The Aegis processing pipeline in nine steps: ingest (Gmail push, poll as fallback), validate (approved senders allowlist), assemble (5 parallel context queries, plus thread history for threads), classify (Claude Haiku, 5 intents), generate (Claude Sonnet, 9 action types), reflect (threshold 0.75, at most 2 refinement loops back to generate), present (Next.js dashboard), execute (Gmail, Calendar, Tasks) and learn (reflexion to TimescaleDB, read back at step 3). Between present and execute is a durable sleep of hours or days that waits for approval and survives restarts. Each step is labelled with the service that runs it. A timeline shows three interactions two days apart in one continuous workflow: Monday 9 AM the email arrives and the agent proposes an event, Monday 2 PM you edit the time and approve, Wednesday 3 PM a reply in the thread wakes the same workflow.">
<img class="svg-dark" src="/images/blog/aegis-durable-agent/01-system-architecture-dark.svg" alt="The Aegis processing pipeline in nine steps: ingest (Gmail push, poll as fallback), validate (approved senders allowlist), assemble (5 parallel context queries, plus thread history for threads), classify (Claude Haiku, 5 intents), generate (Claude Sonnet, 9 action types), reflect (threshold 0.75, at most 2 refinement loops back to generate), present (Next.js dashboard), execute (Gmail, Calendar, Tasks) and learn (reflexion to TimescaleDB, read back at step 3). Between present and execute is a durable sleep of hours or days that waits for approval and survives restarts. Each step is labelled with the service that runs it. A timeline shows three interactions two days apart in one continuous workflow: Monday 9 AM the email arrives and the agent proposes an event, Monday 2 PM you edit the time and approve, Wednesday 3 PM a reply in the thread wakes the same workflow.">
</div>

1. **Ingest** — Receive Gmail push notifications (or poll as fallback when push is stale)
2. **Validate** — Check the sender against an approved senders allowlist
3. **Assemble** — Build rich agent context from 5 parallel database queries (preferences, sender history, edit patterns, reflexion insights, performance summary) plus a 6th (thread history) when the email is part of a thread
4. **Classify** — Determine email intent via Claude Haiku (Question, Request, SchedulingRequest, Reminder, InformationalUpdate)
5. **Generate** — Propose actions via Claude Sonnet (9 action types: Reply, CreateEvent, CreateTask, Inform, Ignore, UpdateEvent, DeleteEvent, UpdateTask, DeleteTask)
6. **Reflect** — Quality-gate the proposal (score threshold 0.75, max 2 refinement loops)
7. **Present** — Display proposals in a Next.js dashboard for human review
8. **Execute** — Run approved actions against Google APIs (Gmail, Calendar, Tasks)
9. **Learn** — Write reflexion feedback to TimescaleDB for future context injection

The system processes each email through this pipeline, but unlike a synchronous agent, steps 7 and 8 can be separated by **hours or days**. The workflow sleeps during approval, and the sleep is durable.

---

## Architecture: Five Services, Three Languages

Aegis is a polyglot system where each component uses the language best suited to its concern:

<div class="themed-svg">
<img class="svg-light" src="/images/blog/aegis-durable-agent/08-service-architecture.svg" alt="Aegis service architecture. Inside the platform (Docker Compose in development, AKS in production): the user's browser talks to aegis-web (TypeScript; Next.js 15 and React 19, port 3000), which proxies to aegis-api (Go and Chi, port 3001) through a backend-for-frontend. Google Cloud Pub/Sub delivers Gmail push notifications to aegis-api by webhook. aegis-api starts, signals and queries workflows on the self-hosted Temporal Server (gRPC port 7233). aegis-worker (TypeScript; Temporal SDK and Drizzle ORM, internal only) polls Temporal for tasks, calls aegis-agent (Python, FastAPI and LangGraph, port 8000) over HTTP, and executes approved actions against Google's Gmail, Calendar and Tasks APIs. aegis-agent calls the Anthropic Claude API (Haiku and Sonnet). Temporal and the worker persist to PostgreSQL 16 with TimescaleDB on port 5432, which holds app storage, Temporal persistence in its own schema, and episodic memory.">
<img class="svg-dark" src="/images/blog/aegis-durable-agent/08-service-architecture-dark.svg" alt="Aegis service architecture. Inside the platform (Docker Compose in development, AKS in production): the user's browser talks to aegis-web (TypeScript; Next.js 15 and React 19, port 3000), which proxies to aegis-api (Go and Chi, port 3001) through a backend-for-frontend. Google Cloud Pub/Sub delivers Gmail push notifications to aegis-api by webhook. aegis-api starts, signals and queries workflows on the self-hosted Temporal Server (gRPC port 7233). aegis-worker (TypeScript; Temporal SDK and Drizzle ORM, internal only) polls Temporal for tasks, calls aegis-agent (Python, FastAPI and LangGraph, port 8000) over HTTP, and executes approved actions against Google's Gmail, Calendar and Tasks APIs. aegis-agent calls the Anthropic Claude API (Haiku and Sonnet). Temporal and the worker persist to PostgreSQL 16 with TimescaleDB on port 5432, which holds app storage, Temporal persistence in its own schema, and episodic memory.">
</div>

| Service | Language | Port | Responsibility |
|---------|----------|------|----------------|
| **API** | Go + Chi | 3001 | REST endpoints, Gmail webhook receiver, Temporal signal dispatcher, authentication |
| **Worker** | TypeScript + Temporal SDK + Drizzle ORM | (internal) | Durable workflow execution, activity orchestration, signal handling |
| **Agent** | Python + LangGraph | 8000 | LLM reasoning pipeline (classify, extract, select, generate, reflect) |
| **Web** | Next.js 15 + React 19 | 3000 | Dashboard, approval UI, settings, audit trail |
| **Database** | PostgreSQL 16 + TimescaleDB | 5432 | App storage, Temporal persistence, episodic memory |

**Why three languages?** Each choice is deliberate:

- **Go** for the API because it is fast, has excellent standard library support for authentication and webhook verification, and produces tiny Docker images.

- **TypeScript** for the Temporal worker because the Temporal TypeScript SDK has first-class support for workflow sandboxing, signal handlers, and `continueAsNew` — all features Aegis depends on heavily.

- **Python** for the LLM agent because LangGraph, LangChain, and the Anthropic SDK are Python-first. The agent pipeline is a pure LangGraph StateGraph — no state management, no durability concerns. Three FastAPI endpoints (`/classify`, `/generate-action`, `/generate-insight`) expose it over HTTP to the Temporal worker, but the graph itself knows nothing about HTTP or persistence. It receives an email and context, runs a 5-node graph, and returns proposed actions.

The services communicate through defined boundaries: the Go API dispatches Temporal signals, the Temporal worker calls the Python agent via HTTP, and the Next.js frontend proxies through the Go API via a BFF (Backend-for-Frontend) pattern that keeps the API key server-side.

Before each LLM invocation, the Temporal worker assembles rich context (described in step 3 above) inside a single Temporal activity that fires all queries as concurrent promises. I tried running each query as a separate activity early on, but six activities per email means 18 history events just for context assembly — and the retry semantics were wrong. If one query fails, you want to retry the batch, not replay five cached results and retry the sixth. The "Three Emails Through the Harness" section below shows exactly what this produces for a real email.

---

## What Went Wrong Building Aegis

The architecture section above reads like everything fits together cleanly. It did not. Here are three failures that shaped the system's defensive patterns.

### Temporal History Exploded

During thread simulation testing, I fired 20 follow-up emails into a single workflow to stress-test the thread-aware loop. By email 12, the Temporal UI was struggling to render the event history. By email 20, the workflow had accumulated 3,000+ events and replay took 15+ seconds. I had not anticipated the math: each thread iteration runs the full pipeline (fetch, validate, assemble context, invoke agent, persist result, await approval, execute, record audit, evaluate) — that is 8-10 activities per email, each generating at least 3 history events (scheduled, started, completed). Multiply by 20 iterations, add signal events, and history grows superlinearly because later iterations carry larger `activeResources` payloads.

I knew about Temporal's `continueAsNew` pattern but had deferred implementing it. The fix was straightforward in concept: after 5 iterations, serialize essential state and restart with fresh history. The first implementation had a subtle bug — I serialized `activeResources` but forgot `pendingMessageIds`, the queue of follow-up emails that had arrived during the current iteration but had not yet been processed. After the restart, those emails were silently dropped. No error, no log line — the workflow simply never processed them. The test caught it because I was counting processed emails, but in production this would have been invisible. The lesson: `continueAsNew` is a serialization boundary, and like all serialization boundaries, it will lose whatever you forget to include.

### Gmail Push Notifications Failed Silently

I started with a clean architecture: Google Cloud Pub/Sub pushes a notification when a new email arrives, the Go API receives it, the workflow starts. Simple. For the first week, it worked perfectly. Then I noticed gaps — emails in my inbox that Aegis had never processed. No error in the API logs. No failed webhook. No timeout.

I spent a day assuming the bug was mine. I added request logging to the webhook handler, confirmed the JWT verification was not silently rejecting payloads, checked that the Pub/Sub subscription had not expired. Everything looked correct. Then I checked the Cloud Pub/Sub publish metrics on the Google side: for roughly 3-5% of emails, the notification was never published. Not delayed — never created. No error on Google's end either, just a missing data point. The drops had no obvious pattern: not correlated with email size, sender, time of day, or Gmail label.

The fix was a three-layer monitoring strategy: Push as primary, a `gmailPollFallbackWorkflow` polling every 30 seconds to catch anything push missed, and a Push Watchdog that starts the poll fallback automatically if no push has arrived in 60 seconds. The key design decision was making both layers safe to run concurrently: idempotent workflow IDs (`email-{userId}-{messageId}`) mean that when push and poll both detect the same email, Temporal deduplicates on the workflow ID. The second `startWorkflow` call is a no-op. Without idempotency, the redundancy would have created duplicate workflows — fixing one problem by creating another.

### The LLM Generated Plausible But Wrong Actions

This failure was the scariest because it looked correct at first glance. Early in testing, an email thread mentioned rescheduling a meeting. Sonnet generated a `DeleteEvent` action with `resource_ref: "evt_cal_8f3a2b"` — an event ID that was syntactically valid, the right length, the right prefix format. But Aegis had not created that event. The ID was hallucinated. If the action had executed, it would have called the Google Calendar API with a fabricated ID — which in this case would have returned a 404, but a different hallucinated ID could have matched a real event in my calendar that Aegis had nothing to do with.

The second type of failure was subtler: tone mismatch. Sonnet proposed a `Reply` to a close colleague that read like a corporate memo — "Dear [Name], Thank you for your inquiry regarding the scheduling of..." This was technically professional and grammatically correct, but sending it to someone you eat lunch with every day would be bizarre. The recipient would not think "the agent got the tone wrong." They would think *I* was being weird.

The `resource_ref` hallucination led to type-aware resource validation: `Update` and `Delete` actions must reference a tracked resource of matching type from the current workflow's `activeResources` array. If the ref does not exist or the type does not match, the action is downgraded to `REJECTED` before it reaches the dashboard. The tone problem is harder to solve structurally — it requires the system to *learn* per-sender preferences over time. That is where reflexion insights earn their keep: after the user edits a formal reply into a casual one, the insight captures the correction, and future proposals for that sender start from a warmer baseline.

---

These three failures shaped the architecture that follows. The three-layer Gmail strategy exists because push was unreliable. The resource ref validation exists because the LLM hallucinated action targets. The `continueAsNew` boundary exists because Temporal history grows faster than you expect. Every defensive pattern in Aegis traces back to a specific failure.

---

## Temporal: The Durability Foundation

The single most important architectural decision in Aegis is using **Temporal** as the workflow orchestration layer. Every other design choice flows from this one.

### Why Not Just Use a Database and a Cron Job?

The naive approach to durable workflows is a state machine backed by a database table. Poll the table on a schedule, check for workflows in a "waiting" state, process the next step. I have built systems like this. They work until they don't:

- **Partial failure**: The agent classifies the email and writes "CLASSIFIED" to the database, then the server crashes before persisting the proposed actions. On restart, the workflow is in a "classified but no proposals" state that the state machine does not handle.

- **Concurrent processing**: Two workers poll the same table and both pick up the same workflow. One creates a calendar event; the other creates a duplicate. You need distributed locking, which means you need Redis or advisory locks, which means you have a new failure mode.

- **Signal delivery**: The user approves an action while the worker is down. Where does the approval go? You need a message queue (SQS, RabbitMQ), which means you need to handle at-least-once delivery, deduplication, and dead letter queues.

- **Long waits**: The workflow needs to sleep for 7 days. Do you poll the database every 30 seconds for 7 days? That is 20,160 unnecessary queries.

Temporal solves all four problems with a single abstraction: the **durable workflow**. The workflow is a function. Temporal persists every event (activity completions, signal deliveries, timer expirations) to its own database. If the worker crashes mid-execution, Temporal replays the event history to reconstruct the workflow's exact state at the point of failure, then resumes execution.

### How Temporal Applies to Aegis

The diagram below shows how workflow state, signal delivery, and activity execution map to Temporal's event history:

<div class="themed-svg">
<img class="svg-light" src="/images/blog/aegis-durable-agent/03-temporal-workflow.svg" alt="The emailWorkflow as Temporal activities, with workflow ID email-{userId}-{messageId}. Activities are grouped by timeout and retry policy: external API 30 seconds and 5 attempts; LLM 120 seconds and 3 attempts; action execution 90 seconds and 5 attempts; database write 60 seconds and 4 attempts. In order: fetchAndCacheEmail, validateSender (not approved goes to IGNORED), assembleAgentContext, invokeAgent (classify through reflect in one activity), persistAgentResult, a durable signal wait in AWAITING_APPROVAL using a 7-day condition (all rejected goes to REJECTED), executeAction (retries exhausted goes to FAILED), and writeWorkflowEvaluation, then COMPLETED and dormant for up to 7 days. Signals from the Go API (approveAction, rejectAction, suggestAlternative, addAction, finalize) are persisted by Temporal and feed the wait; handlers only push to a queue that the main loop drains. A newThreadEmail signal wakes the dormant workflow, and after 5 iterations it calls continueAsNew, carrying activeResources forward.">
<img class="svg-dark" src="/images/blog/aegis-durable-agent/03-temporal-workflow-dark.svg" alt="The emailWorkflow as Temporal activities, with workflow ID email-{userId}-{messageId}. Activities are grouped by timeout and retry policy: external API 30 seconds and 5 attempts; LLM 120 seconds and 3 attempts; action execution 90 seconds and 5 attempts; database write 60 seconds and 4 attempts. In order: fetchAndCacheEmail, validateSender (not approved goes to IGNORED), assembleAgentContext, invokeAgent (classify through reflect in one activity), persistAgentResult, a durable signal wait in AWAITING_APPROVAL using a 7-day condition (all rejected goes to REJECTED), executeAction (retries exhausted goes to FAILED), and writeWorkflowEvaluation, then COMPLETED and dormant for up to 7 days. Signals from the Go API (approveAction, rejectAction, suggestAlternative, addAction, finalize) are persisted by Temporal and feed the wait; handlers only push to a queue that the main loop drains. A newThreadEmail signal wakes the dormant workflow, and after 5 iterations it calls continueAsNew, carrying activeResources forward.">
</div>

The key mental model: **every `await` in a Temporal workflow is a checkpoint**. The runtime records the result of every awaited operation. If the process crashes and restarts, it replays the recorded results instead of re-executing. The workflow code reads like a normal sequential function — the durability is invisible in the code but present in every `await`. The email workflow section below shows the real code.

The constraint that makes this work: workflow code must be **deterministic**. All side effects — HTTP calls, database writes, LLM invocations — go through **activities**, functions that run outside the sandbox and whose results are recorded in the event history. Aegis organizes activities into proxy groups with different timeout and retry policies: 30-second timeouts for external API calls (with 5 attempts and exponential backoff), 120-second timeouts for LLM calls (the agent pipeline can take 90+ seconds), 90-second timeouts for action execution against Google APIs (with 5 attempts), and 60-second timeouts for database writes (with 4 attempts, because connection pool exhaustion is typically not transient). The 120-second LLM timeout deserves explanation: the full agent pipeline (classify through reflect) runs as a single Temporal activity, and a proposal that triggers two refinement loops can take 80-95 seconds end to end. I initially set this to 60 seconds, which caused the activity to timeout mid-refinement and retry from scratch — doubling cost and latency on exactly the proposals that needed the most work.

---

## The Email Workflow: A State Machine That Survives Anything

The core of Aegis is the `emailWorkflow` — a ~800-line Temporal workflow function that processes a single email thread from ingestion through execution and dormancy. Yes, 800 lines in a single function is large. Temporal workflows resist some common refactoring patterns because the function *is* the state machine — the linear control flow is load-bearing, and extracting it into smaller functions can obscure the sequence of state transitions. The function is long, but every line is a state transition or a signal handler, and the linearity is deliberate.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/aegis-durable-agent/02-workflow-state-machine.svg" alt="The email workflow state machine: INITIATED, SENDER_VALIDATED, CLASSIFYING, ACTION_PROPOSED, AWAITING_APPROVAL, EXECUTING, COMPLETED. INITIATED goes to IGNORED if the sender is not approved, AWAITING_APPROVAL goes to REJECTED if all actions are rejected, and EXECUTING goes to FAILED when retries are exhausted. From AWAITING_APPROVAL, a suggested alternative or an added action loops back to ACTION_PROPOSED. After COMPLETED, the workflow waits up to 7 days in a dormant phase; a follow-up in the same thread loops back to SENDER_VALIDATED, and the 7-day timeout ends the workflow. The activities behind the states are validateSender, invokeAgent, persistAgentResult and writeWorkflowEvaluation.">
<img class="svg-dark" src="/images/blog/aegis-durable-agent/02-workflow-state-machine-dark.svg" alt="The email workflow state machine: INITIATED, SENDER_VALIDATED, CLASSIFYING, ACTION_PROPOSED, AWAITING_APPROVAL, EXECUTING, COMPLETED. INITIATED goes to IGNORED if the sender is not approved, AWAITING_APPROVAL goes to REJECTED if all actions are rejected, and EXECUTING goes to FAILED when retries are exhausted. From AWAITING_APPROVAL, a suggested alternative or an added action loops back to ACTION_PROPOSED. After COMPLETED, the workflow waits up to 7 days in a dormant phase; a follow-up in the same thread loops back to SENDER_VALIDATED, and the 7-day timeout ends the workflow. The activities behind the states are validateSender, invokeAgent, persistAgentResult and writeWorkflowEvaluation.">
</div>

### The State Machine

```
INITIATED
    ↓
SENDER_VALIDATED (approved sender check passes)
    ↓
CLASSIFYING (invoking LLM agent)
    ↓
ACTION_PROPOSED (agent returned proposed actions)
    ↓
AWAITING_APPROVAL (dashboard shows actions, human decides)
    ↓
EXECUTING (dispatching to Google APIs)
    ↓
COMPLETED
    ↓
[7-day dormant phase — waiting for follow-up email]
    ├─→ Follow-up arrives → loop back to SENDER_VALIDATED
    └─→ Timeout → workflow terminates
```

Terminal states: **COMPLETED** (successfully executed), **FAILED** (unrecoverable error), **IGNORED** (unapproved sender), **REJECTED** (user rejected all actions).

### Thread-Aware Multi-Turn Conversations

The most interesting architectural feature is **thread awareness**. When a follow-up email arrives in the same Gmail thread, it does not start a new workflow. Instead, the existing workflow — which has been sleeping in a dormant phase — **reactivates** and processes the follow-up with full context.

This works through an outer loop:

```typescript
export async function emailWorkflow(params: EmailWorkflowParams): Promise<void> {
  const threadEmailQueue: Array<{ messageId: string }> = [];

  // Register signal handler for follow-up emails
  setHandler(newThreadEmailSignal, (payload) => {
    threadEmailQueue.push(payload);
  });

  let iterationCount = 0;

  while (true) {
    iterationCount++;

    // Process the current email: fetch → validate → classify → approve → execute
    // ... (full pipeline)

    // After execution, enter dormant phase
    if (!gmailThreadId) break; // Non-thread workflow, done

    // Wait up to 7 days for a follow-up
    const gotFollowUp = await condition(
      () => threadEmailQueue.length > 0,
      '7d',
    );

    if (!gotFollowUp) break; // No follow-up, workflow ends

    // Follow-up arrived — loop back to process it
    const next = threadEmailQueue.shift()!;
    currentMessageId = next.messageId;
  }
}
```

Each iteration processes one email in the thread. After execution, the workflow enters a dormant phase — a 7-day `condition` wait. If a `newThreadEmailSignal` arrives (delivered by the Gmail push notification handler), the workflow wakes up and loops back to process the new email.

The key insight is that the workflow carries **active resources** across iterations. When iteration 1 creates a Google Calendar event, the event's ID is tracked in an `activeResources` array. When iteration 2 processes a follow-up email that says "move the meeting to Thursday," the agent context includes the calendar event ID, and the agent can propose an `UpdateEvent` action targeting the specific event — rather than creating a duplicate.

```typescript
interface TrackedResource {
  actionType: string;     // CreateEvent, CreateTask, Reply, etc.
  executionRef: string;   // The Google API resource ID
  payload: Record<string, unknown>;
  createdAt: string;
}
```

Resource tracking also includes **type-aware validation**. Before executing an `UpdateEvent` action, the workflow verifies that the `resource_ref` in the payload matches a tracked resource of type `CreateEvent` or `UpdateEvent` — not a `Task` or `Reply`. This prevents the LLM (or a prompt-injected email) from targeting arbitrary resources:

```typescript
const isEventAction = EVENT_ACTIONS.includes(action.action_type);
const isTaskAction = TASK_ACTIONS.includes(action.action_type);

const sourceType = ref ? refToType.get(ref) : undefined;
const validType = isEventAction
  ? sourceType && EVENT_SOURCE_TYPES.includes(sourceType)
  : sourceType && TASK_SOURCE_TYPES.includes(sourceType);

if (!ref || !validType) {
  // Downgrade to REJECTED — do not execute, but keep in audit trail
  action.resolution = 'REJECTED';
  action.execution_ref = 'blocked:invalid-resource-ref';
}
```

### continueAsNew: Surviving Long Histories

Temporal records every event in the workflow's history. A workflow that processes 50 follow-up emails over 3 months would accumulate thousands of events, consuming memory during replay. Aegis avoids this with Temporal's `continueAsNew` pattern — after 5 thread iterations, the workflow serializes its essential state and restarts with a fresh history:

```typescript
if (iterationCount > MAX_THREAD_ITERATIONS) {
  await continueAsNew<typeof emailWorkflow>({
    userId,
    messageId: currentMessageId,
    gmailThreadId,
    workflowId,
    activeResources,
    pendingMessageIds: threadEmailQueue.map((e) => e.messageId),
  });
  return;
}
```

The `activeResources` and `pendingMessageIds` are carried across the boundary. From the workflow's perspective, nothing changed — it loops back and processes the next email. But from Temporal's perspective, the event history reset to zero.

---

## Signal-Based Human-in-the-Loop Approval

The approval loop is where Aegis diverges most sharply from a synchronous agent. In Piper and Nova, the agent generates a response and delivers it immediately. In Aegis, the agent proposes actions and **waits** — for hours or days — until the human approves, edits, rejects, or adds alternatives.

### Signals and the Command Queue Pattern

Temporal **signals** are durable messages sent to a running workflow. Unlike HTTP requests, they do not require the worker to be online when sent — the Temporal server persists the signal and delivers it when the worker recovers. Aegis defines six signal types for the email workflow: `approveAction`, `rejectAction`, `suggestAlternative`, `addAction`, `finalize`, and `newThreadEmail` (for follow-up emails in a thread).

The interesting design constraint:

Signal handlers in Temporal must be **synchronous**. You cannot `await` inside a handler — if Temporal replays the workflow, it would re-execute the handler, and an `await` would cause the replay to diverge from the original execution.

Aegis uses a command queue pattern: signal handlers push to an array, and the main workflow loop drains the array:

```typescript
const pendingCommands: PendingCommand[] = [];

setHandler(approveActionSignal, (payload) => {
  pendingCommands.push({ type: 'approve', ...payload });
});
setHandler(rejectActionSignal, (payload) => {
  pendingCommands.push({ type: 'reject', ...payload });
});
// ... other handlers

while (!finalized) {
  // Sleep until a signal arrives or 7 days pass
  const gotCommands = await condition(
    () => pendingCommands.length > 0 || finalized,
    '7d',
  );

  if (!gotCommands) {
    // 7-day timeout — auto-finalize
    finalized = true;
    break;
  }

  // Drain and process all queued commands
  const cmds = pendingCommands.splice(0);
  for (const cmd of cmds) {
    switch (cmd.type) {
      case 'approve': { /* approve the action, apply edited payload */ break; }
      case 'reject':  { /* reject the action, record reason */ break; }
      case 'suggestAlternative': { /* supersede and generate new */ break; }
      case 'addAction': { /* generate a new action from scratch */ break; }
      case 'finalize': { finalized = true; break; }
    }
  }

  // Auto-finalize if all non-SUPERSEDED actions are resolved
  const unresolvedCount = proposalSet.filter(
    (p) => p.status !== 'SUPERSEDED' && p.status !== 'APPROVED' && p.status !== 'REJECTED',
  ).length;
  if (unresolvedCount === 0) finalized = true;
}
```

This pattern has four important properties:

1. **Batch processing.** If the user approves three actions in quick succession, all three signals are queued and processed in a single loop iteration. The audit event captures the batch, not three separate events.

2. **Safe timeout.** The 7-day `condition` timeout means the workflow will not wait forever. If the user never responds, the workflow auto-finalizes — which means it skips execution and records the timeout in the audit trail.

3. **Deterministic replay.** Because signal handlers only push to an array and never `await`, replay always reproduces the same command queue state, regardless of when the signals actually arrived.

4. **Whitelist-filtered payload editing.** When a user approves an action with edits, the workflow merges only whitelisted fields — `reply_body` for Reply, `title`/`date`/`start_time`/`end_time`/`location` for CreateEvent, and so on. If a malicious client sends an `editedPayload` with a `recipient` field on a Reply action, the whitelist silently drops it. The Go API mirrors this whitelist with its own server-side validation — defense-in-depth, so neither layer alone is a single point of failure.

---

## The LangGraph Agent: Classify, Generate, Reflect

The Python agent is a LangGraph StateGraph that runs a 5-node pipeline. It receives an email and context, classifies the intent, extracts structured data, selects action types, generates payloads, and reflects on quality.

<div class="themed-svg">
<img class="svg-light" src="/images/blog/aegis-durable-agent/04-langgraph-agent.svg" alt="The LangGraph agent. Input is the email plus AgentContext assembled by the worker: user preferences, sender history, edit patterns, reflexion insights, performance summary, and thread history with activeResources when threaded. Five nodes run in order: classify (Haiku 4.5, temperature 0.0, intent and confidence), extract (Haiku 4.5, 0.0, dates, times, people), select_action (Sonnet 4.6, 0.0, action types), generate_payload (Sonnet 4.6, 0.3, draft reply, event or task) and reflect (Sonnet 4.6, 0.0, a score from 0 to 1). Reflect loops back to generate_payload only while all three hard constraints hold: score below 0.75, at most 2 refinements, and at least 25 seconds left before the activity timeout. Output to the worker is proposed_actions, reasoning_trace and reflection_score. Separately, the /generate-insight endpoint runs the reflexion node (Sonnet 4.6, temperature 0.2).">
<img class="svg-dark" src="/images/blog/aegis-durable-agent/04-langgraph-agent-dark.svg" alt="The LangGraph agent. Input is the email plus AgentContext assembled by the worker: user preferences, sender history, edit patterns, reflexion insights, performance summary, and thread history with activeResources when threaded. Five nodes run in order: classify (Haiku 4.5, temperature 0.0, intent and confidence), extract (Haiku 4.5, 0.0, dates, times, people), select_action (Sonnet 4.6, 0.0, action types), generate_payload (Sonnet 4.6, 0.3, draft reply, event or task) and reflect (Sonnet 4.6, 0.0, a score from 0 to 1). Reflect loops back to generate_payload only while all three hard constraints hold: score below 0.75, at most 2 refinements, and at least 25 seconds left before the activity timeout. Output to the worker is proposed_actions, reasoning_trace and reflection_score. Separately, the /generate-insight endpoint runs the reflexion node (Sonnet 4.6, temperature 0.2).">
</div>

The agent uses the same explicit state contract pattern from Piper and Nova — a TypedDict with every field documented — so I will skip the definition here and show what is different. The graph is a linear 5-node pipeline (classify → extract → select → generate → reflect) with one conditional edge: reflect loops back to generate if the quality score is below 0.75 and the refinement budget allows.

### Inside a Node: classify

Each node follows the same pattern: render a prompt from a Jinja2 template, call the LLM with a Pydantic response schema, and fall back to safe defaults if anything goes wrong. The classify node is representative:

```python
ALLOWED_INTENTS = {"Question", "Request", "SchedulingRequest", "Reminder", "InformationalUpdate"}

class ClassifyOutput(BaseModel):
    intent: str = Field(description="One of: Question, Request, SchedulingRequest, Reminder, InformationalUpdate")
    confidence: float = Field(ge=0.0, le=1.0, description="Classification confidence")
    reasoning: str = Field(description="Brief explanation of the classification")

async def classify_node(state: AgentState) -> dict[str, Any]:
    agent_context = state.get("agent_context", {})

    system_prompt = render("classify_system.j2")
    user_prompt = render(
        "classify_user.j2",
        sender_email=state["sender_email"],
        subject=state["subject"],
        body_text=state["body_text"],
        sender_history=agent_context.get("sender_history", []),
        reflexion_insights=agent_context.get("reflexion_insights", []),
    )

    model = get_model("haiku").with_structured_output(ClassifyOutput)
    result = await model.ainvoke([system_prompt, user_prompt])

    intent = result.intent if result.intent in ALLOWED_INTENTS else "InformationalUpdate"
    confidence = result.confidence if result.intent in ALLOWED_INTENTS else 0.5

    return {"intent": intent, "confidence": confidence}
```

The system prompt tells the model it is an email classifier and lists the five allowed intents with examples. The user prompt injects the email fields alongside sender history and reflexion insights — so if Haiku has seen 8 prior `SchedulingRequest` emails from the same sender, that pattern is right in the prompt. Pydantic's `with_structured_output` constrains the response to the `ClassifyOutput` schema, and the fallback on the last two lines ensures that if the model returns an intent outside the allowed set, the pipeline degrades to `InformationalUpdate` at 0.5 confidence rather than crashing.

### Cost-Optimized Model Routing

Aegis routes each stage to the cheapest model that can handle it. Structured output nodes use Haiku; reasoning nodes use Sonnet. Based on observed token counts across 150 emails, this is estimated to cut per-email cost by ~40% versus all-Sonnet. I did not A/B test Haiku versus Sonnet for classify and extract — the decision was a bet that structured output with constrained schemas does not need Sonnet's reasoning. The 96% classification accuracy on my (small, self-labeled) test set suggests the bet was reasonable, but I cannot say definitively that Sonnet would not have done better. The 4% misclassifications were almost always between `Request` and `InformationalUpdate` — emails like "FYI, we should probably revisit the budget" that blur the line between informing and asking. These misclassifications are low-cost because a wrong classification changes which prompt template the generate node uses, but the human still reviews the proposed action before anything executes.

| Node | Model | Why |
|------|-------|-----|
| classify | Haiku | Structured output with constrained schema — no reasoning needed |
| extract | Haiku | Deterministic data extraction from email body |
| select | Sonnet (~15x Haiku cost) | Action selection requires reasoning about context and history |
| generate | Sonnet | Payload generation requires nuanced understanding of tone |
| reflect | Sonnet | Quality evaluation requires judgment about proposal quality |

### The Reflection Quality Gate

The reflect node enforces a quality floor on proposed actions:

```python
_QUALITY_THRESHOLD: float = 0.75
_MAX_REFINE_ITERATIONS: int = 2
_MIN_REMAINING_BUDGET: float = 25.0

async def run(state: AgentState) -> dict[str, Any]:
    # Score the proposal via Sonnet
    result = await structured_model.ainvoke([system_prompt, user_prompt])

    score = result.score
    should_refine = result.should_refine

    # Hard constraints — can only tighten, never loosen
    if score >= _QUALITY_THRESHOLD:
        should_refine = False
    if current_refine_count >= _MAX_REFINE_ITERATIONS:
        should_refine = False
    if remaining_time < _MIN_REMAINING_BUDGET:
        should_refine = False

    return {
        "reflection_score": score,
        "should_refine": should_refine,
        "refine_count": current_refine_count + 1,
    }
```

Three hard constraints that **cannot be overridden** by the LLM:

1. **Quality threshold**: score >= 0.75 means the proposal is good enough, no refinement needed
2. **Iteration cap**: after 2 refinement attempts (3 total generations), accept whatever we have
3. **Time budget**: if less than 25 seconds remain before the Temporal activity timeout, stop refining

The constraints can only tighten (set `should_refine` to False), never loosen — preventing the quality gate from becoming an infinite loop.

---

## Three Emails Through the Harness

The architecture sections above describe each component in isolation. This section traces three real scenarios through the system — one where everything works, one where the quality gate catches a bad proposal, and one where a follow-up email reactivates a dormant workflow three days later.

### Scenario 1: The Happy Path

**Email:** Reema asks to schedule a Q3 design review Friday at 2 PM in Conference Room B.

The pipeline completes in ~4.2 seconds. Haiku classifies it as `SchedulingRequest` with 0.95 confidence (Reema's sender history shows 6/7 prior interactions were scheduling). Six parallel context queries return in ~120ms — including two reflexion insights: _"User prefers adding Teams link to meetings with Reema"_ and _"User always sets 30-min duration for design reviews."_

Sonnet generates a `CreateEvent` (with Teams link, 30-min duration — both from insights, not the email) and a `Reply` confirming the meeting. The reflect node scores 0.88 — above the 0.75 threshold, no refinement needed. The workflow transitions to `AWAITING_APPROVAL` and sleeps.

Five hours later, the user approves the `CreateEvent` as-is and edits the `Reply` to add "Looking forward to it." The whitelist validates `reply_body` as an editable field, both actions execute, and the evaluation activity records an `EDITED` outcome for the Reply. The reflexion node generates: _"User adds personal closing phrases to replies to reema@example.com — consider including a warm closing by default."_

Total: 5 LLM calls (2 Haiku, 3 Sonnet), ~$0.003.

### Scenario 2: Reflection Catches a Bad Proposal

**Email:** A colleague sends a vague message: "Can you take a look at the Q3 numbers when you get a chance? No rush."

Haiku classifies this as `Request` with 0.72 confidence — the low confidence is a signal that this email is ambiguous. Sonnet's first attempt at action generation proposes a `Reply` with a detailed offer to schedule a meeting to review the Q3 numbers together, plus a `CreateTask` to pull the Q3 data.

The reflect node scores this **0.61** — below the 0.75 threshold. The feedback: _"Proposal over-interprets the email. The sender said 'no rush' and 'take a look,' which suggests a low-urgency acknowledgment, not a meeting and task creation. The Reply is too aggressive for the sender's tone."_

The graph loops back to `generate_payload` for refinement attempt 1. This time, Sonnet generates a simpler proposal: a single `Reply` acknowledging the request and saying "I'll review the Q3 numbers this week." The reflect node scores this **0.82** — above threshold, refinement stops.

Without the quality gate, the user would have seen two unnecessary proposed actions and had to reject both manually. With it, the refinement happened in the background — the user saw only the corrected proposal. In three weeks of testing, roughly 1 in 8 proposals triggered at least one refinement loop — the quality gate silently fixing the pipeline's worst outputs before they reach the dashboard.

Total: 7 LLM calls (2 Haiku, 5 Sonnet — the extra 2 from the refinement loop), ~$0.005.

### Scenario 3: Follow-Up Reactivates a Dormant Workflow

**Monday:** Reema's design review workflow from Scenario 1 completed. The calendar event (`evt_cal_abc123`) and reply (`msg_reply_def456`) are tracked in `activeResources`. The workflow enters its 7-day dormant phase — a `condition` wait on `threadEmailQueue`.

**Wednesday, 3 PM:** Reema replies to the same Gmail thread: _"Actually, can we push this to next Monday? Something came up Friday."_

The Gmail push notification delivers to the Go API. The API looks up the existing workflow by `gmailThreadId` and sends a `newThreadEmailSignal` with the new message ID. The dormant workflow wakes up — `threadEmailQueue` has an entry, the `condition` resolves, and the outer loop begins iteration 2.

Context assembly now includes thread history: the original email, the calendar event the workflow created, and the reply it sent. The agent context includes the `activeResources` array with `evt_cal_abc123`.

Sonnet generates an `UpdateEvent` targeting `evt_cal_abc123` — moving the event from Friday to Monday at 2 PM — plus a `Reply` confirming the change. Critically, the `resource_ref` in the `UpdateEvent` payload points to a tracked resource of type `CreateEvent`, so the type-aware validation passes. If Sonnet had hallucinated a different event ID (as it did in the failure described earlier), the validation would downgrade the action to `REJECTED` with `execution_ref: 'blocked:invalid-resource-ref'` — the user would never see it, and the audit trail would capture the blocked attempt.

The user approves both actions. The calendar event updates, the reply sends, and the workflow re-enters its dormant phase — carrying the updated `activeResources` with the new event details. If Reema replies again within 7 days, the same workflow wakes up with full context. If not, it terminates cleanly.

---

## Gmail Integration: Push, Poll, and Watchdog

Aegis monitors Gmail through a three-layer strategy that prioritizes push notifications but gracefully degrades to polling when push fails.

**Layer 1: Push (Primary).** Google Cloud Pub/Sub delivers real-time notifications when new emails arrive. The Go API receives these as webhooks, verifies the Google OIDC JWT, and fans out to individual `emailWorkflow` instances via an `inboxSyncWorkflow`. As described in the failure section above, push is less reliable than the documentation suggests — which is why the fallback layers exist.

**Layer 2: Poll Fallback.** A `gmailPollFallbackWorkflow` polls Gmail every 30 seconds with `is:unread after:<epoch_seconds>`, catching anything push missed. The workflow uses `continueAsNew` after 100 iterations to prevent unbounded history growth — a 30-second poll loop would accumulate 2,880 events per day without this. When the poll detects emails that push already delivered, the `startWorkflow` call for that message ID returns a `WorkflowExecutionAlreadyStarted` error — the poll workflow catches this and moves on. In steady state, roughly 95% of poll iterations find nothing new; the cost is one Gmail API call every 30 seconds, well within quota.

**Layer 3: Push Watchdog.** A `gmailPushWatchdogWorkflow` monitors push health. If no push has arrived in the last 60 seconds, it starts the poll fallback as a child workflow. When push resumes, the watchdog signals the poll fallback to stop.

### Idempotency Everywhere

Every workflow in Aegis is idempotent. The workflow ID encodes the email message — `email-{userId}-{messageId}` for email workflows, `inbox-sync-{historyId}` for inbox syncs. If both push and poll detect the same email and attempt to start the same workflow, Temporal deduplicates on the workflow ID. The second `startWorkflow` call is a no-op. At the action execution level, idempotency is enforced by checking for existing `execution_ref` values before calling Google APIs — Temporal returns the cached result for activities that already completed.

---

## Early Results

The most interesting signal after three weeks: the edit rate dropped from ~35% in the first week to ~26% by the third week. The system is learning which fields I change and what tone I prefer — not dramatically, but measurably. After 150 emails, 12 reflexion insights accumulated, each one specific enough to influence future proposals ("add a warm closing for Reema," "default to 2 PM for design reviews").

A caveat: this is 150 emails, single user, limited sender diversity. The sample is too small for statistical significance on most metrics, and the accuracy figure is self-labeled. I am sharing the numbers because directional signals are still useful, and because I think more builders should publish early data even when the sample is small.

| Metric | Value |
|--------|-------|
| Approval rate (no edits) | 68% |
| Edit rate | 26% (down from 35% in week 1) |
| Rejection rate | 6% |
| Refinement trigger rate | ~12.5% (1 in 8 proposals looped back to generate) |
| P95 end-to-end latency | 6.2s (Gmail push to dashboard) |
| Per-email LLM cost (Haiku+Sonnet) | ~$0.003 (40% reduction vs all-Sonnet) |
| Reflexion insights generated | 12 (after 150 emails) |

The feedback loop that drives this learning:

<div class="themed-svg">
<img class="svg-light" src="/images/blog/aegis-durable-agent/05-memory-architecture.svg" alt="The learning feedback loop. The agent proposes actions; the human approves, edits or rejects them in the dashboard, hours or days later; the evaluation activity records the outcome with the edited fields; reflexion generates an insight; the insight persists in TimescaleDB as episodic memory; and context assembly sanitizes it and injects it into the prompt before the next classify and generate. Over three weeks and 150 emails, the edit rate fell from 35% to 26%, 12 insights accumulated, and outcomes were 68% approved, 26% edited and 6% rejected. Example insights: add a warm closing for Reema; default to 2 PM for design reviews; include project codes in calendar titles. Single user, self-labeled: directional, not significant.">
<img class="svg-dark" src="/images/blog/aegis-durable-agent/05-memory-architecture-dark.svg" alt="The learning feedback loop. The agent proposes actions; the human approves, edits or rejects them in the dashboard, hours or days later; the evaluation activity records the outcome with the edited fields; reflexion generates an insight; the insight persists in TimescaleDB as episodic memory; and context assembly sanitizes it and injects it into the prompt before the next classify and generate. Over three weeks and 150 emails, the edit rate fell from 35% to 26%, 12 insights accumulated, and outcomes were 68% approved, 26% edited and 6% rejected. Example insights: add a warm closing for Reema; default to 2 PM for design reviews; include project codes in calendar titles. Single user, self-labeled: directional, not significant.">
</div>

---

## Security Architecture

An agent that monitors your email, accesses your calendar, and sends replies on your behalf has attack surfaces that most web apps do not: **the LLM can be manipulated through email content** and **episodic memory can be poisoned across sessions**.

### Memory Poisoning

Episodic memory introduces a subtle vector: if a malicious email causes the agent to generate a poisoned insight (e.g., embedding instructions in the reflexion text), that insight persists in TimescaleDB and gets injected into future prompts — potentially influencing classifications for weeks. Aegis sanitizes insights at the read path:

```typescript
const sanitized = rawInsight
  .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')  // Strip control chars
  .slice(0, 500);  // Truncate to prevent prompt stuffing
```

To be direct: this mitigation is weak against a sophisticated attacker. A well-crafted poisoning payload using normal characters within 500 characters would bypass both defenses. Memory poisoning via episodic storage is an open problem I have not solved — the sanitization raises the bar against naive attacks but does not close the vector. The real defense is the approval step: a poisoned insight might cause a bad proposal, but the human still has to approve it before anything executes. This defense weakens if approval becomes habitual — a risk as the system earns trust and the user starts rubber-stamping proposals without careful review.

### Resource Ref Hallucination

The LLM hallucination failure from the "What Went Wrong" section motivated type-aware resource validation (shown in the email workflow section above). Without it, a prompt-injected email could cause the LLM to generate a `DeleteEvent` action with a fabricated `resource_ref` — potentially deleting a calendar event the agent did not create. The type-aware validation ensures only tracked resources from the current workflow can be targeted, and only by the correct action type.

---

## Operationalization

Development runs in Docker Compose (8 services). Production uses Kubernetes on Azure AKS with Kustomize overlays and Azure Key Vault for secrets. Temporal itself runs self-hosted — a single-node deployment with PostgreSQL as the persistence backend (the same TimescaleDB instance, separate schema). I evaluated Temporal Cloud but chose self-hosted because the workflow volume is low (~50 workflows/day) and I wanted direct access to the Temporal database for debugging replay issues. The trade-off is operational burden: Temporal schema migrations during upgrades require careful coordination with the worker deployments.

Every state transition is recorded in an immutable `audit_events` table — **who** (USER or SYSTEM), **what** (which action, which fields were edited), and **when**. This matters because a durable workflow that sleeps for days and processes signals from multiple sources needs a forensic record. When a user reports "the agent sent the wrong reply," the audit trail shows exactly which signals arrived, what edits were applied, and whether the whitelist filtered anything. Temporal's event history records *what the workflow did*; the audit trail records *why the human told it to*.

---

## What I Learned Building Aegis

### 1. Temporal Changes How You Think About State

Before Temporal, I designed systems around database state transitions: write a status, poll for the next status, handle partial failures with compensating transactions. With Temporal, the workflow function **is** the state machine. Status updates are side effects, not the primary control flow. The `await condition(() => pendingCommands.length > 0, '7d')` call is not polling — it is a durable sleep that the Temporal server manages.

This mental shift took real adjustment. My first instinct was to add database-level locking, retry loops, and dead letter queues. Temporal made all of that unnecessary — the workflow function is the single source of truth for what step the workflow is on, and the event history is the single source of truth for what has happened so far.

### 2. Cross-Service Contracts Need a Single Source of Truth

When two services in different languages must agree on a data format — an encryption wire format, a JSON API envelope, a Temporal activity payload — the *specification* must exist as a standalone artifact, not as an implementation detail buried in one service's code. Aegis has five services in three languages. Every boundary between them is a contract. If the Go API defines the shape of a webhook payload implicitly through its implementation, and the TypeScript worker reverse-engineers the format by reading Go code, the two will drift. Write the contract down once. Test both sides against it. Do not let either side be the de facto spec.

### 3. The Approval Step Is Where the System Actually Learns

I initially thought of human-in-the-loop approval as a safety mechanism — a way to prevent bad actions from executing. It is that. But the more important function turned out to be *training data generation*. Every approval-with-edit tells the system exactly what was wrong and what the user wanted instead. Every rejection tells it which proposals to avoid entirely. This is higher-quality feedback than any automated evaluation could produce, because the user is evaluating against their own unstated preferences.

The 12 reflexion insights Aegis generated after 150 emails are not impressive in quantity. But they are impressively *specific*: "add a warm closing for Reema," "default to 2 PM for design reviews," "include project codes in calendar titles." These are preferences I would struggle to articulate upfront but can easily correct in the moment. The approval step is not a tax on the user — it is the system's primary learning channel.

### 4. Test the Boundaries, Not Just the Pipeline

If I were starting Aegis over, I would write boundary tests before pipeline tests. The most consequential bugs were all at boundaries — and none showed up in unit tests or happy-path integration tests. They showed up when I stressed the boundary itself: feed 20 follow-ups into a thread and verify every email is processed. Run push and poll concurrently and verify deduplication. Ask the LLM to generate actions against resources that do not exist. These tests are annoying to write because they require realistic fixtures, but they catch the bugs that matter.

---

## What's Next

The trajectory from Piper to Nova to Aegis follows a clear progression: from reactive request-response to durable event-driven workflows, from synchronous delivery to human-in-the-loop approval, from session-scoped memory to persistent episodic learning. Each system builds on the lessons of the previous one. The harness pattern — context assembly, tool curation, reasoning, quality gates, learning — remains the constant. What changes is the orchestration around it.

Piper proved the harness works as a monolith. Nova proved it scales as a graph. Aegis proved it survives across days. The three systems together cover the design space I set out to explore: how do you take an LLM from "stateless API call" to "durable, learning agent"?

But Aegis is still ultimately reactive — it waits for emails to arrive. The next question is whether an agent can be *proactive*: monitoring for calendar conflicts, flagging missed deadlines, initiating outreach without being triggered.

**Video walkthrough:** [Aegis on YouTube](https://youtu.be/h90my8CrNQs)

**Source code:** [Aegis on GitHub](https://github.com/keshavksingh/aegis-durable-agent)

---
