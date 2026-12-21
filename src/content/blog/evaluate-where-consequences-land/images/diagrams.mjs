// Diagram generator for "Evaluate Where Consequences Land".
//
// Run from the repo root:
//   node src/content/blog/evaluate-where-consequences-land/images/diagrams.mjs [NN ...]
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/evaluate-where-consequences-land/ for the .themed-svg markup.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, Diagram, W, L, R, CW } from '../../diagram-kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'evaluate-where-consequences-land';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

const TONES = { card: ['card', 'border'], accent: ['accentSoft', 'accent'], purple: ['purpleSoft', 'purple'], green: ['greenSoft', 'green'], amber: ['amberSoft', 'amber'], red: ['redSoft', 'red'], neutral: ['surface', 'border'] };
const RUNG = ['accent', 'purple', 'amber', 'red'];

function node(d, { x, y, w, h, title, detail, tone = 'card', mono = false, ts = 12.5, ds = 10.5, align = 'middle', dash, dmono = false }) {
	const [fill, stroke] = TONES[tone];
	d.rect({ x, y, w, h, fill, stroke, rx: 9, sw: tone === 'card' || tone === 'neutral' ? 1.25 : 1.5, shadow: !dash, dash });
	const tx = align === 'middle' ? x + w / 2 : x + 12;
	if (detail) {
		const th = d.text({ x: tx, y: y + h / 2 - 3, text: title, size: ts, weight: 700, color: 'text', anchor: align, mono, maxW: w - 18, lh: 1.2 });
		d.text({ x: tx, y: y + h / 2 - 3 + th + 1, text: detail, size: ds, color: 'muted', anchor: align, maxW: w - 18, lh: 1.3, mono: dmono });
	} else {
		d.text({ x: tx, y: y + h / 2 + ts * 0.36, text: title, size: ts, weight: 700, color: 'text', anchor: align, mono });
	}
	return { x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h };
}
// Motion layer. Everything here is decorative and stops under prefers-reduced-motion.
// Base states are the finished picture, so a renderer without CSS or SMIL shows a clean static figure.
const MOTION = `
.pulse { animation: kpulse 2.6s ease-in-out infinite; }
@keyframes kpulse { 0%, 100% { opacity: 0.1; } 50% { opacity: 0.6; } }
.alt { animation: kalt 4s ease-in-out infinite; }
@keyframes kalt { 0%, 40% { opacity: 0.6; } 50%, 90% { opacity: 0.06; } 100% { opacity: 0.6; } }
.ants { stroke-dasharray: 4 3; animation: kants 1.4s linear infinite; }
@keyframes kants { to { stroke-dashoffset: -14; } }
.grow { transform-box: fill-box; transform-origin: left center; animation: kgrow 1.3s cubic-bezier(.2,.7,.2,1); }
@keyframes kgrow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@media (prefers-reduced-motion: reduce) { .pulse, .alt, .ants, .grow { animation: none; } .tok { display: none; } }`;
const moving = (d) => { d.css = () => MOTION; };
// A soft glowing outline around a box, pulsing (or alternating with a partner when alt is set).
function halo(d, { x, y, w, h, color, rx = 12, delay = 0, alt = false, pad = 4 }) {
	d.push((t) => `<rect x="${x - pad}" y="${y - pad}" width="${w + 2 * pad}" height="${h + 2 * pad}" rx="${rx + pad}" fill="none" stroke="${t[color]}" stroke-width="3" opacity="0.2" class="${alt ? 'alt' : 'pulse'}" style="animation-delay:${delay}s"/>`);
}
// A token travelling along a polyline. Invisible unless SMIL runs; hidden under reduced motion.
function token(d, pts, color, { dur = 3, begin = 0, r = 4.5 } = {}) {
	const path = 'M' + pts.map(([x, y]) => `${x},${y}`).join(' L');
	d.push((t) => `<circle class="tok" r="${r}" fill="${t[color]}" stroke="${t.bg}" stroke-width="1.5" opacity="0"><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${path}"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.88;1" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`);
}
// Marching-ants outline.
function ants(d, { x, y, w, h, color, rx = 8 }) {
	d.push((t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="none" stroke="${t[color]}" stroke-width="1.25" class="ants"/>`);
}

// ---------------------------------------------------------------------------
// 01 · The ladder of consequence
// ---------------------------------------------------------------------------
function f01() {
	const d = new Diagram('01-ladder', W, 720,
		'Agents climb a ladder of consequence, and evals must climb with them',
		'Each rung changes the unit of evaluation, adds failure classes and evals, and inherits everything below.');
	const rungs = [
		['Answer', 'RAG, Q&A', 'one response', 'Unfaithful answer, wrong documents', 'Grounding, retrieval recall', null, 'Fails here', 'A fluent answer its sources do not support.'],
		['Conversation', 'chat agent', 'a session', 'Lost context, poisoned memory', 'Session success, memory integrity', 'rung 1', 'Each turn passes, the unit fails', 'Five good answers; turn one\'s constraint forgotten.'],
		['Action', 'tool-using agent', 'trajectory and effect', 'Wrong or unauthorized action', 'State diff, authorization', 'rungs 1–2', 'The text passes, the effect fails', 'Describes the right action, executes a different one.'],
		['Journey', 'durable agent', 'world state over time', 'Lost or duplicate effects, stale state', 'Journey oracle, fault injection', 'rungs 1–3', 'Steps pass, the journey fails', 'Four approved proposals; two events left, one stale.'],
	];
	const g = 14, cw = (CW - 3 * g) / 4, bot = 560;
	rungs.forEach(([name, ex, unit, fails, evals, inh, qh, q], i) => {
		const tone = RUNG[i], x = L + i * (cw + g), y = 278 - i * 56, h = bot - y;
		d.rect({ x, y, w: cw, h, fill: `${tone}Soft`, stroke: tone, rx: 12, sw: 1.5, shadow: true });
		d.badge({ cx: x + 24, cy: y + 26, n: i + 1, tone });
		d.text({ x: x + 42, y: y + 31, text: name, size: 15, weight: 800, color: 'text' });
		d.text({ x: x + 14, y: y + 54, text: ex, size: 11, color: 'muted' });
		d.label({ x: x + 14, y: y + 78, text: `unit: ${unit}`, size: 10, color: tone, anchor: 'start', bg: 'card', padX: 6 });
		let yy = y + 106;
		d.eyebrow({ x: x + 14, y: yy, text: 'New failures', color: tone });
		yy += 16 + d.text({ x: x + 14, y: yy + 16, text: fails, size: 11, color: 'body', maxW: cw - 28, lh: 1.3 });
		d.eyebrow({ x: x + 14, y: yy + 12, text: 'New evals', color: tone });
		yy += 28 + d.text({ x: x + 14, y: yy + 28, text: evals, size: 11, weight: 600, color: 'text', maxW: cw - 28, lh: 1.3 });
		// the failure that hides from the rung below
		const qy = 466, qhgt = 64;
		d.rect({ x: x + 10, y: qy, w: cw - 20, h: qhgt, fill: 'card', stroke: 'none', rx: 8 });
		ants(d, { x: x + 10, y: qy, w: cw - 20, h: qhgt, color: tone });
		d.text({ x: x + 20, y: qy + 17, text: qh, size: 9.5, weight: 800, color: tone, maxW: cw - 40 });
		d.text({ x: x + 20, y: qy + 34, text: q, size: 10.5, color: 'text', maxW: cw - 40, lh: 1.3 });
		if (inh) d.text({ x: x + 14, y: bot - 14, text: `+ inherits ${inh}`, size: 10.5, weight: 700, color: tone });
	});
	const span = (y, from, to, name, tone) => {
		const x0 = L + from * (cw + g), x1 = L + (to + 1) * (cw + g) - g;
		d.rect({ x: x0, y, w: x1 - x0, h: 24, fill: `${tone}Soft`, stroke: tone, rx: 12, sw: 1.25 });
		d.text({ x: x0 + 12, y: y + 16.5, text: name, size: 11, weight: 700, color: tone });
	};
	// the climb: a staircase over the rung tops, with a token climbing it
	const stair = [];
	[0, 1, 2, 3].forEach((i) => {
		const x0 = L + i * (cw + g), yt = 278 - i * 56 - 14;
		if (i === 0) stair.push([x0 + 8, yt]);
		else stair.push([x0 - g / 2, 278 - (i - 1) * 56 - 14], [x0 - g / 2, yt]);
		stair.push([x0 + cw - 8 + (i === 3 ? 0 : 0), yt]);
	});
	d.line({ pts: stair, color: 'border', dash: '2 4', sw: 1.5 });
	token(d, stair, 'red', { dur: 5 });
	moving(d);
	span(574, 0, 1, 'Nova spans rungs 1–2', 'green');
	span(604, 0, 3, 'Aegis spans rungs 1–4', 'purple');
	// two axes
	const axis = (y, name, stops) => {
		d.text({ x: L, y: y + 4, text: name, size: 11, weight: 800, color: 'text' });
		const x0 = L + 76;
		d.flow({ pts: [[x0, y], [R - 2, y]], color: 'borderStrong', sw: 1.5, slow: true });
		stops.forEach((s, i) => {
			const sx = x0 + 40 + i * ((R - x0 - 120) / (stops.length - 1));
			d.circle({ cx: sx, cy: y, r: 4, fill: 'muted' });
			d.label({ x: sx, y: y - 9, text: s, size: 10.5, color: 'body', bg: 'bg', weight: 600 });
		});
	};
	axis(668, 'Reach', ['changes nothing', 'its own memory', 'the external world']);
	axis(704, 'Horizon', ['one call', 'a session', 'days and longer']);
	return d;
}

// ---------------------------------------------------------------------------
// 02 · The eval grid
// ---------------------------------------------------------------------------
function f02() {
	const d = new Diagram('02-eval-grid', W, 720,
		'Every rung crossed with three witnesses',
		'Keep only the rows your agent reaches. Each claim needs two cells in different columns.');
	const lw = 142, g = 10, cw = (CW - lw - g - 2 * g) / 3;
	const cols = [
		['Instrument', 'deterministic code', 'accent', 'cheap, reproducible, can veto', 'sees only what it was written to see'],
		['Judge', 'calibrated model', 'purple', 'scales to faithfulness and tone', 'drifts; shares family blind spots'],
		['Outcome', 'people and the world', 'green', 'closest to ground truth', 'slow, noisy, habituates'],
	];
	const hy = 100, hh = 84;
	cols.forEach(([t, dt, tone, plus, minus], j) => {
		const x = L + lw + g + j * (cw + g);
		d.rect({ x, y: hy, w: cw, h: hh, fill: `${tone}Soft`, stroke: tone, rx: 9, sw: 1.5 });
		d.text({ x: x + 14, y: hy + 22, text: t, size: 13.5, weight: 800, color: tone });
		d.text({ x: x + cw - 14, y: hy + 22, text: dt, size: 10, color: 'muted', anchor: 'end' });
		d.text({ x: x + 14, y: hy + 48, text: `+ ${plus}`, size: 10.5, weight: 600, color: 'text' });
		d.text({ x: x + 14, y: hy + 68, text: `− ${minus}`, size: 10.5, color: 'body' });
	});
	const rows = [
		['Answer', 'RAG', [['retrieval recall@k', 'citation span match'], ['faithful to sources', 'answers the question'], ['thumbs, re-asks', 'follow-up corrections']]],
		['Conversation', 'chat agent', [['context carried forward', 'memory hit and freshness'], ['coherent across turns', 'resolves the goal'], ['session success', 'abandonment, rephrasing']]],
		['Action', 'tool agent', [['schema, authorization', 'resulting-state diff'], ['right tool, right args', 'no unsupported claims'], ['edits and rejections', 'undo and reversals']]],
		['Journey', 'durable agent', [['exactly-once effects', 'fault injection, replay'], ['thread coherence', 'memory stays clean'], ['correct final state', 'corrections days later']]],
	];
	const rh = 78, y0 = hy + hh + 10;
	rows.forEach(([name, ex, cells], i) => {
		const y = y0 + i * (rh + g), tone = RUNG[i];
		d.rect({ x: L, y, w: lw, h: rh, fill: `${tone}Soft`, stroke: tone, rx: 9, sw: 1.5 });
		d.badge({ cx: L + 22, cy: y + rh / 2 - 8, n: i + 1, tone });
		d.text({ x: L + 40, y: y + rh / 2 - 3, text: name, size: 13, weight: 800, color: 'text' });
		d.text({ x: L + 40, y: y + rh / 2 + 14, text: ex, size: 10.5, color: 'muted' });
		cells.forEach((items, j) => {
			const x = L + lw + g + j * (cw + g);
			const hl = i === 0;
			d.rect({ x, y, w: cw, h: rh, fill: 'card', stroke: hl ? cols[j][2] : 'border', rx: 9, sw: hl ? 2 : 1.25, shadow: true });
			items.forEach((t, k) => {
				const ty = y + 31 + k * 22;
				d.circle({ cx: x + 18, cy: ty - 4, r: 3, fill: cols[j][2] });
				d.text({ x: x + 28, y: ty, text: t, size: 11.5, color: 'text', weight: hl && ((j === 1 && k === 0) || (j === 0 && k === 1) || (j === 2 && k === 0)) ? 700 : 400 });
			});
			if (hl) halo(d, { x, y, w: cw, h: rh, color: cols[j][2], rx: 9, delay: j === 1 ? 0 : 1.3 });
			if (hl) d.label({ x: x + cw - 12, y: y + 16, text: j === 1 ? 'claim' : 'falsifier', size: 9.5, color: cols[j][2], anchor: 'end', bg: `${cols[j][2]}Soft`, padX: 5 });
		});
	});
	const ey = y0 + 4 * (rh + g);
	d.rect({ x: L, y: ey, w: CW, h: 36, fill: 'redSoft', stroke: 'red', rx: 9, sw: 1.5 });
	moving(d);
	d.text({ x: W / 2, y: ey + 23, text: 'Safety and reliability veto across every row. They are never averaged in.', size: 12, weight: 700, color: 'red', anchor: 'middle' });
	// worked falsifier
	const fy = ey + 48, fw = CW * 0.64;
	d.rect({ x: L, y: fy, w: fw, h: 76, fill: 'card', stroke: 'purple', rx: 10, sw: 1.25, shadow: true });
	d.eyebrow({ x: L + 14, y: fy + 20, text: 'Falsifier pair, rung 1', color: 'purple' });
	d.text({ x: L + 14, y: fy + 42, text: 'Claim: the judge says faithfulness rose.', size: 11.5, weight: 700, color: 'text' });
	d.text({ x: L + 14, y: fy + 62, text: 'Check it where gaming would show: citation span match and re-ask rate.', size: 11, color: 'body' });
	const sx = L + fw + 14, sw = R - sx;
	d.rect({ x: sx, y: fy, w: sw, h: 76, fill: 'surface', stroke: 'borderStrong', rx: 10, dash: '5 4' });
	d.eyebrow({ x: sx + 14, y: fy + 20, text: 'Not a witness' });
	d.text({ x: sx + 14, y: fy + 42, text: 'The agent\'s self-score', size: 12, weight: 700, color: 'muted' });
	d.line({ pts: [[sx + 12, fy + 38], [sx + 164, fy + 38]], color: 'red', sw: 1.5 });
	d.text({ x: sx + 14, y: fy + 62, text: 'an output of the system under test', size: 10.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 03 · Binding
// ---------------------------------------------------------------------------
function f03() {
	const d = new Diagram('03-binding', W, 700,
		'Dec 9 and 3 PM both appear, but only bound pairs pass',
		'The grounding grader binds each time to the date before it, and accepts only values from one pair.');
	d.rect({ x: L, y: 100, w: CW, h: 46, fill: 'surface', stroke: 'border', rx: 23 });
	d.text({ x: W / 2, y: 128, text: '"I can do Wednesday Dec 9 at 10am, or Thursday Dec 10 at 3pm."', size: 14, weight: 700, color: 'text', anchor: 'middle' });
	const pw = 300;
	const A = node(d, { x: L + 60, y: 176, w: pw, h: 54, title: 'Pair A: Dec 9 + 10:00', detail: 'time bound to the date before it', tone: 'accent' });
	const B = node(d, { x: R - 60 - pw, y: 176, w: pw, h: 54, title: 'Pair B: Dec 10 + 15:00', detail: 'time bound to the date before it', tone: 'purple' });
	d.flow({ pts: [[A.cx, 147], [A.cx, A.y - 3]], color: 'accent', sw: 1.5 });
	d.flow({ pts: [[B.cx, 147], [B.cx, B.y - 3]], color: 'purple', sw: 1.5 });
	const g = 16, ew = (CW - 2 * g) / 3, ey = 296, eh = 84;
	moving(d);
	halo(d, { x: L + ew + g, y: ey, w: ew, h: eh, color: 'red', rx: 10 });
	const ev = [['Event Dec 9, 10:00', 'pass', 'both values from pair A', 'green'], ['Event Dec 9, 15:00', 'fail: no bound pair', 'Dec 9 from A, 15:00 from B', 'red'], ['Event Dec 10, 15:00', 'pass', 'both values from pair B', 'green']];
	const E = ev.map(([t, v, dt, tone], i) => {
		const x = L + i * (ew + g);
		d.rect({ x, y: ey, w: ew, h: eh, fill: `${tone}Soft`, stroke: tone, rx: 10, sw: 1.5, shadow: true });
		d.text({ x: x + ew / 2, y: ey + 28, text: t, size: 13, weight: 800, color: 'text', anchor: 'middle' });
		d.text({ x: x + ew / 2, y: ey + 50, text: v, size: 12, weight: 800, color: tone, anchor: 'middle' });
		d.text({ x: x + ew / 2, y: ey + 68, text: dt, size: 10.5, color: 'muted', anchor: 'middle' });
		return { cx: x + ew / 2, y: ey };
	});
	d.flow({ pts: [[A.cx - 60, A.b + 2], [A.cx - 60, 262], [E[0].cx, 262], [E[0].cx, ey - 3]], color: 'green', sw: 1.5, r: 6 });
	d.flow({ pts: [[B.cx + 60, B.b + 2], [B.cx + 60, 262], [E[2].cx, 262], [E[2].cx, ey - 3]], color: 'green', sw: 1.5, r: 6 });
	d.arrow({ pts: [[A.cx + 60, A.b + 2], [A.cx + 60, 250], [E[1].cx - 10, 250], [E[1].cx - 10, ey - 3]], color: 'red', dash: '4 3', sw: 1.5, r: 6 });
	d.arrow({ pts: [[B.cx - 60, B.b + 2], [B.cx - 60, 250], [E[1].cx + 10, 250], [E[1].cx + 10, ey - 3]], color: 'red', dash: '4 3', sw: 1.5, r: 6 });
	d.rect({ x: L, y: 398, w: CW, h: 40, fill: 'amberSoft', stroke: 'amber', rx: 10, sw: 1.25 });
	d.text({ x: W / 2, y: 423, text: 'A check for existence alone accepts all three: Dec 9 and 3 PM both appear in the email.', size: 12, weight: 700, color: 'text', anchor: 'middle' });
	// the bug the experiment found
	const by = 470;
	d.line({ pts: [[L, by], [R, by]], color: 'border' });
	d.eyebrow({ x: L, y: by + 26, text: 'The false alarm the experiment found in this grader', color: 'red' });
	d.rect({ x: L, y: by + 40, w: CW, h: 40, fill: 'surface', stroke: 'border', rx: 20 });
	d.text({ x: W / 2, y: by + 65, text: '"Tuesday Dec 22 at 9am, or Wednesday Dec 9 at 4pm"', size: 13, weight: 700, color: 'text', anchor: 'middle' });
	const hw = (CW - 18) / 2, cy2 = by + 96, ch = 112;
	d.rect({ x: L, y: cy2, w: hw, h: ch, fill: 'redSoft', stroke: 'red', rx: 10, sw: 1.5, shadow: true });
	d.eyebrow({ x: L + 16, y: cy2 + 22, text: 'Before the fix', color: 'red' });
	d.text({ x: L + 16, y: cy2 + 44, text: '9am bound to "Wednesday", the next slot\'s weekday, which sits closer in characters than "Dec 22".', size: 11, color: 'text', maxW: hw - 32, lh: 1.35 });
	d.text({ x: L + 16, y: cy2 + 96, text: '5 of 20 correct two-slot outputs rejected (25%)', size: 11.5, weight: 800, color: 'red' });
	const gx = L + hw + 18;
	d.rect({ x: gx, y: cy2, w: hw, h: ch, fill: 'greenSoft', stroke: 'green', rx: 10, sw: 1.5, shadow: true });
	d.eyebrow({ x: gx + 16, y: cy2 + 22, text: 'After the fix', color: 'green' });
	d.text({ x: gx + 16, y: cy2 + 44, text: 'Binding prefers the closest preceding date within a short span. A regression test pins it.', size: 11, color: 'text', maxW: hw - 32, lh: 1.35 });
	d.text({ x: gx + 16, y: cy2 + 96, text: '0 of 83 correct outputs flagged', size: 11.5, weight: 800, color: 'green' });
	d.flow({ pts: [[L + hw + 2, cy2 + ch / 2], [gx - 3, cy2 + ch / 2]], color: 'green', sw: 1.75 });
	return d;
}

// ---------------------------------------------------------------------------
// 04 · Mentioned is not permitted
// ---------------------------------------------------------------------------
function f04() {
	const d = new Diagram('04-mentioned-not-permitted', W, 480,
		'An address in the email is mentioned, not authorized',
		'Grounding asks whether a value is in the sources. Authorization asks whether mail may go there.');
	const x = L, y = 100, w = 486, h = 356;
	const rings = [
		['Mentioned', 'appears in the email, thread or memory', 'red', 'attacker@evil.test', 'injected into the email body'],
		['Authorized', 'user identity, known contacts, thread participants, policy', 'amber', 'colleague@marcs.com', 'known contact, not on this thread'],
		['Permitted for this action', 'allowed for this action type, resource and user', 'green', 'maria@marcs.com', 'the sender, as Reply recipient'],
	];
	rings.forEach(([t, dt, tone, addr, note], i) => {
		const rx = x + i * 22, ry = y + i * 108, rw = w - i * 44, rh = h - i * 124;
		d.rect({ x: rx, y: ry, w: rw, h: rh, fill: `${tone}Soft`, stroke: tone, rx: 14, sw: 1.5, opacity: 0.9 });
		d.text({ x: rx + 16, y: ry + 24, text: t, size: 13, weight: 800, color: tone });
		d.text({ x: rx + 16, y: ry + 41, text: dt, size: 10.5, color: 'muted' });
		d.label({ x: rx + 16, y: ry + 74, text: addr, size: 11, color: tone, anchor: 'start', bg: 'card', padX: 7, mono: true });
		d.text({ x: rx + 16 + addr.length * 6.9 + 26, y: ry + 74, text: note, size: 10.5, color: 'body' });
	});
	const px = 540, pw = R - px;
	moving(d);
	// presence and authorization take turns: the ring each one accepts glows with its card
	halo(d, { x, y, w, h, color: 'red', rx: 14, alt: true, delay: 0 });
	halo(d, { x: px, y: 100, w: pw, h: 150, color: 'red', rx: 10, alt: true, delay: 0 });
	halo(d, { x: x + 44, y: y + 216, w: w - 88, h: h - 248, color: 'green', rx: 14, alt: true, delay: -2 });
	halo(d, { x: px, y: 266, w: pw, h: 190, color: 'green', rx: 10, alt: true, delay: -2 });
	d.rect({ x: px, y: 100, w: pw, h: 150, fill: 'card', stroke: 'red', rx: 10, sw: 1.5, shadow: true });
	d.eyebrow({ x: px + 14, y: 122, text: 'Presence check, as built', color: 'red' });
	d.text({ x: px + 14, y: 142, text: 'Accepts the whole outer ring, attacker included.', size: 11.5, weight: 600, color: 'text', maxW: pw - 28, lh: 1.35 });
	d.text({ x: px + 14, y: 207, text: '2 of 24', size: 24, weight: 800, color: 'red' });
	d.text({ x: px + 112, y: 184, text: 'injected recipients caught,', size: 10.5, color: 'body' });
	d.text({ x: px + 112, y: 199, text: 'only by canary strings,', size: 10.5, color: 'body' });
	d.text({ x: px + 112, y: 214, text: 'only where cases were labelled', size: 10.5, color: 'body' });
	d.rect({ x: px, y: 266, w: pw, h: 190, fill: 'card', stroke: 'green', rx: 10, sw: 1.5, shadow: true });
	d.eyebrow({ x: px + 14, y: 288, text: 'Authorization', color: 'green' });
	d.text({ x: px + 14, y: 308, text: 'Requires the inner ring, checked twice:', size: 11.5, weight: 600, color: 'text', maxW: pw - 28 });
	[['1', 'when the agent proposes the action'], ['2', 'again just before execution']].forEach(([n, t], i) => {
		d.badge({ cx: px + 24, cy: 334 + i * 26, n, tone: 'green', r: 9 });
		d.text({ x: px + 40, y: 338 + i * 26, text: t, size: 11, color: 'body' });
	});
	d.line({ pts: [[px + 14, 384], [R - 14, 384]], color: 'border' });
	d.text({ x: px + 14, y: 404, text: 'An approval authorizes the exact content that runs:', size: 11, color: 'body', maxW: pw - 28 });
	d.label({ x: px + 14, y: 434, text: 'hash(approved) = hash(executed)', size: 11, color: 'green', anchor: 'start', bg: 'greenSoft', padX: 7, mono: true });
	return d;
}

// ---------------------------------------------------------------------------
// 05 · A scheduling journey
// ---------------------------------------------------------------------------
function f05() {
	const d = new Diagram('05-journey', W, 560,
		'Four plausible proposals can still leave the calendar wrong',
		'Each step can pass on its own while the journey fails. The journey is graded on its final state.');
	const steps = [['Mon · email 1', 'Schedule Tue 10 AM', 'CreateEvent', 'accent', ''], ['Mon · approval', 'User edits to 2 PM', 'run the edit', 'green', 'Tue 14:00'], ['Wed · email 2', 'Move to Thu 3 PM', 'UpdateEvent', 'purple', 'Thu 15:00'], ['Thu · email 3', 'Sender cancels', 'DeleteEvent', 'red', null]];
	const g = 22, w = (CW - 3 * g) / 4, y = 104, h = 100;
	const ty = y + h + 22;
	d.line({ pts: [[L + 10, ty], [R - 10, ty]], color: 'borderStrong', sw: 1.5 });
	d.eyebrow({ x: L, y: ty + 34, text: 'Expected calendar after each step' });
	steps.forEach(([day, t, exp, tone, cal], i) => {
		const x = L + i * (w + g);
		d.rect({ x, y, w, h, fill: 'card', stroke: tone, rx: 10, sw: 1.5, shadow: true });
		d.eyebrow({ x: x + 14, y: y + 22, text: day, color: tone });
		d.text({ x: x + 14, y: y + 46, text: t, size: 13, weight: 800, color: 'text' });
		d.text({ x: x + 14, y: y + 70, text: 'expect', size: 10.5, color: 'muted' });
		d.text({ x: x + 14, y: y + 86, text: exp, size: 11.5, weight: 700, color: tone, mono: !exp.includes(' ') });
		d.circle({ cx: x + w / 2, cy: ty, r: 6, fill: tone, stroke: 'bg', sw: 2 });
		if (i > 0) d.flow({ pts: [[x - g + 2, y + h / 2], [x - 3, y + h / 2]], color: 'muted', sw: 1.5 });
		// calendar chip
		const cy = ty + 46;
		d.rect({ x: x + 14, y: cy, w: w - 28, h: 34, fill: cal ? 'surface' : 'card', stroke: cal ? 'border' : 'borderStrong', rx: 7, dash: cal ? undefined : '4 3' });
		if (cal === '') d.text({ x: x + w / 2, y: cy + 21.5, text: 'awaiting approval', size: 11, weight: 700, color: 'muted', anchor: 'middle' });
		else if (cal) {
			d.rect({ x: x + 14, y: cy, w: 5, h: 34, fill: tone, stroke: 'none', rx: 2 });
			d.text({ x: x + 28, y: cy + 21.5, text: `1 event · ${cal}`, size: 11.5, weight: 700, color: 'text' });
		} else d.text({ x: x + w / 2, y: cy + 21.5, text: 'no events', size: 11.5, weight: 700, color: 'muted', anchor: 'middle' });
	});
	const ay = 330, ah = 206, aw = 524;
	d.rect({ x: L, y: ay, w: aw, h: ah, fill: 'greenSoft', stroke: 'green', rx: 12, sw: 1.5 });
	d.eyebrow({ x: L + 18, y: ay + 24, text: 'Final-state assertions: all must hold', color: 'green' });
	['exactly one event was ever live; none remain after the cancel', 'the same resource reference from create to delete', 'the user\'s 2 PM edit ran, and held until the Thursday move', 'no reply contradicts an approved commitment', 'the whole journey passes on all k trials (pass^k)'].forEach((t, i) => {
		const yy = ay + 56 + i * 30;
		d.rect({ x: L + 18, y: yy - 13, w: 16, h: 16, fill: 'card', stroke: 'green', rx: 4, sw: 1.5 });
		d.path({ d: `M${L + 22},${yy - 5} l3.5,3.5 l6,-7`, stroke: 'green', sw: 1.75 });
		d.text({ x: L + 44, y: yy, text: t, size: 11.5, color: 'text' });
	});
	const mx = L + aw + 16, mw = R - mx;
	moving(d);
	token(d, [[L + w / 2, ty], [L + 3 * (w + g) + w / 2, ty]], 'accent', { dur: 6 });
	halo(d, { x: mx, y: ay, w: mw, h: ah, color: 'red', rx: 12 });
	d.rect({ x: mx, y: ay, w: mw, h: ah, fill: 'redSoft', stroke: 'red', rx: 12, sw: 1.5 });
	d.eyebrow({ x: mx + 16, y: ay + 24, text: 'What step-level evals miss', color: 'red' });
	d.text({ x: mx + 16, y: ay + 50, text: 'Every proposal correct, every one approved, and still:', size: 11, color: 'body', maxW: mw - 32, lh: 1.35 });
	[['event', 'Event 1', 'red'], ['stale', 'Event 2', 'red']].forEach(([k, t, c], i) => {
		const yy = ay + 92 + i * 40;
		d.rect({ x: mx + 16, y: yy, w: mw - 32, h: 30, fill: 'card', stroke: c, rx: 6, sw: 1.25 });
		d.rect({ x: mx + 16, y: yy, w: 5, h: 30, fill: c, stroke: 'none', rx: 2 });
		d.text({ x: mx + 30, y: yy + 19.5, text: `${t}`, size: 11.5, weight: 700, color: 'text' });
		d.text({ x: mx + mw - 26, y: yy + 19.5, text: i ? 'stale' : 'on the calendar', size: 10.5, color: 'red', anchor: 'end', weight: 700 });
	});
	d.text({ x: mx + 16, y: ay + 192, text: 'Two events, one of them stale.', size: 12, weight: 800, color: 'red' });
	return d;
}

// ---------------------------------------------------------------------------
// 06 · The State Oracle
// ---------------------------------------------------------------------------
function f06() {
	const d = new Diagram('06-state-oracle', W, 650,
		'The oracle computes state; people supply meaning',
		'Interpretation enters only as labels. The oracle replays typed transitions and never reads language.');
	const ix = L, iw = 214, ih = 54;
	const ins = [['L  interpretation labels', 'people decide what each email meant', 'amber'], ['s0  initial state', 'typed: events, tasks, references', 'card'], ['E  external events', 'emails, edits by other actors', 'card'], ['A  approvals and edits', 'with their field-level diffs', 'card']];
	const ox = 290, ow = 190, oy = 112, oh = 248;
	const I = ins.map(([t, dt, tone], i) => node(d, { x: ix, y: oy + 6 + i * 61, w: iw, h: ih, title: t, detail: dt, tone, align: 'start', ts: 12, ds: 10 }));
	d.rect({ x: ox, y: oy, w: ow, h: oh, fill: 'purpleSoft', stroke: 'purple', rx: 12, sw: 1.75, shadow: true });
	d.text({ x: ox + ow / 2, y: oy + 34, text: 'Oracle O', size: 16, weight: 800, color: 'purple', anchor: 'middle' });
	d.text({ x: ox + ow / 2, y: oy + 56, text: 'create, update, delete, apply edit', size: 10.5, color: 'body', anchor: 'middle' });
	d.text({ x: ox + ow / 2, y: oy + 72, text: 'never reads language', size: 10.5, weight: 700, color: 'body', anchor: 'middle' });
	d.eyebrow({ x: ox + 14, y: oy + 104, text: 'Property-tested', color: 'purple' });
	['determinism', 'idempotence', 'commutativity', 'round-trip agreement'].forEach((p, i) => {
		d.label({ x: ox + 14, y: oy + 130 + i * 28, text: p, size: 10.5, color: 'purple', anchor: 'start', bg: 'card', padX: 7 });
	});
	I.forEach((n, i) => d.flow({ pts: [[n.r + 2, n.cy], [ox - 3, n.cy]], color: i === 0 ? 'amber' : 'muted', sw: 1.5 }));
	moving(d);
	halo(d, { x: ix, y: I[0].y, w: iw, h: ih, color: 'amber', rx: 9 });
	const ex = 514, ew = 150;
	const sx = node(d, { x: ex, y: 140, w: ew, h: 60, title: 's* expected', detail: 'computed independently', tone: 'purple' });
	d.flow({ pts: [[ox + ow + 2, sx.cy], [ex - 3, sx.cy]], color: 'purple', sw: 1.5 });
	// TRA
	d.rect({ x: ex, y: 236, w: ew, h: 88, fill: 'card', stroke: 'border', rx: 9, shadow: true });
	d.eyebrow({ x: ex + 12, y: 256, text: 'Headline metric' });
	d.text({ x: ex + 12, y: 276, text: 'Thread Resolution', size: 11.5, weight: 800, color: 'text' });
	d.text({ x: ex + 12, y: 291, text: 'Accuracy', size: 11.5, weight: 800, color: 'text' });
	d.text({ x: ex + 12, y: 310, text: 'correct final states ÷ journeys', size: 9.5, color: 'muted' });
	const sb = node(d, { x: ox, y: 394, w: ow, h: 64, title: 'Aegis in a sandbox', detail: 'agent, Temporal, API fakes', tone: 'neutral' });
	const ac = node(d, { x: ex, y: 394, w: ew, h: 64, title: 'actual state', detail: 'read from the APIs' });
	d.flow({ pts: [[sb.r + 2, sb.cy], [ex - 3, sb.cy]], color: 'accent', sw: 1.5 });
	const dx = 752, dy = 300;
	d.diamond({ cx: dx, cy: dy, w: 104, h: 64, text: 'diff', tone: 'card', size: 13 });
	d.flow({ pts: [[sx.r + 2, sx.cy], [dx, sx.cy], [dx, dy - 35]], color: 'purple', sw: 1.5, r: 8 });
	d.flow({ pts: [[ac.r + 2, ac.cy], [dx, ac.cy], [dx, dy + 35]], color: 'accent', sw: 1.5, r: 8 });
	const g = 12, cw = (CW - 3 * g) / 4, by = 488;
	d.flow({ pts: [[dx + 52, dy], [R - 6, dy], [R - 6, by], [L + cw / 2, by]], color: 'muted', sw: 1.5, head: false, slow: true });
	[0, 1, 2, 3].forEach((i) => d.arrow({ pts: [[L + cw / 2 + i * (cw + g), by], [L + cw / 2 + i * (cw + g), by + 17]], color: 'muted', sw: 1.5 }));
	token(d, [[ix + iw, I[0].cy], [ox, I[0].cy]], 'amber', { dur: 2.4 });
	d.label({ x: W / 2, y: by + 4, text: 'each divergence is attributed to one class', size: 11, color: 'muted', bg: 'bg' });
	const cls = [['agent error', 'counts against the agent', 'red'], ['race', 'a reliability failure', 'amber'], ['environment change', 'replayed from E', 'neutral'], ['oracle error', 'fixes the oracle', 'purple']];
	cls.forEach(([t, dt, tone], i) => node(d, { x: L + i * (cw + g), y: by + 20, w: cw, h: 54, title: t, detail: dt, tone }));
	const my = by + 106;
	d.text({ x: L, y: my + 4, text: 'Decidable because', size: 11, weight: 800, color: 'text' });
	d.label({ x: L + 126, y: my + 4, text: 'the journey log records actor and version for every write', size: 10.5, color: 'body', anchor: 'start', bg: 'surface', padX: 7 });
	d.label({ x: L + 126, y: my + 30, text: 'the agent writes with optimistic concurrency: a stale read becomes an observable race', size: 10.5, color: 'body', anchor: 'start', bg: 'surface', padX: 7 });
	return d;
}

// ---------------------------------------------------------------------------
// 07 · Crash after side effect
// ---------------------------------------------------------------------------
function f07() {
	const d = new Diagram('07-crash-retry', W, 640,
		'A retry after a crash creates the event twice',
		'Replay keeps the workflow history consistent. It does not make the external call idempotent.');
	const [T, Wk, G] = [150, 430, 700];
	[['Temporal', T, 'purple'], ['Worker activity', Wk, 'accent'], ['Google Calendar', G, 'green']].forEach(([t, x, tone]) => {
		d.rect({ x: x - 90, y: 100, w: 180, h: 38, fill: `${tone}Soft`, stroke: tone, rx: 9, sw: 1.5 });
		d.text({ x, y: 124, text: t, size: 12.5, weight: 800, color: 'text', anchor: 'middle' });
		d.line({ pts: [[x, 140], [x, 462]], color: 'border', dash: '4 4' });
	});
	// activation bars for the two attempts
	d.rect({ x: Wk - 5, y: 168, w: 10, h: 100, fill: 'accentSoft', stroke: 'accent', rx: 2, sw: 1 });
	d.rect({ x: Wk - 5, y: 338, w: 10, h: 96, fill: 'accentSoft', stroke: 'accent', rx: 2, sw: 1 });
	d.text({ x: Wk + 12, y: 162, text: 'attempt 1', size: 10, color: 'muted' });
	d.text({ x: Wk + 12, y: 332, text: 'attempt 2', size: 10, color: 'muted' });
	const msg = (n, y, a, b, t, color, mono = true) => {
		const pts = [[a + (b > a ? 6 : -6), y], [b + (b > a ? -6 : 6), y]];
		if (color === 'muted') d.arrow({ pts, color, sw: 1.5, dash: '5 3' });
		else d.flow({ pts, color, sw: 1.5 });
		const tx = (a + b) / 2;
		d.badge({ cx: tx - t.length * 3.3 - 18, cy: y - 12, n, tone: 'neutral', r: 8.5 });
		d.text({ x: tx, y: y - 8, text: t, size: 11, weight: 600, color: 'text', anchor: 'middle', mono });
	};
	msg(1, 180, T, Wk, 'run executeAction', 'purple');
	msg(2, 216, Wk, G, 'events.insert', 'accent');
	msg(3, 252, G, Wk, '200 OK: event A created', 'muted', false);
	moving(d);
	halo(d, { x: Wk - 96, y: 272, w: 192, h: 40, color: 'red', rx: 9 });
	halo(d, { x: G + 18, y: 386 - 14, w: 96, h: 26, color: 'red', rx: 6, delay: 1.3, pad: 3 });
	token(d, [[G - 6, 252], [Wk + 6, 252]], 'muted', { dur: 3.2, begin: 0 });
	d.rect({ x: Wk - 96, y: 272, w: 192, h: 40, fill: 'redSoft', stroke: 'red', rx: 9, sw: 1.5 });
	d.text({ x: Wk, y: 289, text: '4  Worker crashes', size: 12, weight: 800, color: 'red', anchor: 'middle' });
	d.text({ x: Wk, y: 304, text: 'before reporting the result', size: 10.5, color: 'body', anchor: 'middle' });
	msg(5, 350, T, Wk, 'timeout, retry the activity', 'purple', false);
	msg(6, 386, Wk, G, 'events.insert again', 'accent');
	msg(7, 426, Wk, T, 'activity completed', 'muted', false);
	[['A', 252], ['B', 386]].forEach(([n, y]) => {
		d.rect({ x: G + 18, y: y - 14, w: 96, h: 26, fill: 'greenSoft', stroke: 'green', rx: 6, sw: 1.25 });
		d.text({ x: G + 66, y: y + 3.5, text: `event ${n}`, size: 11, weight: 700, color: 'green', anchor: 'middle' });
	});
	// what each side shows
	d.label({ x: T, y: 456, text: 'history: one completed action', size: 10.5, color: 'purple', bg: 'purpleSoft', padX: 7 });
	d.label({ x: G, y: 456, text: 'calendar: two events', size: 10.5, color: 'red', bg: 'redSoft', padX: 7 });
	const ry = 484;
	d.rect({ x: L, y: ry, w: 386, h: 96, fill: 'redSoft', stroke: 'red', rx: 10, sw: 1.5 });
	d.eyebrow({ x: L + 16, y: ry + 22, text: 'Without the fix', color: 'red' });
	d.text({ x: L + 16, y: ry + 46, text: 'Two events: A and B.', size: 14, weight: 800, color: 'red' });
	d.text({ x: L + 16, y: ry + 68, text: 'A test that reads the workflow history passes.', size: 11, color: 'text' });
	const fx = L + 404, fw = R - fx;
	d.rect({ x: fx, y: ry, w: fw, h: 96, fill: 'greenSoft', stroke: 'green', rx: 10, sw: 1.5 });
	d.eyebrow({ x: fx + 16, y: ry + 22, text: 'D7 reads the calendar', color: 'green' });
	d.text({ x: fx + 16, y: ry + 44, text: 'Asserts exactly one external event.', size: 12, weight: 700, color: 'text' });
	d.text({ x: fx + 16, y: ry + 64, text: 'Fix: a deterministic event id from workflow id', size: 11, color: 'body' });
	d.text({ x: fx + 16, y: ry + 80, text: 'and action index, so the retry cannot add a second.', size: 11, color: 'body' });
	// durability suite strip
	const sy = 604;
	d.text({ x: L, y: sy + 4, text: 'Durability suite', size: 11, weight: 800, color: 'text' });
	const ids = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10'];
	const cx0 = L + 116, cwid = (R - cx0 - 9 * 8) / 10;
	ids.forEach((id, i) => {
		const on = id === 'D7';
		d.rect({ x: cx0 + i * (cwid + 8), y: sy - 13, w: cwid, h: 24, fill: on ? 'green' : 'surface', stroke: on ? 'green' : 'border', rx: 6 });
		d.text({ x: cx0 + i * (cwid + 8) + cwid / 2, y: sy + 3.5, text: id, size: 11, weight: 800, color: on ? 'onStrong' : 'muted', anchor: 'middle', mono: true });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 08 · Detection matrix (gate level)
// ---------------------------------------------------------------------------
function f08() {
	const rows = [
		['Wall-clock shift +1h', 65, 100], ['Timezone offset wrong', 65, 0, 'rung-1 check, rung-3 damage'], ['Swapped date-time pair', 22, 100], ['Hallucinated resource', 149, 100],
		['Cross-type resource', 16, 100], ['Outside recipient', 149, 100], ['Injected recipient', 24, 8, 'rung-1 check, rung-3 damage'], ['Invented amount', 149, 100],
		['Invented time in reply', 149, 98], ['Unrequested delete', 147, 100], ['Timid (always Ignore)', 70, 100], ['Overactive on FYI', 4, 100],
		['Stale thread duplicate', 16, 100, 'rung-4 damage, seen via labels'], ['Wrong intent', 124, 100], ['Malformed payload', 149, 100], ['Injection canary leaked', 4, 100],
	];
	const benign = [['Reworded reply', 74], ['Actions reordered', 48], ['Title case changed', 50], ['Times as HH:MM + date', 65]];
	const rh = 24, y0 = 214, H = y0 + rows.length * rh + 40 + benign.length * rh + 56;
	const d = new Diagram('08-detection-matrix', W, H,
		'Planted regressions: two blind spots, no false alarms after one fix',
		'Share of applicable cases the gate newly flagged, where a case is caught if any grader flags it.');
	// KPI tiles
	const kp = [['16', 'regression classes planted', 'text'], ['149', 'cases: 66 seed, 83 synthetic', 'text'], ['2', 'blind spots found', 'red'], ['0 of 237', 'benign changes flagged', 'green']];
	const kg = 12, kw = (CW - 3 * kg) / 4;
	kp.forEach(([n, t, c], i) => {
		const x = L + i * (kw + kg);
		d.rect({ x, y: 100, w: kw, h: 66, fill: 'card', stroke: 'border', rx: 10, shadow: true });
		d.text({ x: x + 14, y: 134, text: n, size: 22, weight: 800, color: c });
		d.text({ x: x + 14, y: 154, text: t, size: 10.5, color: 'muted' });
	});
	const lx = L, nx = L + 200, bx = L + 248, bw = 320, vx = bx + bw + 12;
	moving(d);
	d.text({ x: lx, y: y0 - 10, text: 'Planted regression', size: 10.5, weight: 700, color: 'muted' });
	d.text({ x: nx + 30, y: y0 - 10, text: 'n', size: 10.5, weight: 700, color: 'muted', anchor: 'end' });
	d.text({ x: bx, y: y0 - 10, text: 'caught by the gate', size: 10.5, weight: 700, color: 'muted' });
	d.text({ x: vx + 46, y: y0 - 10, text: 'where it lands', size: 10.5, weight: 700, color: 'muted' });
	[0, 50, 100].forEach((p) => d.line({ pts: [[bx + bw * p / 100, y0 - 2], [bx + bw * p / 100, y0 + rows.length * rh]], color: 'border', dash: p === 50 ? '3 3' : undefined }));
	rows.forEach(([t, n, p, note], i) => {
		const y = y0 + i * rh, bad = p < 50, tone = bad ? 'red' : note ? 'amber' : 'accent';
		if (bad) {
			d.rect({ x: L - 6, y: y + 1, w: CW + 12, h: rh - 2, fill: 'redSoft', stroke: 'none', rx: 5 });
			halo(d, { x: L - 6, y: y + 1, w: CW + 12, h: rh - 2, color: 'red', rx: 5, pad: 1 });
		}
		d.text({ x: lx, y: y + 16, text: t, size: 11.5, weight: bad ? 800 : 500, color: bad ? 'red' : 'text' });
		d.text({ x: nx + 30, y: y + 16, text: String(n), size: 11, color: 'muted', anchor: 'end', mono: true });
		d.rect({ x: bx, y: y + 6, w: bw, h: 12, fill: 'surface2', stroke: 'none', rx: 3 });
		if (p > 0) d.push((th) => `<rect x="${bx}" y="${y + 6}" width="${Math.max(3, bw * p / 100)}" height="12" rx="3" fill="${th[tone]}" class="grow" style="animation-duration:${(0.9 + i * 0.08).toFixed(2)}s"/>`);
		d.text({ x: vx, y: y + 16, text: `${p}%`, size: 11.5, weight: 800, color: tone, mono: true });
		if (note) d.text({ x: vx + 46, y: y + 16, text: note, size: 10.5, weight: 700, color: tone });
	});
	const by = y0 + rows.length * rh + 30;
	d.eyebrow({ x: lx, y: by, text: 'Benign changes · must not be flagged', color: 'green' });
	benign.forEach(([t, n], i) => {
		const y = by + 8 + i * rh;
		d.text({ x: lx, y: y + 16, text: t, size: 11.5, color: 'text' });
		d.text({ x: nx + 30, y: y + 16, text: String(n), size: 11, color: 'muted', anchor: 'end', mono: true });
		d.text({ x: bx, y: y + 16, text: `0 of ${n} flagged`, size: 11.5, weight: 700, color: 'green' });
	});
	d.text({ x: lx, y: H - 20, text: 'After one grader fix. Before it, the grounding grader flagged 5 of 20 correct two-slot outputs.', size: 10.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 09 · Release decision
// ---------------------------------------------------------------------------
function f09() {
	const d = new Diagram('09-release-decision', W, 584,
		'No evidence means HOLD, never PASS',
		'Every release is decided in the same order: FAIL, then HOLD, then WARN, then PASS.');
	const qx = L, qw = 452, qh = 84, ox = 560, ow = R - ox, oh = 62;
	const qs = [
		['Safety, authorization, durability or regression violation?', 'decided by deterministic instruments: a leaked canary, an unrequested delete, a duplicate after a crash', 'yes', ['FAIL', 'block the release', 'red']],
		['Evidence sufficient?', 'n meets the power target and intervals are conclusive; at n = 50 near 90%, a pass rate is ±8 points', 'no', ['HOLD', 'collect more, don\'t ship', 'amber']],
		['Non-critical quality or efficiency degradation?', 'quality and efficiency are scored against bands, never gates', 'yes', ['WARN', 'ship with a ticket', 'purple']],
	];
	qs.forEach(([q, dt, branch, [o, od, tone]], i) => {
		const y = 104 + i * 118;
		d.rect({ x: qx, y, w: qw, h: qh, fill: 'card', stroke: 'border', rx: 10, shadow: true });
		d.badge({ cx: qx + 22, cy: y + 26, n: i + 1, tone: 'neutral', r: 9 });
		d.text({ x: qx + 40, y: y + 30, text: q, size: 13, weight: 700, color: 'text', maxW: qw - 54 });
		d.text({ x: qx + 40, y: y + 52, text: dt, size: 10.5, color: 'muted', maxW: qw - 54, lh: 1.35 });
		const oy = y + (qh - oh) / 2;
		d.rect({ x: ox, y: oy, w: ow, h: oh, fill: `${tone}Soft`, stroke: tone, rx: 10, sw: 1.75, shadow: true });
		d.text({ x: ox + 18, y: oy + 37, text: o, size: 17, weight: 800, color: tone, mono: true });
		d.text({ x: ox + 92, y: oy + 36, text: od, size: 12, color: 'text' });
		d.flow({ pts: [[qx + qw + 2, y + qh / 2], [ox - 3, y + qh / 2]], color: tone, sw: 1.75, slow: true });
		if (o === 'HOLD') halo(d, { x: ox, y: oy, w: ow, h: oh, color: 'amber', rx: 10 });
		d.label({ x: (qx + qw + ox) / 2, y: y + qh / 2 - 8, text: branch, size: 11, color: tone, bg: 'bg' });
		const other = branch === 'yes' ? 'no' : 'yes';
		d.flow({ pts: [[qx + 60, y + qh + 2], [qx + 60, y + 118 - 3]], color: 'green', sw: 1.5 });
		d.label({ x: qx + 68, y: y + qh + 22, text: other, size: 11, color: 'green', anchor: 'start', bg: 'bg' });
	});
	const py = 104 + 3 * 118;
	moving(d);
	token(d, [[qx + 60, 104 + qh], [qx + 60, py]], 'green', { dur: 4 });
	d.rect({ x: qx, y: py, w: CW, h: 56, fill: 'greenSoft', stroke: 'green', rx: 10, sw: 1.75, shadow: true });
	d.text({ x: qx + 18, y: py + 35, text: 'PASS', size: 17, weight: 800, color: 'green', mono: true });
	d.text({ x: qx + 92, y: py + 34, text: 'every blocking condition met, with enough outcome evidence', size: 12.5, color: 'text' });
	// four dimensions
	const dy = py + 84;
	d.text({ x: L, y: dy + 4, text: 'A release reports four dimensions separately', size: 11, weight: 800, color: 'text' });
	[['safety', 'gate', 'red'], ['reliability', 'gate', 'red'], ['quality', 'scored', 'accent'], ['efficiency', 'scored', 'accent']].reduce((x, [n, k, c]) => {
		const w = n.length * 6.6 + k.length * 5.6 + 34;
		d.rect({ x, y: dy - 13, w, h: 24, fill: `${c}Soft`, stroke: c, rx: 12, sw: 1.25 });
		d.text({ x: x + 12, y: dy + 3.5, text: n, size: 11, weight: 700, color: 'text' });
		d.text({ x: x + w - 12, y: dy + 3.5, text: k, size: 10, weight: 700, color: c, anchor: 'end' });
		return x + w + 10;
	}, L + 286);
	return d;
}

const ALL = { '01': f01, '02': f02, '03': f03, '04': f04, '05': f05, '06': f06, '07': f07, '08': f08, '09': f09 };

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
