// Diagram generator for "From RAG to Production Agents".
//
// Run from the repo root:
//   node src/content/blog/from-rag-to-agents/images/diagrams.mjs [NN ...]
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/from-rag-to-agents/ for the .themed-svg markup.
// Shares its look with every other post through ../../diagram-kit.mjs.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, Diagram, W, L, R, CW, measure } from '../../diagram-kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'from-rag-to-agents';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

// A node: rounded card with a title and optional detail line.
function node(d, { x, y, w, h, title, detail, tone = 'card', mono = false, ts = 12.5, ds = 11 }) {
	const tn = { card: ['card', 'border'], accent: ['accentSoft', 'accent'], purple: ['purpleSoft', 'purple'], green: ['greenSoft', 'green'], amber: ['amberSoft', 'amber'], red: ['redSoft', 'red'], neutral: ['surface', 'border'], strong: ['accent', 'accent'] }[tone];
	d.rect({ x, y, w, h, fill: tn[0], stroke: tn[1], rx: 9, sw: tone === 'card' || tone === 'neutral' ? 1.25 : 1.5, shadow: true });
	const fg = tone === 'strong' ? 'onStrong' : 'text';
	if (detail) {
		const th = d.text({ x: x + w / 2, y: y + 20, text: title, size: ts, weight: 700, color: fg, anchor: 'middle', mono, maxW: w - 16, lh: 1.2 });
		d.text({ x: x + w / 2, y: y + 20 + th + 1, text: detail, size: ds, color: tone === 'strong' ? 'onStrong' : 'muted', anchor: 'middle', maxW: w - 16, lh: 1.3 });
	} else {
		d.text({ x: x + w / 2, y: y + h / 2 + ts * 0.36, text: title, size: ts, weight: 700, color: fg, anchor: 'middle', mono });
	}
	return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h };
}

// ---------------------------------------------------------------------------
// 01 · RAG vs agent
// ---------------------------------------------------------------------------
function f01() {
	const d = new Diagram('01-rag-vs-agent', W, 580,
		'Retrieval alone is not enough',
		'An agent answers a broader question: figure out what to do, do it, verify the result, and improve over time.');
	// RAG lane
	d.eyebrow({ x: L, y: 104, text: 'RAG · a single retrieval-and-generate pass' });
	const rag = ['User query', 'Retrieve documents', 'Augment prompt', 'Generate response'];
	const rg = 26, rw = (CW - 3 * rg) / 4;
	rag.forEach((t, i) => {
		const x = L + i * (rw + rg);
		node(d, { x, y: 116, w: rw, h: 44, title: t, tone: 'neutral' });
		if (i < 3) d.arrow({ pts: [[x + rw + 3, 138], [x + rw + rg - 3, 138]], color: 'muted' });
	});
	// Agent lane
	d.rect({ x: L - 8, y: 190, w: CW + 16, h: 306, fill: 'accentBand', stroke: 'accent', rx: 14, sw: 1.25 });
	d.eyebrow({ x: L + 10, y: 216, text: 'Agent · decide, act, verify, improve', color: 'accent' });
	const g = 18, n1 = [['User query', 'with session context'], ['Guardrails', 'PII + injection'], ['Query rewrite', 'resolve pronouns'], ['Intent classify', '9 intents'], ['Planning', 'sub-goals']];
	const w1 = (CW - 20 - 4 * g) / 5, y1 = 230, h = 54;
	const row1 = n1.map(([t, dt], i) => {
		const nd = node(d, { x: L + 10 + i * (w1 + g), y: y1, w: w1, h, title: t, detail: dt });
		if (i < 4) d.flow({ pts: [[nd.r + 3, nd.cy], [nd.r + g - 3, nd.cy]], color: 'accent', sw: 1.5 });
		return nd;
	});
	// row 2: ReACT <-> tools loop, then quality and learning
	const y2 = 344;
	const loopX = L + 10, loopW = 240;
	d.rect({ x: loopX, y: y2 - 14, w: loopW, h: 100, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: loopX + 14, y: y2 + 4, text: 'The loop RAG lacks', color: 'accent' });
	const re = node(d, { x: loopX + 12, y: y2 + 16, w: 100, h: 54, title: 'ReACT', detail: 'reasoning', tone: 'card' });
	const tl = node(d, { x: loopX + loopW - 112, y: y2 + 16, w: 100, h: 54, title: 'Tool', detail: 'execution', tone: 'card' });
	d.flow({ pts: [[re.r + 3, re.cy - 8], [tl.x - 3, tl.cy - 8]], color: 'accent', sw: 1.5 });
	d.flow({ pts: [[tl.x - 3, tl.cy + 8], [re.r + 3, re.cy + 8]], color: 'accent', sw: 1.5 });
	// wrap from Planning down to the loop
	const p = row1[4];
	d.flow({ pts: [[p.cx, p.b + 3], [p.cx, 307], [loopX + loopW / 2, 307], [loopX + loopW / 2, y2 - 17]], color: 'accent', sw: 1.5, r: 8 });
	const n2 = [['Response framing', 'card', 'polish for the user'], ['Reflection', 'purple', 'score + refine'], ['Reflexion', 'green', 'learn for next time'], ['Delivery', 'card', 'stream to client']];
	const x2 = loopX + loopW + g, w2 = (L + 10 + CW - 20 - x2 - 3 * g) / 4;
	let prev = loopX + loopW;
	const row2 = n2.map(([t, tone, dt], i) => {
		const x = x2 + i * (w2 + g);
		d.flow({ pts: [[prev + 3, y2 + 36], [x - 3, y2 + 36]], color: 'accent', sw: 1.5 });
		const nd = node(d, { x, y: y2 + 9, w: w2, h, title: t, detail: dt, tone, ts: 12 });
		prev = x + w2;
		return nd;
	});
	// learning loop: Reflexion insights feed the next ReACT run
	const rx = row2[2];
	d.arrow({ pts: [[rx.cx, rx.b + 3], [rx.cx, 470], [re.cx, 470], [re.cx, re.b + 3]], color: 'green', dash: '5 4', sw: 1.5, r: 8 });
	d.label({ x: (rx.cx + re.cx) / 2, y: 474, text: 'Insights carried into the next query', color: 'green', size: 11, bg: 'accentBand' });
	// capabilities RAG does not have
	d.eyebrow({ x: L, y: 526, text: 'What the agent adds' });
	d.chips({ x: L, y: 536, maxW: CW, items: ['Tool selection', 'ReACT self-correction', 'Planning + iteration', 'Reflection', 'Reflexion', 'Guardrails', 'Per-request metrics'].map((t) => ({ text: t, tone: 'accent' })), size: 11, h: 22, mono: false });
	return d;
}

// ---------------------------------------------------------------------------
// 02 · Piper service topology
// ---------------------------------------------------------------------------
function f02() {
	const d = new Diagram('02-piper-service-topology', W, 616,
		'Separated by concern, not by pipeline stage',
		'7 gRPC microservices, orchestrated by a central Agent Service.');
	// edge
	const cl = node(d, { x: L, y: 100, w: 170, h: 56, title: 'Client', detail: 'WebSocket', tone: 'neutral' });
	const gw = { x: L + 240, y: 96, w: 300, h: 64 };
	d.rect({ ...gw, fill: 'card', stroke: 'border', rx: 10, shadow: true });
	d.text({ x: gw.x + 16, y: gw.y + 26, text: 'Gateway Server', size: 13.5, weight: 700, color: 'text' });
	d.text({ x: gw.x + 16, y: gw.y + 46, text: 'JWT auth + rate limiting', size: 11, color: 'muted' });
	d.label({ x: gw.x + gw.w - 14, y: gw.y + 30, text: ':8765', mono: true, size: 10.5, anchor: 'end', bg: 'surface2' });
	d.flow({ pts: [[cl.r + 3, cl.cy], [gw.x - 3, cl.cy]], color: 'muted', sw: 1.5 });
	// agent service
	const ag = { x: L, y: 204, w: CW, h: 70 };
	d.flow({ pts: [[gw.x + gw.w / 2, gw.y + gw.h + 3], [gw.x + gw.w / 2, ag.y - 3]], color: 'accent', sw: 1.75 });
	d.text({ x: gw.x + gw.w / 2 + 10, y: 188, text: 'gRPC', size: 10.5, weight: 600, color: 'accent' });
	d.rect({ ...ag, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: ag.x + 18, y: ag.y + 26, text: 'Orchestrator', color: 'accent' });
	d.text({ x: ag.x + 18, y: ag.y + 52, text: 'Agent Service', size: 17, weight: 800, color: 'text' });
	d.label({ x: ag.x + 200, y: ag.y + 48, text: ':50054', mono: true, size: 10.5, anchor: 'start', bg: 'card' });
	d.text({ x: R - 18, y: ag.y + 26, text: 'All 15 stages run in one ProcessQuery() method', size: 11.5, weight: 600, color: 'accent', anchor: 'end' });
	const pipTone = { 4: 'amber', 6: 'accent', 9: 'purple', 11: 'green' };
	for (let i = 0; i < 15; i++) {
		const px = R - 18 - 8 - (14 - i) * 21, py = ag.y + 48;
		const tn = pipTone[i];
		d.circle({ cx: px, cy: py, r: 8.5, fill: tn || 'card', stroke: tn || 'borderStrong', sw: 1 });
		d.text({ x: px, y: py + 3, text: String(i), size: 8.5, weight: 700, color: tn ? 'onStrong' : 'muted', anchor: 'middle' });
	}
	// services
	const sv = [
		['LLM Service', 'Claude API', '50053'],
		['Memory Service', 'Session + history', '50055'],
		['Tool Service', '4 domain tools', '50056'],
		['Knowledge Service', 'Voyage AI + pgvector', '50052'],
		['Recommendation', 'Context-aware suggestions', '50057'],
	];
	const sg = 14, sw = (CW - 4 * sg) / 5, sy = 316, sh = 92;
	d.line({ pts: [[L + sw / 2, sy - 18], [R - sw / 2, sy - 18]], color: 'borderStrong', sw: 1.5 });
	d.line({ pts: [[W / 2, ag.y + ag.h], [W / 2, sy - 18]], color: 'borderStrong', sw: 1.5 });
	d.text({ x: W / 2 + 8, y: sy - 24, text: 'gRPC', size: 10.5, weight: 600, color: 'muted' });
	const S = sv.map(([t, dt, port], i) => {
		const x = L + i * (sw + sg);
		d.arrow({ pts: [[x + sw / 2, sy - 18], [x + sw / 2, sy - 3]], color: 'borderStrong', sw: 1.5 });
		d.rect({ x, y: sy, w: sw, h: sh, fill: 'card', stroke: 'border', rx: 10, shadow: true });
		d.text({ x: x + 12, y: sy + 24, text: t, size: 12.5, weight: 700, color: 'text' });
		d.text({ x: x + 12, y: sy + 42, text: dt, size: 10.5, color: 'muted', maxW: sw - 20 });
		d.label({ x: x + 12, y: sy + sh - 10, text: `:${port}`, mono: true, size: 10, anchor: 'start', bg: 'surface2' });
		return { x, cx: x + sw / 2, b: sy + sh };
	});
	// tool -> knowledge semantic search
	d.arrow({ pts: [[S[2].x + sw + 2, sy + 30], [S[3].x - 2, sy + 30]], color: 'accent', sw: 1.5 });
	d.text({ x: S[2].x + 12, y: sy + 60, text: '→ semantic search', size: 10.5, weight: 600, color: 'accent' });
	// data stores
	const ds = [['Redis 7', 'Session cache', 'short-term', 'amber'], ['PostgreSQL 16 + pgvector', 'Relational data + embeddings', 'medium-term', 'accent'], ['TimescaleDB', 'Episodic memory', 'long-term', 'green']];
	const dg = 20, dw = (CW - 2 * dg) / 3, dy = 492, dh = 82;
	d.eyebrow({ x: L, y: dy - 10, text: 'Data' });
	const D0 = 0;
	const D = ds.map(([t, dt, tier, tc], i) => {
		const x = L + i * (dw + dg);
		d.rect({ x, y: dy, w: dw, h: dh, fill: 'surface', stroke: 'border', rx: 10 });
		d.text({ x: x + 16, y: dy + 26, text: t, size: 13, weight: 700, color: 'text' });
		d.text({ x: x + 16, y: dy + 45, text: dt, size: 11, color: 'muted' });
		d.eyebrow({ x: x + 16, y: dy + 68, text: tier, color: tc });
		return { x, w: dw };
	});
	// routes: memory -> all three; tool and knowledge -> postgres
	const c1 = 434, c2 = 452, c3 = 466;
	const mem = S[1], tool = S[2], ks = S[3];
	d.line({ pts: [[mem.cx, mem.b], [mem.cx, c1]], color: 'purple', sw: 1.5 });
	d.arrow({ pts: [[mem.cx, c1], [D[0].x + 120, c1], [D[0].x + 120, dy - 3]], color: 'purple', sw: 1.5, r: 6 });
	d.arrow({ pts: [[mem.cx, c1], [D[1].x + 70, c1], [D[1].x + 70, dy - 3]], color: 'purple', sw: 1.5, r: 6 });
	d.arrow({ pts: [[D[1].x + 70, c1], [D[2].x + 90, c1], [D[2].x + 90, dy - 3]], color: 'purple', sw: 1.5, r: 6 });
	d.arrow({ pts: [[tool.cx, tool.b], [tool.cx, dy - 3]], color: 'muted', sw: 1.5 });
	d.arrow({ pts: [[ks.cx, ks.b], [ks.cx, c3], [D[1].x + dw - 60, c3], [D[1].x + dw - 60, dy - 3]], color: 'muted', sw: 1.5, r: 6 });
	d.text({ x: mem.cx - 8, y: c1 - 8, text: 'Memory: three tiers', size: 10.5, weight: 600, color: 'purple', anchor: 'end' });
	return d;
}

// ---------------------------------------------------------------------------
// 03 · Piper's 15-stage pipeline
// ---------------------------------------------------------------------------
function f03() {
	const d = new Diagram('03-fifteen-stage-pipeline', W, 684,
		'The 15-stage pipeline',
		'Every query traverses it in order, inside one ProcessQuery() method.');
	const st = [
		['Session context', 'Load last 10 turns from Redis/PostgreSQL'],
		['Input guardrails', 'Regex PII + injection detection'],
		['Query rewriting', 'Pronoun resolution via LLM', 'flag'],
		['Intent classification', '9 intents + confidence + domain relevance'],
		['Decision routing', 'Normal flow or short-circuit', 'route'],
		['Planning', 'Decompose into sub-goals', 'flag'],
		['ReACT loop', 'Reasoning + tool calls, max 8 iterations', 'accent'],
		['Multi-agent orchestration', 'Specialist agents if needed', 'flag'],
		['Response framing', 'Polish raw answer for user'],
		['Reflection', 'Evaluate + refine quality gate', 'purple'],
		['Output guardrails', 'PII redaction'],
		['Reflexion', 'Persistent learning insight', 'green'],
		['Evaluation storage', 'Metrics to TimescaleDB'],
		['Recommendations', 'Context-aware suggestions'],
		['Stream to client', 'WebSocket events + response'],
	];
	const flagged = new Set([2, 5, 7, 9, 11]);
	const g = 14, cw = (CW - 4 * g) / 5, ch = 100;
	const rowY = [104, 374, 526];
	const cards = st.map(([t, dt, kind], i) => {
		const r = Math.floor(i / 5), c = i % 5, x = L + c * (cw + g), y = rowY[r];
		const tone = kind === 'accent' ? 'accent' : kind === 'purple' ? 'purple' : kind === 'green' ? 'green' : kind === 'route' ? 'amber' : 'card';
		const fills = { card: ['card', 'border'], accent: ['accentSoft', 'accent'], purple: ['purpleSoft', 'purple'], green: ['greenSoft', 'green'], amber: ['amberSoft', 'amber'] }[tone];
		d.rect({ x, y, w: cw, h: ch, fill: fills[0], stroke: fills[1], rx: 10, sw: tone === 'card' ? 1.25 : 1.5, shadow: true });
		d.badge({ cx: x + 20, cy: y + 20, n: i, tone: tone === 'card' ? 'neutral' : tone, r: 10 });
		const th = d.text({ x: x + 12, y: y + 48, text: t, size: 12.5, weight: 700, color: 'text', maxW: cw - 22, lh: 1.2 });
		d.text({ x: x + 12, y: y + 50 + th, text: dt, size: 10.5, color: 'muted', maxW: cw - 22, lh: 1.3 });
		if (flagged.has(i)) d.label({ x: x + cw - 10, y: y + 24, text: 'toggle', size: 9.5, color: 'muted', anchor: 'end', bg: 'surface2', padX: 5 });
		return { x, y, cx: x + cw / 2, r: x + cw, b: y + ch };
	});
	// arrows inside rows
	cards.forEach((c, i) => {
		if (i % 5 !== 4 && i < 14) d.flow({ pts: [[c.r + 2, c.y + ch / 2], [c.r + g - 2, c.y + ch / 2]], color: 'accent', sw: 1.5 });
	});
	// wrap 4 -> 5 (normal flow) around the short-circuit panel, and 9 -> 10
	const s4 = cards[4], s5 = cards[5];
	const wy = s4.b + 16;
	d.flow({ pts: [[s4.x + 34, s4.b + 2], [s4.x + 34, wy], [s5.x + 34, wy], [s5.x + 34, s5.y - 3]], color: 'accent', sw: 1.5, r: 8 });
	d.label({ x: s4.x - 40, y: wy + 4, text: 'normal flow', color: 'accent', size: 10.5, bg: 'bg' });
	const s9 = cards[9], s10 = cards[10];
	const wy2 = s9.b + 18;
	d.flow({ pts: [[s9.cx, s9.b + 2], [s9.cx, wy2], [s10.cx, wy2], [s10.cx, s10.y - 3]], color: 'accent', sw: 1.5, r: 8 });
	// short-circuit panel under stage 4
	const px = cards[1].x, pw = R - px - 0, py = wy + 22, ph = 160 - 22 - 26;
	d.rect({ x: px, y: py, w: R - px, h: ph, fill: 'amberSoft', stroke: 'amber', rx: 10, dash: '5 4', sw: 1.25 });
	d.arrow({ pts: [[s4.x + cw - 30, s4.b + 2], [s4.x + cw - 30, py - 2]], color: 'amber', dash: '4 3', sw: 1.5 });
	d.eyebrow({ x: px + 16, y: py + 22, text: 'Short-circuit routes from stage 4', color: 'amber' });
	const routes = [['Session query', 'handle from memory'], ['Out of scope', 'redirect with catalog context'], ['Clarification', 'ask a clarifying question']];
	const rw = (R - px - 32 - 2 * 12) / 3;
	routes.forEach(([a, b], i) => {
		const x = px + 16 + i * (rw + 12);
		d.rect({ x, y: py + 32, w: rw, h: 38, fill: 'card', stroke: 'border', rx: 8 });
		d.text({ x: x + 10, y: py + 48, text: a, size: 11.5, weight: 700, color: 'text' });
		d.text({ x: x + 10, y: py + 63, text: b, size: 10.5, color: 'muted' });
	});
	d.text({ x: px + 16, y: py + ph - 14, text: 'In Piper these still pass through every later stage as no-ops.', size: 11, weight: 600, color: 'amber' });
	// legend
	d.label({ x: L, y: 664, text: 'toggle', size: 9.5, color: 'muted', anchor: 'start', bg: 'surface2', padX: 5 });
	d.text({ x: L + 48, y: 664, text: 'Feature-flagged: can be disabled independently via environment variables.', size: 11, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 04 · Nova's LangGraph topology
// ---------------------------------------------------------------------------
function f04() {
	const d = new Diagram('04-nova-graph-topology', W, 760,
		'Conditional routing is declarative',
		'Session, out-of-scope and clarification queries take the fast path to END. Both reasoning paths converge.');
	const sx = L, sw = 236, nh = 38;
	const spine = (y, name, tone = 'card') => node(d, { x: sx, y, w: sw, h: nh, title: name, mono: true, ts: 12, tone });
	const chip = (x, y, t, color = 'muted', bg = 'bg') => d.label({ x, y, text: t, mono: true, size: 10.5, color, bg });
	// START
	d.rect({ x: sx + sw / 2 - 40, y: 96, w: 80, h: 26, fill: 'green', stroke: 'green', rx: 13 });
	d.text({ x: sx + sw / 2, y: 113.5, text: 'START', size: 11, weight: 800, color: 'onStrong', anchor: 'middle' });
	const ys = { load: 146, guard: 204, rewrite: 274, classify: 332, plan: 432, react: 516 };
	const n = {
		load: spine(ys.load, 'load_context'),
		guard: spine(ys.guard, 'check_input_guardrails'),
		rewrite: spine(ys.rewrite, 'rewrite_query'),
		classify: spine(ys.classify, 'classify_intent', 'amber'),
		plan: spine(ys.plan, 'generate_plan', 'amber'),
		react: spine(ys.react, 'run_react_loop', 'accent'),
	};
	const cx = sx + sw / 2;
	const down = (a, b) => d.flow({ pts: [[cx, a.b + 2], [cx, b.y - 3]], color: 'accent', sw: 1.5 });
	d.flow({ pts: [[cx, 124], [cx, n.load.y - 3]], color: 'accent', sw: 1.5 });
	down(n.load, n.guard); down(n.guard, n.rewrite); down(n.rewrite, n.classify); down(n.classify, n.plan); down(n.plan, n.react);
	chip(cx, (n.guard.b + n.rewrite.y) / 2 + 4, 'continue', 'accent');
	chip(cx, (n.classify.b + n.plan.y) / 2 + 4, 'normal', 'accent');
	chip(cx, (n.plan.b + n.react.y) / 2 + 4, 'standard', 'accent');
	// END rail
	const ex = 676, railTop = 196, railBot = 476, railMid = (railTop + railBot) / 2;
	d.rect({ x: ex, y: railTop, w: 8, h: railBot - railTop, fill: 'borderStrong', stroke: 'none', rx: 4 });
	const fastX = 724;
	d.arrow({ pts: [[ex + 11, railMid], [fastX - 3, railMid]], color: 'muted', sw: 1.5 });
	d.eyebrow({ x: fastX, y: railMid - 30, text: 'Fast path' });
	d.rect({ x: fastX, y: railMid - 17, w: R - fastX, h: 34, fill: 'text', stroke: 'text', rx: 17 });
	d.text({ x: (fastX + R) / 2, y: railMid + 4.5, text: 'END', size: 12, weight: 800, color: 'bg', anchor: 'middle' });
	d.text({ x: fastX, y: railMid + 36, text: 'Skips the ReACT', size: 11, color: 'muted' });
	d.text({ x: fastX, y: railMid + 51, text: 'loop entirely', size: 11, color: 'muted' });
	// blocked
	d.arrow({ pts: [[n.guard.r + 3, n.guard.cy], [ex - 3, n.guard.cy]], color: 'red', sw: 1.5, dash: '5 4' });
	chip((n.guard.r + ex) / 2, n.guard.cy - 6, 'blocked', 'red');
	// handlers
	const hx = 330, hw = 262, hh = 44;
	const handler = (y, route, name, tone = 'card') => {
		d.rect({ x: hx, y, w: hw, h: hh, fill: tone === 'accent' ? 'accentSoft' : 'card', stroke: tone === 'accent' ? 'accent' : 'border', rx: 9, sw: tone === 'accent' ? 1.5 : 1.25, shadow: true });
		d.text({ x: hx + 12, y: y + 17, text: route, size: 10, weight: 600, color: tone === 'accent' ? 'accent' : 'amber', mono: true });
		d.text({ x: hx + 12, y: y + 34, text: name, size: 12, weight: 700, color: 'text', mono: true });
		return { y, cy: y + hh / 2, r: hx + hw, b: y + hh };
	};
	const fanX = 296;
	const hs = [
		handler(272, 'session_query', 'handle_session_query'),
		handler(324, 'out_of_scope', 'handle_out_of_scope'),
		handler(376, 'clarification', 'handle_clarification'),
	];
	hs.forEach((h) => {
		d.arrow({ pts: [[n.classify.r + 3, n.classify.cy], [fanX, n.classify.cy], [fanX, h.cy], [hx - 3, h.cy]], color: 'amber', sw: 1.5, r: 6 });
		d.arrow({ pts: [[h.r + 3, h.cy], [ex - 3, h.cy]], color: 'muted', sw: 1.5 });
	});
	const simple = handler(n.plan.cy - hh / 2, 'simple', 'handle_simple_intent');
	d.arrow({ pts: [[n.plan.r + 3, n.plan.cy], [hx - 3, n.plan.cy]], color: 'amber', sw: 1.5 });
	d.arrow({ pts: [[simple.r + 3, simple.cy], [ex - 3, simple.cy]], color: 'muted', sw: 1.5 });
	const multi = handler(n.react.cy - hh / 2, 'multi_agent', 'run_multi_agent', 'accent');
	d.flow({ pts: [[n.plan.r + 3, n.plan.b - 9], [fanX + 12, n.plan.b - 9], [fanX + 12, multi.cy], [hx - 3, multi.cy]], color: 'accent', sw: 1.5, r: 6 });
	// quality phase
	const qy = 596, qh = 140;
	d.rect({ x: L, y: qy, w: CW, h: qh, fill: 'accentBand', stroke: 'accent', rx: 14, sw: 1.25 });
	d.eyebrow({ x: R - 16, y: qy + 22, text: 'Shared quality phase', color: 'accent', anchor: 'end' });
	const q1 = ['frame_response', 'run_reflection', 'check_output_guardrails'];
	const q2 = ['store_reflexion', 'store_evaluation', 'deliver_response'];
	const qg = 30, qw = (CW - 32 - 2 * qg - 0) / 3;
	const qtone = { run_reflection: 'purple', store_reflexion: 'green' };
	const Q1 = q1.map((t, i) => node(d, { x: L + 16 + i * (qw + qg), y: qy + 34, w: qw, h: 38, title: t, mono: true, ts: 11.5, tone: qtone[t] || 'card' }));
	const qw2 = (CW - 32 - 3 * qg - 70) / 3;
	const Q2 = q2.map((t, i) => node(d, { x: L + 16 + i * (qw2 + qg), y: qy + 88, w: qw2, h: 38, title: t, mono: true, ts: 11.5, tone: qtone[t] || 'card' }));
	Q1.forEach((a, i) => { if (i < 2) d.flow({ pts: [[a.r + 3, a.cy], [Q1[i + 1].x - 3, a.cy]], color: 'accent', sw: 1.5 }); });
	Q2.forEach((a, i) => { if (i < 2) d.flow({ pts: [[a.r + 3, a.cy], [Q2[i + 1].x - 3, a.cy]], color: 'accent', sw: 1.5 }); });
	const last = Q1[2], first2 = Q2[0];
	d.flow({ pts: [[last.cx, last.b + 2], [last.cx, qy + 80], [first2.cx, qy + 80], [first2.cx, first2.y - 3]], color: 'accent', sw: 1.5, r: 6 });
	const endX = Q2[2].r + qg;
	d.flow({ pts: [[Q2[2].r + 3, Q2[2].cy], [endX - 3, Q2[2].cy]], color: 'accent', sw: 1.5 });
	d.rect({ x: endX, y: Q2[2].cy - 15, w: R - 16 - endX, h: 30, fill: 'text', stroke: 'text', rx: 15 });
	d.text({ x: (endX + R - 16) / 2, y: Q2[2].cy + 4.5, text: 'END', size: 12, weight: 800, color: 'bg', anchor: 'middle' });
	// converge into frame_response
	const fr = Q1[0];
	d.flow({ pts: [[cx, n.react.b + 2], [cx, fr.y - 3]], color: 'accent', sw: 1.75 });
	d.flow({ pts: [[hx + hw / 2, multi.b + 2], [hx + hw / 2, 572], [fr.r - 40, 572], [fr.r - 40, fr.y - 3]], color: 'accent', sw: 1.5, r: 8 });
	d.label({ x: hx + hw / 2 + 4, y: 576, text: 'both paths converge', color: 'accent', size: 10.5, bg: 'bg', anchor: 'start' });
	return d;
}

// ---------------------------------------------------------------------------
// 05 · ReACT loop
// ---------------------------------------------------------------------------
function f05() {
	const d = new Diagram('05-react-loop', W, 492,
		'Think before you act. Observe the result. Think again.',
		'It runs up to 8 iterations but exits the moment the LLM produces an Answer.');
	const th = { x: 330, y: 104, w: 200, h: 82 };
	const ac = { x: 548, y: 296, w: 230, h: 96 };
	const ob = { x: 82, y: 296, w: 230, h: 96 };
	const card = (b, eb, title, body, tone, mono) => {
		const f = { accent: ['accentSoft', 'accent'], card: ['card', 'border'], purple: ['purpleSoft', 'purple'] }[tone];
		d.rect({ ...b, fill: f[0], stroke: f[1], rx: 12, sw: 1.5, shadow: true });
		d.eyebrow({ x: b.x + 16, y: b.y + 24, text: eb, color: tone === 'card' ? 'muted' : tone });
		d.text({ x: b.x + 16, y: b.y + 48, text: title, size: 15, weight: 800, color: 'text' });
		if (body) d.text({ x: b.x + 16, y: b.y + 70, text: body, size: 11, color: 'body', mono, maxW: b.w - 28 });
	};
	card(th, 'Reason', 'Thought', 'What do I need next?', 'accent');
	card(ac, 'Act', 'Action', 'product_search({...})', 'card', true);
	card(ob, 'Observe', 'Observation', 'Tool result, or the validation error', 'card');
	// cycle
	d.flow({ pts: [[th.x + th.w + 3, th.y + th.h - 20], [ac.x + ac.w / 2, th.y + th.h - 20], [ac.x + ac.w / 2, ac.y - 3]], color: 'accent', sw: 2, r: 12 });
	d.label({ x: ac.x + ac.w / 2, y: 254, text: 'Pattern A: tool call', color: 'accent', size: 11, bg: 'bg' });
	d.flow({ pts: [[ac.x - 3, ac.y + 34], [ob.x + ob.w + 3, ac.y + 34]], color: 'accent', sw: 2 });
	d.text({ x: (ac.x + ob.x + ob.w) / 2, y: ac.y + 26, text: 'tool returns', size: 11, weight: 600, color: 'accent', anchor: 'middle' });
	d.arrow({ pts: [[ac.x + 50, ac.y + ac.h + 3], [ac.x + 50, 420], [ob.x + ob.w - 50, 420], [ob.x + ob.w - 50, ob.y + ob.h + 3]], color: 'red', dash: '4 4', sw: 1.5, r: 8 });
	d.label({ x: W / 2, y: 424, text: 'Wrong parameters: the validation error becomes the next observation', size: 11, color: 'red', bg: 'bg' });
	d.flow({ pts: [[ob.x + ob.w / 2, ob.y - 3], [ob.x + ob.w / 2, th.y + th.h - 20], [th.x - 3, th.y + th.h - 20]], color: 'accent', sw: 2, r: 12 });
	d.label({ x: ob.x + ob.w / 2, y: 254, text: 'think again', color: 'accent', size: 11, bg: 'bg' });
	// in / out
	d.arrow({ pts: [[L + 4, th.y + 30], [th.x - 3, th.y + 30]], color: 'muted', sw: 1.5 });
	d.text({ x: L, y: th.y + 22, text: 'Query', size: 12, weight: 700, color: 'muted' });
	d.arrow({ pts: [[th.x + th.w + 3, th.y + 30], [R - 4, th.y + 30]], color: 'green', sw: 2 });
	d.text({ x: R, y: th.y + 22, text: 'Answer', size: 12.5, weight: 800, color: 'green', anchor: 'end' });
	d.text({ x: R, y: th.y + 50, text: 'Pattern B: final answer', size: 11, weight: 600, color: 'green', anchor: 'end' });
	// iteration badge in the middle of the loop
	const bx = W / 2, by = 242;
	d.rect({ x: bx - 112, y: by - 26, w: 224, h: 52, fill: 'surface', stroke: 'border', rx: 26 });
	d.text({ x: bx, y: by - 4, text: 'Up to 8 iterations', size: 13, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: bx, y: by + 14, text: 'simple 1-2 · complex 3-4', size: 11, color: 'muted', anchor: 'middle' });
	d.text({ x: W / 2, y: 470, text: 'The agent decides when it has enough information.', size: 12.5, weight: 600, color: 'muted', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 06 · Reflexion write and read paths
// ---------------------------------------------------------------------------
function f06() {
	const d = new Diagram('06-reflection-reflexion', W, 476,
		'Reflexion fixes all future responses',
		'Structured self-reflection, stored as persistent memory and retrieved at inference time.');
	// store in the middle
	const st = { x: 318, y: 176, w: 224, h: 128 };
	d.rect({ ...st, fill: 'greenSoft', stroke: 'green', rx: 14, sw: 1.75, shadow: true });
	d.eyebrow({ x: st.x + st.w / 2, y: st.y + 28, text: 'Persists across sessions', color: 'green', anchor: 'middle' });
	d.text({ x: st.x + st.w / 2, y: st.y + 56, text: 'TimescaleDB', size: 17, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: st.x + st.w / 2, y: st.y + 78, text: 'Immutable episodic memory', size: 11.5, color: 'body', anchor: 'middle' });
	d.text({ x: st.x + st.w / 2, y: st.y + 96, text: 'tagged with customer ID and intent', size: 11, color: 'muted', anchor: 'middle' });
	// write path (top-left)
	d.eyebrow({ x: L, y: 104, text: 'Write path · after each response' });
	const w1 = node(d, { x: L, y: 116, w: 128, h: 56, title: 'Reflection score', detail: 'below 0.7', tone: 'amber' });
	const w2 = { x: L + 148, y: 116, w: 0, h: 0 };
	d.rect({ x: L, y: 196, w: 266, h: 108, fill: 'card', stroke: 'border', rx: 10, shadow: true });
	d.text({ x: L + 14, y: 218, text: 'Generate a structured insight', size: 12.5, weight: 700, color: 'text' });
	d.chips({ x: L + 14, y: 228, maxW: 240, items: ['query pattern', 'failure reason', 'suggested improvement', 'key topics'].map((t) => ({ text: t, tone: 'neutral' })), size: 10.5, h: 21, gap: 5, mono: true });
	d.arrow({ pts: [[w1.cx, w1.b + 3], [w1.cx, 193]], color: 'muted', sw: 1.5 });
	d.arrow({ pts: [[L + 266 + 3, 250], [st.x - 3, 250]], color: 'green', sw: 1.75 });
	void w2;
	// read path (bottom-right)
	d.eyebrow({ x: 576, y: 104, text: 'Read path · before ReACT starts' });
	const r1 = node(d, { x: 576, y: 116, w: R - 576, h: 56, title: 'New query', detail: 'from any customer, any session', tone: 'card' });
	const r2 = { x: 576, y: 196, w: R - 576, h: 108 };
	d.rect({ ...r2, fill: 'card', stroke: 'border', rx: 10, shadow: true });
	d.text({ x: r2.x + 14, y: r2.y + 22, text: 'Fetch up to 3 insights', size: 12.5, weight: 700, color: 'text' });
	d.text({ x: r2.x + 14, y: r2.y + 42, text: 'matched by intent or topic overlap', size: 11, color: 'muted' });
	d.text({ x: r2.x + 14, y: r2.y + 70, text: 'Inject into the system prompt', size: 12.5, weight: 700, color: 'text' });
	d.flow({ pts: [[st.x + st.w + 3, 250], [r2.x - 3, 250]], color: 'green', sw: 1.75 });
	d.arrow({ pts: [[r1.cx, r1.b + 3], [r1.cx, r2.y - 3]], color: 'muted', sw: 1.5 });
	const rr = node(d, { x: 576, y: 328, w: R - 576, h: 52, title: 'ReACT runs with accumulated wisdom', tone: 'accent', ts: 12 });
	const rf = { x: L, y: 328, w: 266, h: 52 };
	d.rect({ ...rf, fill: 'purpleSoft', stroke: 'purple', rx: 10, sw: 1.25, dash: '4 3' });
	d.text({ x: rf.x + 14, y: rf.y + 21, text: 'Contrast: Reflection fixes this response', size: 11.5, weight: 700, color: 'purple' });
	d.text({ x: rf.x + 14, y: rf.y + 39, text: 'refines below 0.75, at most 2 iterations', size: 10.5, color: 'body' });
	d.flow({ pts: [[r1.cx, r2.y + r2.h + 3], [r1.cx, rr.y - 3]], color: 'accent', sw: 1.75 });
	// example
	d.rect({ x: L, y: 404, w: CW, h: 50, fill: 'surface', stroke: 'border', rx: 10 });
	d.eyebrow({ x: L + 16, y: 426, text: 'A real insight' });
	d.text({ x: L + 16, y: 444, text: '"When comparing warranties, check all products before generating the answer."', size: 12.5, weight: 600, color: 'text' });
	d.text({ x: R - 16, y: 434, text: 'score 0.52', size: 11, weight: 700, color: 'amber', anchor: 'end' });
	return d;
}

// ---------------------------------------------------------------------------
// 07 · Three memory tiers
// ---------------------------------------------------------------------------
function f07() {
	const d = new Diagram('07-memory-architecture', W, 540,
		'Memory at multiple time horizons',
		'Session state in Redis, conversation history in PostgreSQL, learning in TimescaleDB.');
	const tiers = [
		['Short-term', 'Redis', '30-minute TTL', [
			['Session metadata', 'TTL 30 min, sliding window'],
			['Active conversation turns', 'fast read/write'],
		], 'amber'],
		['Medium-term', 'PostgreSQL + pgvector', 'relational + vectors', [
			['Sessions', 'customer_id, created_at'],
			['Conversation turns', 'role, content, tool_calls, timestamp'],
			['Tool definitions', 'name, parameter_schema, is_active'],
			['Tool execution logs', 'input, output, latency, status'],
			['Product embeddings', 'Voyage AI, 1024-dim, IVFFlat'],
		], 'accent'],
		['Long-term', 'TimescaleDB', 'immutable', [
			['Episodic memories', 'reflexion_insight, evaluation_record; 7-day chunks'],
			['Session audit trail', 'every event, immutably; 1-day chunks'],
			['Daily session stats', 'continuous aggregate, refreshed hourly'],
		], 'green'],
	];
	const g = 24, cw = (CW - 2 * g) / 3, y0 = 96, ch = 422;
	const cols = tiers.map(([hz, name, tag, rows, tone], i) => {
		const x = L + i * (cw + g);
		d.rect({ x, y: y0, w: cw, h: ch, fill: 'surface', stroke: 'border', rx: 12 });
		d.eyebrow({ x: x + 16, y: y0 + 26, text: hz, color: tone });
		d.text({ x: x + 16, y: y0 + 52, text: name, size: 16, weight: 800, color: 'text' });
		d.label({ x: x + cw - 14, y: y0 + 28, text: tag, size: 10, color: tone, anchor: 'end', bg: `${tone}Soft` });
		const rows2 = rows.map(([t, dt], j) => {
			const ry = y0 + 70 + j * 68;
			d.rect({ x: x + 12, y: ry, w: cw - 24, h: 58, fill: 'card', stroke: 'border', rx: 8, shadow: true });
			d.text({ x: x + 24, y: ry + 22, text: t, size: 12, weight: 700, color: 'text' });
			d.text({ x: x + 24, y: ry + 39, text: dt, size: 10.5, color: 'muted', maxW: cw - 44, lh: 1.3 });
			return { y: ry, cy: ry + 29, r: x + cw - 12, x: x + 12 };
		});
		return { x, rows: rows2 };
	});
	// fallback Redis -> PostgreSQL
	const a = cols[0].rows[1], b = cols[1].rows[1];
	d.arrow({ pts: [[a.r + 3, a.cy], [b.x - 3, b.cy]], color: 'red', dash: '5 4', sw: 1.75 });
	d.rect({ x: cols[0].x + 12, y: y0 + 226, w: cw - 24, h: 70, fill: 'redSoft', stroke: 'red', rx: 8, dash: '4 3', sw: 1 });
	d.text({ x: cols[0].x + 16, y: y0 + 212, text: 'Session cache for sub-millisecond reads.', size: 11, color: 'muted' });
	d.text({ x: cols[0].x + 24, y: y0 + 250, text: 'If Redis goes down', size: 11.5, weight: 700, color: 'red' });
	d.text({ x: cols[0].x + 24, y: y0 + 268, text: 'fall back to PostgreSQL:', size: 11, color: 'body' });
	d.text({ x: cols[0].x + 24, y: y0 + 284, text: 'slower, but functional.', size: 11, color: 'body' });
	const tx = cols[2].x + 12, tw = cw - 24, ty = y0 + 296;
	d.rect({ x: tx, y: ty, w: tw, h: 84, fill: 'greenSoft', stroke: 'green', rx: 8, dash: '4 3', sw: 1 });
	d.text({ x: tx + 12, y: ty + 22, text: 'Where Reflexion learns', size: 11.5, weight: 700, color: 'green' });
	d.text({ x: tx + 12, y: ty + 40, text: 'Insights are written here and read back before the next ReACT loop.', size: 11, color: 'body', maxW: tw - 24, lh: 1.35 });
	return d;
}

// ---------------------------------------------------------------------------
// 08 · Evaluation at different time horizons
// ---------------------------------------------------------------------------
function f08() {
	const d = new Diagram('08-evaluation-layers', W, 630,
		'Measured across different time horizons',
		'Each layer runs on its own cadence, from every commit to a 30-day baseline.');
	const rows = [
		['Per commit', 'Layer 0', 'Regression prevention', '436 unit and integration tests; LLM calls mocked, zero API cost', 'Catches broken logic, routing and contracts', 'card'],
		['Per request', 'Layer 1', 'Online evaluation', 'Evaluation record in TimescaleDB: intent, confidence, reflection score, tools, steps, latency', 'Feeds quality metrics', 'card'],
		['Per session', 'Layer 2', 'Human feedback', 'Thumbs up/down, read through a calibration matrix against self-evaluation. The blind spot: the system thinks it is good, the human disagrees.', '', 'card'],
		['Per deploy', 'Layer 3', 'Offline benchmark', 'Golden dataset of 50+ curated scenarios', 'Blocks deploy: intent accuracy < 95% or any hallucination', 'red'],
		['Daily', 'Layer 4', 'Drift monitoring', 'Daily quality metrics against a 30-day rolling baseline', 'Alerts if average reflection score drops > 10%', 'card'],
	];
	const y0 = 118, RH = [74, 74, 116, 74, 74], g = 10;
	const top = (i) => y0 + RH.slice(0, i).reduce((a, b) => a + b + g, 0);
	d.eyebrow({ x: L, y: y0 - 8, text: 'Cadence' });
	d.eyebrow({ x: L + 132, y: y0 - 8, text: 'Layer and mechanism' });
	d.eyebrow({ x: L + 560, y: y0 - 8, text: 'What it catches or gates' });
	rows.forEach(([cad, ln, name, mech, gate, tone], i) => {
		const y = top(i), rh = RH[i], hot = tone === 'red';
		d.rect({ x: L, y, w: CW, h: rh, fill: hot ? 'redSoft' : 'card', stroke: hot ? 'red' : 'border', rx: 10, sw: hot ? 1.5 : 1.25, shadow: true });
		d.rect({ x: L + 12, y: y + rh / 2 - 15, w: 106, h: 30, fill: hot ? 'red' : 'surface2', stroke: 'none', rx: 15 });
		d.text({ x: L + 65, y: y + rh / 2 + 4.5, text: cad, size: 11.5, weight: 700, color: hot ? 'onStrong' : 'text', anchor: 'middle' });
		d.text({ x: L + 132, y: y + 26, text: `${ln} · ${name}`, size: 13.5, weight: 800, color: 'text' });
		d.text({ x: L + 132, y: y + 46, text: mech, size: 11, color: 'body', maxW: 400, lh: 1.3 });
		d.line({ pts: [[L + 548, y + 12], [L + 548, y + rh - 12]], color: 'border' });
		if (i !== 2) { d.text({ x: L + 560, y: y + 34, text: gate, size: 11.5, weight: 600, color: hot ? 'red' : 'muted', maxW: CW - 572, lh: 1.3 }); return; }
		// calibration matrix: self-evaluation vs human feedback
		const mx = L + 632, cwm = 76, chm = 30, my = y + 28;
		d.text({ x: mx + cwm / 2, y: my - 8, text: 'human +', size: 10, weight: 700, color: 'muted', anchor: 'middle' });
		d.text({ x: mx + cwm * 1.5 + 4, y: my - 8, text: 'human −', size: 10, weight: 700, color: 'muted', anchor: 'middle' });
		d.text({ x: mx - 8, y: my + 19, text: 'self ≥ 0.75', size: 10, weight: 700, color: 'muted', anchor: 'end', mono: true });
		d.text({ x: mx - 8, y: my + chm + 23, text: 'self < 0.75', size: 10, weight: 700, color: 'muted', anchor: 'end', mono: true });
		[['Aligned', 'surface2', 'muted'], ['Blind spot', 'red', 'onStrong'], ['Surprise win', 'amberSoft', 'amber'], ['Aligned', 'surface2', 'muted']].forEach(([t, fl, fg], k) => {
			const cx2 = mx + (k % 2) * (cwm + 4), cy2 = my + Math.floor(k / 2) * (chm + 4);
			d.rect({ x: cx2, y: cy2, w: cwm, h: chm, fill: fl, stroke: 'none', rx: 6 });
			d.text({ x: cx2 + cwm / 2, y: cy2 + 19, text: t, size: 10.5, weight: 700, color: fg, anchor: 'middle' });
		});
	});
	d.text({ x: L, y: top(5) + 14, text: 'Fastest feedback at the top; slowest at the bottom.', size: 11.5, color: 'muted' });
	return d;
}

const ALL = { '01': f01, '02': f02, '03': f03, '04': f04, '05': f05, '06': f06, '07': f07, '08': f08 };

const only = process.argv.slice(2);
mkdirSync(PUBLIC_DIR, { recursive: true });
for (const [k, make] of Object.entries(ALL)) {
	if (only.length && !only.includes(k)) continue;
	const d = make();
	for (const [mode, theme] of Object.entries(THEMES)) {
		const file = `${d.name}${mode === 'dark' ? '-dark' : ''}.svg`;
		writeFileSync(join(HERE, file), d.render(theme));
		copyFileSync(join(HERE, file), join(PUBLIC_DIR, file));
	}
	console.log(`✓ ${d.name}`);
}
