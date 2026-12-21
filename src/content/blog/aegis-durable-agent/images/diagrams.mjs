// Diagram generator for "Building Aegis: A Durable Agent That Survives Restarts and Sleeps for Days".
//
// Run from the repo root:
//   node src/content/blog/aegis-durable-agent/images/diagrams.mjs [NN ...]
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/aegis-durable-agent/ for the .themed-svg markup.
// Shares its look with every other post through ../../diagram-kit.mjs.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, Diagram, W, L, R, CW } from '../../diagram-kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'aegis-durable-agent';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

const TONES = { card: ['card', 'border'], accent: ['accentSoft', 'accent'], purple: ['purpleSoft', 'purple'], green: ['greenSoft', 'green'], amber: ['amberSoft', 'amber'], red: ['redSoft', 'red'], neutral: ['surface', 'border'] };

// Card with a title and optional detail line, centred or left-aligned.
function node(d, { x, y, w, h, title, detail, tone = 'card', mono = false, ts = 12.5, ds = 11, align = 'middle', dash }) {
	const [fill, stroke] = TONES[tone];
	d.rect({ x, y, w, h, fill, stroke, rx: 9, sw: tone === 'card' || tone === 'neutral' ? 1.25 : 1.5, shadow: !dash, dash });
	const tx = align === 'middle' ? x + w / 2 : x + 14;
	if (detail) {
		const th = d.text({ x: tx, y: y + h / 2 - 3, text: title, size: ts, weight: 700, color: 'text', anchor: align, mono, maxW: w - 20, lh: 1.2 });
		d.text({ x: tx, y: y + h / 2 - 3 + th + 1, text: detail, size: ds, color: 'muted', anchor: align, maxW: w - 20, lh: 1.3 });
	} else {
		d.text({ x: tx, y: y + h / 2 + ts * 0.36, text: title, size: ts, weight: 700, color: 'text', anchor: align, mono });
	}
	return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h };
}

// Small tag pill drawn at the top-right of a card.
function tag(d, x, y, text, color) {
	d.label({ x, y, text, size: 9.5, color, anchor: 'end', bg: `${color}Soft`, padX: 5 });
}

// ---------------------------------------------------------------------------
// 01 · The processing pipeline
// ---------------------------------------------------------------------------
function f01() {
	const d = new Diagram('01-system-architecture', W, 498,
		'Steps 7 and 8 can be hours or days apart',
		'Each email runs the same nine-step pipeline. The workflow sleeps during approval, and the sleep is durable.');
	const steps = [
		['Ingest', 'Gmail push, poll as fallback'],
		['Validate', 'approved senders allowlist'],
		['Assemble', '5 parallel queries, +1 for threads'],
		['Classify', 'Claude Haiku · 5 intents', 'accent'],
		['Generate', 'Claude Sonnet · 9 action types', 'accent'],
		['Reflect', 'threshold 0.75 · max 2 loops', 'purple'],
		['Present', 'Next.js dashboard'],
		['Execute', 'Gmail, Calendar, Tasks'],
		['Learn', 'reflexion to TimescaleDB, read back at step 3', 'green'],
	];
	const g = 16, w = (CW - 5 * g) / 6, h = 76, y1 = 112;
	const N = [];
	for (let i = 0; i < 6; i++) {
		const [t, dt, tone] = steps[i];
		const x = L + i * (w + g);
		N.push(node(d, { x, y: y1, w, h, title: t, detail: dt, tone: tone || 'card', ts: 13 }));
		d.badge({ cx: x + 14, cy: y1 + 14, n: i + 1, tone: tone || 'neutral', r: 9 });
		if (i < 5) d.flow({ pts: [[x + w + 2, y1 + h / 2], [x + w + g - 2, y1 + h / 2]], color: 'accent', sw: 1.5 });
	}
	// Reflect loops back to Generate
	d.arrow({ pts: [[N[5].cx, N[5].y - 2], [N[5].cx, y1 - 14], [N[4].cx, y1 - 14], [N[4].cx, N[4].y - 3]], color: 'purple', dash: '4 3', sw: 1.5, r: 6 });
	d.label({ x: (N[4].cx + N[5].cx) / 2, y: y1 - 10, text: 'score < 0.75', size: 10, color: 'purple', bg: 'bg' });
	// row 2: Present, durable sleep, Execute, Learn
	const y2 = 262;
	const pres = node(d, { x: L, y: y2, w, h, title: steps[6][0], detail: steps[6][1], ts: 13 });
	d.badge({ cx: L + 14, cy: y2 + 14, n: 7, tone: 'neutral', r: 9 });
	d.flow({ pts: [[N[5].cx, N[5].b + 2], [N[5].cx, 226], [pres.cx, 226], [pres.cx, y2 - 3]], color: 'accent', sw: 1.5, r: 8 });
	const sx = pres.r + g, sw2 = 2 * w + g;
	d.rect({ x: sx, y: y2 - 6, w: sw2, h: h + 12, fill: 'amberSoft', stroke: 'amber', rx: 12, dash: '6 4', sw: 1.5 });
	d.eyebrow({ x: sx + sw2 / 2, y: y2 + 18, text: 'Durable sleep', color: 'amber', anchor: 'middle' });
	d.text({ x: sx + sw2 / 2, y: y2 + 42, text: 'hours or days', size: 15, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: sx + sw2 / 2, y: y2 + 62, text: 'waits for approval; survives restarts', size: 11, color: 'body', anchor: 'middle' });
	d.flow({ pts: [[pres.r + 2, pres.cy], [sx - 2, pres.cy]], color: 'accent', sw: 1.5, slow: true });
	const ex = sx + sw2 + g;
	d.flow({ pts: [[sx + sw2 + 2, pres.cy], [ex - 2, pres.cy]], color: 'accent', sw: 1.5, slow: true });
	const exe = node(d, { x: ex, y: y2, w, h, title: steps[7][0], detail: steps[7][1], ts: 13 });
	d.badge({ cx: ex + 14, cy: y2 + 14, n: 8, tone: 'neutral', r: 9 });
	const lx = ex + w + g;
	const lrn = node(d, { x: lx, y: y2, w: R - lx, h, title: steps[8][0], detail: steps[8][1], tone: 'green', ts: 13 });
	d.badge({ cx: lx + 14, cy: y2 + 14, n: 9, tone: 'green', r: 9 });
	d.flow({ pts: [[exe.r + 2, exe.cy], [lx - 2, exe.cy]], color: 'accent', sw: 1.5 });
	// Learn feeds the next Assemble
	void lrn;
	// footer: one workflow, one thread
	// which service runs each step
	const owners = ['api', 'worker', 'worker', 'agent', 'agent', 'agent'];
	N.forEach((n, i) => d.label({ x: n.r - 8, y: n.y + 18, text: owners[i], size: 9, color: 'muted', anchor: 'end', bg: 'surface2', padX: 4 }));
	[[pres, 'web'], [exe, 'worker'], [lrn, 'agent']].forEach(([n, o]) => d.label({ x: n.r - 8, y: n.y + 18, text: o, size: 9, color: 'muted', anchor: 'end', bg: 'surface2', padX: 4 }));
	// one workflow, three interactions, two days apart
	const ty = 372, th = 104;
	d.rect({ x: L, y: ty, w: CW, h: th, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 16, y: ty + 24, text: 'Three interactions, two days apart, one continuous workflow' });
	const lineY = ty + 50, pts = [L + 140, W / 2, R - 160];
	d.line({ pts: [[pts[0], lineY], [pts[2], lineY]], color: 'borderStrong', sw: 2 });
	const tl = [['Mon 9:00 AM', 'email arrives; agent proposes an event', 'accent'], ['Mon 2:00 PM', 'you edit the time and approve', 'amber'], ['Wed 3:00 PM', 'reply in the thread wakes the same workflow', 'green']];
	tl.forEach(([when, what, c], i) => {
		d.circle({ cx: pts[i], cy: lineY, r: 6, fill: c, stroke: 'surface', sw: 2 });
		d.text({ x: pts[i], y: lineY + 24, text: when, size: 11.5, weight: 800, color: 'text', anchor: 'middle' });
		d.text({ x: pts[i], y: lineY + 40, text: what, size: 10.5, color: 'body', anchor: 'middle' });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 08 · Service architecture
// ---------------------------------------------------------------------------
function f08() {
	const d = new Diagram('08-service-architecture', W, 650,
		'Five services, three languages',
		'Each component uses the language best suited to its concern; every boundary between them is a contract.');
	// platform container and externals column
	const px = L, pw = 596, ey = 100;
	d.rect({ x: px, y: ey, w: pw, h: 528, fill: 'surface', stroke: 'border', rx: 14 });
	d.eyebrow({ x: px + 16, y: ey + 24, text: 'Aegis platform · Docker Compose in dev, AKS in production' });
	const xx = 648, xw = R - xx;
	d.eyebrow({ x: xx, y: ey + 24, text: 'External services' });
	const A = px + 16, B = px + 210, C = px + 404, cw = 176, ch = 70;
	const LANG = { Go: 'accent', TypeScript: 'amber', Python: 'purple' };
	const svc = (x, y, name, stack, port, tone = 'card', lang) => {
		const [fill, stroke] = TONES[tone];
		d.rect({ x, y, w: cw, h: ch, fill, stroke, rx: 10, sw: tone === 'card' ? 1.25 : 1.5, shadow: true });
		d.text({ x: x + 12, y: y + 24, text: name, size: 12.5, weight: 700, color: 'text', mono: true });
		d.text({ x: x + 12, y: y + 42, text: stack, size: 10.5, color: 'muted', maxW: cw - 20 });
		if (port) d.label({ x: x + 12, y: y + ch - 9, text: port, mono: true, size: 9.5, anchor: 'start', bg: 'surface2', padX: 5 });
		if (lang) d.label({ x: x + cw - 10, y: y + ch - 9, text: lang, size: 9.5, color: LANG[lang], anchor: 'end', bg: `${LANG[lang]}Soft`, padX: 5 });
		return { x, y, r: x + cw, b: y + ch, cx: x + cw / 2, cy: y + ch / 2 };
	};
	const ext = (y, name, detail, tone = 'neutral') => {
		const [fill, stroke] = TONES[tone];
		d.rect({ x: xx, y, w: xw, h: 58, fill, stroke, rx: 10, sw: 1.25 });
		d.text({ x: xx + 12, y: y + 24, text: name, size: 12, weight: 700, color: 'text' });
		d.text({ x: xx + 12, y: y + 42, text: detail, size: 10.5, color: 'muted' });
		return { x: xx, y, cy: y + 29 };
	};
	const y1 = 140, y2 = 262, y3 = 392;
	// row 1
	d.rect({ x: A, y: y1 + 12, w: cw, h: 46, fill: 'card', stroke: 'border', rx: 23 });
	d.text({ x: A + cw / 2, y: y1 + 40, text: 'User · browser', size: 12, weight: 700, color: 'text', anchor: 'middle' });
	const web = svc(B, y1, 'aegis-web', 'Next.js 15 + React 19', ':3000', 'card', 'TypeScript');
	const api = svc(C, y1, 'aegis-api', 'Chi · webhooks, signals, auth', ':3001', 'card', 'Go');
	// row 2
	const tmp = svc(A, y2, 'Temporal Server', 'self-hosted', 'gRPC :7233', 'amber');
	// row 3
	const wrk = svc(B, y3, 'aegis-worker', 'Temporal SDK + Drizzle ORM', 'internal', 'accent', 'TypeScript');
	const agt = svc(C, y3, 'aegis-agent', 'FastAPI + LangGraph', ':8000', 'purple', 'Python');
	// database
	const dbY = 540;
	d.rect({ x: A, y: dbY, w: pw - 32, h: 66, fill: 'card', stroke: 'border', rx: 10, shadow: true });
	d.text({ x: A + 14, y: dbY + 26, text: 'PostgreSQL 16 + TimescaleDB', size: 13, weight: 700, color: 'text' });
	d.text({ x: A + 14, y: dbY + 46, text: 'app storage · Temporal persistence (own schema) · episodic memory', size: 10.5, color: 'muted' });
	d.label({ x: A + pw - 46, y: dbY + 30, text: ':5432', mono: true, size: 9.5, anchor: 'end', bg: 'surface2', padX: 5 });
	// externals
	const ps = ext(y1 + 6, 'Google Cloud Pub/Sub', 'Gmail push, via webhook');
	const cl = ext(y3 + 6, 'Anthropic Claude API', 'Haiku + Sonnet');
	const gg = ext(470, 'Google APIs', 'Gmail · Calendar · Tasks');
	// edges
	const lab = (x, y, t, c = 'muted', anchor = 'middle') => d.label({ x, y, text: t, size: 10, color: c, bg: 'surface', anchor });
	d.flow({ pts: [[A + cw + 2, y1 + 35], [B - 2, y1 + 35]], color: 'accent', sw: 1.5 });
	d.flow({ pts: [[web.r + 2, web.cy], [C - 2, web.cy]], color: 'accent', sw: 1.5 });
	lab((web.r + C) / 2, web.cy - 8, 'BFF');
	d.flow({ pts: [[xx - 2, ps.cy], [api.r + 2, ps.cy]], color: 'muted', sw: 1.5 });
	// api -> temporal
	d.flow({ pts: [[api.cx, api.b + 2], [api.cx, 230], [tmp.cx, 230], [tmp.cx, tmp.y - 3]], color: 'amber', sw: 1.5, r: 8 });
	lab((api.cx + tmp.cx) / 2, 234, 'start · signal · query', 'amber');
	// worker <-> temporal
	d.arrow({ pts: [[wrk.cx - 30, wrk.y - 2], [wrk.cx - 30, tmp.cy], [tmp.r + 3, tmp.cy]], color: 'amber', sw: 1.5, r: 6, tail: true, head: true });
	lab((tmp.r + wrk.cx - 30) / 2, tmp.cy - 8, 'poll tasks', 'amber');
	// worker -> agent
	d.flow({ pts: [[wrk.r + 2, wrk.cy], [agt.x - 2, wrk.cy]], color: 'purple', sw: 1.5 });
	lab((wrk.r + agt.x) / 2, wrk.cy - 8, 'HTTP');
	// agent -> claude
	d.flow({ pts: [[agt.r + 2, cl.cy], [xx - 2, cl.cy]], color: 'purple', sw: 1.5 });
	// worker -> google APIs
	d.flow({ pts: [[wrk.cx + 30, wrk.b + 2], [wrk.cx + 30, gg.cy], [xx - 2, gg.cy]], color: 'accent', sw: 1.5, r: 8 });
	lab(agt.cx, gg.cy - 8, 'execute approved actions', 'accent');
	// to database
	d.arrow({ pts: [[tmp.cx, tmp.b + 2], [tmp.cx, dbY - 3]], color: 'muted', sw: 1.5 });
	lab(tmp.cx, 470, 'persistence');
	d.arrow({ pts: [[wrk.cx - 30, wrk.b + 2], [wrk.cx - 30, dbY - 3]], color: 'muted', sw: 1.5 });
	lab(wrk.cx - 30, 500, 'state + context');
	return d;
}

// ---------------------------------------------------------------------------
// 03 · Temporal workflow: activities, policies and signals
// ---------------------------------------------------------------------------
function f03() {
	const d = new Diagram('03-temporal-workflow', W, 860,
		'Every await is a checkpoint',
		'Side effects run as activities whose results are recorded in the event history. Replay reads them back instead of re-executing.');
	const GROUP = {
		ext: ['External API', '30s · 5 attempts', 'accent'],
		llm: ['LLM', '120s · 3 attempts', 'purple'],
		act: ['Action execution', '90s · 5 attempts', 'green'],
		db: ['Database write', '60s · 4 attempts', 'amber'],
	};
	// legend
	d.eyebrow({ x: L, y: 104, text: 'Activity proxy groups · timeout and retry policy' });
	const lg = Object.values(GROUP), lw = (CW - 3 * 12) / 4;
	lg.forEach(([n, p, c], i) => {
		const x = L + i * (lw + 12);
		d.rect({ x, y: 114, w: lw, h: 42, fill: `${c}Soft`, stroke: c, rx: 8, sw: 1.25 });
		d.text({ x: x + 12, y: 132, text: n, size: 11.5, weight: 700, color: c });
		d.text({ x: x + 12, y: 148, text: p, size: 10.5, color: 'body' });
	});
	// workflow container
	const wx = L, ww = 470, wy = 184;
	d.rect({ x: wx, y: wy, w: ww, h: 652, fill: 'surface', stroke: 'border', rx: 14 });
	d.text({ x: wx + 16, y: wy + 24, text: 'emailWorkflow', size: 12, weight: 800, color: 'text', mono: true });
	d.text({ x: wx + ww - 16, y: wy + 24, text: 'ID: email-{userId}-{messageId}', size: 10.5, color: 'muted', mono: true, anchor: 'end' });
	const ax = wx + 20, aw = 300, ah = 48;
	const act = (y, name, detail, grp) => {
		const [, , c] = GROUP[grp];
		d.rect({ x: ax, y, w: aw, h: ah, fill: 'card', stroke: c, rx: 9, sw: 1.5, shadow: true });
		d.rect({ x: ax, y: y + 8, w: 4, h: ah - 16, fill: c, stroke: 'none', rx: 2 });
		d.text({ x: ax + 16, y: y + 20, text: name, size: 12, weight: 700, color: 'text', mono: true });
		d.text({ x: ax + 16, y: y + 37, text: detail, size: 10.5, color: 'muted' });
		tag(d, ax + aw - 10, y + 20, GROUP[grp][1].split(' · ')[0], c);
		return { y, b: y + ah, cy: y + ah / 2, r: ax + aw, cx: ax + aw / 2 };
	};
	const ys = [222, 292, 362, 432, 502, 572, 680, 750];
	const a1 = act(ys[0], 'fetchAndCacheEmail', 'pull the message from Gmail', 'ext');
	const a2 = act(ys[1], 'validateSender', 'approved senders allowlist', 'ext');
	const a3 = act(ys[2], 'assembleAgentContext', 'concurrent queries in one activity', 'ext');
	const a4 = act(ys[3], 'invokeAgent', 'classify through reflect, one activity', 'llm');
	const a5 = act(ys[4], 'persistAgentResult', 'proposals stored for the dashboard', 'db');
	// signal wait
	const sw = { x: ax, y: ys[5], w: aw, h: 76 };
	d.rect({ ...sw, fill: 'amberSoft', stroke: 'amber', rx: 12, sw: 2, shadow: true });
	d.eyebrow({ x: ax + 16, y: sw.y + 22, text: 'Durable signal wait', color: 'amber' });
	d.text({ x: ax + 16, y: sw.y + 44, text: 'AWAITING_APPROVAL', size: 13, weight: 800, color: 'text', mono: true });
	d.text({ x: ax + 16, y: sw.y + 62, text: "condition(…, '7d') · survives restarts", size: 10.5, color: 'body', mono: true });
	const a6 = act(ys[6], 'executeAction', 'approved actions against Google APIs', 'act');
	const a7 = act(ys[7], 'writeWorkflowEvaluation', 'outcome: approved, edited or rejected', 'db');
	const chain = [a1, a2, a3, a4, a5, { y: sw.y, b: sw.y + sw.h }, a6, a7];
	const cx = ax + aw / 2;
	for (let i = 0; i < chain.length - 1; i++) d.flow({ pts: [[cx, chain[i].b + 2], [cx, chain[i + 1].y - 3]], color: 'accent', sw: 1.5 });
	// trigger
	d.flow({ pts: [[cx, 170], [cx, a1.y - 3]], color: 'accent', sw: 1.5 });
	// terminals on the right of the workflow
	const tx = ax + aw + 22, tw = wx + ww - 14 - tx;
	const term = (y, name, tone, why, from) => {
		const [fill, stroke] = TONES[tone];
		d.rect({ x: tx, y: y, w: tw, h: 40, fill, stroke, rx: 8, sw: 1.5 });
		d.text({ x: tx + tw / 2, y: y + 18, text: name, size: 11, weight: 800, color: tone, anchor: 'middle', mono: true });
		d.text({ x: tx + tw / 2, y: y + 32, text: why, size: 9.5, color: 'muted', anchor: 'middle' });
		d.arrow({ pts: [[ax + aw + 2, from], [tx - 3, from]], color: tone, dash: '4 3', sw: 1.25 });
	};
	term(a2.y + 4, 'IGNORED', 'red', 'not approved', a2.cy);
	term(sw.y + 18, 'REJECTED', 'red', 'all rejected', sw.y + 38);
	term(a6.y + 4, 'FAILED', 'red', 'retries exhausted', a6.cy);
	// completed + dormant
	d.flow({ pts: [[cx, a7.b + 2], [cx, a7.b + 22]], color: 'green', sw: 1.5 });
	d.text({ x: cx + 10, y: a7.b + 18, text: 'COMPLETED, then dormant for up to 7 days', size: 10.5, weight: 700, color: 'green' });
	// signals panel on the right
	const sx = wx + ww + 26, sw2 = R - sx;
	d.rect({ x: sx, y: wy, w: sw2, h: 196, fill: 'card', stroke: 'border', rx: 12, shadow: true });
	d.eyebrow({ x: sx + 14, y: wy + 24, text: 'If the worker crashes' });
	[['Temporal keeps the event history', 'every completion, signal and timer'], ['A new worker replays it', 'recorded results, not re-execution'], ['Execution resumes', 'at the same await, same state']].forEach(([a, b], i) => {
		const y = wy + 46 + i * 48;
		d.badge({ cx: sx + 24, cy: y + 8, n: i + 1, tone: 'accent', r: 9 });
		d.text({ x: sx + 42, y: y + 12, text: a, size: 11.5, weight: 700, color: 'text' });
		d.text({ x: sx + 42, y: y + 28, text: b, size: 10.5, color: 'muted' });
	});
	d.rect({ x: sx, y: 404, w: sw2, h: 320, fill: 'greenSoft', stroke: 'green', rx: 12, sw: 1.25 });
	d.eyebrow({ x: sx + 14, y: 428, text: 'Signals from the Go API', color: 'green' });
	d.text({ x: sx + 14, y: 446, text: 'Persisted by Temporal; delivered even', size: 10.5, color: 'body' });
	d.text({ x: sx + 14, y: 460, text: 'if the worker is down when sent.', size: 10.5, color: 'body' });
	const sigs = [['approveAction', 'with whitelisted edits'], ['rejectAction', 'with a reason'], ['suggestAlternative', 'supersede, generate new'], ['addAction', 'generate from scratch'], ['finalize', 'close the approval']];
	sigs.forEach(([n, dt], i) => {
		const y = 474 + i * 40;
		d.rect({ x: sx + 12, y, w: sw2 - 24, h: 34, fill: 'card', stroke: 'border', rx: 7 });
		d.text({ x: sx + 22, y: y + 15, text: n, size: 11, weight: 700, color: 'text', mono: true });
		d.text({ x: sx + 22, y: y + 28, text: dt, size: 9.5, color: 'muted' });
	});
	// signals into the wait: enter from the right edge of the workflow container
	d.flow({ pts: [[sx - 2, 560], [wx + ww + 8, 560], [wx + ww + 8, sw.y + 66], [ax + aw + 3, sw.y + 66]], color: 'green', sw: 1.5, r: 6 });
	d.text({ x: sx + 14, y: 700, text: 'Handlers only push to a queue;', size: 10.5, weight: 600, color: 'green' });
	d.text({ x: sx + 14, y: 714, text: 'the main loop drains it.', size: 10.5, weight: 600, color: 'green' });
	// trigger label
	d.label({ x: cx + 8, y: 175, text: 'Gmail notification starts the workflow', size: 10.5, color: 'accent', anchor: 'start', bg: 'bg' });
	// newThreadEmail note
	d.rect({ x: sx, y: 740, w: sw2, h: 96, fill: 'card', stroke: 'border', rx: 12, dash: '4 3' });
	d.text({ x: sx + 14, y: 760, text: 'newThreadEmail', size: 11.5, weight: 700, color: 'text', mono: true });
	d.text({ x: sx + 14, y: 778, text: 'A follow-up in the thread wakes the', size: 10.5, color: 'body' });
	d.text({ x: sx + 14, y: 792, text: 'dormant workflow and loops back.', size: 10.5, color: 'body' });
	d.text({ x: sx + 14, y: 812, text: 'After 5 iterations: continueAsNew,', size: 10.5, color: 'muted' });
	d.text({ x: sx + 14, y: 826, text: 'carrying activeResources forward.', size: 10.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 02 · Workflow state machine
// ---------------------------------------------------------------------------
function f02() {
	const d = new Diagram('02-workflow-state-machine', W, 760,
		'The workflow function is the state machine',
		'Four terminal states: COMPLETED, FAILED, IGNORED, REJECTED. A completed thread can sleep for up to 7 days.');
	const sx = 250, sw = 260, sh = 50, gap = 26;
	const states = [
		['INITIATED', 'email received', 'neutral'],
		['SENDER_VALIDATED', 'approved sender check passes', 'card'],
		['CLASSIFYING', 'invoking the LLM agent', 'purple'],
		['ACTION_PROPOSED', 'agent returned proposed actions', 'purple'],
		['AWAITING_APPROVAL', 'dashboard shows actions, human decides', 'amber'],
		['EXECUTING', 'dispatching to Google APIs', 'accent'],
		['COMPLETED', 'actions succeeded', 'green'],
	];
	const S = states.map(([n, dt, tone], i) => {
		const y = 104 + i * (sh + gap);
		const [fill, stroke] = TONES[tone];
		d.rect({ x: sx, y, w: sw, h: sh, fill, stroke, rx: 10, sw: tone === 'card' || tone === 'neutral' ? 1.25 : 1.75, shadow: true });
		d.text({ x: sx + sw / 2, y: y + 21, text: n, size: 12.5, weight: 800, color: 'text', anchor: 'middle', mono: true });
		d.text({ x: sx + sw / 2, y: y + 38, text: dt, size: 10.5, color: 'muted', anchor: 'middle' });
		return { y, b: y + sh, cy: y + sh / 2 };
	});
	const cx = sx + sw / 2;
	for (let i = 0; i < 6; i++) d.flow({ pts: [[cx, S[i].b + 2], [cx, S[i + 1].y - 3]], color: 'accent', sw: 1.5 });
	// terminals
	const tx = 640, tw = R - tx;
	const term = (s, name, why) => {
		d.rect({ x: tx, y: s.y + 5, w: tw, h: 40, fill: 'redSoft', stroke: 'red', rx: 9, sw: 1.5 });
		d.text({ x: tx + tw / 2, y: s.y + 30, text: name, size: 12, weight: 800, color: 'red', anchor: 'middle', mono: true });
		d.arrow({ pts: [[sx + sw + 2, s.cy], [tx - 3, s.cy]], color: 'red', dash: '4 3', sw: 1.5 });
		d.label({ x: (sx + sw + tx) / 2, y: s.cy - 7, text: why, size: 10.5, color: 'red', bg: 'bg' });
	};
	term(S[0], 'IGNORED', 'sender not approved');
	term(S[4], 'REJECTED', 'all actions rejected');
	term(S[5], 'FAILED', 'retries exhausted');
	[[1, 'validateSender'], [2, 'invokeAgent'], [3, 'persistAgentResult'], [6, 'writeWorkflowEvaluation']].forEach(([i, a]) => {
		d.line({ pts: [[sx + sw + 4, S[i].cy], [sx + sw + 22, S[i].cy]], color: 'borderStrong', dash: '2 3' });
		d.text({ x: sx + sw + 28, y: S[i].cy + 4, text: a, size: 10.5, color: 'muted', mono: true });
	});
	d.eyebrow({ x: sx + sw + 28, y: S[1].y - 8, text: 'Activity' });
	// approval loop on the left: alternative / added actions
	const lx = sx - 40;
	d.arrow({ pts: [[sx - 2, S[4].cy], [lx, S[4].cy], [lx, S[3].cy], [sx - 3, S[3].cy]], color: 'amber', dash: '4 3', sw: 1.5, r: 6 });
	d.text({ x: lx - 10, y: (S[3].cy + S[4].cy) / 2 - 2, text: 'user suggests an alternative', size: 10.5, weight: 600, color: 'amber', anchor: 'end' });
	d.text({ x: lx - 10, y: (S[3].cy + S[4].cy) / 2 + 12, text: 'or adds an action', size: 10.5, weight: 600, color: 'amber', anchor: 'end' });
	// dormant phase
	const dy = S[6].b + 30, dh = 96;
	d.flow({ pts: [[cx, S[6].b + 2], [cx, dy - 3]], color: 'green', sw: 1.5, slow: true });
	d.rect({ x: sx - 20, y: dy, w: sw + 40, h: dh, fill: 'surface', stroke: 'border', rx: 12, dash: '6 4', sw: 1.5 });
	d.eyebrow({ x: cx, y: dy + 24, text: 'Dormant phase', anchor: 'middle' });
	d.text({ x: cx, y: dy + 46, text: 'waiting up to 7 days', size: 14, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: cx, y: dy + 66, text: 'for a follow-up in the same thread', size: 11, color: 'body', anchor: 'middle' });
	// follow-up loops back to SENDER_VALIDATED, along the far left
	const fx = L + 20;
	d.flow({ pts: [[sx - 22, dy + dh / 2], [fx, dy + dh / 2], [fx, S[1].cy], [sx - 3, S[1].cy]], color: 'green', sw: 1.5, r: 10, slow: true });
	d.label({ x: fx + 8, y: S[1].cy - 8, text: 'follow-up arrives', size: 10.5, color: 'green', anchor: 'start', bg: 'bg' });
	// timeout ends
	d.arrow({ pts: [[sx + sw + 22, dy + dh / 2], [tx - 3, dy + dh / 2]], color: 'muted', sw: 1.5 });
	d.rect({ x: tx, y: dy + dh / 2 - 20, w: tw, h: 40, fill: 'surface2', stroke: 'border', rx: 20 });
	d.text({ x: tx + tw / 2, y: dy + dh / 2 + 4.5, text: 'workflow ends', size: 12, weight: 700, color: 'text', anchor: 'middle' });
	d.label({ x: (sx + sw + 22 + tx) / 2, y: dy + dh / 2 - 8, text: '7-day timeout', size: 10.5, color: 'muted', bg: 'bg' });
	return d;
}

// ---------------------------------------------------------------------------
// 04 · LangGraph agent
// ---------------------------------------------------------------------------
function f04() {
	const d = new Diagram('04-langgraph-agent', W, 616,
		'Classify, generate, reflect',
		'A linear 5-node StateGraph with one conditional edge. Stateless per invocation; the worker owns durability.');
	// context input
	d.rect({ x: L, y: 100, w: CW, h: 88, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 16, y: 122, text: 'Input · the email plus AgentContext, assembled by the worker' });
	d.chips({ x: L + 16, y: 134, maxW: CW - 32, items: [
		['user preferences', 'neutral'], ['sender history', 'neutral'], ['edit patterns', 'neutral'], ['reflexion insights', 'green'], ['performance summary', 'neutral'], ['thread history + activeResources, if threaded', 'accent'],
	].map(([text, tone]) => ({ text, tone })), size: 10.5, h: 22, gap: 6, mono: false });
	// nodes
	const nodes = [
		['classify', 'Haiku 4.5', 'temp 0.0', 'intent + confidence', 'accent'],
		['extract', 'Haiku 4.5', 'temp 0.0', 'dates, times, people', 'accent'],
		['select_action', 'Sonnet 4.6', 'temp 0.0', 'action types, 1..N', 'purple'],
		['generate_payload', 'Sonnet 4.6', 'temp 0.3', 'draft reply, event, task', 'purple'],
		['reflect', 'Sonnet 4.6', 'temp 0.0', 'score 0.0 to 1.0', 'purple'],
	];
	const g = 22, nw = (CW - 4 * g) / 5, ny = 236, nh = 112;
	const N = nodes.map(([n, model, temp, out, c], i) => {
		const x = L + i * (nw + g);
		const tone = n === 'reflect' ? 'amber' : 'card';
		const [fill, stroke] = TONES[tone];
		d.rect({ x, y: ny, w: nw, h: nh, fill, stroke, rx: 10, sw: tone === 'card' ? 1.25 : 1.75, shadow: true });
		d.text({ x: x + 12, y: ny + 24, text: n, size: 12, weight: 800, color: 'text', mono: true });
		d.label({ x: x + 12, y: ny + 48, text: model, size: 10, color: c, anchor: 'start', bg: `${c}Soft`, padX: 5 });
		d.text({ x: x + nw - 12, y: ny + 48, text: temp, size: 10, color: 'muted', anchor: 'end', mono: true });
		d.line({ pts: [[x + 12, ny + 64], [x + nw - 12, ny + 64]], color: 'border' });
		d.text({ x: x + 12, y: ny + 84, text: out, size: 10.5, color: 'body', maxW: nw - 24, lh: 1.3 });
		return { x, r: x + nw, cx: x + nw / 2, b: ny + nh };
	});
	d.flow({ pts: [[W / 2, 190], [W / 2, 212], [N[0].cx, 212], [N[0].cx, ny - 3]], color: 'muted', sw: 1.5, r: 8 });
	N.forEach((n, i) => { if (i < 4) d.flow({ pts: [[n.r + 2, ny + 30], [N[i + 1].x - 2, ny + 30]], color: 'accent', sw: 1.5 }); });
	// refine loop
	const ly = ny + nh + 30;
	d.arrow({ pts: [[N[4].cx, N[4].b + 2], [N[4].cx, ly], [N[3].cx, ly], [N[3].cx, N[3].b + 3]], color: 'amber', dash: '5 4', sw: 1.75, r: 8 });
	d.label({ x: (N[3].cx + N[4].cx) / 2, y: ly + 4, text: 'refine', size: 10.5, color: 'amber', bg: 'bg' });
	// output
	d.text({ x: L, y: 384, text: 'Haiku for structured output, Sonnet for reasoning:', size: 11, weight: 700, color: 'text' });
	d.text({ x: L, y: 400, text: 'an estimated ~40% cheaper per email than all-Sonnet.', size: 11, color: 'body' });
	const oy = 440;
	d.flow({ pts: [[N[4].r - 20, N[4].b + 2], [N[4].r - 20, oy - 3]], color: 'green', sw: 1.5 });
	const ox = N[3].x - 40, ow = R - ox;
	d.rect({ x: ox, y: oy, w: ow, h: 72, fill: 'greenSoft', stroke: 'green', rx: 10, sw: 1.5, shadow: true });
	d.eyebrow({ x: ox + 14, y: oy + 22, text: 'Output to the worker', color: 'green' });
	['proposed_actions[]', 'reasoning_trace', 'reflection_score'].forEach((t, i) => d.text({ x: ox + 14 + (i % 2) * 160, y: oy + 44 + Math.floor(i / 2) * 18, text: t, size: 11, weight: 600, color: 'text', mono: true }));
	// hard constraints
	const cw2 = ox - L - 20;
	d.rect({ x: L, y: oy - 22, w: cw2, h: 132, fill: 'amberSoft', stroke: 'amber', rx: 12, sw: 1.25 });
	d.eyebrow({ x: L + 16, y: oy, text: 'Refine only while all three hold', color: 'amber' });
	const cons = [['score < 0.75', 'quality threshold'], ['≤ 2 refinements', 'iteration cap, 3 generations total'], ['≥ 25s left', 'time budget before the activity timeout']];
	cons.forEach(([k, v], i) => {
		const y = oy + 22 + i * 24;
		d.label({ x: L + 16, y: y + 4, text: k, size: 10.5, color: 'amber', anchor: 'start', bg: 'card', padX: 6, mono: true });
		d.text({ x: L + 136, y: y + 4, text: v, size: 11, color: 'body' });
		if (i === 2) d.text({ x: L + 16, y: y + 30, text: 'Hard constraints: they can only stop refinement, never extend it.', size: 10.5, weight: 600, color: 'amber' });
	});
	// reflexion note
	d.rect({ x: L, y: 556, w: CW, h: 40, fill: 'surface', stroke: 'border', rx: 10, dash: '4 3' });
	d.text({ x: L + 16, y: 581, text: 'Separately, /generate-insight runs the reflexion node (Sonnet 4.6, temp 0.2) to turn a workflow outcome into an episodic insight.', size: 11, color: 'body' });
	return d;
}

// ---------------------------------------------------------------------------
// 05 · The learning feedback loop
// ---------------------------------------------------------------------------
function f05() {
	const d = new Diagram('05-memory-architecture', W, 560,
		'The approval step is where the system learns',
		'Every edit and rejection becomes an episodic insight that shapes the next proposal.');
	const g = 70, w = (CW - 2 * g) / 3, h = 92, y1 = 108, y2 = 340;
	const card = (x, y, eb, title, body, tone) => {
		const [fill, stroke] = TONES[tone];
		d.rect({ x, y, w, h, fill, stroke, rx: 12, sw: tone === 'card' ? 1.25 : 1.75, shadow: true });
		d.eyebrow({ x: x + 14, y: y + 22, text: eb, color: tone === 'card' ? 'muted' : tone });
		d.text({ x: x + 14, y: y + 44, text: title, size: 13.5, weight: 800, color: 'text' });
		d.text({ x: x + 14, y: y + 63, text: body, size: 10.5, color: 'body', maxW: w - 28, lh: 1.35 });
		return { x, y, r: x + w, b: y + h, cx: x + w / 2, cy: y + h / 2 };
	};
	const X = [L, L + w + g, L + 2 * (w + g)];
	const c1 = card(X[0], y1, 'Agent', 'Proposes actions', 'Sonnet drafts replies, events and tasks', 'purple');
	const c2 = card(X[1], y1, 'Human', 'Approves, edits, rejects', 'in the dashboard, hours or days later', 'amber');
	const c3 = card(X[2], y1, 'Evaluation', 'Outcome recorded', 'APPROVED, EDITED or REJECTED, with the edited fields', 'card');
	const c4 = card(X[2], y2, 'Reflexion', 'Insight generated', 'a specific lesson from what the user changed', 'green');
	const c5 = card(X[1], y2, 'TimescaleDB', 'Episodic memory', 'insights persist across workflows', 'green');
	const c6 = card(X[0], y2, 'Context assembly', 'Injected into the prompt', 'read before the next classify and generate', 'accent');
	d.flow({ pts: [[c1.r + 3, c1.cy], [c2.x - 3, c1.cy]], color: 'accent', sw: 1.75 });
	d.flow({ pts: [[c2.r + 3, c2.cy], [c3.x - 3, c2.cy]], color: 'accent', sw: 1.75 });
	d.flow({ pts: [[c3.cx, c3.b + 3], [c4.cx, c4.y - 3]], color: 'green', sw: 1.75 });
	d.flow({ pts: [[c4.x - 3, c4.cy], [c5.r + 3, c4.cy]], color: 'green', sw: 1.75 });
	d.flow({ pts: [[c5.x - 3, c5.cy], [c6.r + 3, c5.cy]], color: 'green', sw: 1.75 });
	d.flow({ pts: [[c6.cx, c6.y - 3], [c1.cx, c1.b + 3]], color: 'accent', sw: 1.75 });
	// sanitize note on the read path
	d.label({ x: (c5.x + c6.r) / 2, y: c5.cy - 10, text: 'sanitized', size: 10, color: 'amber', bg: 'bg' });
	d.text({ x: (c5.x + c6.r) / 2, y: c5.cy + 22, text: '500-char cap', size: 9.5, color: 'muted', anchor: 'middle' });
	// centre: results
	const mx = X[1], my = y1 + h + 28, mh = y2 - my - 28;
	d.rect({ x: mx, y: my, w, h: mh, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: mx + w / 2, y: my + 20, text: 'Three weeks, 150 emails', anchor: 'middle' });
	d.text({ x: mx + w / 2 - 50, y: my + 52, text: '35%', size: 20, weight: 800, color: 'muted', anchor: 'middle' });
	d.arrow({ pts: [[mx + w / 2 - 22, my + 45], [mx + w / 2 + 20, my + 45]], color: 'green', sw: 1.75 });
	d.text({ x: mx + w / 2 + 50, y: my + 52, text: '26%', size: 20, weight: 800, color: 'green', anchor: 'middle' });
	d.text({ x: mx + w / 2, y: my + 72, text: 'edit rate, week 1 to week 3', size: 10.5, color: 'muted', anchor: 'middle' });
	// side stats
	d.text({ x: X[0] + 14, y: my + 30, text: '12 insights', size: 15, weight: 800, color: 'text' });
	d.text({ x: X[0] + 14, y: my + 48, text: 'after 150 emails', size: 10.5, color: 'muted' });
	d.text({ x: X[2] + w - 14, y: my + 30, text: '68 / 26 / 6', size: 15, weight: 800, color: 'text', anchor: 'end' });
	d.text({ x: X[2] + w - 14, y: my + 48, text: '% approved / edited / rejected', size: 10.5, color: 'muted', anchor: 'end' });
	// examples
	d.rect({ x: L, y: 460, w: CW, h: 78, fill: 'card', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 16, y: 482, text: 'Insights are specific, not impressive in quantity' });
	d.chips({ x: L + 16, y: 494, maxW: CW - 32, items: ['add a warm closing for Reema', 'default to 2 PM for design reviews', 'include project codes in calendar titles'].map((text) => ({ text: `"${text}"`, tone: 'green' })), size: 11, h: 24, gap: 8, mono: false });
	d.text({ x: R - 16, y: 482, text: 'Single user, self-labeled: directional, not significant.', size: 10, color: 'muted', anchor: 'end' });
	return d;
}

const ALL = { '01': f01, '08': f08, '03': f03, '02': f02, '04': f04, '05': f05 };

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
