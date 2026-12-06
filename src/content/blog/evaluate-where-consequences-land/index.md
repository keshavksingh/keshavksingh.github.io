---
title: "Evaluate Where Consequences Land"
description: "A mental model for agent evals, from RAG to durable agents, worked through Nova and Aegis — the ladder of consequence, the eval grid, four rules, and a planted-regression experiment that found two blind spots in my own evaluator."
pubDate: "2026-12-06"
author: "Keshav Singh"
tags: ["Agent Evals", "Paper", "Durable Agents", "LLM-as-Judge", "Mutation Testing", "Goodhart's Law", "Agent Engineering", "AI Agents"]
---

<div class="paper-actions">
  <a class="paper-btn paper-btn-primary" href="/papers/evaluate-where-consequences-land.pdf" download>Download PDF</a>
  <a class="paper-btn" href="/papers/evaluate-where-consequences-land.pdf" target="_blank" rel="noopener">Open in new tab</a>
</div>

## Abstract

Teams evaluate what they can see: the answer, the message, the proposal. As agents gain memory, tools and persistence, their consequences land further from that visible output. They land in a conversation many turns long, in an external system the agent changed, and in a state of the world that unfolds over days. An eval aimed at the visible output then measures the wrong thing, and it measures it confidently.

This paper proposes a single principle for evaluating agents anywhere on the spectrum from retrieval-augmented generation to durable workflows: **evaluate where consequences land.** It turns the principle into a reusable model:

- **The ladder of consequence.** Four rungs (answer, conversation, action, journey) set by two axes: how far an agent reaches into state, and how long its consequences persist. Each rung inherits the evals of the rungs below it.
- **The eval grid.** The rungs are crossed with three independent witnesses: deterministic instruments, calibrated judges, and outcomes observed in people and the world. Every claim must be confirmed by two witnesses that do not share a failure mode.
- **Four rules and an eight-step method.** Grade the unit of consequence; call two independent witnesses; veto, never average; test the evaluator itself.

I give minimal formal definitions of witness collusion and of a state oracle's boundary. I then work the model through two systems at opposite ends of the spectrum: Nova, a retrieval-backed conversational agent, and Aegis, a durable email agent whose actions wait days for human approval.

On Aegis I apply the model to its own evaluator. I ran 16 classes of planted regression and 4 classes of benign change through the implemented graders, over 149 cases. The experiment found two blind spots: a wrong timezone offset was caught in 0 of 65 cases, and an injected recipient in 2 of 24. It also found a binding bug that rejected 25% of correct two-option scheduling outputs. That bug was fixed, and false alarms fell to zero. I close with starter kits for each rung, a cost model, and a pre-registered protocol for the real-model study that the current evidence still lacks.

## The Paper

<div id="paper-viewer" class="paper-viewer" data-src="/papers/evaluate-where-consequences-land.pdf">
  <p class="paper-loading">Loading paper…</p>
  <noscript><p>JavaScript is needed to show the paper inline. <a href="/papers/evaluate-where-consequences-land.pdf">Open the PDF</a> instead.</p></noscript>
</div>

## Related

_Related: [Evals Without Goodhart](/blog/evals-without-goodhart/) . [Building Aegis](/blog/aegis-durable-agent/) . [From RAG to Production Agents](/blog/from-rag-to-agents/)_

_Source: [Aegis on GitHub](https://github.com/keshavksingh/aegis-durable-agent) . [Nova on GitHub](https://github.com/keshavksingh/nova-langraph-ai-agent)_

<style>
  .paper-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 0.5rem 0 1.5rem; }
  .paper-btn {
    display: inline-block; padding: 0.55rem 1.1rem; border-radius: 8px;
    border: 1px solid var(--accent); color: var(--accent);
    font-size: 0.95rem; font-weight: 600; text-decoration: none; line-height: 1.4;
  }
  .paper-btn:hover { background: var(--accent); color: #fff; }
  .paper-btn-primary { background: var(--accent); color: #fff; }
  .paper-viewer { display: flex; flex-direction: column; gap: 1.25rem; margin: 1rem 0 2rem; }
  .paper-viewer canvas {
    display: block; width: 100%; height: auto; background: #fff;
    border-radius: 6px; box-shadow: var(--shadow-lg, 0 4px 16px rgba(0,0,0,0.15));
  }
  .paper-loading { color: var(--text-muted); font-style: italic; }
</style>

<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
<script>
  (function () {
    var viewer = document.getElementById('paper-viewer');
    if (!viewer) return;
    var src = viewer.getAttribute('data-src');
    function fallback() {
      viewer.innerHTML = '<p>The paper could not be shown inline. <a href="' + src + '">Open the PDF</a> instead.</p>';
    }
    if (!window.pdfjsLib) { fallback(); return; }
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    pdfjsLib.getDocument(src).promise.then(function (pdf) {
      viewer.innerHTML = '';
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var width = Math.max(viewer.clientWidth, 320);
      var canvases = [];
      for (var i = 1; i <= pdf.numPages; i++) {
        var c = document.createElement('canvas');
        c.setAttribute('aria-label', 'Page ' + i + ' of ' + pdf.numPages);
        viewer.appendChild(c);
        canvases.push(c);
      }
      function render(n) {
        if (n > pdf.numPages) return;
        pdf.getPage(n).then(function (page) {
          var base = page.getViewport({ scale: 1 });
          var vp = page.getViewport({ scale: (width / base.width) * dpr });
          var c = canvases[n - 1];
          c.width = vp.width; c.height = vp.height;
          page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise.then(function () { render(n + 1); });
        });
      }
      render(1);
    }).catch(fallback);
  })();
</script>
