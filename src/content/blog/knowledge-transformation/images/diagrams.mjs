// Diagram generator for "From Data Catalogs to Context Control Planes".
//
// Run from the repo root:
//   node src/content/blog/knowledge-transformation/images/diagrams.mjs [NN ...]
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/knowledge-transformation/ for the .themed-svg markup.
// Shares its look with every other post through ../../diagram-kit.mjs.
// Pass figure numbers (e.g. 01 06) to build only those.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, Diagram, W, L, R, CW, measure } from '../../diagram-kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'knowledge-transformation';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

// A list of short items, each on its own line with a small tone-coloured dot.
function items(d, { x, y, list, w, size = 11.5, color = 'body', dot = 'muted', gap = 6 }) {
	let yy = y;
	for (const it of list) {
		d.circle({ cx: x + 3, cy: yy - size * 0.32, r: 2.4, fill: dot });
		const h = d.text({ x: x + 12, y: yy, text: it, size, color, maxW: w - 12 });
		yy += h + gap - size * 0.4 + 2;
	}
	return yy - y;
}

// A pill-shaped node with centred text.
function pill(d, { x, y, w, h = 40, text, tone = 'card', size = 12, weight = 600 }) {
	d.box({ x, y, w, h, tone, title: text, ts: size, pad: 8, rx: h / 2 });
	return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

// ---------------------------------------------------------------------------
// 01 · Phased roadmap
// ---------------------------------------------------------------------------
function f01() {
	const d = new Diagram('01-phased-roadmap', W, 540,
		'A sequenced transformation',
		'Start narrow. Prove the architecture. Then expand.');
	const phases = [
		['Phase 1', 'Foundation', ['Data ownership and stewardship', 'Business glossary standardization', 'Automated data quality baselines'], 'accent'],
		['Phase 2', 'Structure', ['Metadata Graph unification', 'Policy Graph codification', 'Lineage automation'], 'card'],
		['Phase 3', 'Semantics', ['Semantic Graph and ontologies', 'Entity resolution across systems', 'Certified metrics layer'], 'card'],
		['Phase 4', 'Context', ['Context Broker MVP', 'Regulatory Graph integration', 'Runtime governance and observability'], 'card'],
	];
	const gap = 22, cw = (CW - 3 * gap) / 4, ch = 232, rise = 34, base = 220;
	phases.forEach(([eb, title, list, tone], i) => {
		const x = L + i * (cw + gap);
		const top = base - i * rise;
		d.rect({ x, y: top, w: cw, h: ch, fill: tone === 'accent' ? 'accentSoft' : 'card', stroke: tone === 'accent' ? 'accent' : 'border', rx: 12, shadow: true, sw: tone === 'accent' ? 1.5 : 1.25 });
		d.eyebrow({ x: x + 16, y: top + 28, text: eb, color: tone === 'accent' ? 'accent' : 'muted' });
		d.text({ x: x + 16, y: top + 52, text: title, size: 16, weight: 700, color: 'text' });
		d.line({ pts: [[x + 16, top + 66], [x + cw - 16, top + 66]], color: 'border' });
		items(d, { x: x + 16, y: top + 90, list, w: cw - 28, size: 11.5, dot: tone === 'accent' ? 'accent' : 'muted', gap: 10 });
		if (i < 3) {
			const ax = x + cw + 3, ay = base + ch - (i + 1) * rise - 36;
			d.arrow({ pts: [[ax, ay], [ax + gap - 6, ay]], color: 'muted' });
		}
	});
	d.label({ x: L + cw / 2, y: base - 16, text: 'Unsexy but non-negotiable', color: 'accent', size: 11, bg: 'bg' });
	// minimum viable CCP callout
	d.rect({ x: L, y: 474, w: CW, h: 62, fill: 'surface', stroke: 'border', rx: 10 });
	d.eyebrow({ x: L + 18, y: 499, text: 'The minimum viable CCP' });
	d.text({ x: L + 18, y: 520, text: 'A Metadata Graph + a Policy Graph + a Context Broker, for a single high-value agent use case.', size: 12.5, weight: 600, color: 'text' });
	return d;
}

// ---------------------------------------------------------------------------
// 02 · Traditional vs agentic governance
// ---------------------------------------------------------------------------
function f02() {
	const d = new Diagram('02-traditional-vs-agentic-governance', W, 394,
		'From gatekeeper to runtime participant',
		'Historically, governance occurred before reasoning. In agentic systems, it must occur during reasoning.');
	const row = (y, eb, nodes, hi, tone, live = false) => {
		d.eyebrow({ x: L, y, text: eb, color: tone === 'accent' ? 'accent' : 'muted' });
		const gap = 18, n = nodes.length, w = (CW - (n - 1) * gap) / n, ny = y + 16, h = 54;
		const out = [];
		nodes.forEach((t, i) => {
			const x = L + i * (w + gap);
			const isHi = hi.includes(i);
			if (isHi && !live) d.diamond({ cx: x + w / 2, cy: ny + h / 2, w: w - 8, h: h + 22, text: t, tone: 'amber', size: 12.5 });
			else d.box({ x, y: ny, w, h, tone: isHi ? tone : 'card', title: t, ts: 12.5, pad: 8 });
			const ap = [[x + w + 2, ny + h / 2], [x + w + gap - 2, ny + h / 2]];
			if (i < n - 1) live ? d.flow({ pts: ap, color: 'accent', sw: 1.5 }) : d.arrow({ pts: ap, color: 'muted' });
			out.push({ x, w, y: ny, h });
		});
		return out;
	};
	const a = row(98, 'Traditional governance: before reasoning', ['Human user', 'Data asset', 'Access decision', 'Allowed or denied'], [2], 'neutral');
	// bracket under access decision
	const ad = a[2];
	d.path({ d: `M${ad.x + 6},${ad.y + ad.h + 16} v6 h${ad.w - 12} v-6`, stroke: 'amber', sw: 1.25 });
	d.text({ x: ad.x + ad.w / 2, y: ad.y + ad.h + 40, text: 'A gate, once, before anything is reasoned about', size: 11.5, weight: 600, color: 'amber', anchor: 'middle' });
	const b = row(246, 'Agentic governance: during reasoning', ['Human user', 'AI agent', 'Context assembly', 'Runtime governance', 'Reasoning', 'Action'], [3], 'accent', true);
	const s = b[2], e = b[4];
	d.path({ d: `M${s.x + 6},${s.y + s.h + 10} v6 h${e.x + e.w - s.x - 12} v-6`, stroke: 'accent', sw: 1.5 });
	d.text({ x: (s.x + e.x + e.w) / 2, y: s.y + s.h + 34, text: 'Governance participates while context is assembled and reasoned over', size: 11.5, weight: 600, color: 'accent', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 03 · Enterprise context layer
// ---------------------------------------------------------------------------
function f03() {
	const d = new Diagram('03-enterprise-context-layer', W, 560,
		'The Enterprise Context Layer',
		'Its purpose is not simply to locate information. Its purpose is to provide trusted understanding.');
	d.box({ x: L, y: 92, w: CW, h: 52, tone: 'card', title: 'AI agents and copilots', ts: 14 });
	// request / governed context
	const cx = W / 2;
	d.flow({ pts: [[cx - 70, 146], [cx - 70, 196]], color: 'muted', sw: 1.5 });
	d.label({ x: cx - 70, y: 171, text: 'Request context', size: 11 });
	d.flow({ pts: [[cx + 70, 196], [cx + 70, 146]], color: 'accent' });
	d.label({ x: cx + 70, y: 171, text: 'Governed context', color: 'accent', size: 11 });
	// layer band
	const by = 198, bh = 230;
	d.rect({ x: L, y: by, w: CW, h: bh, fill: 'accentBand', stroke: 'accent', rx: 14, sw: 1.5 });
	d.eyebrow({ x: L + 20, y: by + 28, text: 'Enterprise context layer', color: 'accent' });
	const tiles = ['Enterprise metadata', 'Business semantics', 'Data lineage', 'Governance policies', 'Data quality signals',
		'Ownership and stewardship', 'Business glossaries', 'Security controls', 'Operational knowledge', 'Usage patterns'];
	const gx = 14, gy = 14, tw = (CW - 40 - 4 * gx) / 5, th = 70;
	tiles.forEach((t, i) => {
		const r = Math.floor(i / 5), c = i % 5;
		d.box({ x: L + 20 + c * (tw + gx), y: by + 46 + r * (th + gy), w: tw, h: th, tone: 'card', title: t, ts: 12.5, pad: 10 });
	});
	// systems
	d.flow({ pts: [[cx, by + bh + 38], [cx, by + bh + 4]], color: 'muted', sw: 1.5, slow: true });
	const sy = by + bh + 40;
	d.rect({ x: L, y: sy, w: CW, h: 74, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 20, y: sy + 26, text: 'Enterprise systems' });
	d.chips({ x: L + 20, y: sy + 38, maxW: CW - 40, items: ['SAP', 'Snowflake', 'BigQuery', 'Salesforce'].map((t) => ({ text: t, tone: 'neutral' })), size: 11.5, h: 24, mono: false });
	return d;
}

// ---------------------------------------------------------------------------
// 04 · Six graphs
// ---------------------------------------------------------------------------
function f04() {
	const d = new Diagram('04-six-graphs', W, 560,
		'Six graphs, six questions',
		'Together they create a machine-understandable model of the enterprise.');
	const g = [
		['Data Graph', 'What exists?', ['Customers', 'Products', 'Transactions', 'Events']],
		['Metadata Graph', 'What do we know about our data?', ['Datasets', 'Columns', 'Owners', 'Schedules']],
		['Policy Graph', 'What is allowed?', ['Privacy rules', 'Access policies', 'Retention', 'Purpose limits']],
		['Lineage Graph', 'Where did this come from?', ['Sources', 'Transforms', 'Pipelines', 'Derived metrics']],
		['Semantic Graph', 'What does this mean?', ['Concepts', 'Glossary terms', 'Ontologies', 'Definitions']],
		['Regulatory Graph', 'Which regulations apply?', ['GDPR', 'EU AI Act', 'CCPA', 'DMA', 'HIPAA', 'SOX', 'Internal policy']],
	];
	// A ring laid out as two rows: 1 2 3 across the top, then 4 5 6 back along the bottom.
	const gap = 112, cw = (CW - 2 * gap) / 3, ch = 168, y1 = 104, y2 = y1 + ch + 82;
	const slot = [[0, y1], [1, y1], [2, y1], [2, y2], [1, y2], [0, y2]];
	const X = (c) => L + c * (cw + gap);
	slot.forEach(([c, y], i) => {
		const [name, q, list] = g[i], x = X(c);
		d.rect({ x, y, w: cw, h: ch, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.badge({ cx: x + 24, cy: y + 26, n: i + 1, tone: 'accent' });
		d.text({ x: x + 42, y: y + 31, text: name, size: 14, weight: 700, color: 'text' });
		const qh = d.text({ x: x + 16, y: y + 58, text: q, size: 12, weight: 600, color: 'accent', maxW: cw - 32 });
		d.chips({ x: x + 16, y: y + 58 + qh - 4, maxW: cw - 28, items: list.map((t) => ({ text: t, tone: 'neutral' })), size: 10.5, h: 20, gap: 5, mono: false });
	});
	const midTop = y1 + ch / 2, midBot = y2 + ch / 2, cyc = (y1 + ch + y2) / 2;
	d.text({ x: W / 2, y: cyc - 2, text: '↻  The governance cycle', size: 12.5, weight: 700, color: 'muted', anchor: 'middle' });
	d.text({ x: W / 2, y: cyc + 16, text: 'Regulation applies back to data', size: 11, color: 'muted', anchor: 'middle' });
	const hEdge = (c1, c2, y, label) => {
		const fwd = c2 > c1, xa = fwd ? X(c1) + cw + 4 : X(c1) - 4, xb = fwd ? X(c2) - 4 : X(c2) + cw + 4;
		d.flow({ pts: [[xa, y], [xb, y]], color: 'accent', sw: 1.5, slow: true });
		d.text({ x: (xa + xb) / 2, y: y - 9, text: label, size: 11, weight: 600, color: 'accent', anchor: 'middle' });
	};
	hEdge(0, 1, midTop, 'described by');
	hEdge(1, 2, midTop, 'constrained by');
	hEdge(2, 1, midBot, 'interpreted through');
	hEdge(1, 0, midBot, 'governed by');
	const vEdge = (c, label, up) => {
		const x = X(c) + cw / 2, ya = up ? y2 - 4 : y1 + ch + 4, yb = up ? y1 + ch + 4 : y2 - 4;
		d.flow({ pts: [[x, ya], [x, yb]], color: 'accent', sw: 1.5, slow: true });
		d.label({ x, y: (y1 + ch + y2) / 2, text: label, color: 'accent', size: 11 });
	};
	vEdge(2, 'audited via', false);
	vEdge(0, 'applies to', true);
	return d;
}

// ---------------------------------------------------------------------------
// 05 · Graph build order
// ---------------------------------------------------------------------------
function f05() {
	const d = new Diagram('05-graph-build-order', W, 540,
		'Build order matters',
		'No organization builds all six graphs simultaneously. The dependency chain dictates the sequence.');
	const cw = 152, gap = (CW - 4 * cw) / 3, ch = 116;
	const col = (i) => L + i * (cw + gap);
	const top = 184, bot = 360, mid = (top + bot) / 2;
	const n = {
		MG: { x: col(0), y: mid, t: 'Metadata', s: 1, b: 'You cannot govern what you cannot describe.', tone: 'accent', tag: 'Start here' },
		PG: { x: col(1), y: top, t: 'Policy', s: 2, b: 'Codify rules against the assets the Metadata Graph describes.' },
		DG: { x: col(1), y: bot, t: 'Data', s: 4, b: 'Model business entities once identity resolution is viable.' },
		LG: { x: col(2), y: top, t: 'Lineage', s: 3, b: 'Trace provenance. Without lineage, trust is unverifiable.' },
		SG: { x: col(2), y: bot, t: 'Semantic', s: 5, b: 'Define meaning. Requires stable entities and trusted lineage.' },
		RG: { x: col(3), y: mid, t: 'Regulatory', s: 6, b: 'Map regulations to data, policies and semantics.', tone: 'green', tag: 'Capstone' },
	};
	const H = ch / 2;
	// edges
	const right = (k) => [n[k].x + cw, n[k].y], left = (k) => [n[k].x, n[k].y];
	const edge = (a, b, label, lx, ly) => {
		const [x1, y1] = right(a), [x2, y2] = left(b), xm = x1 + gap / 2;
		d.arrow({ pts: [[x1 + 2, y1], [xm, y1], [xm, y2], [x2 - 2, y2]], color: 'muted', r: 8 });
		d.label({ x: lx ?? xm, y: ly ?? (y1 + y2) / 2, text: label, size: 11 });
	};
	edge('MG', 'PG', 'constrain');
	edge('MG', 'DG', 'model');
	const [px, py] = right('PG'), [lx2, ly2] = left('LG');
	d.arrow({ pts: [[px + 2, py], [lx2 - 2, ly2]], color: 'muted' });
	d.label({ x: (px + lx2) / 2, y: py, text: 'audit', size: 11 });
	d.arrow({ pts: [[n.LG.x + cw / 2, top + H + 2], [n.SG.x + cw / 2, bot - H - 2]], color: 'muted' });
	d.label({ x: n.LG.x + cw / 2, y: mid, text: 'interpret', size: 11 });
	const [dx1, dy1] = right('DG'), [sx2, sy2] = left('SG');
	d.arrow({ pts: [[dx1 + 2, dy1], [sx2 - 2, sy2]], color: 'muted' });
	d.label({ x: (dx1 + sx2) / 2, y: dy1, text: 'resolve', size: 11 });
	edge('SG', 'RG', 'map');
	// policy -> regulatory, routed above lineage
	const ex = n.PG.x + cw / 2, ry = top - H - 30, rx = n.RG.x + cw / 2;
	d.arrow({ pts: [[ex, top - H - 2], [ex, ry], [rx, ry], [rx, mid - H - 2]], color: 'muted', r: 8 });
	d.label({ x: (ex + rx) / 2, y: ry, text: 'enforce', size: 11 });
	// cards
	for (const k of Object.keys(n)) {
		const c = n[k];
		d.box({ x: c.x, y: c.y - H, w: cw, h: ch, tone: c.tone || 'card', title: c.t, body: c.b, badge: c.s, align: 'left', valign: 'top', ts: 13.5, bs: 11, pad: 12 });
		if (c.tag) d.label({ x: c.x + cw / 2, y: c.y + H + 16, text: c.tag, color: c.tone === 'green' ? 'green' : 'accent', size: 11 });
	}
	d.rect({ x: L, y: 462, w: CW, h: 58, fill: 'redSoft', stroke: 'red', rx: 10, opacity: 0.9 });
	d.eyebrow({ x: L + 18, y: 485, text: 'Out of order', color: 'red' });
	d.text({ x: L + 18, y: 506, text: 'Semantic or Regulatory first produces a beautiful ontology connected to unreliable metadata.', size: 12.5, weight: 600, color: 'text' });
	return d;
}

// ---------------------------------------------------------------------------
// 06 · Reference architecture
// ---------------------------------------------------------------------------
function f06() {
	const d = new Diagram('06-reference-architecture', W, 676,
		'Context Control Plane: reference architecture',
		'The most critical component is what sits in front of the graphs: the Context Broker.');
	const bar = (y, eb, list) => {
		d.rect({ x: L, y, w: CW, h: 62, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.eyebrow({ x: L + 20, y: y + 26, text: eb });
		d.chips({ x: L + 20, y: y + 34, maxW: CW - 40, items: list.map((t) => ({ text: t, tone: 'neutral' })), size: 11, h: 21, mono: false });
	};
	bar(88, 'Human users', ['Analysts', 'Executives', 'Data scientists']);
	const bx = L + 22, bw = 320, brokerCx = bx + bw / 2;
	d.arrow({ pts: [[brokerCx, 152], [brokerCx, 178]], color: 'muted' });
	bar(180, 'Agents and copilots', ['Autonomous agents', 'Assistants', 'Workflows']);
	// CCP boundary
	const py = 314, ph = 220;
	d.rect({ x: L, y: py, w: CW, h: ph, fill: 'accentBand', stroke: 'accent', rx: 14, dash: '6 4', sw: 1.5 });
	d.label({ x: R - 104, y: py, text: 'Context Control Plane', color: 'accent', size: 11.5, bg: 'bg' });
	d.flow({ pts: [[brokerCx - 46, 244], [brokerCx - 46, py + 17]], color: 'muted', sw: 1.5 });
	d.flow({ pts: [[brokerCx + 46, py + 17], [brokerCx + 46, 246]], color: 'accent' });
	d.text({ x: brokerCx - 58, y: 284, text: 'Request', size: 11, weight: 600, color: 'muted', anchor: 'end' });
	d.text({ x: brokerCx + 58, y: 284, text: 'Governed context', size: 11, weight: 600, color: 'accent' });
	d.rect({ x: bx, y: py + 20, w: bw, h: ph - 40, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: bx + 18, y: py + 48, text: 'Front door', color: 'accent' });
	d.text({ x: bx + 18, y: py + 74, text: 'Context Broker', size: 18, weight: 800, color: 'text' });
	d.text({ x: bx + 18, y: py + 96, text: 'Agents do not query enterprise systems directly. The broker assembles their context.', size: 11.5, color: 'body', maxW: bw - 36 });
	d.chips({ x: bx + 18, y: py + 130, maxW: bw - 36, items: ['Policy engine', 'Semantic engine', 'Trust engine'].map((t) => ({ text: t, tone: 'accent' })), size: 11, h: 22, mono: false });
	const gx = bx + bw + 64, gw = R - 22 - gx;
	d.rect({ x: gx, y: py + 20, w: gw, h: ph - 40, fill: 'card', stroke: 'border', rx: 12 });
	d.eyebrow({ x: gx + 18, y: py + 48, text: 'Six graphs' });
	const gl = ['Data Graph', 'Metadata Graph', 'Policy Graph', 'Lineage Graph', 'Semantic Graph', 'Regulatory Graph'];
	const cw2 = (gw - 36 - 12) / 2;
	gl.forEach((t, i) => {
		const r = Math.floor(i / 2), c = i % 2;
		d.box({ x: gx + 18 + c * (cw2 + 12), y: py + 62 + r * 42, w: cw2, h: 34, tone: 'neutral', title: t, ts: 11.5, pad: 6, shadow: false });
	});
	d.arrow({ pts: [[bx + bw + 4, py + ph / 2], [gx - 4, py + ph / 2]], color: 'accent', tail: true, sw: 1.5 });
	d.label({ x: (bx + bw + gx) / 2, y: py + ph / 2 - 16, text: 'consults', color: 'accent', size: 11, bg: 'accentBand' });
	// enterprise systems
	d.arrow({ pts: [[brokerCx, py + ph - 20 + 2], [brokerCx, py + ph + 40]], color: 'accent', tail: true, sw: 1.75 });
	d.label({ x: brokerCx + 64, y: py + ph + 20, text: 'retrieves', color: 'accent', size: 11 });
	bar(py + ph + 42, 'Enterprise systems', ['SAP', 'Snowflake', 'BigQuery', 'Salesforce', 'Databricks', 'APIs and documents']);
	return d;
}

// ---------------------------------------------------------------------------
// 07 · Federated with centralized policy
// ---------------------------------------------------------------------------
function f07() {
	const d = new Diagram('07-federated-multi-cloud', W, 516,
		'Federated with centralized policy',
		'Policy, semantics and regulatory rules are global. Metadata, lineage and data graphs are local.');
	// global band
	const gy = 92, gh = 86;
	d.rect({ x: L, y: gy, w: CW, h: gh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.5, shadow: true });
	d.eyebrow({ x: L + 20, y: gy + 26, text: 'Global · centrally managed', color: 'accent' });
	d.text({ x: L + 20, y: gy + 50, text: 'Central policy plane', size: 16, weight: 800, color: 'text' });
	d.text({ x: R - 20, y: gy + 40, text: 'They do not change because data', size: 12, color: 'body', anchor: 'end' });
	d.text({ x: R - 20, y: gy + 58, text: 'lives in AWS vs. Azure.', size: 12, color: 'body', anchor: 'end' });
	d.chips({ x: L + 20, y: gy + 58, maxW: 600, items: ['Policy Graph', 'Regulatory Graph', 'Semantic Graph'].map((t) => ({ text: t, tone: 'accent' })), size: 11, h: 21, mono: false });
	// regions
	const gap = 44, rw = (CW - 2 * gap) / 3, ry = 262, rh = 170;
	const regions = ['AWS region', 'Azure region', 'GCP region'];
	const bkY = ry + 44, bkH = 42, bkMid = bkY + bkH / 2;
	regions.forEach((name, i) => {
		const x = L + i * (rw + gap), cx = x + rw / 2;
		d.flow({ pts: [[cx, gy + gh + 3], [cx, ry - 3]], color: 'accent', sw: 1.5, slow: true });
		d.rect({ x, y: ry, w: rw, h: rh, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.eyebrow({ x: x + 16, y: ry + 26, text: name });
		d.box({ x: x + 16, y: bkY, w: rw - 32, h: bkH, tone: 'accent', title: 'Context Broker', ts: 13, pad: 6, shadow: false });
		d.eyebrow({ x: x + 16, y: ry + 112, text: 'Local graphs' });
		d.chips({ x: x + 16, y: ry + 120, maxW: rw - 28, items: ['Metadata', 'Lineage', 'Data'].map((t) => ({ text: t, tone: 'neutral' })), size: 11, h: 21, mono: false });
	});
	d.label({ x: W / 2, y: (gy + gh + ry) / 2 + 4, text: 'Policy sync to every regional broker', color: 'accent', size: 11 });
	// broker mesh
	for (let i = 0; i < 2; i++) {
		const xa = L + i * (rw + gap) + rw - 16 + 3, xb = L + (i + 1) * (rw + gap) + 16 - 3;
		d.arrow({ pts: [[xa, bkMid], [xb, bkMid]], color: 'text', tail: true, sw: 1.5 });
	}
	const ax = L + rw / 2, gx = L + 2 * (rw + gap) + rw / 2, by = ry + rh + 30;
	d.arrow({ pts: [[ax, ry + rh + 3], [ax, by], [gx, by], [gx, ry + rh + 3]], color: 'text', tail: true, sw: 1.5, r: 10 });
	d.label({ x: W / 2, y: by + 4, text: 'Federated query across brokers', color: 'text', size: 11.5 });
	d.text({ x: W / 2, y: by + 34, text: 'Context spanning Snowflake (AWS) and BigQuery (GCP): each broker applies local data governance while enforcing shared policy.', size: 12, color: 'muted', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 08 · What the broker evaluates
// ---------------------------------------------------------------------------
function f08() {
	const d = new Diagram('08-context-broker-pipeline', W, 326,
		'What the broker evaluates on every request',
		'The output is not raw data. The output is governed context.');
	const qs = [['Who', 'is asking?'], ['Which', 'agent is acting?'], ['What', 'task is being performed?'], ['Which', 'policies apply?'],
		['What', 'information is relevant?'], ['Which', 'sources are trusted?'], ['What', 'actions are permitted?']];
	const ow = 196, bus = R - ow - 26, area = bus - 18 - L, g = 12, ch = 92;
	const rows = [[0, 1, 2, 3], [4, 5, 6]], ys = [98, 98 + ch + 18];
	rows.forEach((row, r) => {
		const cw = (area - (row.length - 1) * g) / row.length;
		row.forEach((qi, j) => {
			const x = L + j * (cw + g), y = ys[r];
			d.rect({ x, y, w: cw, h: ch, fill: 'card', stroke: 'border', rx: 10, shadow: true });
			d.badge({ cx: x + 22, cy: y + 24, n: qi + 1, tone: 'neutral' });
			d.eyebrow({ x: x + 40, y: y + 28, text: qs[qi][0], color: 'accent' });
			d.text({ x: x + 16, y: y + 56, text: qs[qi][1], size: 13, weight: 650, color: 'text', maxW: cw - 28 });
		});
		const my = ys[r] + ch / 2;
		d.line({ pts: [[L + area + 2, my], [bus, my]], color: 'borderStrong', sw: 1.5 });
	});
	const m1 = ys[0] + ch / 2, m2 = ys[1] + ch / 2, mm = (m1 + m2) / 2;
	d.line({ pts: [[bus, m1], [bus, m2]], color: 'borderStrong', sw: 1.5 });
	const ox = R - ow;
	d.flow({ pts: [[bus, mm], [ox - 4, mm]], color: 'accent', sw: 2 });
	const oy = ys[0], oh = ys[1] + ch - oy;
	d.rect({ x: ox, y: oy, w: ow, h: oh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: ox + 18, y: oy + 30, text: 'Output', color: 'accent' });
	d.text({ x: ox + 18, y: oy + 60, text: 'Governed context', size: 18, weight: 800, color: 'text' });
	d.chips({ x: ox + 18, y: oy + 82, maxW: ow - 30, items: ['Trusted', 'Scoped', 'Policy-compliant'].map((t) => ({ text: t, tone: 'accent' })), size: 11.5, h: 23, mono: false });
	d.text({ x: ox + 18, y: oy + 158, text: 'A temporary, task-specific, policy-aware view of the enterprise.', size: 11.5, color: 'body', maxW: ow - 34 });
	return d;
}

// ---------------------------------------------------------------------------
// 09 · Protocols are the plumbing, the control plane is the governance
// ---------------------------------------------------------------------------
function f09() {
	const d = new Diagram('09-protocol-ecosystem', W, 470,
		'Protocols define the plumbing. The control plane defines the governance.',
		'Complementary, not competitive: protocols for connectivity, a control plane for trust.');
	const ps = [
		['MCP', 'Model Context Protocol', 'How agents access tools and data', ['Anthropic'], 'Context requests flow through'],
		['A2A', 'Agent-to-Agent Protocol', 'How agents collaborate', ['Google'], 'Inter-agent context governed by'],
		['Tool use', 'Function calling', 'How agents execute actions', ['OpenAI', 'Google', 'Anthropic'], 'Action permissions evaluated by'],
	];
	d.eyebrow({ x: L, y: 104, text: 'Plumbing · connectivity' });
	const g = 20, cw = (CW - 2 * g) / 3, cy = 116, chh = 124;
	ps.forEach(([eb, name, role, origin], i) => {
		const x = L + i * (cw + g);
		d.rect({ x, y: cy, w: cw, h: chh, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.eyebrow({ x: x + 16, y: cy + 26, text: eb, color: 'accent' });
		d.text({ x: x + 16, y: cy + 50, text: name, size: 14.5, weight: 700, color: 'text' });
		d.text({ x: x + 16, y: cy + 72, text: role, size: 12, color: 'body', maxW: cw - 32 });
		d.chips({ x: x + 16, y: cy + 88, maxW: cw - 28, items: origin.map((t) => ({ text: t, tone: 'neutral' })), size: 10.5, h: 20, mono: false });
	});
	const by = 316, bh = 66;
	ps.forEach(([, , , , edge], i) => {
		const x = L + i * (cw + g) + cw / 2;
		d.flow({ pts: [[x, cy + chh + 3], [x, by - 3]], color: 'accent', sw: 1.75 });
		d.label({ x, y: (cy + chh + by) / 2 + 4, text: edge, color: 'accent', size: 11 });
	});
	d.rect({ x: L, y: by, w: CW, h: bh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: L + 20, y: by + 38, text: 'Governance · trust', color: 'accent' });
	d.text({ x: W / 2, y: by + 30, text: 'Context Broker', size: 17, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: W / 2, y: by + 50, text: 'The Context Control Plane', size: 12, weight: 600, color: 'accent', anchor: 'middle' });
	d.flow({ pts: [[W / 2, by + bh + 3], [W / 2, by + bh + 26]], color: 'green', sw: 1.75 });
	d.box({ x: L, y: by + bh + 28, w: CW, h: 44, tone: 'green', title: 'Governed, auditable, policy-compliant agent operations', ts: 13.5, pad: 8, shadow: false });
	return d;
}

// ---------------------------------------------------------------------------
// 10 · Three integration points
// ---------------------------------------------------------------------------
function f10() {
	const d = new Diagram('10-protocol-integration-surface', W, 470,
		'Three integration points',
		'The broker interposes on every protocol. The MCP server itself remains unchanged.');
	const lanes = [
		['MCP gateway', 'MCP request', 'Policy check', 'Governed response', 'MCP server', ['Database', 'CRM', 'Docs'], false, 'Response', 'Filters the response and tags its provenance'],
		['A2A gateway', 'A2A delegation', 'Context boundary', 'Scoped result', 'Peer agent', [], false, 'Result', 'Shares only what the delegating user may share'],
		['Action gateway', 'Function call', 'Evaluate context', null, 'Target function', ['write_db', 'send_email'], true, null, 'Does the assembled context justify the action?'],
	];
	const ay = 96, lh = 112, lg = 14, aw = 148, gx = 300, gw = 196, tx = 640, tw = R - 640;
	d.box({ x: L, y: ay, w: aw, h: 3 * lh + 2 * lg, tone: 'card', title: 'AI agent runtime', ts: 14 });
	lanes.forEach(([gw_name, out1, out2, back, target, chips, mono, back2, note], i) => {
		const y = ay + i * (lh + lg);
		d.rect({ x: gx, y, w: gw, h: lh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.5, shadow: true });
		d.eyebrow({ x: gx + 16, y: y + 26, text: 'Context Broker', color: 'accent' });
		d.text({ x: gx + 16, y: y + 50, text: gw_name, size: 15, weight: 800, color: 'text' });
		d.text({ x: gx + 16, y: y + 72, text: note, size: 11.5, color: 'body', maxW: gw - 30 });
		d.rect({ x: tx, y, w: tw, h: lh, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.text({ x: tx + 16, y: y + 30, text: target, size: 14, weight: 700, color: 'text' });
		if (chips.length) d.chips({ x: tx + 16, y: y + 42, maxW: tw - 28, items: chips.map((t) => ({ text: t, tone: 'neutral' })), size: 11, h: 22, mono });
		const yo = y + (back ? 38 : lh / 2), yb = y + 76;
		d.flow({ pts: [[L + aw + 3, yo], [gx - 3, yo]], color: 'muted', sw: 1.5 });
		d.text({ x: (L + aw + gx) / 2, y: yo - 8, text: out1, size: 11, weight: 600, color: 'muted', anchor: 'middle' });
		d.flow({ pts: [[gx + gw + 3, yo], [tx - 3, yo]], color: 'accent', sw: 1.5 });
		d.text({ x: (gx + gw + tx) / 2, y: yo - 8, text: out2, size: 11, weight: 600, color: 'accent', anchor: 'middle' });
		if (back) {
			d.flow({ pts: [[tx - 3, yb], [gx + gw + 3, yb]], color: 'muted', sw: 1.5 });
			d.flow({ pts: [[gx - 3, yb], [L + aw + 3, yb]], color: 'accent', sw: 1.5 });
			d.text({ x: (L + aw + gx) / 2, y: yb + 18, text: back, size: 11, weight: 600, color: 'accent', anchor: 'middle' });
			d.text({ x: (gx + gw + tx) / 2, y: yb + 18, text: back2, size: 11, weight: 600, color: 'muted', anchor: 'middle' });
		}
	});
	return d;
}

// ---------------------------------------------------------------------------
// 11 · Ungoverned RAG
// ---------------------------------------------------------------------------
function f11() {
	const d = new Diagram('11-ungoverned-rag-pipeline', W, 404,
		'Ungoverned RAG',
		'Semantic similarity search returns the most relevant chunks regardless of classification.');
	const st = [
		['Enterprise documents', 'Contracts, emails, PDFs, transcripts'],
		['Chunking and embedding', null],
		['Vector store', 'Pinecone, Weaviate, pgvector'],
		['Semantic similarity search', null],
		['Agent prompt', 'plus retrieved chunks'],
	];
	const g = 20, cw = (CW - 4 * g) / 5, y = 100, h = 96;
	st.forEach(([t, b], i) => {
		const x = L + i * (cw + g);
		d.box({ x, y, w: cw, h, tone: 'card', title: t, body: b, ts: 13, bs: 11, pad: 12 });
		if (i < 4) d.flow({ pts: [[x + cw + 2, y + h / 2], [x + cw + g - 2, y + h / 2]], color: 'muted', sw: 1.5 });
	});
	const gaps = ['Lineage is destroyed at embedding time', 'Access control does not transfer to chunks', 'Semantic similarity is not policy-aware', 'Audit trails are incomplete'];
	const wy = 262, wh = 92;
	d.eyebrow({ x: L, y: wy - 18, text: 'Where governance is lost', color: 'red' });
	gaps.forEach((t, i) => {
		const x = L + (i + 1) * (cw + g), cx = x + cw / 2;
		d.line({ pts: [[cx, y + h + 4], [cx, wy - 4]], color: 'red', dash: '4 4', sw: 1.5 });
		d.circle({ cx, cy: y + h + 4, r: 3.5, fill: 'red' });
		d.box({ x, y: wy, w: cw, h: wh, tone: 'red', title: t, ts: 12, pad: 10, shadow: false });
	});
	d.box({ x: L, y: wy, w: cw, h: wh, tone: 'neutral', title: 'Provenance starts here: document, version, author, classification', ts: 11.5, pad: 10, shadow: false });
	d.text({ x: L, y: 386, text: 'Most RAG pipelines do not capture retrieval with enough granularity for regulatory reconstruction.', size: 12, weight: 600, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 12 · Governed RAG
// ---------------------------------------------------------------------------
function f12() {
	const d = new Diagram('12-governed-rag-pipeline', W, 560,
		'The broker as retrieval mediator',
		'The Context Broker becomes the mediator of all retrieval, structured and unstructured.');
	const step = (x, y, n, text, anchor = 'start', color = 'accent') => {
		const tw = measure(text, 11.5, 600);
		const bx = anchor === 'start' ? x + 9 : x - tw - 9;
		d.badge({ cx: bx, cy: y - 4, n, tone: 'accent', r: 8.5 });
		d.text({ x: anchor === 'start' ? x + 22 : x - 22 - 0, y, text, size: 11.5, weight: 600, color, anchor: anchor === 'start' ? 'start' : 'end' });
		if (anchor !== 'start') { /* badge sits after text */ }
	};
	// broker
	const bx = 318, by = 256, bw = 224, bh = 104;
	// graphs above
	const gy = 100, gw = 128, gh = 56;
	d.box({ x: bx - 24, y: gy, w: gw, h: gh, tone: 'card', title: 'Policy Graph', ts: 13, pad: 8 });
	d.box({ x: bx + bw - gw + 24, y: gy, w: gw, h: gh, tone: 'card', title: 'Semantic Graph', ts: 13, pad: 8 });
	const pcx = bx - 24 + gw / 2, scx = bx + bw + 24 - gw / 2;
	d.arrow({ pts: [[pcx, by - 3], [pcx, gy + gh + 3]], color: 'accent', tail: true, sw: 1.5 });
	d.arrow({ pts: [[scx, by - 3], [scx, gy + gh + 3]], color: 'accent', tail: true, sw: 1.5 });
	// labels for 1 and 2 to the outside
	d.badge({ cx: pcx - 120, cy: 205, n: 1, tone: 'accent', r: 8.5 });
	d.text({ x: pcx - 106, y: 209, text: 'Policy evaluation', size: 11.5, weight: 600, color: 'accent' });
	d.badge({ cx: scx + 14, cy: 205, n: 2, tone: 'accent', r: 8.5 });
	d.text({ x: scx + 28, y: 209, text: 'Semantic resolution', size: 11.5, weight: 600, color: 'accent' });
	d.rect({ x: bx, y: by, w: bw, h: bh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: bx + bw / 2, y: by + 32, text: 'Mediates all retrieval', color: 'accent', anchor: 'middle' });
	d.text({ x: bx + bw / 2, y: by + 60, text: 'Context Broker', size: 18, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: bx + bw / 2, y: by + 82, text: 'Structured and unstructured', size: 11.5, color: 'body', anchor: 'middle' });
	// agent
	const ax = L, aw = 150, ay = 266, ah = 84;
	d.box({ x: ax, y: ay, w: aw, h: ah, tone: 'card', title: 'Agent', body: 'Query', ts: 14, bs: 11.5 });
	const r1 = by + 30, r2 = by + bh - 30;
	d.flow({ pts: [[ax + aw + 3, r1], [bx - 3, r1]], color: 'muted', sw: 1.5 });
	d.text({ x: (ax + aw + bx) / 2, y: r1 - 9, text: 'Request', size: 11.5, weight: 600, color: 'muted', anchor: 'middle' });
	d.flow({ pts: [[bx - 3, r2], [ax + aw + 3, r2]], color: 'accent', sw: 1.75 });
	d.badge({ cx: (ax + aw + bx) / 2 - 56, cy: r2 + 17, n: 5, tone: 'accent', r: 8.5 });
	d.text({ x: (ax + aw + bx) / 2 - 42, y: r2 + 21, text: 'Governed context', size: 11.5, weight: 600, color: 'accent' });
	// vector store with partitions
	const vx = 676, vw = R - vx, vy = 217.5, vh = 172;
	d.rect({ x: vx, y: vy, w: vw, h: vh, fill: 'card', stroke: 'border', rx: 12, shadow: true });
	d.text({ x: vx + 14, y: vy + 26, text: 'Vector store', size: 14, weight: 700, color: 'text' });
	d.text({ x: vx + 14, y: vy + 44, text: 'Provenance-tagged chunks', size: 11, color: 'muted' });
	const parts = [['Authorized', true], ['Authorized', true], ['Out of scope', false], ['Out of scope', false]];
	parts.forEach(([t, ok], i) => {
		const py = vy + 58 + i * 27;
		d.rect({ x: vx + 14, y: py, w: vw - 28, h: 21, fill: ok ? 'accentSoft' : 'surface2', stroke: ok ? 'accent' : 'border', rx: 5, dash: ok ? undefined : '3 3', sw: 1 });
		d.text({ x: vx + 24, y: py + 14.5, text: t, size: 10.5, weight: 600, color: ok ? 'accent' : 'muted' });
	});
	const s1 = vy + 69, s2 = vy + 96;
	d.flow({ pts: [[bx + bw + 3, r1], [vx - 3, r1]], color: 'accent', sw: 1.75 });
	d.flow({ pts: [[vx - 3, r2 + 4], [bx + bw + 3, r2 + 4]], color: 'muted', sw: 1.5 });
	d.badge({ cx: bx + bw + 20, cy: r1 - 13, n: 3, tone: 'accent', r: 8.5 });
	d.text({ x: bx + bw + 34, y: r1 - 9, text: 'Scoped search', size: 11.5, weight: 600, color: 'accent' });
	d.badge({ cx: bx + bw + 20, cy: r2 + 21, n: 4, tone: 'accent', r: 8.5 });
	d.text({ x: bx + bw + 34, y: r2 + 25, text: 'Tagged chunks', size: 11.5, weight: 600, color: 'muted' });
	// audit
	const ux = bx + bw / 2 - 90, uy = 448;
	d.arrow({ pts: [[bx + bw / 2, by + bh + 3], [bx + bw / 2, uy - 3]], color: 'accent', sw: 1.5 });
	d.badge({ cx: bx + bw / 2 + 16, cy: (by + bh + uy) / 2 - 4, n: 6, tone: 'accent', r: 8.5 });
	d.text({ x: bx + bw / 2 + 30, y: (by + bh + uy) / 2, text: 'Audit trail', size: 11.5, weight: 600, color: 'accent' });
	d.box({ x: ux, y: uy, w: 180, h: 54, tone: 'neutral', title: 'Audit log', ts: 13.5, pad: 8 });
	d.text({ x: L, y: 540, text: 'Every chunk carries its chain: source document, version, chunk position, embedding model, retrieval time, policy result.', size: 11.5, color: 'muted' });
	return d;
}

// Medallion tints that are not part of the kit's palette: [light fill, light stroke, dark fill, dark stroke].
const MEDAL = {
	bronze: ['#f7ebe0', '#b0713a', '#30241a', '#d39a63'],
	silver: ['#f0f3f6', '#8a96a3', '#262a2f', '#a9b4bf'],
	gold: ['#fbf3d9', '#b8901c', '#312a14', '#e0bb4a'],
};
const isDark = (t) => t.bg !== '#ffffff';
function medalRect(d, { x, y, w, h, medal, sw = 1.5 }) {
	return d.push((t) => {
		const m = MEDAL[medal], dk = isDark(t);
		return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${dk ? m[2] : m[0]}" stroke="${dk ? m[3] : m[1]}" stroke-width="${sw}" filter="url(#sh)"/>`;
	});
}
function medalText(d, { x, y, text, medal, size = 10.5 }) {
	return d.push((t) => {
		const m = MEDAL[medal], dk = isDark(t);
		return `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" letter-spacing="0.8" fill="${dk ? m[3] : m[1]}">${text.toUpperCase()}</text>`;
	});
}

// ---------------------------------------------------------------------------
// 13 · The Semantic Medallion
// ---------------------------------------------------------------------------
function f13() {
	const d = new Diagram('13-semantic-medallion', W, 560,
		'The Semantic Medallion',
		'Bronze, Silver and Gold improved data quality. The next evolution extends them into semantics and intelligence.');
	const tiers = [
		['platinum', 'Platinum', 'Context', 'Governed intelligence', ['Agent-ready context', 'Policy-aware reasoning']],
		['gold', 'Gold', 'Meaning', 'Business knowledge', ['Metrics', 'KPIs', 'Certified definitions']],
		['silver', 'Silver', 'Identity', 'Resolved entities', ['Customers', 'Products', 'Relationships']],
		['bronze', 'Bronze', 'Evidence', 'Raw records', ['Logs', 'Events', 'Transactions']],
	];
	const steps = ['Context assembly', 'Semantic enrichment', 'Entity resolution'];
	const bh = 74, gap = 36, y0 = 96, ax = L + 96;
	tiers.forEach(([medal, tier, role, what, chips], i) => {
		const y = y0 + i * (bh + gap);
		if (medal === 'platinum') {
			d.rect({ x: L, y, w: CW, h: bh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
			d.eyebrow({ x: L + 20, y: y + 28, text: tier, color: 'accent' });
		} else {
			medalRect(d, { x: L, y, w: CW, h: bh, medal, sw: medal === 'silver' ? 2 : 1.25 });
			medalText(d, { x: L + 20, y: y + 28, text: tier, medal });
		}
		d.text({ x: L + 20, y: y + 54, text: role, size: 18, weight: 800, color: 'text' });
		d.text({ x: L + 200, y: y + 43, text: what, size: 14, weight: 700, color: 'text' });
		d.chips({ x: L + 410, y: y + 26, maxW: 400, items: chips.map((c) => ({ text: c, tone: medal === 'platinum' ? 'accent' : 'neutral' })), size: 11, h: 22, mono: false });
		if (medal === 'silver') d.label({ x: R - 76, y: y + 42, text: 'The critical layer', color: 'text', size: 11, bg: 'card' });
		if (i < 3) {
			const yb = y + bh + gap + 2, ya = y + bh - 2;
			d.flow({ pts: [[ax, yb - 4], [ax, ya + 6]], color: 'accent', sw: 1.75, slow: true });
			d.text({ x: ax + 14, y: y + bh + gap / 2 + 4, text: steps[i], size: 11.5, weight: 600, color: 'accent' });
		}
	});
	d.text({ x: L, y: 540, text: 'Without identity, there is no knowledge graph. Without knowledge graphs, there is no trusted context.', size: 12.5, weight: 600, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 14 · Maturity model
// ---------------------------------------------------------------------------
function f14() {
	const d = new Diagram('14-maturity-model', W, 456,
		'From catalog to Context Control Plane',
		'Where does your organization stand?');
	const lv = [
		['Cataloged', 'What data do we have?', 'Human discovery'],
		['Governed', 'Who can access data?', 'Governed access'],
		['Semantic', 'What does data mean?', 'Shared understanding'],
		['Knowledge', 'How are things connected?', 'Machine-readable context'],
		['Context-aware', 'What should an agent know?', 'Governed intelligence'],
		['Autonomous', 'What should an agent DO?', 'Governed autonomy'],
	];
	const g = 10, cw = (CW - 5 * g) / 6, ch = 156, rise = 24, top6 = 132;
	const X = (i) => L + i * (cw + g), T = (i) => top6 + (5 - i) * rise;
	lv.forEach(([name, q, out], i) => {
		const x = X(i), y = T(i), hot = i >= 4;
		d.rect({ x, y, w: cw, h: ch, fill: hot ? 'accentSoft' : 'card', stroke: hot ? 'accent' : 'border', rx: 10, sw: hot ? 1.5 : 1.25, shadow: true });
		d.eyebrow({ x: x + 12, y: y + 24, text: `Level ${i + 1}`, color: hot ? 'accent' : 'muted' });
		d.text({ x: x + 12, y: y + 46, text: name, size: 14, weight: 800, color: 'text' });
		d.text({ x: x + 12, y: y + 70, text: q, size: 11.5, weight: 600, color: hot ? 'accent' : 'body', maxW: cw - 22 });
		d.line({ pts: [[x + 12, y + ch - 46], [x + cw - 12, y + ch - 46]], color: 'border' });
		d.text({ x: x + 12, y: y + ch - 26, text: out, size: 11, weight: 600, color: 'muted', maxW: cw - 22, lh: 1.3 });
	});
	// brackets
	const b1 = T(0) + ch + 16;
	d.path({ d: `M${X(0) + 4},${b1} v6 H${X(2) + cw - 4} v-6`, stroke: 'borderStrong', sw: 1.5 });
	d.text({ x: (X(0) + X(2) + cw) / 2, y: b1 + 26, text: 'Most enterprises today: Levels 1 to 3', size: 12, weight: 700, color: 'muted', anchor: 'middle' });
	const b2 = T(5) - 12;
	d.path({ d: `M${X(4) + 4},${b2} v-6 H${X(5) + cw - 4} v6`, stroke: 'accent', sw: 1.5 });
	d.flow({ pts: [[X(0) + cw / 2, T(0) - 22], [X(4) - 12, T(4) + 6]], color: 'accent', sw: 1.75, slow: true });
	d.text({ x: X(1) + cw / 2 + 20, y: T(2) - 44, text: 'A rapid ascent', size: 12, weight: 700, color: 'accent', anchor: 'middle' });
	d.text({ x: (X(4) + X(5) + cw) / 2, y: b2 - 16, text: 'Where agents need to be: Level 5+', size: 12, weight: 700, color: 'accent', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 15 · Five generations
// ---------------------------------------------------------------------------
function f15() {
	const d = new Diagram('15-market-evolution-timeline', W, 404,
		'Five generations of governance',
		'Each generation subsumes the previous. Context Control Planes do not replace catalogs; they elevate them.');
	const gens = [
		['Metadata catalogs', ['Apache Atlas', 'AWS Glue Catalog', 'Informatica EDC'], 'Metadata'],
		['Governance', ['Collibra', 'Alation', 'Purview', 'Dataplex', 'Unity Catalog'], 'Metadata + policy'],
		['Semantic', ['dbt', 'MetricFlow', 'LookML', 'Cube', 'Atlan'], 'Business semantics'],
		['Knowledge', ['Knowledge graphs', 'RDF/OWL', 'Informatica CLAIRE'], 'Enterprise knowledge'],
		['Context', ['Google Knowledge Catalog', 'Agent governance'], 'Context'],
	];
	const g = 12, cw = (CW - 4 * g) / 5, ay = 112, cy = 138, ch = 240;
	d.arrow({ pts: [[L, ay], [R, ay]], color: 'borderStrong', sw: 1.5 });
	gens.forEach(([name, prods, asset], i) => {
		const x = L + i * (cw + g), hot = i === 4;
		d.circle({ cx: x + cw / 2, cy: ay, r: 5, fill: hot ? 'accent' : 'borderStrong' });
		d.rect({ x, y: cy, w: cw, h: ch, fill: hot ? 'accentSoft' : 'card', stroke: hot ? 'accent' : 'border', rx: 10, sw: hot ? 1.75 : 1.25, shadow: true });
		d.eyebrow({ x: x + 14, y: cy + 24, text: `Gen ${i + 1}`, color: hot ? 'accent' : 'muted' });
		const nh = d.text({ x: x + 14, y: cy + 46, text: name, size: 14, weight: 800, color: 'text', maxW: cw - 24, lh: 1.25 });
		items(d, { x: x + 14, y: cy + 52 + nh, list: prods, w: cw - 22, size: 11.5, dot: hot ? 'accent' : 'muted', gap: 6 });
		d.line({ pts: [[x + 14, cy + ch - 54], [x + cw - 14, cy + ch - 54]], color: 'border' });
		d.eyebrow({ x: x + 14, y: cy + ch - 34, text: 'Primary asset' });
		d.text({ x: x + 14, y: cy + ch - 14, text: asset, size: 12, weight: 700, color: hot ? 'accent' : 'text' });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 16 · Regulatory convergence
// ---------------------------------------------------------------------------
function f16() {
	const d = new Diagram('16-regulatory-convergence', W, 562,
		'Six regulations, one question',
		'Examined individually, they address different domains. Examined architecturally, they converge.');
	const regs = [
		['GDPR', 'What personal data was used?', 'Was consent valid?'],
		['EU AI Act', 'Can the decision be traced?', 'Is there human oversight?'],
		['CCPA', 'Was data sold or shared?', 'Can the consumer opt out?'],
		['DMA', 'Which platform was used?', 'Under whose authority?'],
		['HIPAA', 'Was PHI exposed?', 'Was access authorized?'],
		['SOX', 'Are financial metrics certified?', 'Is the audit trail complete?'],
	];
	const g = 14, cw = (CW - 2 * g) / 3, ch = 92;
	regs.forEach(([n, q1, q2], i) => {
		const x = L + (i % 3) * (cw + g), y = 96 + Math.floor(i / 3) * (ch + g);
		d.rect({ x, y, w: cw, h: ch, fill: 'card', stroke: 'border', rx: 10, shadow: true });
		d.eyebrow({ x: x + 16, y: y + 26, text: n, color: 'accent' });
		d.text({ x: x + 16, y: y + 50, text: q1, size: 12.5, color: 'body' });
		d.text({ x: x + 16, y: y + 72, text: q2, size: 12.5, color: 'body' });
	});
	const fy = 96 + 2 * ch + g + 10, qy = fy + 52;
	d.path({ d: `M${L},${fy} L${R},${fy} L${R - 150},${qy} L${L + 150},${qy} Z`, fill: 'accentBand', stroke: 'none' });
	d.flow({ pts: [[W / 2, fy + 6], [W / 2, qy - 4]], color: 'accent', sw: 1.75, slow: true });
	const qh = 84;
	d.rect({ x: L + 150, y: qy, w: CW - 300, h: qh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: W / 2, y: qy + 22, text: 'All converge on', color: 'accent', anchor: 'middle' });
	d.text({ x: W / 2, y: qy + 46, text: 'What context was used', size: 17, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: W / 2, y: qy + 68, text: 'to reach this decision?', size: 17, weight: 800, color: 'text', anchor: 'middle' });
	const by = qy + qh + 30;
	d.flow({ pts: [[W / 2, qy + qh + 3], [W / 2, by - 3]], color: 'accent', sw: 1.75, slow: true });
	d.rect({ x: L, y: by, w: CW, h: 66, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: W / 2, y: by + 26, text: 'A context governance problem', anchor: 'middle' });
	d.text({ x: W / 2, y: by + 48, text: 'Explain, constrain, audit and govern how AI systems acquire and use information.', size: 13, weight: 600, color: 'text', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 17 · Contextual inference
// ---------------------------------------------------------------------------
function f17() {
	const d = new Diagram('17-contextual-inference', W, 440,
		'Contextual inference',
		'AI systems can infer sensitive information even when direct access is denied.');
	const lx = L, lw = 236, ly = 96, lh = 238;
	d.rect({ x: lx, y: ly, w: lw, h: lh, fill: 'card', stroke: 'border', rx: 12, shadow: true });
	d.eyebrow({ x: lx + 18, y: ly + 28, text: 'Data the agent can access', color: 'green' });
	const attrs = ['Job title', 'Location', 'Team size', 'Seniority level'];
	const ays = [];
	attrs.forEach((a, i) => {
		const y = ly + 46 + i * 46;
		d.rect({ x: lx + 18, y, w: lw - 36, h: 34, fill: 'greenSoft', stroke: 'green', rx: 8, sw: 1 });
		d.text({ x: lx + 32, y: y + 22, text: '✓', size: 13, weight: 700, color: 'green' });
		d.text({ x: lx + 52, y: y + 22, text: a, size: 13, weight: 600, color: 'text' });
		ays.push(y + 17);
	});
	// agent
	const gx = 378, gw = 136, gy = 182, gh = 72, gcy = gy + gh / 2;
	const mx = 340;
	ays.forEach((y) => d.flow({ pts: [[lx + lw - 18 + 3, y], [mx, y], [mx, gcy], [gx - 4, gcy]], color: 'green', sw: 1.5, r: 8 }));
	d.box({ x: gx, y: gy, w: gw, h: gh, tone: 'card', title: 'AI agent', ts: 15 });
	// denied
	const rx = 596, rw = R - rx;
	d.rect({ x: rx, y: 96, w: rw, h: 80, fill: 'surface', stroke: 'border', rx: 12, dash: '5 4' });
	d.eyebrow({ x: rx + 18, y: 122, text: 'Access denied', color: 'red' });
	d.text({ x: rx + 18, y: 154, text: 'Salary', size: 18, weight: 800, color: 'muted' });
	d.line({ pts: [[rx + 16, 148], [rx + 18 + measure('Salary', 18, 800) + 2, 148]], color: 'red', sw: 2 });
	const dx = gx + gw / 2;
	d.arrow({ pts: [[rx - 3, 136], [dx, 136], [dx, gy - 4]], color: 'red', dash: '4 4', head: false });
	d.circle({ cx: (rx + dx) / 2, cy: 136, r: 10, fill: 'bg', stroke: 'red', sw: 1.5 });
	d.text({ x: (rx + dx) / 2, y: 140.5, text: '✕', size: 11, weight: 700, color: 'red', anchor: 'middle' });
	// result
	const ry = 236, rh = 98;
	d.flow({ pts: [[dx, gy + gh + 3], [dx, ry + rh / 2], [rx - 4, ry + rh / 2]], color: 'red', sw: 1.75, r: 8 });
	d.text({ x: (dx + rx) / 2 + 4, y: ry + rh / 2 - 10, text: 'Contextual inference', size: 11.5, weight: 700, color: 'red', anchor: 'middle' });
	d.rect({ x: rx, y: ry, w: rw, h: rh, fill: 'redSoft', stroke: 'red', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: rx + 18, y: ry + 28, text: 'What the agent infers', color: 'red' });
	d.text({ x: rx + 18, y: ry + 58, text: 'Salary range', size: 18, weight: 800, color: 'text' });
	d.text({ x: rx + 18, y: ry + 80, text: 'Without ever reading salary', size: 11.5, color: 'body' });
	d.rect({ x: L, y: 366, w: CW, h: 52, fill: 'accentBand', stroke: 'accent', rx: 10 });
	d.text({ x: W / 2, y: 397, text: 'The shift: from "Protect the Data" to "Protect the Context."', size: 14, weight: 700, color: 'text', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 18 · Four defenses against inference
// ---------------------------------------------------------------------------
function f18() {
	const d = new Diagram('18-inference-defense-mechanisms', W, 476,
		'Four defenses against inference',
		'Four concrete mechanisms a Context Control Plane deploys.');
	const m = [
		['Context budgets', 'Cap the number of correlated attributes per entity per task.', ['Job title or location or seniority', '→ not all three when salary is protected'], false],
		['Combinatorial policy rules', 'Define forbidden attribute combinations in the Policy Graph.', ['{title, location, seniority, team_size}', '→ combination denied'], true],
		['Semantic proximity detection', 'Measure the inference distance between requested and protected attributes.', ['Requested context nears a protected concept', '→ the broker flags or blocks the request'], false],
		['Differential context', 'Generalize attributes when full precision would enable inference.', ['Senior Staff Engineer, San Francisco, Team of 12', '→ Engineering, West Coast, Mid-to-large team'], false],
	];
	const g = 16, cw = (CW - g) / 2, ch = 172;
	m.forEach(([name, desc, ex, mono], i) => {
		const x = L + (i % 2) * (cw + g), y = 96 + Math.floor(i / 2) * (ch + g);
		d.rect({ x, y, w: cw, h: ch, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.badge({ cx: x + 28, cy: y + 30, n: i + 1, tone: 'accent' });
		d.text({ x: x + 48, y: y + 35, text: name, size: 15, weight: 800, color: 'text' });
		d.text({ x: x + 20, y: y + 64, text: desc, size: 12.5, color: 'body', maxW: cw - 40 });
		const ey = y + ch - 68;
		d.rect({ x: x + 20, y: ey, w: cw - 40, h: 52, fill: 'code', stroke: 'border', rx: 8 });
		d.text({ x: x + 34, y: ey + 21, text: ex[0], size: mono ? 11.5 : 11.5, weight: 600, color: 'text', mono });
		d.text({ x: x + 34, y: ey + 40, text: ex[1], size: 11.5, weight: 600, color: 'accent', mono: false });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 19 · From retrospective audit to runtime enforcement
// ---------------------------------------------------------------------------
function f19() {
	const d = new Diagram('19-compliance-evolution', W, 366,
		'From retrospective audit to runtime enforcement',
		'Compliance moves from retrospective review to runtime enforcement.');
	const row = (y, eb, nodes, hi, tone, live) => {
		d.eyebrow({ x: L, y, text: eb, color: live ? 'accent' : 'muted' });
		const g = 22, w = (CW - 3 * g) / 4, ny = y + 16, h = 58;
		nodes.forEach((t, i) => {
			const x = L + i * (w + g);
			d.box({ x, y: ny, w, h, tone: i === hi ? tone : 'card', title: t, ts: 13, pad: 10 });
			const ap = [[x + w + 3, ny + h / 2], [x + w + g - 3, ny + h / 2]];
			if (i < 3) live ? d.flow({ pts: ap, color: 'accent', sw: 1.5 }) : d.arrow({ pts: ap, color: 'muted' });
		});
	};
	row(98, 'Today: compliance after the fact', ['Build system', 'Deploy', 'Retrospective audit', 'Remediate'], 2, 'neutral', false);
	row(208, 'Future: compliance at runtime', ['Govern context at runtime', 'Generate decisions', 'Continuous audit trail', 'Automated enforcement'], 0, 'accent', true);
	d.rect({ x: L, y: 304, w: CW, h: 44, fill: 'surface', stroke: 'border', rx: 10 });
	d.text({ x: W / 2, y: 331, text: 'Regulations become machine-readable governance context in the Regulatory Graph, applied at the Context Broker.', size: 12.5, weight: 600, color: 'text', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 20 · Seven shifts
// ---------------------------------------------------------------------------
function f20() {
	const d = new Diagram('20-strategic-transformation-map', W, 470,
		'The strategic transformation map',
		'Seven shifts from legacy governance to agentic governance.');
	const pairs = [
		['Access governance', 'Context governance'],
		['Metadata management', 'Knowledge management'],
		['Data catalogs', 'Context Control Planes'],
		['Static policies', 'Runtime governance'],
		['Data consumers', 'Autonomous actors'],
		['Retrospective compliance', 'Continuous enforcement'],
		['Protect the data', 'Protect the context'],
	];
	const cw = 330, lx = L, rx = R - cw, rh = 40, g = 8, y0 = 116;
	d.eyebrow({ x: lx, y: y0 - 12, text: 'From · legacy' });
	d.eyebrow({ x: rx, y: y0 - 12, text: 'To · agentic', color: 'accent' });
	pairs.forEach(([a, b], i) => {
		const y = y0 + i * (rh + g), last = i === pairs.length - 1;
		d.rect({ x: lx, y, w: cw, h: rh, fill: 'surface', stroke: 'border', rx: 8 });
		d.text({ x: lx + 16, y: y + 25, text: a, size: 13, weight: 600, color: last ? 'text' : 'muted' });
		d.rect({ x: rx, y, w: cw, h: rh, fill: last ? 'accent' : 'accentSoft', stroke: 'accent', rx: 8, sw: last ? 1.5 : 1, shadow: true });
		d.text({ x: rx + 16, y: y + 25, text: b, size: 13, weight: 700, color: last ? 'onStrong' : 'text' });
		d.arrow({ pts: [[lx + cw + 14, y + rh / 2], [rx - 14, y + rh / 2]], color: last ? 'accent' : 'borderStrong', sw: last ? 2 : 1.5 });
	});
	const ly = y0 + 6 * (rh + g);
	d.label({ x: W / 2, y: ly + 14, text: 'The shift', color: 'accent', size: 11, bg: 'bg' });
	return d;
}

// ---------------------------------------------------------------------------
// 21 · The same request, governed (sequence)
// ---------------------------------------------------------------------------
function f21() {
	const d = new Diagram('21-governed-scenario-sequence', W, 750,
		'The same request, governed',
		'Every context retrieval is scoped, policy-evaluated, semantically resolved, and audit-logged.');
	const parts = ['Relationship manager', 'AI agent', 'Context Broker', 'Graphs', 'Data sources', 'Human oversight'];
	const cw = CW / 6, X = (i) => L + cw * i + cw / 2;
	const hy = 92, hh = 56, top = hy + hh, s0 = 186, step = 29;
	const msgs = [
		[0, 1, 'Summarize client risk'],
		[1, 2, 'Request context for task'],
		[2, 3, 'Policy: RM role, client relationship, task type'],
		[3, 2, 'Allowed sources, restricted fields, purpose', true],
		[2, 3, 'Regulatory: GDPR consent, SOX, MiFID'],
		[3, 2, 'Regulatory guardrails applied', true],
		['note', 'High-risk flag: regulated financial advice'],
		[2, 5, 'Escalate: high-risk context assembly needs approval', false, 'amber'],
		[5, 2, 'Compliance officer approves scoped context', true, 'amber'],
		[2, 3, 'Semantic: resolve "portfolio risk"'],
		[3, 2, 'Certified metric definitions', true],
		[2, 4, 'Retrieve governed subset: CRM, portfolio, analytics'],
		[4, 2, 'Filtered, policy-compliant data', true],
		[2, 1, 'Governed context package: scoped, tagged, auditable', false, 'accent'],
		[1, 0, 'Risk summary using only certified metrics', true],
		[1, 5, 'Recommends action; human approves before execution', false, 'amber'],
	];
	const end = s0 + msgs.length * step + 6;
	// approval bands (drawn first)
	const band = (i0, i1, l1, l2) => {
		const y = s0 + i0 * step - 20, h = (i1 - i0 + 1) * step + 2;
		d.rect({ x: L, y, w: CW, h, fill: 'amberSoft', stroke: 'none', rx: 6, opacity: 0.85 });
		d.label({ x: L + 8, y: y + 17, text: l1, size: 10.5, weight: 700, color: 'amber', anchor: 'start', bg: 'amberSoft', padX: 4 });
		if (l2) d.label({ x: L + 8, y: y + 32, text: l2, size: 10.5, weight: 600, color: 'amber', anchor: 'start', bg: 'amberSoft', padX: 4 });
	};
	band(7, 8, 'Human approval 1', 'Context assembly');
	band(15, 15, 'Human approval 2: action');
	// lifelines and heads
	parts.forEach((p, i) => {
		d.line({ pts: [[X(i), top], [X(i), end]], color: 'border', dash: '3 4', sw: 1.25 });
		const hot = i === 2;
		d.rect({ x: X(i) - cw / 2 + 5, y: hy, w: cw - 10, h: hh, fill: hot ? 'accentSoft' : 'card', stroke: hot ? 'accent' : 'border', rx: 9, sw: hot ? 1.5 : 1.25, shadow: true });
		if (p === 'Graphs') {
			d.text({ x: X(i), y: hy + 20, text: 'Graphs', size: 12.5, weight: 700, color: 'text', anchor: 'middle' });
			d.text({ x: X(i), y: hy + 35, text: 'Policy · Regulatory', size: 10, weight: 600, color: 'muted', anchor: 'middle' });
			d.text({ x: X(i), y: hy + 48, text: 'Semantic', size: 10, weight: 600, color: 'muted', anchor: 'middle' });
		} else d.text({ x: X(i), y: hy + 33 + (measure(p, 12.5, 700) > cw - 22 ? -8 : 0), text: p, size: 12.5, weight: 700, color: 'text', anchor: 'middle', maxW: cw - 22, lh: 1.25 });
	});
	let n = 0;
	msgs.forEach((m, k) => {
		const y = s0 + k * step;
		if (m[0] === 'note') {
			d.label({ x: X(2) + 10, y: y + 4, text: m[1], color: 'red', size: 11, bg: 'redSoft', anchor: 'start' });
			return;
		}
		const [a, b, text, ret, col] = m;
		n += 1;
		const color = col || (ret ? 'muted' : 'text');
		const dir = b > a ? 1 : -1;
		d.arrow({ pts: [[X(a) + dir * 3, y], [X(b) - dir * 4, y]], color: col === 'accent' ? 'accent' : col === 'amber' ? 'amber' : ret ? 'muted' : 'text', dash: ret ? '4 3' : undefined, sw: col ? 1.75 : 1.25 });
		const lx = Math.min(X(a), X(b)) + 8;
		d.badge({ cx: lx + 8, cy: y - 10, n, tone: col === 'amber' ? 'amber' : 'accent', r: 7.5 });
		d.label({ x: lx + 18, y: y - 6, text, size: 10.5, color: col === 'amber' ? 'amber' : col === 'accent' ? 'accent' : 'body', bg: 'none', anchor: 'start', padX: 2 });
	});
	// audit rail
	const ay = end + 14;
	d.arrow({ pts: [[X(2), end], [X(2), ay - 2]], color: 'accent', sw: 1.5 });
	d.rect({ x: L, y: ay, w: CW, h: 46, fill: 'surface', stroke: 'border', rx: 10 });
	d.eyebrow({ x: L + 16, y: ay + 28, text: 'Audit log' });
	d.text({ x: L + 110, y: ay + 28, text: 'Full audit trail: what was accessed, who approved, which policies applied.', size: 12.5, weight: 600, color: 'text' });
	return d;
}

// ---------------------------------------------------------------------------
// 22 · Who owns the CCP
// ---------------------------------------------------------------------------
function f22() {
	const d = new Diagram('22-operating-model-roles', W, 398,
		'Who owns the Context Control Plane',
		'No single existing role owns it. And when nobody owns it, nobody builds it.');
	const tw = 380, tx = (W - tw) / 2, ty = 94, th = 76;
	d.rect({ x: tx, y: ty, w: tw, h: th, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.text({ x: W / 2, y: ty + 33, text: 'Chief Data & AI Officer', size: 16, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: W / 2, y: ty + 55, text: 'Accountable for the CCP as an enterprise capability', size: 11.5, color: 'body', anchor: 'middle' });
	const roles = [
		['Build', 'Context Engineers', 'Build and maintain the graphs, the broker and the integration surfaces.'],
		['Curate', 'Context Stewards', 'Curate semantic definitions, validate entity resolution, certify metrics.'],
		['Translate', 'Context Policy Analysts', 'Translate regulatory requirements into machine-readable rules.'],
		['Operate', 'Context Ops / SRE', 'Operate the CCP as a production system: uptime, latency, observability.'],
	];
	const g = 14, cw = (CW - 3 * g) / 4, cy = 232, ch = 146, busY = 204;
	d.line({ pts: [[W / 2, ty + th], [W / 2, busY]], color: 'borderStrong', sw: 1.5 });
	d.line({ pts: [[L + cw / 2, busY], [R - cw / 2, busY]], color: 'borderStrong', sw: 1.5 });
	roles.forEach(([verb, name, body], i) => {
		const x = L + i * (cw + g);
		d.arrow({ pts: [[x + cw / 2, busY], [x + cw / 2, cy - 3]], color: 'borderStrong', sw: 1.5 });
		d.rect({ x, y: cy, w: cw, h: ch, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.eyebrow({ x: x + 16, y: cy + 26, text: verb, color: 'accent' });
		const nh = d.text({ x: x + 16, y: cy + 50, text: name, size: 14, weight: 800, color: 'text', maxW: cw - 28, lh: 1.25 });
		d.text({ x: x + 16, y: cy + 58 + nh, text: body, size: 11.5, color: 'body', maxW: cw - 30 });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 23 · Data mesh meets the CCP
// ---------------------------------------------------------------------------
function f23() {
	const d = new Diagram('23-data-mesh-federation', W, 534,
		'Federated ownership, unified governance',
		'The Context Control Plane does not replace data mesh. It extends it into the agentic era.');
	const doms = [['Sales', 'Customer 360'], ['Finance', 'Revenue metrics'], ['Risk', 'Credit scores']];
	const dx = L, dw = 220, dh = 112, dg = 14, dy0 = 112;
	d.eyebrow({ x: dx, y: dy0 - 12, text: 'Domain-owned data products' });
	const bx = 360, bw = 196, by = 196, bh = 104, bcy = by + bh / 2;
	doms.forEach(([dom, prod], i) => {
		const y = dy0 + i * (dh + dg);
		d.rect({ x: dx, y, w: dw, h: dh, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.eyebrow({ x: dx + 16, y: y + 24, text: `${dom} domain` });
		d.text({ x: dx + 16, y: y + 46, text: prod, size: 14, weight: 800, color: 'text' });
		d.chips({ x: dx + 16, y: y + 58, maxW: dw - 28, items: [{ text: 'Metadata Graph', tone: 'neutral' }, { text: 'Lineage Graph', tone: 'neutral' }, { text: 'Context contract', tone: 'accent' }], size: 10.5, h: 21, gap: 5, mono: false });
		const ey = y + dh / 2;
		d.flow({ pts: [[dx + dw + 3, ey], [300, ey], [300, bcy], [bx - 4, bcy]], color: 'accent', sw: 1.5, r: 8 });
	});
	d.rect({ x: bx, y: by, w: bw, h: bh, fill: 'accentSoft', stroke: 'accent', rx: 12, sw: 1.75, shadow: true });
	d.eyebrow({ x: bx + bw / 2, y: by + 28, text: 'Cross-domain policy', color: 'accent', anchor: 'middle' });
	d.text({ x: bx + bw / 2, y: by + 56, text: 'Context Broker', size: 18, weight: 800, color: 'text', anchor: 'middle' });
	d.text({ x: bx + bw / 2, y: by + 80, text: 'at assembly time', size: 11.5, color: 'body', anchor: 'middle' });
	// federated graphs below the broker
	const fy = by + bh + 40;
	d.arrow({ pts: [[bx + bw / 2, by + bh + 3], [bx + bw / 2, fy - 3]], color: 'accent', tail: true, sw: 1.5 });
	d.rect({ x: bx - 34, y: fy, w: bw + 68, h: 92, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: bx - 18, y: fy + 24, text: 'Federated, centrally reconciled' });
	d.chips({ x: bx - 18, y: fy + 34, maxW: bw + 12, items: ['Federated Policy Graph', 'Federated Semantic Graph'].map((t) => ({ text: t, tone: 'neutral' })), size: 11, h: 22, mono: false });
	// agent
	const ax = R - 150, aw = 150;
	d.flow({ pts: [[bx + bw + 3, bcy], [ax - 4, bcy]], color: 'accent', sw: 1.75 });
	d.box({ x: ax, y: bcy - 40, w: aw, h: 80, tone: 'card', title: 'AI agent', ts: 15 });
	d.text({ x: (bx + bw + ax) / 2, y: bcy - 22, text: 'Cross-domain', size: 11, weight: 600, color: 'accent', anchor: 'middle' });
	d.text({ x: (bx + bw + ax) / 2, y: bcy - 8, text: 'governed context', size: 11, weight: 600, color: 'accent', anchor: 'middle' });
	d.rect({ x: L, y: 482, w: CW, h: 36, fill: 'accentBand', stroke: 'none', rx: 8 });
	d.text({ x: W / 2, y: 505, text: 'The broker applies the union of applicable policies and assembles only the intersection of what all domains authorize.', size: 12, weight: 600, color: 'text', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 24 · CCP dashboard
// ---------------------------------------------------------------------------
function f24() {
	const d = new Diagram('24-observability-dashboard', W, 536,
		'How you know the CCP is working',
		'The most dangerous metric is the one you do not track.');
	// [metric, what it measures, alert threshold from the article's table]
	const cats = [
		['Operational health', [
			['Context assembly latency', 'p50, p95, p99', '> 500 ms standard, > 2 s cross-domain'],
			['Broker availability', 'uptime SLA', '< 99.9% monthly'],
			['Cache hit rate', '', ''],
		]],
		['Governance effectiveness', [
			['Policy evaluation rate', 'requests / sec', ''],
			['Denial rate', '% of requests denied', '< 1% or > 30%'],
			['Escalation rate', 'human escalations', '> 50%: tune policy thresholds'],
		]],
		['Risk and compliance', [
			['Inference risk score', 'closeness to protected attributes', 'Within 2 hops of one'],
			['Audit completeness', '% of decisions with full provenance', '< 100% in high-risk domains'],
			['Policy staleness', 'days since last graph update', '> 30 days after a regulation change'],
		]],
		['Context quality', [
			['Source trust score', '', ''],
			['Semantic resolution rate', 'terms resolved to certified definitions', '< 80%'],
			['Cross-domain requests', '', ''],
		]],
	];
	const g = 12, cw = (CW - 3 * g) / 4, y0 = 96, th = 108, tg = 10, ch = 42 + 3 * (th + tg) + 2;
	cats.forEach(([cat, ms], i) => {
		const x = L + i * (cw + g);
		d.rect({ x, y: y0, w: cw, h: ch, fill: 'surface', stroke: 'border', rx: 12 });
		d.text({ x: x + 14, y: y0 + 26, text: cat.toUpperCase(), size: 10, weight: 700, color: 'muted', spacing: 0.4 });
		ms.forEach(([name, hint, alert], j) => {
			const ty = y0 + 40 + j * (th + tg), hot = name === 'Audit completeness';
			d.rect({ x: x + 10, y: ty, w: cw - 20, h: th, fill: hot ? 'accentSoft' : 'card', stroke: hot ? 'accent' : 'border', rx: 9, sw: hot ? 1.75 : 1, shadow: true });
			let yy = ty + 24;
			yy += d.text({ x: x + 22, y: yy, text: name, size: 12.5, weight: 700, color: 'text', maxW: cw - 44, lh: 1.25 });
			if (hint) yy += d.text({ x: x + 22, y: yy + 1, text: hint, size: 11, color: hot ? 'accent' : 'muted', maxW: cw - 44, lh: 1.3 });
			if (alert) {
				const ay = yy + 12;
				d.circle({ cx: x + 25, cy: ay - 4, r: 3, fill: 'amber' });
				d.text({ x: x + 33, y: ay, text: alert, size: 10.5, weight: 600, color: 'amber', maxW: cw - 54 });
			}
		});
	});
	d.text({ x: L, y: y0 + ch + 22, text: 'Amber: the alert threshold for that metric, from the table below.', size: 11.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 25 · Closing chain
// ---------------------------------------------------------------------------
function f25() {
	const d = new Diagram('25-closing-transformation-chain', W, 150, '', '');
	const words = ['Data', 'Knowledge', 'Context', 'Intelligence', 'Action'];
	const g = 28, ws = [104, 136, 184, 146, 104], total = ws.reduce((a, b) => a + b, 0) + 4 * g;
	let x = (W - total) / 2;
	const cy = 64;
	words.forEach((w, i) => {
		const hot = w === 'Context', h = hot ? 58 : 44, bw = ws[i];
		d.rect({ x, y: cy - h / 2, w: bw, h, fill: hot ? 'accent' : 'surface', stroke: hot ? 'accent' : 'border', rx: h / 2, sw: 1.25, shadow: hot });
		d.text({ x: x + bw / 2, y: cy + (hot ? 6.5 : 5), text: w.toUpperCase(), size: hot ? 17 : 13, weight: 800, color: hot ? 'onStrong' : 'muted', anchor: 'middle', spacing: 1 });
		if (hot) d.text({ x: x + bw / 2, y: cy + h / 2 + 26, text: 'The Context Control Plane', size: 12.5, weight: 700, color: 'accent', anchor: 'middle' });
		if (i < 4) d.flow({ pts: [[x + bw + 4, cy], [x + bw + g - 4, cy]], color: hot || words[i + 1] === 'Context' ? 'accent' : 'borderStrong', sw: 1.75, slow: true });
		x += bw + g;
	});
	return d;
}

const ALL = { '01': f01, '02': f02, '03': f03, '04': f04, '05': f05, '06': f06, '07': f07, '08': f08, '09': f09, '10': f10, '11': f11, '12': f12, '13': f13, '14': f14, '15': f15, '16': f16, '17': f17, '18': f18, '19': f19, '20': f20, '21': f21, '22': f22, '23': f23, '24': f24, '25': f25 };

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
