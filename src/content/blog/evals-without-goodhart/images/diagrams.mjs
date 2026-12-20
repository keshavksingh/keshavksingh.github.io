// Diagram generator for "Evals Without Goodhart".
//
// Run from the repo root:
//   node src/content/blog/evals-without-goodhart/images/diagrams.mjs
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/evals-without-goodhart/ so the post can switch between
// them with the site's .themed-svg / .svg-light / .svg-dark classes.
// Shares its look with every other post through ../../diagram-kit.mjs.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, Diagram, W, L, R, CW } from '../../diagram-kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'evals-without-goodhart';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

// ---------------------------------------------------------------------------
// Three systems, three ways to fail
// ---------------------------------------------------------------------------
function dRiskShapes() {
	const d = new Diagram('three-risk-shapes', W, 544,
		'Three systems, three ways to fail',
		'One measurement architecture. Each system\'s misleading number comes from a different plane.');
	const gap = 16, colW = (CW - 2 * gap) / 3;
	const cols = [
		{ tone: 'accent', name: 'Nova', kind: 'Conversational support agent',
			input: 'A customer asks about a warranty or compares two products',
			system: 'ReAct loop answers, then a critic scores and refines',
			fail: 'A fluent, confident, wrong answer',
			shape: 'Ungrounded facts, delivered instantly, to someone who cannot check them.',
			radius: 'One conversation. Nobody notices unless someone complains.',
			misled: ['critic pass rate', 'judgment plane', 'purple'] },
		{ tone: 'amber', name: 'Aegis', kind: 'Durable agent that acts',
			input: 'An email arrives in my inbox',
			system: 'Classify, propose, reflect, wait for my approval, then execute',
			fail: 'A wrong action, executed',
			shape: 'A reply in the wrong tone, or an event created from a "no rush" email, days after the trigger.',
			radius: 'The real world. There is no revert button.',
			misled: ['my edit rate', 'outcome plane', 'green'] },
		{ tone: 'red', name: 'AISQL', kind: 'Natural language to SQL',
			input: 'An analyst asks for top customers by revenue last quarter',
			system: 'Rank tables, generate SQL, the analyst approves and runs it',
			fail: 'The right shape, the wrong question',
			shape: 'The query parses, runs and returns 47 rows, and answers a subtly different question.',
			radius: 'Every decision made downstream of a number nobody questioned.',
			misled: ['the query ran', 'instrument plane', 'accent'] },
	];
	cols.forEach((c, i) => {
		const x = L + i * (colW + gap), cx = x + colW / 2;
		d.box({ x, y: 88, w: colW, h: 54, tone: c.tone, title: c.name, body: c.kind, badge: i + 1, align: 'left', ts: 15, bs: 11.5, pad: 12 });
		d.box({ x: x + 14, y: 160, w: colW - 28, h: 50, tone: 'neutral', body: c.input, bs: 11.5, pad: 10, shadow: false });
		d.arrow({ pts: [[cx, 212], [cx, 226]], color: 'muted' });
		d.box({ x: x + 14, y: 228, w: colW - 28, h: 50, tone: 'card', body: c.system, bs: 11.5, pad: 10 });
		d.arrow({ pts: [[cx, 280], [cx, 294]], color: c.tone === 'accent' ? 'accent' : c.tone });
		d.box({ x: x + 14, y: 296, w: colW - 28, h: 44, tone: c.tone, title: c.fail, ts: 13, pad: 8 });
		d.eyebrow({ x, y: 368, text: 'Failure shape' });
		d.text({ x, y: 386, text: c.shape, size: 12, maxW: colW, color: 'body' });
		d.eyebrow({ x, y: 432, text: 'Blast radius' });
		d.text({ x, y: 450, text: c.radius, size: 12, weight: 600, maxW: colW, color: 'text' });
		d.eyebrow({ x, y: 498, text: 'The number that misleads' });
		d.chips({ x, y: 506, maxW: colW, items: [{ text: c.misled[0], tone: 'neutral' }, { text: c.misled[1], tone: c.misled[2] }], size: 10.5, h: 20, mono: false });
	});
	return d;
}

// ---------------------------------------------------------------------------
// Three planes of evidence
// ---------------------------------------------------------------------------
function dPlanes() {
	const d = new Diagram('three-planes', W, 616,
		'Three planes: the kind of evidence a number is decides what it may decide',
		'Each plane fails in a different way. Trust comes from combining planes whose weaknesses do not overlap.');
	const gap = 16, colW = (CW - 2 * gap) / 3;
	const planes = [
		{ tone: 'accent', name: 'Instrument plane', src: 'Deterministic records of what ran',
			q: 'What did the system actually do?',
			ex: ['tokens', 'latency', 'tool-call errors', 'ReAct iterations', 'SQL analyze result', 'response length'],
			props: [['Cost', 'close to free'], ['Arrives', 'immediately'], ['Gaming', 'Hard to game alone, but not immune', 'green']] },
		{ tone: 'purple', name: 'Judgment plane', src: 'Graded against criteria, by AI or people',
			q: 'How good was it, against the criteria?',
			ex: ['reflection score', 'rubric assertions', 'model confidence', 'reflect node verdict', 'human-graded sample'],
			props: [['Cost', 'low; higher for people'], ['Arrives', 'seconds; days for people'], ['Gaming', 'Easy if it shares the generator\'s blind spots', 'red']] },
		{ tone: 'green', name: 'Outcome plane', src: 'A consequence in real use',
			q: 'Did it work for someone outside the system?',
			ex: ['approve / edit / reject', 'thumbs down', 're-query in 10 min', 'event still on the calendar'],
			props: [['Cost', 'expensive and sparse'], ['Arrives', 'hours to weeks'], ['Gaming', 'Resists direct gaming; still not ground truth', 'amber']] },
	];
	const cxs = [];
	planes.forEach((p, i) => {
		const x = L + i * (colW + gap), cx = x + colW / 2;
		cxs.push(cx);
		d.box({ x, y: 88, w: colW, h: 58, tone: p.tone, title: p.name, body: p.src, badge: i + 1, align: 'left', ts: 15, bs: 11.5, pad: 12 });
		d.box({ x, y: 156, w: colW, h: 50, tone: 'card', title: p.q, ts: 13.5, pad: 12 });
		d.eyebrow({ x: x + 2, y: 232, text: 'Examples from my systems' });
		d.chips({ x, y: 240, maxW: colW, items: p.ex.map((t) => ({ text: t, tone: p.tone })), size: 10.5, h: 20, mono: false });
		d.rect({ x, y: 330, w: colW, h: 116, fill: 'surface', stroke: 'border', rx: 10 });
		p.props.forEach(([k, v, c], j) => {
			const yy = 356 + j * 30;
			d.eyebrow({ x: x + 14, y: yy, text: k });
			d.text({ x: x + 78, y: yy, text: v, size: 12, weight: c ? 700 : 400, color: c || 'body', maxW: colW - 90 });
		});
	});
	// The judgment plane is checked from both sides.
	const ay = 474;
	d.arrow({ pts: [[cxs[0], 450], [cxs[0], ay], [cxs[1] - 14, ay]], color: 'accent', sw: 1.75 });
	d.arrow({ pts: [[cxs[2], 450], [cxs[2], ay], [cxs[1] + 14, ay]], color: 'green', sw: 1.75 });
	d.circle({ cx: cxs[1], cy: ay, r: 9, fill: 'purple' });
	d.text({ x: (cxs[0] + cxs[1]) / 2, y: ay + 24, text: 'Falsifies it: did length, tokens and iterations rise with the score?', size: 11.5, weight: 600, color: 'accent', anchor: 'middle', maxW: colW });
	d.text({ x: (cxs[1] + cxs[2]) / 2, y: ay + 24, text: 'Corroborates it: a judgment decides nothing until people are shown to agree with it.', size: 11.5, weight: 600, color: 'green', anchor: 'middle', maxW: colW });
	// Rule beneath them all
	d.rect({ x: L, y: 540, w: CW, h: 54, fill: 'accent', stroke: 'accent', rx: 10, sw: 1 });
	d.text({ x: W / 2, y: 562, text: 'Instrument falsifies, people and outcomes corroborate, judgment explains.', size: 12.5, weight: 700, color: 'onStrong', anchor: 'middle' });
	d.text({ x: W / 2, y: 582, text: 'Add independent evidence in proportion to the cost of being wrong.', size: 12, color: 'onStrong', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// Constitutional AI, as the paper describes it (Bai et al., 2022)
// ---------------------------------------------------------------------------
function dCai() {
	const d = new Diagram('constitutional-ai-method', W, 686,
		'Constitutional AI: one written constitution, two training phases',
		'Bai et al., 2022. A training method, not an evaluation method: what transfers is how it governs AI judgment.');
	// The constitution
	d.box({ x: L, y: 84, w: CW, h: 52, tone: 'purple', title: 'The constitution: 16 principles, each a critique instruction paired with a revision instruction',
		body: 'One principle is sampled at random, independently, for every critique step and every comparison label. The same one can recur.', ts: 13.5, bs: 11.5, pad: 8 });
	const fx = L, fw = CW, ix = L + 14, iw = CW - 28, gap = 22, bw = (iw - 4 * gap) / 5;
	const bx = (i) => ix + i * (bw + gap);
	const o1 = { h: 66, ts: 12.5, bs: 11, pad: 8 }, o2 = { h: 90, ts: 12.5, bs: 11, pad: 8 };
	// Phase 1: supervised
	d.rect({ x: fx, y: 160, w: fw, h: 140, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: ix, y: 182, text: 'Phase 1 · Supervised learning' });
	const p1 = [
		['Red-team prompts', 'human-written, to elicit harmful behavior', 'neutral'],
		['Initial response', 'from a helpful RLHF model', 'card'],
		['Critique', '"Identify specific ways" the response is harmful', 'accent'],
		['Revision', 'rewrite the response in light of the critique', 'accent'],
		['Fine-tune', 'a model on the revised responses', 'green'],
	];
	const y1 = 196;
	p1.forEach(([t, b, tone], i) => d.box({ x: bx(i), y: y1, w: bw, title: t, body: b, tone, ...o1 }));
	for (let i = 0; i < 4; i++) d.arrow({ pts: [[bx(i) + bw + 1, y1 + 33], [bx(i + 1) - 1, y1 + 33]], color: 'muted' });
	// principle sampled into critique and revision
	[2, 3].forEach((i) => d.arrow({ pts: [[bx(i) + bw / 2, 138], [bx(i) + bw / 2, y1 - 2]], color: 'purple', dash: '4 3' }));
	// four rounds loop
	const c2 = bx(2) + bw / 2, c3 = bx(3) + bw / 2, ly = 282;
	d.arrow({ pts: [[c3, y1 + 68], [c3, ly], [c2, ly], [c2, y1 + 68]], color: 'accent', r: 5 });
	d.label({ x: (c2 + c3) / 2, y: ly, text: '4 rounds per prompt', color: 'accent', size: 10.5, bg: 'surface' });
	// Phase 2: reinforcement learning, flowing right to left
	d.rect({ x: fx, y: 324, w: fw, h: 138, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: ix, y: 346, text: 'Phase 2 · Reinforcement learning from AI feedback' });
	const y2 = 358;
	const p2 = [
		['RL', 'train the policy against the preference model', 'green'],
		['Preference model', 'AI labels for harmlessness, human labels for helpfulness', 'card'],
		['Soft labels', 'normalized probabilities, not 0 or 1; clamped to 40 to 60% when it reasons first', 'accent'],
		['Feedback model', 'which of the two better satisfies the principle?', 'accent'],
		['Two responses', 'sampled from the fine-tuned model', 'card'],
	];
	p2.forEach(([t, b, tone], i) => d.box({ x: bx(i), y: y2, w: bw, title: t, body: b, tone, ...o2 }));
	for (let i = 4; i > 0; i--) d.arrow({ pts: [[bx(i) - 1, y2 + 45], [bx(i - 1) + bw + 1, y2 + 45]], color: 'muted' });
	const c4 = bx(4) + bw / 2;
	d.arrow({ pts: [[c4, y1 + 68], [c4, y2 - 2]], color: 'green' });
	d.label({ x: c4, y: 312, text: 'SL-CAI model', color: 'green', size: 10.5 });
	// What the paper found
	d.eyebrow({ x: L, y: 492, text: 'What the paper found, stated precisely' });
	const fgap = 16, fwid = (CW - 2 * fgap) / 3;
	const finds = [
		['Critique before revising', 'Helped small models; no noticeable difference for large ones. Kept for transparency. (§3.5)'],
		['More principles', 'No gain in harmlessness scores; expected to diversify revisions, which aids RL exploration. (§3.4)'],
		['A principle per label', 'Notably more robust preference model than one principle for every label; a qualitative finding. (§4.1)'],
	];
	finds.forEach(([t, b], i) => d.box({ x: L + i * (fwid + fgap), y: 504, w: fwid, h: 82, tone: 'neutral', title: t, body: b, align: 'left', valign: 'top', ts: 12.5, bs: 11, pad: 12, shadow: false }));
	// What transfers
	d.rect({ x: L, y: 610, w: CW, h: 56, fill: 'accent', stroke: 'accent', rx: 10, sw: 1 });
	d.text({ x: W / 2, y: 633, text: 'What transfers to evaluation: a written, versioned artifact governs the judge,', size: 12.5, weight: 700, color: 'onStrong', anchor: 'middle' });
	d.text({ x: W / 2, y: 652, text: 'one principle at a time, and its critique is kept as the record of why.', size: 12.5, weight: 700, color: 'onStrong', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// The autonomy ladder: evidence buys autonomy, one class of action at a time
// ---------------------------------------------------------------------------
function dAutonomy() {
	const d = new Diagram('autonomy-ladder', W, 520,
		'Autonomy is granted per class of action, and it is earned by evidence',
		'Each rung asks for stronger evidence from planes the system does not control. The same evidence can move a class back down.');
	const bw = 186, step = 206, h = 156;
	const ys = [244, 196, 148, 100];
	const rungs = [
		['Suggest', 'The AI drafts. A person decides and acts.', 'Instrument checks and spot reviews', 'neutral', null],
		['Human approval', 'The AI proposes. A person approves every action.', 'Calibrated judgment and a measured human approval', 'accent', 'Aegis and AISQL today'],
		['Act within bounds', 'The AI acts. No one reviews each action.', 'Outcome evidence for that class, behind vetoes', 'purple', 'Nova\'s answers today'],
		['Act and report', 'The AI acts. People review exceptions and trends.', 'Sustained outcome evidence and a tested demotion path', 'green', null],
	];
	rungs.forEach(([t, b, ev, tone, today], i) => {
		const x = L + i * step;
		d.box({ x, y: ys[i], w: bw, h, tone, title: t, body: b, badge: i + 1, align: 'left', valign: 'top', ts: 13, bs: 11.5, pad: 12 });
		d.eyebrow({ x: x + 12, y: ys[i] + 96, text: 'Evidence required' });
		d.text({ x: x + 12, y: ys[i] + 114, text: ev, size: 11, weight: 600, color: 'text', maxW: bw - 24 });
		if (today) d.chips({ x, y: ys[i] + h + 10, maxW: bw, items: [{ text: today, tone }], size: 10.5, h: 20, mono: false });
	});
	// promote and demote
	d.arrow({ pts: [[L + 8, 452], [R - 8, 452]], color: 'green', sw: 1.75 });
	d.label({ x: W / 2, y: 452, text: 'Promote a class of action on evidence the system cannot produce for itself', color: 'green', size: 11.5 });
	d.arrow({ pts: [[R - 8, 488], [L + 8, 488]], color: 'red', sw: 1.75 });
	d.label({ x: W / 2, y: 488, text: 'Demote it when calibration drifts, a canary is missed or a counter-metric leaves its band', color: 'red', size: 11.5 });
	return d;
}

// ---------------------------------------------------------------------------
// Critique and revision as separate roles
// ---------------------------------------------------------------------------
function dCritiqueLoop() {
	const d = new Diagram('constitutional-engineering-loop', W, 522,
		'Critique and revision are separate roles',
		'The critic answers to a versioned rubric, cites its evidence and never writes the fix.');
	// inputs
	d.box({ x: L, y: 96, w: 172, h: 84, tone: 'code', title: 'Versioned rubric', body: 'a file in the repo, with an owner, a version and a review date', ts: 13.5, bs: 11, pad: 10 });
	d.box({ x: L, y: 198, w: 172, h: 56, tone: 'card', title: 'Agent response', body: 'the draft answer or action', ts: 13.5, bs: 11, pad: 10 });
	// critique
	d.box({ x: 236, y: 120, w: 172, h: 106, tone: 'accent', title: 'Critique', body: 'A separate call. One principle at a time. Must cite evidence, may answer "unknown".', badge: 1, ts: 14, bs: 11.5, pad: 12 });
	d.arrow({ pts: [[L + 172, 138], [222, 138], [222, 150], [234, 150]], color: 'muted' });
	d.arrow({ pts: [[L + 172, 226], [222, 226], [222, 196], [234, 196]], color: 'muted' });
	// grounded critique
	d.box({ x: 442, y: 120, w: 184, h: 106, tone: 'card', title: 'Grounded critique', body: '"Over-interprets the email: the sender said no rush. The reply is too aggressive."', ts: 13.5, bs: 11, pad: 12 });
	d.arrow({ pts: [[408, 173], [440, 173]], color: 'accent' });
	// decision
	d.diamond({ cx: 688, cy: 173, w: 84, h: 66, text: 'Pass?', tone: 'card', size: 13 });
	d.arrow({ pts: [[626, 173], [644, 173]], color: 'muted' });
	d.box({ x: 764, y: 150, w: R - 764, h: 46, tone: 'green', title: 'Deliver', ts: 13.5, pad: 6 });
	d.arrow({ pts: [[730, 173], [762, 173]], color: 'green' });
	d.label({ x: 746, y: 160, text: 'yes', color: 'green', size: 10.5 });
	// revision
	d.box({ x: 442, y: 262, w: 184, h: 74, tone: 'purple', title: 'Revision', body: 'A separate call that takes the critique as its input', badge: 2, ts: 14, bs: 11.5, pad: 12 });
	d.arrow({ pts: [[688, 206], [688, 299], [628, 299]], color: 'purple' });
	d.label({ x: 688, y: 252, text: 'no', color: 'purple', size: 10.5 });
	d.arrow({ pts: [[442, 299], [322, 299], [322, 231]], color: 'purple', dash: '5 4', sw: 1.75 });
	d.label({ x: 382, y: 294, text: 'bounded rounds', color: 'purple', size: 10.5 });
	d.text({ x: 442, y: 358, text: 'Still failing after the last round? Drop it rather than ship a marginal answer.', size: 11.5, weight: 600, color: 'red', maxW: 300 });
	// two clock speeds
	d.eyebrow({ x: L, y: 404, text: 'One discipline, two clock speeds' });
	const bw = (CW - 16) / 2;
	d.box({ x: L, y: 414, w: bw, h: 84, tone: 'accent', title: 'In-band, at request time', body: 'Same model family, fast and cheap. Catches obvious failures before the user sees them.', align: 'left', ts: 13.5, bs: 11.5, pad: 14 });
	d.box({ x: L + bw + 16, y: 414, w: bw, h: 84, tone: 'purple', title: 'Out-of-band, in the offline suite', body: 'A different judge, calibrated against human labels. Measures whether the in-band critic can still be trusted.', align: 'left', ts: 13.5, bs: 11.5, pad: 14 });
	return d;
}

// ---------------------------------------------------------------------------
// AISQL: five checks, each aimed at a different failure
// ---------------------------------------------------------------------------
function dAisqlLayers() {
	const d = new Diagram('aisql-eval-layers', W, 600,
		'AISQL: five checks, each aimed at a different failure',
		'Production runs only the checks the generator cannot game. Judgment-based grading stays offline, where it can be calibrated.');
	d.eyebrow({ x: L, y: 96, text: 'At request time, under the analyst\'s own key', color: 'accent' });
	const n = 6, gap = 18, bw = (CW - (n - 1) * gap) / n, y = 106, h = 84;
	const xs = Array.from({ length: n }, (_, i) => L + i * (bw + gap));
	const steps = [
		['Question', 'top customers by revenue, last quarter', 'neutral'],
		['Retrieve', 'rank tables, keep the top 30', 'card'],
		['Generate', 'SQL, explanation, confidence', 'card'],
		['L0 · Analyze', 'resolve every table and column, run nothing', 'accent'],
		['L4 · Plan gates', 'read-only, no cartesian join, within budget', 'accent'],
		['Run offered', 'only now does the analyst see the button', 'green'],
	];
	steps.forEach(([t, b, tone], i) => {
		d.box({ x: xs[i], y, w: bw, h, tone, title: t, body: b, ts: 12.5, bs: 10.5, pad: 8 });
		if (i < n - 1) d.arrow({ pts: [[xs[i] + bw + 2, y + h / 2], [xs[i + 1] - 2, y + h / 2]], color: i >= 2 ? 'accent' : 'muted' });
	});
	// L3 under Retrieve
	d.arrow({ pts: [[xs[1] + bw / 2, y + h + 2], [xs[1] + bw / 2, 218]], color: 'accent', dash: '4 3' });
	d.box({ x: xs[1] - 40, y: 220, w: bw + 80, h: 70, tone: 'accent', title: 'L3 · recall@30', body: 'Were the needed tables in the top 30? Reported beside accuracy.', ts: 12.5, bs: 10.5, pad: 8 });
	// blocks
	[[3, 'Blocked: a table or column that does not exist'], [4, 'Blocked or confirmed: writes, cartesian joins, over budget']].forEach(([i, txt]) => {
		d.arrow({ pts: [[xs[i] + bw / 2, y + h + 2], [xs[i] + bw / 2, 218]], color: 'red' });
		d.box({ x: xs[i], y: 220, w: bw, h: 70, tone: 'red', body: txt, bs: 10.5, pad: 8 });
	});
	// offline lane
	d.rect({ x: L, y: 314, w: CW, h: 172, fill: 'surface', stroke: 'borderStrong', rx: 12, dash: '5 4' });
	d.eyebrow({ x: L + 14, y: 336, text: 'Offline suite · synthetic tenant · platform eval key', color: 'purple' });
	const ow = (CW - 28 - 2 * 14) / 3;
	const off = [
		['L1 · Same result', 'Run the generated and the reference query and compare the rows. Never compare SQL text.', [['instrument', 'accent'], ['catches F2', 'red']]],
		['L2 · Explanation matches SQL', 'A critic reads both: same aggregation, same filters, same time window?', [['judgment', 'purple'], ['catches F2', 'red']]],
		['Calibrated confidence', 'Is a reported 0.9 right 90% of the time? Re-map the badge to the measured curve.', [['judgment → outcome', 'purple'], ['guards trust', 'amber']]],
	];
	off.forEach(([t, b, chips], i) => {
		const x = L + 14 + i * (ow + 14);
		d.box({ x, y: 346, w: ow, h: 124, tone: 'card', title: t, body: b, align: 'left', valign: 'top', ts: 13, bs: 11.5, pad: 12 });
		d.chips({ x: x + 12, y: 438, maxW: ow - 24, items: chips.map(([text, tone]) => ({ text, tone })), size: 10.5, h: 20, mono: false });
	});
	// failure classes
	d.eyebrow({ x: L, y: 512, text: 'Three failure classes' });
	d.chips({ x: L, y: 520, maxW: CW, size: 11, h: 22, mono: false, items: [
		{ text: 'F1 · invalid: caught free by L0', tone: 'accent' },
		{ text: 'F2 · runs, wrong meaning: L1, L2, L3', tone: 'red' },
		{ text: 'F3 · right answer, unsafe plan: L4', tone: 'amber' },
	] });
	d.text({ x: W / 2, y: 580, text: 'Correct shape is not correct answer: L0 proves the query runs; only L1 proves it answers the question.', size: 12, weight: 700, color: 'text', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// The promotion ladder
// ---------------------------------------------------------------------------
function dLadder() {
	const d = new Diagram('task-promotion-ladder', W, 476,
		'The promotion ladder: how a failure becomes a permanent test',
		'Tasks climb when they pass reliably, and retire when they stop teaching anything.');
	const bw = 150, step = 162, h = 104;
	const ys = [268, 230, 192, 154, 116];
	const xs = ys.map((_, i) => L + i * step);
	const boxes = [
		['Failure surfaces', 'production failure, support ticket, reflexion insight or user edit', 'neutral'],
		['Human triage', 'Read the trace. Was it the agent or the grader?', 'amber'],
		['Task + reference', 'unambiguous, with a solution that proves it is solvable', 'card'],
		['Capability suite', 'lands expected to fail: the hill to climb', 'accent'],
		['Regression suite', 'once it passes reliably: the floor that must hold', 'green'],
	];
	boxes.forEach(([t, b, tone], i) => {
		d.box({ x: xs[i], y: ys[i], w: bw, h, tone, title: t, body: b, badge: i + 1, align: 'left', valign: 'top', ts: 12, bs: 11, pad: 8 });
	});
	for (let i = 0; i < 4; i++) {
		const y1 = ys[i] + h / 2, y2 = ys[i + 1] + h / 2, xm = xs[i] + bw + 9;
		d.arrow({ pts: [[xs[i] + bw + 1, y1], [xm, y1], [xm, y2], [xs[i + 1] - 1, y2]], color: i === 3 ? 'green' : 'accent', r: 5 });
	}
	// loop: saturated suite -> write harder tasks
	const capX = xs[3] + bw / 2, regX = xs[4] + bw / 2;
	d.arrow({ pts: [[regX, ys[4] - 2], [regX, 96], [capX, 96], [capX, ys[3] - 2]], color: 'accent', dash: '5 4' });
	d.label({ x: (capX + regX) / 2, y: 92, text: 'At 100%? Write harder tasks', color: 'accent', size: 11 });
	// retire
	d.arrow({ pts: [[regX, ys[4] + h + 2], [regX, 258]], color: 'muted' });
	d.label({ x: regX, y: 244, text: 'stops teaching', size: 10.5 });
	d.box({ x: xs[4], y: 260, w: bw, h: 74, tone: 'neutral', title: 'Retired', body: 'saturated, obsolete, or the spec was ambiguous', dash: '4 3', ts: 12.5, bs: 11, pad: 10 });
	// note under the human step
	d.text({ x: xs[1], y: 356, text: '0% across many trials? Suspect the task before the agent.', size: 11.5, weight: 600, color: 'amber', maxW: bw + 10 });
	d.line({ pts: [[L, 414], [R, 414]], color: 'border' });
	d.text({ x: W / 2, y: 448, text: 'Every failure the system learns to avoid becomes a test that it still avoids it.', size: 13.5, weight: 700, color: 'accent', anchor: 'middle' });
	return d;
}

const diagrams = [dRiskShapes, dPlanes, dCai, dCritiqueLoop, dAisqlLayers, dLadder, dAutonomy];

mkdirSync(PUBLIC_DIR, { recursive: true });
for (const make of diagrams) {
	const d = make();
	for (const [mode, theme] of Object.entries(THEMES)) {
		const file = `${d.name}${mode === 'dark' ? '-dark' : ''}.svg`;
		writeFileSync(join(HERE, file), d.render(theme));
		copyFileSync(join(HERE, file), join(PUBLIC_DIR, file));
	}
	console.log(`✓ ${d.name}`);
}
console.log(`\n${diagrams.length * 2} SVGs written to ${HERE}\nand mirrored to ${PUBLIC_DIR}`);
