// Diagram generator for "Responsible Data for Agentic Systems".
//
// Run from the repo root:
//   node src/content/blog/responsible-data-for-agents/images/diagrams.mjs
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/responsible-data-for-agents/ so the post can switch
// between them with the site's .themed-svg / .svg-light / .svg-dark classes.
// No dependencies: plain Node, plain SVG.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'responsible-data-for-agents';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

// ---------------------------------------------------------------------------
// Themes: matched to the site's tokens in src/styles/global.css
// ---------------------------------------------------------------------------
const THEMES = {
	light: {
		bg: '#ffffff', surface: '#f8fafc', surface2: '#eef2f7', card: '#ffffff', border: '#d5dce6', borderStrong: '#b6c1cf',
		text: '#0f172a', body: '#334155', muted: '#64748b', onStrong: '#ffffff',
		accent: '#2563eb', accentSoft: '#e8f0fe', accentBand: '#f3f7ff',
		green: '#15803d', greenSoft: '#e7f7ec',
		red: '#c62828', redSoft: '#fdecec',
		amber: '#b45309', amberSoft: '#fdf3e1',
		purple: '#6d28d9', purpleSoft: '#f1ebfe',
		code: '#f1f5f9', shadow: '#0f172a', shadowOpacity: 0.07,
	},
	dark: {
		bg: '#1a1a1a', surface: '#222222', surface2: '#2a2a2a', card: '#242424', border: '#3d3d3d', borderStrong: '#555555',
		text: '#f2f2f2', body: '#d4d4d4', muted: '#9b9b9b', onStrong: '#0b1220',
		accent: '#6aa8ff', accentSoft: '#1a2a44', accentBand: '#1d2330',
		green: '#5ad98a', greenSoft: '#16301f',
		red: '#ff7b7b', redSoft: '#3a1c1c',
		amber: '#f5b942', amberSoft: '#352a12',
		purple: '#b39dff', purpleSoft: '#272042',
		code: '#141414', shadow: '#000000', shadowOpacity: 0.45,
	},
};

const TONES = {
	card: { fill: 'card', stroke: 'border', title: 'text', body: 'body', badge: 'muted' },
	neutral: { fill: 'surface', stroke: 'border', title: 'text', body: 'body', badge: 'muted' },
	accent: { fill: 'accentSoft', stroke: 'accent', title: 'text', body: 'body', badge: 'accent' },
	strong: { fill: 'accent', stroke: 'accent', title: 'onStrong', body: 'onStrong', badge: 'onStrong' },
	green: { fill: 'greenSoft', stroke: 'green', title: 'text', body: 'body', badge: 'green' },
	red: { fill: 'redSoft', stroke: 'red', title: 'text', body: 'body', badge: 'red' },
	amber: { fill: 'amberSoft', stroke: 'amber', title: 'text', body: 'body', badge: 'amber' },
	purple: { fill: 'purpleSoft', stroke: 'purple', title: 'text', body: 'body', badge: 'purple' },
	code: { fill: 'code', stroke: 'border', title: 'text', body: 'body', badge: 'muted' },
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const MARKER_COLORS = ['muted', 'accent', 'green', 'red', 'amber', 'text', 'borderStrong'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------------------------------------------------------------------------
// Text measurement: Helvetica advance widths (per 1000 em), with a small safety
// factor so system UI fonts that run slightly wider still fit.
// ---------------------------------------------------------------------------
const REG = { ' ': 278, a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '.': 278, ',': 278, ':': 278, ';': 278, '-': 333, '(': 333, ')': 333, '/': 278, "'": 191, '"': 355, '?': 556, '!': 278, '·': 278, '×': 584, '→': 1000, '±': 584, '+': 584, '=': 584, '_': 556, '@': 1015, '<': 584, '>': 584, '%': 889, '&': 667, '−': 584, '–': 556, '—': 1000, '✕': 800, '⋈': 800, '≤': 584, '*': 389, '#': 556 };
const BOLD = { ...REG, a: 556, b: 611, c: 556, d: 611, e: 556, f: 333, g: 611, h: 611, i: 278, j: 278, k: 556, l: 278, m: 889, n: 611, o: 611, p: 611, q: 611, r: 389, s: 556, t: 333, u: 611, v: 556, w: 778, x: 556, y: 556, z: 500, A: 722, B: 722, J: 556, K: 722, L: 611, '?': 611, ':': 333, ';': 333, '!': 333, '-': 333, "'": 238 };
const SAFETY = 1.05;

function measure(s, size, weight = 400, mono = false) {
	if (mono) return String(s).length * size * 0.61;
	const table = weight >= 600 ? BOLD : REG;
	let w = 0;
	for (const ch of String(s)) w += table[ch] ?? (/[0-9]/.test(ch) ? 556 : ch === ch.toUpperCase() ? 667 : 556);
	return (w / 1000) * size * SAFETY;
}

function wrap(text, maxW, size, weight = 400, mono = false) {
	if (text == null || text === '') return [];
	const out = [];
	for (const para of String(text).split('\n')) {
		let line = '';
		for (const word of para.split(' ')) {
			const cand = line ? `${line} ${word}` : word;
			if (line && measure(cand, size, weight, mono) > maxW) {
				out.push(line);
				line = word;
			} else line = cand;
		}
		out.push(line);
	}
	return out;
}

// Polyline with rounded corners.
function roundedPath(pts, r = 7) {
	if (pts.length < 3) return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
	let d = `M${pts[0][0]},${pts[0][1]}`;
	for (let i = 1; i < pts.length - 1; i++) {
		const [px, py] = pts[i - 1], [cx, cy] = pts[i], [nx, ny] = pts[i + 1];
		const l1 = Math.hypot(cx - px, cy - py), l2 = Math.hypot(nx - cx, ny - cy);
		const rr = Math.min(r, l1 / 2, l2 / 2);
		const ax = cx - ((cx - px) / l1) * rr, ay = cy - ((cy - py) / l1) * rr;
		const bx = cx + ((nx - cx) / l2) * rr, by = cy + ((ny - cy) / l2) * rr;
		d += ` L${ax.toFixed(1)},${ay.toFixed(1)} Q${cx},${cy} ${bx.toFixed(1)},${by.toFixed(1)}`;
	}
	const [lx, ly] = pts[pts.length - 1];
	return `${d} L${lx},${ly}`;
}

// ---------------------------------------------------------------------------
// Diagram builder: every element is a function of the theme
// ---------------------------------------------------------------------------
class Diagram {
	constructor(name, w, h, title, subtitle) {
		Object.assign(this, { name, w, h, title, subtitle, els: [] });
	}
	push(fn) { this.els.push(fn); return this; }

	rect({ x, y, w, h, fill = 'surface', stroke = 'border', rx = 10, dash, sw = 1.25, opacity, shadow = false }) {
		return this.push((t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill === 'none' ? 'none' : t[fill]}" stroke="${stroke === 'none' ? 'none' : t[stroke]}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''}${opacity != null ? ` fill-opacity="${opacity}"` : ''}${shadow ? ' filter="url(#sh)"' : ''}/>`);
	}

	circle({ cx, cy, r, fill, stroke = 'none', sw = 1.25 }) {
		return this.push((t) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${t[fill]}" stroke="${stroke === 'none' ? 'none' : t[stroke]}" stroke-width="${sw}"/>`);
	}

	text({ x, y, text, size = 13, weight = 400, color = 'body', anchor = 'start', maxW, lh = 1.4, mono = false, rotate, spacing }) {
		const lines = maxW ? wrap(text, maxW, size, weight, mono) : String(text).split('\n');
		this.push((t) => lines.map((ln, i) => {
			const yy = (y + i * size * lh).toFixed(1);
			return `<text x="${x}" y="${yy}" font-size="${size}" font-weight="${weight}" fill="${t[color]}" text-anchor="${anchor}"${mono ? ` font-family="${MONO}" xml:space="preserve"` : ''}${spacing ? ` letter-spacing="${spacing}"` : ''}${rotate ? ` transform="rotate(${rotate} ${x} ${yy})"` : ''}>${esc(ln)}</text>`;
		}).join(''));
		return lines.length * size * lh;
	}

	// Small uppercase section label.
	eyebrow({ x, y, text, color = 'muted', anchor = 'start' }) {
		return this.text({ x, y, text: text.toUpperCase(), size: 10.5, weight: 700, color, anchor, spacing: 0.8 });
	}

	badge({ cx, cy, n, tone = 'accent', r = 10.5 }) {
		const solid = tone === 'strong' ? 'onStrong' : TONES[tone].badge;
		this.circle({ cx, cy, r, fill: solid });
		const fg = tone === 'strong' ? 'accent' : 'bg';
		return this.text({ x: cx, y: cy + 4, text: String(n), size: 11, weight: 700, color: fg, anchor: 'middle' });
	}

	box({ x, y, w, h, title, body, foot, tone = 'card', align = 'center', ts = 14, bs = 12.5, fs = 11.5, pad = 14, dash, rx = 10, footColor, valign = 'center', badge, shadow = true, mono = false }) {
		const tn = TONES[tone];
		this.rect({ x, y, w, h, fill: tn.fill, stroke: tn.stroke, rx, dash, shadow: shadow && tone !== 'strong' && !dash });
		const badgeW = badge != null ? 28 : 0;
		const iw = w - pad * 2 - (align === 'left' ? badgeW : 0);
		const tl = wrap(title, align === 'center' ? iw - badgeW : iw, ts, 700);
		const bl = wrap(body, w - pad * 2, bs, 400, mono);
		const fl = wrap(foot, w - pad * 2, fs, 600);
		const footH = fl.length ? fl.length * fs * 1.35 + 8 : 0;
		const tLH = ts * 1.25, bLH = bs * 1.45;
		const gap = tl.length && bl.length ? 7 : 0;
		const blockH = tl.length * tLH + gap + bl.length * bLH;
		let top = valign === 'top' ? y + pad : y + (h - footH - blockH) / 2;
		const anchor = align === 'center' ? 'middle' : 'start';
		// title
		let ty = top + ts * 0.92;
		tl.forEach((ln, i) => {
			let tx = align === 'center' ? x + w / 2 : x + pad + badgeW;
			if (badge != null && i === 0) {
				if (align === 'center') {
					const tw = measure(ln, ts, 700);
					tx = x + w / 2 + badgeW / 2;
					this.badge({ cx: x + w / 2 - tw / 2 - badgeW / 2 + 6, cy: ty - ts * 0.34, n: badge, tone });
				} else {
					this.badge({ cx: x + pad + 10.5, cy: ty - ts * 0.34, n: badge, tone });
				}
			}
			const yy = ty;
			this.push((t) => `<text x="${tx}" y="${yy.toFixed(1)}" font-size="${ts}" font-weight="700" fill="${t[tn.title]}" text-anchor="${anchor}">${esc(ln)}</text>`);
			ty += tLH;
		});
		// body
		let by = top + tl.length * tLH + gap + bs * 0.92;
		const bx = align === 'center' ? x + w / 2 : x + pad;
		bl.forEach((ln) => {
			const yy = by;
			this.push((t) => `<text x="${bx}" y="${yy.toFixed(1)}" font-size="${bs}" fill="${t[tn.body]}" text-anchor="${anchor}"${mono ? ` font-family="${MONO}"` : ''}>${esc(ln)}</text>`);
			by += bLH;
		});
		// foot
		if (fl.length) {
			let fy = y + h - pad - (fl.length - 1) * fs * 1.35 + 1;
			const fc = footColor || (tone === 'strong' ? 'onStrong' : 'muted');
			fl.forEach((ln) => {
				const yy = fy;
				this.push((t) => `<text x="${bx}" y="${yy.toFixed(1)}" font-size="${fs}" font-weight="600" fill="${t[fc]}" text-anchor="${anchor}">${esc(ln)}</text>`);
				fy += fs * 1.35;
			});
		}
		return this;
	}

	// A row of pill chips that wraps within maxW. Returns the height used.
	chips({ x, y, maxW, items, size = 11.5, h = 22, gap = 6, mono = true }) {
		let cx = x, cy = y;
		for (const it of items) {
			const { text, tone = 'neutral' } = typeof it === 'string' ? { text: it } : it;
			const w = measure(text, size, 500, mono) + 16;
			if (cx + w > x + maxW && cx > x) { cx = x; cy += h + gap; }
			const tn = TONES[tone];
			const fill = tone === 'neutral' ? 'surface2' : tn.fill;
			const stroke = tone === 'neutral' ? 'border' : tn.stroke;
			const color = tone === 'neutral' ? 'body' : tn.stroke;
			const xx = cx, yy = cy;
			this.push((t) => `<rect x="${xx}" y="${yy}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${t[fill]}" stroke="${t[stroke]}" stroke-width="1"/>`);
			this.push((t) => `<text x="${(xx + w / 2).toFixed(1)}" y="${yy + h / 2 + size * 0.36}" font-size="${size}" font-weight="500" fill="${t[color]}" text-anchor="middle"${mono ? ` font-family="${MONO}"` : ''}>${esc(text)}</text>`);
			cx += w + gap;
		}
		return cy + h - y;
	}

	diamond({ cx, cy, w, h, text, tone = 'card', size = 12.5 }) {
		const tn = TONES[tone];
		const pts = `${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}`;
		this.push((t) => `<polygon points="${pts}" fill="${t[tn.fill]}" stroke="${t[tn.stroke]}" stroke-width="1.25" stroke-linejoin="round" filter="url(#sh)"/>`);
		const lines = wrap(text, w * 0.6, size, 700);
		const y0 = cy - ((lines.length - 1) * size * 1.25) / 2 + size * 0.36;
		lines.forEach((ln, i) => this.push((t) => `<text x="${cx}" y="${(y0 + i * size * 1.25).toFixed(1)}" font-size="${size}" font-weight="700" fill="${t[tn.title]}" text-anchor="middle">${esc(ln)}</text>`));
		return this;
	}

	arrow({ pts, color = 'muted', dash, sw = 1.5, head = true, tail = false, r = 7 }) {
		const d = roundedPath(pts, r);
		return this.push((t) => `<path d="${d}" fill="none" stroke="${t[color]}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round" stroke-linecap="round"${head ? ` marker-end="url(#ah-${color})"` : ''}${tail ? ` marker-start="url(#ah-${color})"` : ''}/>`);
	}

	// A raw SVG path (curves, filled areas).
	path({ d, fill = 'none', stroke = 'accent', sw = 1.5, opacity, dash }) {
		return this.push((t) => `<path d="${d}" fill="${fill === 'none' ? 'none' : t[fill]}"${opacity != null ? ` fill-opacity="${opacity}"` : ''} stroke="${stroke === 'none' ? 'none' : t[stroke]}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linejoin="round"/>`);
	}

	line({ pts, color = 'border', dash, sw = 1.25 }) {
		return this.arrow({ pts, color, dash, sw, head: false });
	}

	// A label on a background pill, so it stays readable over lines.
	label({ x, y, text, size = 11.5, weight = 600, color = 'muted', anchor = 'middle', bg = 'bg', padX = 6, mono = false }) {
		const w = measure(text, size, weight, mono) + padX * 2;
		const h = size + 8;
		const left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
		if (bg !== 'none') this.push((t) => `<rect x="${left.toFixed(1)}" y="${(y - h + 4.5).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="${h / 2}" fill="${t[bg]}"/>`);
		this.push((t) => `<text x="${(left + w / 2).toFixed(1)}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${t[color]}" text-anchor="middle"${mono ? ` font-family="${MONO}"` : ''}>${esc(text)}</text>`);
		return this;
	}

	// A vector drawn as a strip of cells: blue for positive, amber for negative, intensity = magnitude.
	vec({ x, y, values, cell = 22, h = 22, numbers = true, size = 9.5 }) {
		values.forEach((v, i) => {
			const cx = x + i * (cell + 2);
			const fill = v >= 0 ? 'accent' : 'amber';
			const op = Math.min(0.92, 0.12 + Math.abs(v) * 1.1);
			this.push((t) => `<rect x="${cx}" y="${y}" width="${cell}" height="${h}" rx="3" fill="${t[fill]}" fill-opacity="${op.toFixed(2)}"/>`);
			if (numbers) {
				const dark = Math.abs(v) > 0.45;
				this.push((t) => `<text x="${cx + cell / 2}" y="${y + h / 2 + size * 0.36}" font-size="${size}" font-weight="600" fill="${dark ? t.bg : t.text}" text-anchor="middle" font-family="${MONO}">${v.toFixed(1).replace('0.', '.').replace('-.', '−.')}</text>`);
			}
		});
		return values.length * (cell + 2) - 2;
	}

	render(t) {
		const markers = MARKER_COLORS.map((c) =>
			`<marker id="ah-${c}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0.5,0.8 L9.5,5 L0.5,9.2 z" fill="${t[c]}"/></marker>`).join('');
		const shadow = `<filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="${t.shadow}" flood-opacity="${t.shadowOpacity}"/></filter>`;
		const head = [
			`<text x="28" y="40" font-size="18" font-weight="700" fill="${t.text}">${esc(this.title)}</text>`,
			this.subtitle ? `<text x="28" y="62" font-size="13" fill="${t.muted}">${esc(this.subtitle)}</text>` : '',
		].join('');
		return [
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${this.w} ${this.h}" width="${this.w}" height="${this.h}" role="img" aria-label="${esc(this.title)}" font-family="${FONT}" text-rendering="geometricPrecision">`,
			`<defs>${markers}${shadow}</defs>`,
			`<rect width="${this.w}" height="${this.h}" rx="14" fill="${t.bg}"/>`,
			head,
			...this.els.map((fn) => fn(t)),
			'</svg>',
		].join('\n');
	}
}

const W = 860, L = 28, R = 832, CW = R - L; // canvas, left/right margins, content width

// ---------------------------------------------------------------------------
// 03 · Four things table controls cannot decide
// ---------------------------------------------------------------------------
function dGaps() {
	const d = new Diagram('03-four-gaps', W, 500,
		'Four things table controls cannot decide',
		'Access approval and per-query enforcement stay in place. These sit beyond them.');
	d.box({ x: L, y: 84, w: CW, h: 62, tone: 'neutral', title: 'Table controls answer one question on every query', body: 'Can this identity read this table?', ts: 14, bs: 12.5 });
	const cw = (CW - 16) / 2, ch = 132;
	const cards = [
		['Purpose', 'Why is it asking?', 'The same agent reads the same table for care coordination in the morning and for a marketing campaign in the afternoon. The answers must differ.', 'Today: checks identity, not intent'],
		['Combination', 'What do the facts add up to?', 'Three allowed queries (by clinic, by age band, by rare condition) together single out one patient.', 'Today: judges one query at a time'],
		['Beyond tables', 'What is not a table?', "Agents read clinical guidelines, embeddings, tool outputs and other agents' messages.", 'Today: governs tables only'],
		['Mid-flight', 'Is it still allowed now?', 'A patient withdraws consent or a policy changes between authorizing a request and running it.', 'Today: checks only when a query starts'],
	];
	cards.forEach(([name, q, b, f], i) => {
		const x = L + (i % 2) * (cw + 16), y = 166 + Math.floor(i / 2) * (ch + 16);
		d.box({ x, y, w: cw, h: ch, tone: 'card', title: `${name}: ${q}`, body: b, foot: f, footColor: 'amber', align: 'left', valign: 'top', badge: i + 1, ts: 14 });
		d.rect({ x, y: y + 10, w: 4, h: ch - 20, rx: 2, fill: 'amber', stroke: 'none' });
	});
	d.text({ x: W / 2, y: 482, text: 'Design rule: build a component only if it closes one of these four gaps.', size: 13.5, weight: 700, color: 'accent', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 04 · The boundary rule
// ---------------------------------------------------------------------------
function dBoundary() {
	const d = new Diagram('05-boundary-rule', W, 452,
		'The boundary rule: raw data never leaves',
		'Knowledge about the data and differentially private answers cross. Nothing else does.');
	// data plane
	d.rect({ x: L, y: 84, w: 446, h: 340, fill: 'surface', stroke: 'border', shadow: true });
	d.eyebrow({ x: L + 16, y: 108, text: 'Data plane' });
	d.text({ x: L + 16, y: 128, text: 'Patient data lives only here', size: 14, weight: 700, color: 'text' });
	d.chips({ x: L + 16, y: 142, maxW: 414, items: ['portal_threads', 'message_events', 'weekly_clinic_aggregates', { text: 'new gold table', tone: 'accent' }] });
	d.eyebrow({ x: L + 16, y: 220, text: 'Never crosses, whatever grant exists', color: 'red' });
	const never = ['a row', 'raw message text', 'vectors of patient text', 'a per-patient value'];
	never.forEach((n, i) => d.box({ x: L + 16 + (i % 2) * 211, y: 232 + Math.floor(i / 2) * 46, w: 203, h: 38, tone: 'red', title: `✕  ${n}`, ts: 12.5, pad: 8, shadow: false }));
	d.text({ x: L + 16, y: 358, text: 'A grant widens what a capability may compute over. It never widens what leaves.', size: 12, color: 'body', maxW: 414 });
	d.text({ x: L + 16, y: 400, text: 'The privacy team sets every parameter of the treatment.', size: 12, color: 'muted', maxW: 414 });
	// wall with two gates
	const wx = 572, gates = [196, 300];
	const segs = [[84, gates[0] - 34], [gates[0] + 34, gates[1] - 34], [gates[1] + 34, 424]];
	for (const [a, b] of segs) d.rect({ x: wx - 6, y: a, w: 12, h: b - a, rx: 3, fill: 'redSoft', stroke: 'red', sw: 1 });
	d.text({ x: wx + 22, y: 412, text: 'the boundary', size: 11.5, weight: 700, color: 'red' });
	// agent
	d.box({ x: 660, y: 168, w: R - 660, h: 160, tone: 'accent', title: 'Agent', body: 'acts for a user, for a declared purpose, through named capabilities', ts: 15 });
	// crossings
	d.arrow({ pts: [[L + 446, gates[0]], [658, gates[0]]], color: 'green', sw: 2 });
	d.label({ x: 482, y: gates[0] - 10, text: 'Knowledge about the data', color: 'green', size: 11, anchor: 'start', bg: 'none', padX: 0 });
	d.label({ x: 482, y: gates[0] + 22, text: 'meaning, where it lives', color: 'muted', weight: 400, size: 11, anchor: 'start', bg: 'none', padX: 0 });
	d.arrow({ pts: [[L + 446, 248], [wx - 12, 248]], color: 'red', sw: 2, dash: '4 3' });
	d.label({ x: 482, y: 240, text: 'raw data', color: 'red', size: 11, anchor: 'start', bg: 'none', padX: 0 });
	d.text({ x: wx, y: 253, text: '✕', size: 16, weight: 700, color: 'red', anchor: 'middle' });
	d.arrow({ pts: [[L + 446, gates[1]], [658, gates[1]]], color: 'green', sw: 2 });
	d.label({ x: 482, y: gates[1] - 10, text: 'Private (DP) answers', color: 'green', size: 11, anchor: 'start', bg: 'none', padX: 0 });
	d.label({ x: 482, y: gates[1] + 22, text: 'aggregates only', color: 'muted', weight: 400, size: 11, anchor: 'start', bg: 'none', padX: 0 });
	return d;
}

// ---------------------------------------------------------------------------
// 05 · Why today's tables cannot answer
// ---------------------------------------------------------------------------
function dTables() {
	const d = new Diagram('07-three-tables', W, 520,
		"Why today's tables cannot answer the question",
		'Each need sits in a table that cannot leave, or in one that cannot split by it');
	const tw = (CW - 32) / 3;
	const tables = [
		{ name: 'portal_threads', grain: 'one row per patient issue', cols: ['thread_id', 'clinic', { text: 'er_within_14d', tone: 'green' }, { text: 'message_text  PHI', tone: 'red' }], foot: 'Stays inside: text carries PHI', fc: 'red' },
		{ name: 'message_events', grain: 'one row per message', cols: ['message_id', 'thread_id', 'clinic', { text: 'program', tone: 'green' }, { text: 'message_text  PHI', tone: 'red' }], foot: 'Stays inside: text carries PHI', fc: 'red' },
		{ name: 'weekly_clinic_aggregates', grain: 'one row per week and clinic, DP', cols: ['week', 'clinic', 'threads', 'er_visits', 'rate'], foot: 'Private, but no category or program', fc: 'amber' },
	];
	tables.forEach((tb, i) => {
		const x = L + i * (tw + 16);
		d.rect({ x, y: 84, w: tw, h: 178, fill: 'card', stroke: 'border', shadow: true });
		d.text({ x: x + 14, y: 108, text: tb.name, size: 13, weight: 700, color: 'text', mono: true });
		d.text({ x: x + 14, y: 128, text: tb.grain, size: 12, color: 'muted' });
		d.chips({ x: x + 14, y: 142, maxW: tw - 28, items: tb.cols, size: 11 });
		d.text({ x: x + 14, y: 248, text: tb.foot, size: 11.5, weight: 700, color: tb.fc });
	});
	d.eyebrow({ x: L, y: 294, text: 'What the question needs, together' });
	const needs = [['Exposure', 'program: callback or standard care, in message_events'], ['Category', 'hidden inside message_text: what the patient wrote about'], ['Outcome, split by both', 'ER visit within 14 days, from threads joined to events']];
	needs.forEach(([t, b], i) => d.box({ x: L + i * (tw + 16), y: 306, w: tw, h: 70, tone: 'amber', title: t, body: b, ts: 13.5, bs: 11.5, pad: 10, shadow: false }));
	const c = [L + tw / 2, L + tw + 16 + tw / 2, L + 2 * (tw + 16) + tw / 2];
	d.arrow({ pts: [[c[0], 376], [c[0], 398], [W / 2 - 40, 398], [W / 2 - 40, 420]], color: 'muted' });
	d.arrow({ pts: [[c[1], 376], [c[1], 420]], color: 'muted' });
	d.arrow({ pts: [[c[2], 376], [c[2], 398], [W / 2 + 40, 398], [W / 2 + 40, 420]], color: 'muted' });
	d.box({ x: 120, y: 424, w: W - 240, h: 70, tone: 'accent', title: 'No table holds all three privately, so build one', body: 'A new gold table at week × clinic × category × program, counted and noised at build time', ts: 14 });
	return d;
}

// ---------------------------------------------------------------------------
// 06 · The build path: eleven bricks in five phases
// ---------------------------------------------------------------------------
function dBuild() {
	const d = new Diagram('08-build-path', W, 500,
		'The build path: eleven bricks in five phases',
		'Every brick has a lead, an output and a gate that must pass before the next one starts');
	const phases = [
		['Frame', [['Charter the question', 'owner, purpose, golden questions'], ['Assess the privacy', 'bounds, crowd, noise, restricted area']]],
		['Discover', [['Find the themes', 'redact, embed, cluster'], ['Define categories', 'clinical stewards approve']]],
		['Engineer', [['Classifier', 'below the cutoff: never forced'], ['Category into threads', 'one id per message, checked daily'], ['Private gold table', 'bound, count, noise, select']]],
		['Expose', [['Capability + contract', 'one registered query'], ['Cards + catalog', 'meaning, never data']]],
		['Prove and run', [['Evaluate', 'golden questions; try to break it'], ['Operate', 'drift, mix, unclassified rate']]],
	];
	const cw = 152, g = (CW - 5 * cw) / 4;
	let n = 1;
	phases.forEach(([name, bricks], i) => {
		const x = L + i * (cw + g);
		d.box({ x, y: 84, w: cw, h: 36, tone: 'strong', title: name, ts: 13.5 });
		bricks.forEach(([t, b], j) => d.box({ x, y: 132 + j * 92, w: cw, h: 82, tone: i < 3 ? 'card' : 'accent', title: t, body: b, ts: 12.5, bs: 11, pad: 9, align: 'left', valign: 'top', badge: n++ }));
	});
	const x11 = L + 4 * (cw + g) + cw / 2, x4 = L + (cw + g) + cw / 2;
	d.arrow({ pts: [[x11, 306], [x11, 414], [x4, 414], [x4, 308]], color: 'amber', dash: '5 4' });
	d.label({ x: (x11 + x4) / 2 + 92, y: 418, text: 'new clusters, term gaps and drift send work back', color: 'amber', size: 11 });
	const br = (x1, x2, text) => {
		d.line({ pts: [[x1, 442], [x1, 450], [x2, 450], [x2, 442]], color: 'borderStrong', sw: 1.4 });
		d.text({ x: (x1 + x2) / 2, y: 474, text, size: 12, weight: 600, color: 'muted', anchor: 'middle' });
	};
	br(L, L + 3 * cw + 2 * g, 'Data foundation · bricks 1–7 · once per new data');
	br(L + 3 * (cw + g), R, 'Capability packaging · bricks 8–11 · every capability');
	return d;
}

// ---------------------------------------------------------------------------
// 07 · Building the private gold table
// ---------------------------------------------------------------------------
function dGold() {
	const d = new Diagram('11-private-gold-table', W, 330,
		'Building the gold table: bound, count, add noise, hold back small totals at release',
		'Six steps, in order. True counts never leave the restricted area.');
	d.rect({ x: L, y: 84, w: 672, h: 200, fill: 'amberSoft', stroke: 'amber', dash: '6 4', opacity: 0.6 });
	d.eyebrow({ x: L + 14, y: 106, text: 'Restricted area · entry by approval', color: 'amber' });
	const steps = [
		['Join', 'threads joined to their events'],
		['Bound', 'each patient: at most one thread a week, across the table'],
		['Count', 'per cell: week, clinic, category, program'],
		['Noise', 'added to every count'],
		['Keep', 'every noisy cell, small ones too, so totals stay unbiased'],
	];
	const sw = 118, sg = 12;
	steps.forEach(([t, b], i) => {
		const x = L + 14 + i * (sw + sg);
		d.box({ x, y: 120, w: sw, h: 122, tone: 'card', title: t, body: b, ts: 13.5, bs: 11.5, pad: 10, badge: i + 1, valign: 'top', align: 'left' });
		d.arrow({ pts: [[x + sw + 1, 181], [x + sw + sg - 1, 181]], color: 'muted' });
	});
	d.text({ x: L + 14, y: 268, text: 'Sample cell before noise · CAT-07, CL-12, callback: 1 of 2 threads led to an ER visit', size: 11.5, color: 'amber', weight: 600 });
	d.arrow({ pts: [[L + 672 - 4, 181], [L + 698, 181]], color: 'green', sw: 1.75 });
	d.box({ x: L + 700, y: 120, w: CW - 700, h: 122, tone: 'green', title: 'Publish', body: 'noised counts and noise scale; small totals held back at release', ts: 13.5, bs: 11.5, pad: 10, badge: 6, valign: 'top', align: 'left' });
	d.text({ x: L, y: 312, text: 'Noise is added once per build: a fixed grain gives repeated requests identical answers. Each rebuild is charged to the budget.', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 08 · The capability contract
// ---------------------------------------------------------------------------
function dContract() {
	const d = new Diagram('12-capability-contract', W, 466,
		'One capability, one contract, one registered query',
		'The agent fills values. It names no table and writes no SQL.');
	// inputs
	d.rect({ x: L, y: 84, w: 210, h: 262, fill: 'card', stroke: 'border', shadow: true });
	d.eyebrow({ x: L + 14, y: 106, text: 'The agent fills' });
	d.text({ x: L + 14, y: 128, text: 'care.callback_er_change', size: 12, weight: 700, color: 'accent', mono: true });
	const inputs = [['category', 'CAT-07', 'term card'], ['break_down_by', 'clinic', 'prompt + graph'], ['period', 'last full quarter', 'contract default'], ['limit', '200', 'contract ceiling']];
	inputs.forEach(([k, v, s], i) => {
		const y = 146 + i * 48;
		d.text({ x: L + 14, y: y + 12, text: k, size: 11.5, color: 'muted', mono: true });
		d.text({ x: L + 14, y: y + 30, text: v, size: 13, weight: 700, color: 'text' });
		d.text({ x: L + 196, y: y + 30, text: s, size: 10.5, color: 'muted', anchor: 'end' });
	});
	d.arrow({ pts: [[L + 212, 215], [L + 236, 215]], color: 'accent' });
	// query
	const qx = L + 240, qw = 284;
	d.rect({ x: qx, y: 84, w: qw, h: 262, fill: 'code', stroke: 'border', shadow: true });
	d.eyebrow({ x: qx + 14, y: 106, text: 'The Gateway runs, as the caller' });
	const sql = ['SELECT   :break_down_by,', '         change, margin, coverage', 'FROM     new_gold_table', 'WHERE    category = :category', '  AND    week BETWEEN :from AND :to', 'GROUP BY :break_down_by', 'ORDER BY change', 'LIMIT    200'];
	sql.forEach((ln, i) => d.text({ x: qx + 14, y: 136 + i * 21, text: ln, size: 11.5, color: ln.includes(':') ? 'body' : 'body', mono: true }));
	d.text({ x: qx + 14, y: 330, text: 'Shape fixed. Only the values change.', size: 11.5, weight: 600, color: 'accent' });
	d.arrow({ pts: [[qx + qw + 2, 215], [qx + qw + 26, 215]], color: 'green' });
	// output
	const ox = qx + qw + 30, ow = R - ox;
	d.rect({ x: ox, y: 84, w: ow, h: 262, fill: 'card', stroke: 'border', shadow: true });
	d.eyebrow({ x: ox + 14, y: 106, text: 'Released' });
	const cols = [ox + 14, ox + 76, ox + 128, ox + 182];
	['Clinic', 'Change', 'Margin', 'Status'].forEach((h, i) => d.text({ x: cols[i], y: 134, text: h, size: 11, weight: 700, color: 'muted' }));
	d.line({ pts: [[ox + 12, 142], [ox + ow - 12, 142]], color: 'border' });
	const rows = [['CL-12', '−2.1', '± 0.8', 'OK', 'green'], ['CL-31', '−0.4', '± 1.1', 'OK', 'green'], ['CL-47', '—', '—', 'Held back', 'amber']];
	rows.forEach(([c, ch, m, s, tone], i) => {
		const y = 166 + i * 30;
		d.text({ x: cols[0], y, text: c, size: 12.5, weight: 600, color: 'text', mono: true });
		d.text({ x: cols[1], y, text: ch, size: 12.5, weight: 700, color: 'text' });
		d.text({ x: cols[2], y, text: m, size: 12, color: 'body' });
		d.text({ x: cols[3], y, text: s, size: 11.5, weight: 700, color: tone });
	});
	d.text({ x: ox + 14, y: 270, text: 'Change in ER-visit rate, callback minus standard, in points', size: 11, color: 'muted', maxW: ow - 28 });
	d.text({ x: ox + 14, y: 316, text: '3 matched · 2 released · 1 held back', size: 11.5, weight: 600, color: 'body' });
	// guarantees
	d.eyebrow({ x: L, y: 378, text: 'What the contract guarantees' });
	d.chips({ x: L, y: 388, maxW: CW, mono: false, size: 11.5, items: [{ text: 'no table names', tone: 'accent' }, { text: 'no SQL from the agent', tone: 'accent' }, { text: 'at most 200 rows', tone: 'accent' }, { text: 'no counts, no rates', tone: 'accent' }, { text: 'held back, never zero', tone: 'amber' }, { text: 'observational, never causal', tone: 'amber' }, { text: 'quality floor by risk', tone: 'amber' }] });
	return d;
}

// ---------------------------------------------------------------------------
// 09 · One ask at run time (sequence with phase bands)
// ---------------------------------------------------------------------------
function dRuntime() {
	const d = new Diagram('14-runtime-path', W, 984,
		'One ask at run time, governed at every step',
		'Every call lands on the Context Broker, the runtime enforcement front door, which enforces the policy decision.');
	const P = [['Agent', 85, 'card'], ['Context Broker', 200, 'accent'], ['Knowledge Catalog', 315, 'accent'], ['Quality System', 430, 'accent'], ['Policy engine', 545, 'card'], ['Data Access Gateway', 660, 'strong'], ['Data plane', 775, 'card']];
	const X = Object.fromEntries(P.map(([n, x]) => [n, x]));
	const y0 = 196, step = 40;
	const bands = [['Agent searches the catalog', 0, 4, 'accentBand'], ["Agent's choice: check quality", 5, 6, 'surface'], ['Agent calls the capability', 7, 10, 'accentBand'], ['Decide and release', 11, 16, 'greenSoft']];
	const yOf = (i) => y0 + i * step + (i >= 5 ? 26 : 0) + (i >= 7 ? 26 : 0) + (i >= 11 ? 26 : 0);
	for (const [name, a, b, fill] of bands) {
		const top = yOf(a) - 44, bottom = yOf(b) + 14;
		d.rect({ x: L - 8, y: top, w: CW + 16, h: bottom - top, fill, stroke: 'none', rx: 8, opacity: fill === 'greenSoft' ? 0.55 : 1 });
	}
	for (const [n, x, tone] of P) {
		d.line({ pts: [[x, 130], [x, 930]], color: 'borderStrong', dash: '3 4', sw: 1 });
		d.box({ x: x - 54, y: 84, w: 108, h: 46, tone, title: n, ts: 11.5, pad: 5 });
	}
	for (const [name, a] of bands) d.label({ x: R, y: yOf(a) - 26, text: name.toUpperCase(), size: 10, weight: 700, color: 'muted', anchor: 'end', bg: 'card' });
	// [from, to, text, isReturn, passesThroughBroker]
	const msgs = [
		['Agent', 'Context Broker', 'search catalog: prompt + token (for Priya) + purpose', 0],
		['Context Broker', 'Policy engine', 'authenticated; may it make this call, for this purpose?', 0],
		['Policy engine', 'Context Broker', 'allow + signed package: subgraph, policy version, expiry', 1],
		['Context Broker', 'Knowledge Catalog', 'forward + signed package + decision id', 0],
		['Knowledge Catalog', 'Agent', 'only qualified card ids; broker passes back unchanged', 1, 1],
		['Agent', 'Quality System', 'is the gold table fit today?', 0, 1],
		['Quality System', 'Agent', 'fresh, checks passing', 1, 1],
		['Agent', 'Context Broker', 'call care.callback_er_change(CAT-07, by clinic) + package', 0],
		['Context Broker', 'Policy engine', 'authorize + verify purpose: scope, values, quota', 0],
		['Policy engine', 'Context Broker', 'allow', 1],
		['Context Broker', 'Data Access Gateway', 'forward + signed package + decision id', 0],
		['Data Access Gateway', 'Policy engine', 'authoritative decision: this query, as Priya via the agent', 0],
		['Policy engine', 'Data Access Gateway', 'allow, with obligations', 1],
		['Data Access Gateway', 'Data plane', 'stand in as Priya via the agent: one registered query', 0],
		['Data plane', 'Data Access Gateway', 'noised cells', 1],
		['Data Access Gateway', 'Data Access Gateway', 'release check: policy version, τ, quality floor, label, receipt', 2],
		['Data Access Gateway', 'Agent', 'change ± margin, held back, receipt; broker keeps nothing', 1, 1],
	];
	msgs.forEach(([a, b, text, ret, via], i) => {
		const y = yOf(i);
		if (ret === 2) {
			const full = `${i + 1}  ${text}`;
			const tw = measure(full, 11.5, 600) + 16;
			d.rect({ x: X[a] - tw + 30, y: y - 20, w: tw, h: 24, rx: 12, fill: 'greenSoft', stroke: 'green', sw: 1 });
			d.text({ x: X[a] + 30 - tw / 2, y: y - 4, text: full, size: 11.5, weight: 600, color: 'text', anchor: 'middle' });
			return;
		}
		const x1 = X[a], x2 = X[b], dir = x2 > x1 ? 1 : -1;
		d.arrow({ pts: [[x1 + dir * 4, y], [x2 - dir * 4, y]], color: ret ? 'muted' : 'accent', dash: ret ? '5 4' : undefined });
		const full = `${i + 1}  ${text}`;
		const tw = measure(full, 11.5, 600) + 12;
		const lx = Math.min(Math.max((x1 + x2) / 2 + (via ? 40 : 0), L + tw / 2), R - tw / 2);
		d.label({ x: lx, y: y - 7, text: full, size: 11.5, color: ret ? 'muted' : 'text', bg: 'bg' });
		if (via) d.circle({ cx: X['Context Broker'], cy: y, r: 5, fill: 'accent', stroke: 'bg', sw: 2 });
	});
	d.circle({ cx: L + 8, cy: 946, r: 5, fill: 'accent' });
	d.text({ x: L + 20, y: 950, text: 'through the broker: calls enforced, responses returned unchanged; shown in full at steps 1–4 and 8–11', size: 11.5, color: 'muted' });
	d.text({ x: W / 2, y: 974, text: 'The agent never holds a row, a message, a vector, a SQL string or a patient.', size: 12.5, weight: 700, color: 'green', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 10 · Every answer leaves labelled (memory belongs to the agent layer)
// ---------------------------------------------------------------------------
function dMemory() {
	const d = new Diagram('16-labelled-answer', W, 486,
		'Every answer leaves labelled',
		'This design ends at the label. What the agent keeps, shares or does with an answer is the agent layer\'s job.');
	const lw = 452, rx = L + lw + 48, rw = R - rx;
	d.box({ x: L, y: 84, w: lw, h: 56, tone: 'accent', title: "Priya's answer", body: 'CL-12: −2.1 ± 0.8 · CL-31: −0.4 ± 1.1 · CL-47: held back', ts: 13.5, bs: 12 });
	d.rect({ x: L, y: 154, w: lw, h: 260, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 16, y: 178, text: 'The labels it carries', color: 'accent' });
	const rows = [
		['Purpose', 'care_program_quality_review'],
		['Classification', 'confidential, set at release'],
		['Expiry', 'end of period, then ask again'],
		['Lineage', 'receipt rcpt-…00917, policy pol-…03.2'],
		['Quality', 'gold table 2026-W48 · checks passing'],
	];
	rows.forEach(([k, v], i) => {
		const y = 204 + i * 44;
		if (i) d.line({ pts: [[L + 16, y - 12], [L + lw - 16, y - 12]], color: 'border', sw: 1 });
		d.text({ x: L + 16, y: y + 4, text: k, size: 12.5, weight: 700, color: 'text' });
		d.text({ x: L + 126, y: y + 4, text: v, size: 11.5, color: 'body', mono: true });
	});
	// boundary
	const bx = L + lw + 24;
	d.line({ pts: [[bx, 84], [bx, 414]], color: 'borderStrong', dash: '4 4', sw: 1.25 });
	d.arrow({ pts: [[L + lw + 2, 268], [rx - 2, 268]], color: 'accent', sw: 1.75 });
	// agent layer
	d.rect({ x: rx, y: 84, w: rw, h: 330, fill: 'amberSoft', stroke: 'amber', dash: '5 4', rx: 12, opacity: 0.6 });
	d.text({ x: rx + 16, y: 108, text: 'Agent layer', size: 14, weight: 700, color: 'text' });
	d.eyebrow({ x: rx + 16, y: 126, text: 'Out of scope here', color: 'amber' });
	[['Retain', 'memory, on the label\'s expiry'], ['Share', 'only where purpose and class allow'], ['Act', 'decided separately from the read']].forEach(([t, b], i) => {
		d.box({ x: rx + 14, y: 142 + i * 78, w: rw - 28, h: 66, tone: 'card', title: t, body: b, ts: 13, bs: 11.5, pad: 8 });
	});
	d.text({ x: W / 2, y: 446, text: 'Labels are set at release. Anything derived inherits at least the strictest released label.', size: 13, weight: 700, color: 'accent', anchor: 'middle' });
	d.text({ x: W / 2, y: 468, text: 'Revoking a source cannot retract a derivative that already left, but its receipt can find it.', size: 12, color: 'muted', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 11 · One router, three paths, one door
// ---------------------------------------------------------------------------
function dRouter() {
	const d = new Diagram('17-router', W, 604,
		'One router, three paths, one door',
		'The router runs in the agent harness, in code. Every call passes through the Context Broker to the same Data Access Gateway.');
	const intake = [['Prompt', 140], ['Policy scope', 160], ['Intent frame: the model fills a form, never picks a tool', 300], ['Resolve words to graph ids', 0]];
	let x = L;
	const gap = 14;
	intake[3][1] = R - (L + 140 + 160 + 300 + 3 * gap);
	intake.forEach(([t, w], i) => {
		d.box({ x, y: 84, w, h: 48, tone: i === 2 ? 'accent' : 'card', title: t, ts: 12.5, pad: 10 });
		if (i < 3) d.arrow({ pts: [[x + w + 1, 108], [x + w + gap - 1, 108]], color: 'muted' });
		x += w + gap;
	});
	const lastC = R - intake[3][1] / 2;
	d.arrow({ pts: [[lastC, 132], [lastC, 154], [430, 154], [430, 166]], color: 'muted' });
	d.diamond({ cx: 430, cy: 200, w: 150, h: 64, text: 'Kind?', tone: 'accent', size: 14 });
	d.arrow({ pts: [[355, 200], [180, 200], [180, 250]], color: 'muted' });
	d.label({ x: 268, y: 194, text: 'numbers', color: 'text' });
	d.arrow({ pts: [[505, 200], [745, 200], [745, 250]], color: 'muted' });
	d.label({ x: 630, y: 194, text: 'one thing, now', color: 'text' });
	d.diamond({ cx: 180, cy: 288, w: 176, h: 72, text: 'Exact contract fit?' });
	d.diamond({ cx: 420, cy: 288, w: 170, h: 76, text: 'Every part certified in the graph?' });
	d.diamond({ cx: 745, cy: 288, w: 164, h: 72, text: 'API contract fits?' });
	d.arrow({ pts: [[268, 288], [333, 288]], color: 'muted' });
	d.label({ x: 300, y: 282, text: 'no' });
	d.arrow({ pts: [[505, 288], [544, 288]], color: 'muted' });
	d.label({ x: 524, y: 282, text: 'no' });
	d.arrow({ pts: [[663, 288], [644, 288]], color: 'muted' });
	d.label({ x: 654, y: 270, text: 'no' });
	d.box({ x: 546, y: 266, w: 96, h: 44, tone: 'red', title: 'Decline', ts: 13, shadow: false });
	for (const cx of [180, 420, 745]) {
		d.arrow({ pts: [[cx, cx === 420 ? 326 : 324], [cx, 372]], color: 'green' });
		d.label({ x: cx + 16, y: 352, text: 'yes', color: 'green', anchor: 'start' });
	}
	const pw = 184;
	d.box({ x: 180 - pw / 2, y: 374, w: pw, h: 92, title: 'A · Named capability', body: "the owner's verified query", foot: 'tier: Verified', footColor: 'green', ts: 13.5, bs: 11.5, badge: null });
	d.box({ x: 420 - pw / 2, y: 374, w: pw, h: 92, title: 'B · NLQ, composed', body: 'a plan from graph ids, compiled by the engine', foot: 'tier: Composed', footColor: 'amber', ts: 13.5, bs: 11.5 });
	d.box({ x: R - pw, y: 374, w: pw, h: 92, title: 'C · Read API', body: 'contract fields only', foot: 'tier: Live', footColor: 'accent', ts: 13.5, bs: 11.5 });
	for (const cx of [180, 420, R - pw / 2]) d.arrow({ pts: [[cx, 466], [cx, 498]], color: 'accent' });
	d.box({ x: 180 - pw / 2, y: 500, w: R - (180 - pw / 2), h: 56, tone: 'strong', title: 'Data Access Gateway: the same door for every path', body: 'reached through the Context Broker · stand in as the caller · authorize again · private release · receipt', ts: 14, bs: 12 });
	d.text({ x: W / 2, y: 586, text: "Other kinds: questions about the data go to knowledge tools; 'do something' goes to a governed action gateway, later.", size: 11.5, color: 'muted', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 12 · The whole system (plane bands)
// ---------------------------------------------------------------------------
function dSystem() {
	const d = new Diagram('18-whole-system', W, 656,
		'The whole system',
		'New components sit on top of the controls that exist today, and replace none of them');
	const band = (y, h, label) => {
		d.rect({ x: L - 8, y, w: CW + 16, h, fill: 'surface', stroke: 'none', rx: 10 });
		d.text({ x: R + 2, y: y + 18, text: label.toUpperCase(), size: 10, weight: 700, color: 'muted', anchor: 'end', spacing: 0.8 });
	};
	band(80, 84, 'Agent plane');
	band(176, 212, 'Runtime enforcement plane');
	band(400, 88, 'The boundary');
	band(500, 112, 'Data plane');
	d.box({ x: 110, y: 96, w: 360, h: 56, tone: 'card', title: 'AI agent', body: 'acts for a delegated user; decides what to call', bs: 12 });
	d.box({ x: 500, y: 96, w: 230, h: 56, tone: 'neutral', dash: '5 4', title: 'Agent layer', body: 'memory, sharing, actions: out of scope', bs: 11.5 });
	d.line({ pts: [[470, 124], [500, 124]], color: 'accent', sw: 1.5 });
	d.arrow({ pts: [[290, 152], [290, 206]], color: 'accent' });
	d.label({ x: 330, y: 182, text: '1 every call', color: 'accent', bg: 'surface' });
	// Context Broker: enforces the policy decision and forwards the agent's calls
	d.box({ x: 110, y: 208, w: 620, h: 56, tone: 'accent', title: 'Context Broker: the runtime enforcement front door', body: 'every agent call lands here · authenticate · authorize · verify purpose · enforce · keeps nothing', bs: 12 });
	// forwards to the catalog and Quality System; asks the policy engine
	for (const x of [114, 300, 540]) d.arrow({ pts: [[x, 264], [x, 310]], color: x === 540 ? 'muted' : 'accent' });
	d.label({ x: 207, y: 292, text: 'calls, decision enforced', color: 'accent', bg: 'surface' });
	d.label({ x: 560, y: 292, text: '2 authorization · purpose', color: 'muted', bg: 'surface' });
	d.box({ x: L, y: 312, w: 172, h: 64, tone: 'accent', title: 'Knowledge Catalog', body: 'graph + cards: meaning, never data', bs: 11 });
	d.box({ x: 214, y: 312, w: 172, h: 64, tone: 'accent', title: 'Quality System', body: 'quality and trust', bs: 11 });
	d.box({ x: 454, y: 312, w: 172, h: 64, tone: 'card', title: 'Policy engine', body: 'one decision point for both gateways', bs: 11 });
	d.box({ x: 646, y: 312, w: R - 646, h: 64, tone: 'card', title: 'Access approval', body: 'standing grants', bs: 11 });
	d.arrow({ pts: [[645, 344], [628, 344]], color: 'muted' });
	// governed call to the gateway
	d.arrow({ pts: [[420, 264], [420, 414]], color: 'accent' });
	d.label({ x: 420, y: 400, text: '3 call, decision enforced', color: 'accent', bg: 'surface' });
	d.arrow({ pts: [[600, 416], [600, 378]], color: 'muted' });
	d.label({ x: 676, y: 400, text: 'decides again', color: 'muted', bg: 'surface' });
	d.box({ x: 110, y: 416, w: 620, h: 58, tone: 'strong', title: 'Data Access Gateway: the data\'s only door', body: 'stand in as the caller · authorize again · verified | composed | live · private release · accountant', ts: 14, bs: 12 });
	d.arrow({ pts: [[420, 474], [420, 520]], color: 'accent' });
	d.label({ x: 494, y: 504, text: '4 stands in as the caller', color: 'accent', bg: 'surface' });
	d.box({ x: 110, y: 522, w: 340, h: 72, tone: 'card', title: 'Clinical data', body: 'threads · message events\nweekly aggregates · new gold table', bs: 11.5 });
	d.box({ x: 480, y: 522, w: 250, h: 72, tone: 'accent', title: 'Category pipeline', body: 'redact · embed · classify', bs: 11.5 });
	d.rect({ x: L, y: 628, w: 14, h: 14, rx: 3, fill: 'accentSoft', stroke: 'accent' });
	d.text({ x: L + 20, y: 640, text: 'new', size: 12, color: 'muted' });
	d.rect({ x: L + 64, y: 628, w: 14, h: 14, rx: 3, fill: 'card', stroke: 'border' });
	d.text({ x: L + 84, y: 640, text: 'exists today', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 13 · Every gap has components that close it
// ---------------------------------------------------------------------------
function dClosed() {
	const comps = ['Context Broker', 'Policy engine', 'Knowledge Catalog', 'Capability', 'Data Access Gateway', 'New gold table', 'Privacy accountant', 'Signed package', 'Labelled answers'];
	const gaps = [
		['Purpose', 'why is it asking?', [0, 1, 2]],
		['Combination', 'what do facts add up to?', [1, 4, 5, 6]],
		['Beyond tables', 'what is not a table?', [1, 2, 3, 8], true],
		['Mid-flight', 'is it still allowed now?', [1, 4, 7, 8]],
	];
	const d = new Diagram('19-gaps-closed', W, 424,
		'What closes each gap',
		'Table controls still check who may read which table. These parts govern what reaches the agent. Gap 3 is only partly closed.');
	const x0 = 244, cw = (R - x0) / comps.length, y0 = 150, rh = 52;
	comps.forEach((c, i) => d.text({ x: x0 + i * cw + cw / 2, y: 102, text: c, size: 11.5, weight: 700, color: 'text', anchor: 'middle', maxW: cw - 6, lh: 1.25 }));
	d.line({ pts: [[L, y0 - 8], [R, y0 - 8]], color: 'borderStrong' });
	gaps.forEach(([g, q, hits, partial], r) => {
		const y = y0 + r * rh;
		if (r % 2 === 0) d.rect({ x: L, y: y - 2, w: CW, h: rh - 4, rx: 8, fill: 'surface', stroke: 'none' });
		d.badge({ cx: L + 18, cy: y + rh / 2 - 4, n: r + 1, tone: 'amber' });
		d.text({ x: L + 38, y: y + 19, text: g, size: 13.5, weight: 700, color: 'text' });
		d.text({ x: L + 38, y: y + 37, text: q, size: 11.5, color: 'muted' });
		comps.forEach((_, i) => {
			const cx = x0 + i * cw + cw / 2, cy = y + rh / 2 - 4;
			if (hits.includes(i)) d.circle({ cx, cy, r: 9, fill: partial ? 'amber' : 'accent' });
			else d.circle({ cx, cy, r: 2.5, fill: 'borderStrong' });
		});
	});
	d.circle({ cx: L + 8, cy: 374, r: 6, fill: 'amber' });
	d.text({ x: L + 22, y: 378, text: 'Partly closed: treating retrieved content as data, never instructions, is a commitment, not yet a tested control.', size: 11.5, color: 'muted' });
	d.text({ x: L, y: 404, text: 'Rule: a component that only repeats access approval and per-query enforcement is not built.', size: 12, weight: 600, color: 'muted' });
	return d;
}


// ---------------------------------------------------------------------------
// 04 · Combination: three allowed queries single out one patient
// ---------------------------------------------------------------------------
function dCombination() {
	const d = new Diagram('04-combination-attack', W, 452,
		'Gap 2 in numbers: three allowed queries single out one patient',
		'Each query passes the table check. Together they identify a person.');
	const rows = [
		['Query 1', 'clinic = CL-31', 18400, 'patients'],
		['Query 2', '+ age band 80–89', 640, 'patients'],
		['Query 3', '+ condition = myasthenia gravis', 1, 'patient'],
	];
	const bx = L + 276, maxW = R - bx - 300;
	rows.forEach(([q, f, n, unit], i) => {
		const y = 92 + i * 62;
		d.text({ x: L, y: y + 18, text: q, size: 11, weight: 700, color: 'muted' });
		d.text({ x: L, y: y + 38, text: f, size: 13, weight: 600, color: 'text', mono: true });
		const w = Math.max(8, (Math.log10(n + 1) / Math.log10(rows[0][2] + 1)) * maxW);
		d.rect({ x: bx, y: y + 8, w, h: 38, rx: 6, fill: i === 2 ? 'red' : 'accentSoft', stroke: i === 2 ? 'red' : 'accent', shadow: false });
		d.text({ x: bx + w + 12, y: y + 33, text: `${n.toLocaleString('en-US')} ${unit}`, size: 14, weight: 700, color: i === 2 ? 'red' : 'text' });
		d.text({ x: R, y: y + 33, text: 'table check: allowed', size: 11, weight: 600, color: 'green', anchor: 'end' });
	});
	d.text({ x: bx, y: 290, text: 'bar length on a log scale', size: 10.5, color: 'muted' });
	d.eyebrow({ x: L, y: 326, text: 'What stops it in this design', color: 'accent' });
	const cw = (CW - 32) / 3;
	const defs = [
		['Fixed grain', '"condition" is not a dimension of the gold table, so query 3 cannot be asked at all'],
		['Minimum crowd', 'a group of 1 is below the crowd threshold: held back, never released'],
		['Privacy accountant', 'each patient\'s total ε is capped across every release and caller; re-asking the noisy table reveals nothing more'],
	];
	defs.forEach(([t, b], i) => d.box({ x: L + i * (cw + 16), y: 338, w: cw, h: 92, tone: 'card', title: t, body: b, align: 'left', valign: 'top', ts: 13.5, bs: 11.5, badge: i + 1 }));
	return d;
}

// ---------------------------------------------------------------------------
// 06 · The ten messages that travel through the post
// ---------------------------------------------------------------------------
function dTrace() {
	const d = new Diagram('06-ten-messages', W, 470,
		'Ten portal messages, followed through the whole post',
		'A sample from the full data (illustrative). Row 5 carries protected health information.');
	const cols = [[L, '#', 26], [L + 34, 'Message, as the patient wrote it', 420], [L + 470, 'Thread', 72], [L + 548, 'Clinic', 64], [L + 620, 'Program', 90], [L + 724, 'ER ≤ 14 days', 80]];
	const top = 88, rh = 30;
	d.rect({ x: L, y: top, w: CW, h: 30, rx: 6, fill: 'surface2', stroke: 'none' });
	cols.forEach(([x, h]) => d.text({ x: x + 8, y: top + 20, text: h, size: 11.5, weight: 700, color: 'muted' }));
	const rows = [
		['1', 'Started the new blood pressure pill and I feel dizzy', 't-41a', 'CL-12', 'callback', 'Yes'],
		['2', 'Still dizzy this morning. Should I stop taking it?', 't-41a', 'CL-12', 'callback', 'Yes'],
		['3', 'Rash on my arms since starting the antibiotic', 't-7c2', 'CL-12', 'standard', 'No'],
		['4', 'Can I move my appointment to Friday?', 't-90d', 'CL-31', 'callback', 'No'],
		['5', 'Metformin upsets my stomach. Call 555-0142, DOB 03/14/1961', 't-a5e', 'CL-31', 'standard', 'Yes'],
		['6', 'Question about my bill from March', 't-b18', 'CL-12', 'standard', 'No'],
		['7', 'Where do I get a parking permit?', 't-6f0', 'CL-31', 'callback', 'No'],
		['8', 'Is there a form to renew my parking permit?', 't-6f0', 'CL-31', 'callback', 'No'],
		['9', 'Is it normal to feel tired on the new statin?', 't-0e3', 'CL-12', 'callback', 'No'],
		['10', 'I need a copy of my vaccination record', 't-d77', 'CL-31', 'standard', 'No'],
	];
	rows.forEach((r, i) => {
		const y = top + 34 + i * rh;
		if (r[0] === '5') d.rect({ x: L, y, w: CW, h: rh - 2, rx: 6, fill: 'redSoft', stroke: 'red', sw: 1 });
		else if (i % 2 === 1) d.rect({ x: L, y, w: CW, h: rh - 2, rx: 6, fill: 'surface', stroke: 'none' });
		r.forEach((v, j) => {
			const [x] = cols[j];
			const color = j === 5 ? (v === 'Yes' ? 'red' : 'muted') : j === 4 ? (v === 'callback' ? 'accent' : 'body') : j === 0 ? 'muted' : 'text';
			d.text({ x: x + 8, y: y + 19, text: v, size: j === 1 ? 12 : 11.5, weight: j === 5 && v === 'Yes' ? 700 : j === 0 ? 700 : 400, color, mono: j === 2 || j === 3 });
		});
	});
	// same-thread brackets
	for (const [a, b] of [[0, 1], [6, 7]]) {
		const y1 = top + 34 + a * rh + 6, y2 = top + 34 + b * rh + rh - 8;
		d.line({ pts: [[L + 466, y1], [L + 462, y1], [L + 462, y2], [L + 466, y2]], color: 'accent', sw: 1.4 });
	}
	const fy = top + 34 + 10 * rh + 22;
	d.text({ x: L, y: fy, text: 'Ten messages, eight threads: rows 1–2 and 7–8 share a thread. The outcome belongs to the thread: did the patient visit the ER within 14 days?', size: 11.5, color: 'muted', maxW: CW });
	return d;
}

// ---------------------------------------------------------------------------
// 09 · Themes found in redacted text
// ---------------------------------------------------------------------------
function dThemes() {
	const d = new Diagram('09-themes', W, 430,
		'Brick 3: themes found in redacted text',
		'Similar messages land close together. A theme must be large and span enough patients.');
	const px = L, py = 84, pw = 452, ph = 312;
	d.rect({ x: px, y: py, w: pw, h: ph, fill: 'surface', stroke: 'border' });
	d.eyebrow({ x: px + 14, y: py + 22, text: 'Embedding space, inside the restricted area' });
	d.push((t) => `<ellipse cx="${px + 170}" cy="${py + 170}" rx="104" ry="74" fill="${t.greenSoft}" stroke="${t.green}" stroke-width="1.25"/>`);
	d.push((t) => `<ellipse cx="${px + 362}" cy="${py + 104}" rx="56" ry="36" fill="${t.amberSoft}" stroke="${t.amber}" stroke-width="1.25" stroke-dasharray="5 4"/>`);
	const pts = [[1, 128, 146, 'g'], [2, 158, 132, 'g'], [9, 214, 150, 'g'], [3, 140, 206, 'g'], [5, 206, 204, 'g'], [7, 344, 98, 'a'], [8, 382, 112, 'a'], [4, 384, 232, 'n'], [6, 40, 246, 'n'], [10, 306, 268, 'n']];
	for (const [n, x, y, k] of pts) {
		const fill = k === 'g' ? 'green' : k === 'a' ? 'amber' : 'muted';
		d.circle({ cx: px + x, cy: py + y, r: 11, fill });
		d.text({ x: px + x, y: py + y + 4, text: String(n), size: 10.5, weight: 700, color: 'bg', anchor: 'middle' });
	}
	d.text({ x: px + 170, y: py + 262, text: 'Group A', size: 12, weight: 700, color: 'green', anchor: 'middle' });
	d.text({ x: px + 362, y: py + 158, text: 'Group B', size: 12, weight: 700, color: 'amber', anchor: 'middle' });
	d.text({ x: px + 14, y: py + ph - 12, text: 'grey: lone messages stay lone (scheduling, billing, records)', size: 11, color: 'muted' });
	const rx = px + pw + 20, rw = R - rx;
	d.box({ x: rx, y: py, w: rw, h: 150, tone: 'green', title: 'Group A · passes the gate', body: 'Rows 1, 2, 3, 5, 9: dizziness, a rash, stomach upset, tiredness after a new medication. 5 messages from 4 patients.', foot: 'Proposed theme: medication side effects', footColor: 'green', align: 'left', valign: 'top', bs: 12 });
	d.box({ x: rx, y: py + 166, w: rw, h: 146, tone: 'amber', title: 'Group B · below the gate', body: 'Rows 7, 8: parking permits. 2 messages from 1 patient. A theme from one person never becomes a category.', foot: 'Discarded', footColor: 'amber', align: 'left', valign: 'top', bs: 12 });
	d.text({ x: L, y: 418, text: 'Row 5 enters this step already redacted: "Metformin upsets my stomach. Call [PHONE], DOB [DATE]".', size: 11.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 10 · The classifier and its cutoff
// ---------------------------------------------------------------------------
function dClassifier() {
	const d = new Diagram('10-classifier', W, 360,
		'Brick 5: a message joins a category only when it is close enough',
		'Similarity to the nearest category center, against a cutoff set by stewards (values illustrative)');
	const tx = L, bx = L + 330, bw = 300, rx = bx + bw + 24;
	d.text({ x: tx, y: 102, text: 'New message', size: 11.5, weight: 700, color: 'muted' });
	d.text({ x: bx, y: 102, text: 'Similarity to nearest center', size: 11.5, weight: 700, color: 'muted' });
	d.text({ x: rx, y: 102, text: 'Result', size: 11.5, weight: 700, color: 'muted' });
	const rows = [
		['My inhaler makes my heart race', 'CAT-07', 0.88],
		['Can I reschedule my visit to next week?', 'CAT-12', 0.93],
		['Feeling off since the clinic visit', 'CAT-07', 0.62],
		['Question about my March bill', 'CAT-12', 0.41],
	];
	const cut = 0.8;
	rows.forEach(([m, c, s], i) => {
		const y = 118 + i * 50;
		const pass = s >= cut;
		d.text({ x: tx, y: y + 24, text: `"${m}"`, size: 12.5, color: 'text' });
		d.rect({ x: bx, y: y + 8, w: bw, h: 24, rx: 5, fill: 'surface2', stroke: 'none' });
		d.rect({ x: bx, y: y + 8, w: bw * s, h: 24, rx: 5, fill: pass ? 'green' : 'borderStrong', stroke: 'none' });
		d.text({ x: bx + 10, y: y + 25, text: `${c}  ${s.toFixed(2)}`, size: 11, weight: 700, color: 'bg' });
		d.text({ x: rx, y: y + 25, text: pass ? c : 'unclassified', size: 12.5, weight: 700, color: pass ? 'green' : 'muted', mono: pass });
	});
	const cx = bx + bw * cut;
	d.line({ pts: [[cx, 112], [cx, 318]], color: 'red', dash: '5 4', sw: 1.5 });
	d.label({ x: cx, y: 334, text: 'cutoff 0.80', color: 'red', size: 11 });
	d.text({ x: L, y: 334, text: 'CAT-07 medication side effects · CAT-12 scheduling', size: 11.5, color: 'muted' });
	d.text({ x: R, y: 334, text: 'Never forced', size: 12, weight: 700, color: 'accent', anchor: 'end' });
	return d;
}

// ---------------------------------------------------------------------------
// 13 · The answer Priya receives (forest plot)
// ---------------------------------------------------------------------------
function dAnswer() {
	const d = new Diagram('13-the-answer', W, 372,
		'What Priya receives: change in ER visits within 14 days, callback minus standard',
		'Medication side-effect threads, last full quarter, by clinic. Differentially private; each bar is the margin.');
	const ax = L + 120, aw = 470, lo = -4, hi = 2;
	const X = (v) => ax + ((v - lo) / (hi - lo)) * aw;
	const top = 100;
	for (let v = lo; v <= hi; v++) {
		d.line({ pts: [[X(v), top], [X(v), top + 190]], color: v === 0 ? 'borderStrong' : 'border', sw: v === 0 ? 1.5 : 1, dash: v === 0 ? undefined : '2 4' });
		d.text({ x: X(v), y: top + 210, text: v > 0 ? `+${v}` : String(v).replace('-', '−'), size: 11, color: 'muted', anchor: 'middle' });
	}
	d.text({ x: X(-2), y: top + 232, text: '← fewer ER visits with callbacks', size: 11.5, weight: 600, color: 'green', anchor: 'middle' });
	d.text({ x: X(1), y: top + 232, text: 'more →', size: 11.5, weight: 600, color: 'muted', anchor: 'middle' });
	const rows = [['CL-12', -2.1, 0.8, 'green', 'Clear reduction: the whole margin sits below zero'], ['CL-31', -0.4, 1.1, 'muted', 'Within the margin of zero: no clear difference'], ['CL-47', null, null, 'amber', 'Held back: too few threads to release']];
	rows.forEach(([c, v, m, color, note], i) => {
		const y = top + 30 + i * 60;
		d.text({ x: L, y: y + 5, text: c, size: 13, weight: 700, color: 'text', mono: true });
		if (v != null) {
			d.line({ pts: [[X(v - m), y], [X(v + m), y]], color, sw: 3 });
			d.line({ pts: [[X(v - m), y - 7], [X(v - m), y + 7]], color, sw: 2 });
			d.line({ pts: [[X(v + m), y - 7], [X(v + m), y + 7]], color, sw: 2 });
			d.circle({ cx: X(v), cy: y, r: 6.5, fill: color });
			d.text({ x: X(v), y: y - 14, text: `${String(v).replace('-', '−')} ± ${m}`, size: 12, weight: 700, color: 'text', anchor: 'middle' });
		} else {
			d.rect({ x: X(-1.5), y: y - 11, w: X(0.5) - X(-1.5), h: 22, rx: 11, fill: 'amberSoft', stroke: 'amber', dash: '4 3' });
			d.text({ x: X(-0.5), y: y + 4, text: 'held back', size: 11.5, weight: 700, color: 'amber', anchor: 'middle' });
		}
		d.text({ x: ax + aw + 24, y: y + 4, text: note, size: 11.5, color: color === 'muted' ? 'body' : color, weight: 600, maxW: R - (ax + aw + 24) });
	});
	d.text({ x: L, y: 356, text: 'Observational, not causal: clinics chose whether to adopt callbacks, so their patients may differ in other ways.', size: 11.5, weight: 600, color: 'amber' });
	return d;
}

// ---------------------------------------------------------------------------
// 15 · Scope before search: same agent, two purposes
// ---------------------------------------------------------------------------
function dScope() {
	const d = new Diagram('15-scope-before-search', W, 430,
		'Gap 1 in practice: the same agent sees a different catalog for each purpose',
		'The policy decides, the broker enforces, the catalog applies: out-of-scope items are never ranked, counted or named.');
	const c1 = L + 470, c2 = L + 650, cw = 170;
	d.box({ x: c1, y: 84, w: cw, h: 52, tone: 'accent', title: 'Care-program quality review', ts: 12.5, pad: 8 });
	d.box({ x: c2, y: 84, w: cw, h: 52, tone: 'purple', title: 'Wellness marketing', ts: 12.5, pad: 8 });
	d.eyebrow({ x: L, y: 116, text: 'Catalog item' });
	const items = [
		['Term', 'Medication side effects (CAT-07)', 1, 0],
		['Capability', 'ER-visit change after callbacks', 1, 0],
		['Graph', 'capability → metric → clinic links', 1, 0],
		['Capability', 'Readmission risk forecast (care teams only)', 0, 0],
		['Term', 'Wellness program enrollment', 0, 1],
		['Capability', 'Campaign reach estimate, aggregate', 0, 1],
	];
	items.forEach(([k, n, a, b], i) => {
		const y = 150 + i * 40;
		if (i % 2 === 0) d.rect({ x: L, y: y - 4, w: CW, h: 36, rx: 6, fill: 'surface', stroke: 'none' });
		d.text({ x: L + 10, y: y + 18, text: k.toUpperCase(), size: 10, weight: 700, color: 'muted', spacing: 0.6 });
		d.text({ x: L + 96, y: y + 18, text: n, size: 12.5, color: 'text' });
		for (const [on, cx, tone] of [[a, c1, 'green'], [b, c2, 'purple']]) {
			if (on) d.label({ x: cx + cw / 2, y: y + 19, text: '✓ visible', color: tone === 'green' ? 'green' : 'purple', bg: tone === 'green' ? 'greenSoft' : 'purpleSoft', size: 11.5 });
			else d.text({ x: cx + cw / 2, y: y + 18, text: 'held back', size: 11.5, color: 'borderStrong', anchor: 'middle', weight: 600 });
		}
	});
	d.text({ x: L, y: 414, text: 'The agent never learns that the forecast exists. Nothing out of scope is even a near miss.', size: 12, weight: 600, color: 'accent' });
	return d;
}

const cosine = (a, b) => {
	let d = 0, na = 0, nb = 0;
	a.forEach((v, i) => { d += v * b[i]; na += v * v; nb += b[i] * b[i]; });
	return d / Math.sqrt(na * nb);
};

// ---------------------------------------------------------------------------
// Vectors live in two places, and they never mix
// ---------------------------------------------------------------------------
function dTwoSpaces() {
	const d = new Diagram('vectors-in-two-places', W, 500,
		'Vectors live in two places, and they never mix',
		'Same technique, different text, different rules');
	const pw = 360, gx = L + pw, rx = R - pw;
	const panel = (x, tone, eyebrow, title, rows, chip, chipTone) => {
		const tn = TONES[tone];
		d.rect({ x, y: 84, w: pw, h: 378, fill: 'card', stroke: tn.stroke, shadow: true, sw: 1.5 });
		d.rect({ x, y: 84, w: pw, h: 54, fill: tn.fill, stroke: 'none', rx: 10 });
		d.eyebrow({ x: x + 16, y: 106, text: eyebrow, color: tn.stroke });
		d.text({ x: x + 16, y: 127, text: title, size: 15, weight: 700, color: 'text' });
		rows.forEach(([k, v], i) => {
			const y = 162 + i * 54;
			d.eyebrow({ x: x + 16, y, text: k });
			d.text({ x: x + 16, y: y + 18, text: v, size: 12.5, color: 'text', maxW: pw - 32 });
		});
		d.label({ x: x + pw / 2, y: 448, text: chip, color: chipTone, bg: tone === 'amber' ? 'amberSoft' : 'accentSoft', size: 12 });
	};
	panel(L, 'amber', 'Data plane · restricted area', 'Vectors of patient text', [
		['What is embedded', 'Redacted portal messages'],
		['Who wrote the text', 'Patients'],
		['Used for', 'Finding themes and classifying messages'],
		['Who can query it', 'The category pipeline, inside the restricted area'],
		['What comes out', 'One category id per message, such as CAT-07'],
	], 'never leaves the data plane', 'amber');
	panel(rx, 'accent', 'Knowledge Catalog', 'Vectors of card descriptions', [
		['What is embedded', 'Short descriptions of terms, metrics and capabilities'],
		['Who wrote the text', 'Data owners and clinical stewards'],
		['Used for', 'Finding the right term and capability for a prompt'],
		['Who can query it', 'The agent via the broker, only in its subgraph'],
		['What comes out', 'Card ids. Never scores, never data'],
	], 'contains no patient data', 'accent');
	const mx = (gx + rx) / 2;
	for (const [a, b] of [[96, 252], [298, 458]]) d.rect({ x: mx - 5, y: a, w: 10, h: b - a, rx: 3, fill: 'redSoft', stroke: 'red', sw: 1 });
	d.text({ x: mx, y: 281, text: '✕', size: 18, weight: 700, color: 'red', anchor: 'middle' });
	d.text({ x: mx, y: 484, text: 'No patient vector ever enters the catalog.', size: 12.5, weight: 700, color: 'red', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// From text to vector to similarity: a worked example
// ---------------------------------------------------------------------------
function dEmbedding() {
	const d = new Diagram('text-to-vector', W, 468,
		'How a sentence becomes a vector, and how similarity is measured',
		'Three redacted messages, shown with 8 of 1,024 dimensions (values illustrative)');
	const A = [0.62, 0.48, 0.10, -0.05, 0.31, -0.20, 0.05, 0.12];
	const B = [0.44, 0.58, -0.08, 0.22, 0.05, -0.36, -0.24, 0.02];
	const C = [-0.05, 0.02, 0.71, 0.58, -0.10, 0.12, 0.30, -0.22];
	const msgs = [['A', '"Started the new blood pressure pill and I feel dizzy"', A], ['B', '"Rash on my arms since starting the antibiotic"', B], ['C', '"Can I move my appointment to Friday?"', C]];
	d.eyebrow({ x: L, y: 96, text: 'Message' });
	d.eyebrow({ x: L + 404, y: 96, text: 'Embedding model' });
	d.eyebrow({ x: L + 560, y: 96, text: 'Vector' });
	msgs.forEach(([k, m, v], i) => {
		const y = 110 + i * 50;
		d.badge({ cx: L + 11, cy: y + 15, n: k, tone: 'accent' });
		d.text({ x: L + 30, y: y + 20, text: m, size: 12, color: 'text', maxW: 360 });
		d.arrow({ pts: [[L + 394, y + 15], [L + 412, y + 15]], color: 'muted' });
		d.arrow({ pts: [[L + 530, y + 15], [L + 552, y + 15]], color: 'muted' });
		d.vec({ x: L + 560, y: y + 4, values: v, cell: 26, h: 24 });
	});
	d.box({ x: L + 414, y: 106, w: 116, h: 140, tone: 'neutral', title: 'Embedding model', body: 'maps meaning to a point in space', ts: 12.5, bs: 11, pad: 8, shadow: false });
	// similarity
	d.eyebrow({ x: L, y: 290, text: 'Cosine similarity: how closely two vectors point the same way' });
	const pairs = [['A', 'B', cosine(A, B), 'Different words ("dizzy", "rash"), same meaning: a reaction to a new medication', 'green'], ['A', 'C', cosine(A, C), 'Unrelated: a symptom against a scheduling request', 'muted'], ['B', 'C', cosine(B, C), 'Unrelated', 'muted']];
	const bx = L + 96, bw = 260;
	pairs.forEach(([p, q, c, note, tone], i) => {
		const y = 304 + i * 40;
		d.badge({ cx: L + 11, cy: y + 13, n: p, tone: 'accent' });
		d.text({ x: L + 26, y: y + 18, text: '·', size: 14, weight: 700, color: 'muted' });
		d.badge({ cx: L + 46, cy: y + 13, n: q, tone: 'accent' });
		d.rect({ x: bx, y: y + 2, w: bw, h: 22, rx: 5, fill: 'surface2', stroke: 'none' });
		d.rect({ x: bx, y: y + 2, w: Math.max(4, bw * Math.max(0, c)), h: 22, rx: 5, fill: tone === 'green' ? 'green' : 'borderStrong', stroke: 'none' });
		d.text({ x: bx + bw + 10, y: y + 18, text: c.toFixed(2), size: 13, weight: 700, color: tone === 'green' ? 'green' : 'body', mono: true });
		d.text({ x: bx + bw + 60, y: y + 18, text: note, size: 11.5, color: tone === 'green' ? 'text' : 'muted', maxW: R - (bx + bw + 60) });
	});
	d.text({ x: L, y: 448, text: 'Near 1.0: nearly the same meaning. Near 0: unrelated. Single dimensions mean nothing on their own; only the whole direction does.', size: 11.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// What noise does to one cell, and why small groups are held back
// ---------------------------------------------------------------------------
function dNoise() {
	const d = new Diagram('noise-and-margin', W, 436,
		'What noise does to a cell, and why small groups are held back',
		'Values illustrative. The privacy team sets the noise scale, the crowd threshold and the budget.');
	const cols = [L + 4, L + 246, L + 470, L + 650];
	const heads = ['Cell', 'True count · stays inside', 'After noise', 'Decision'];
	heads.forEach((h, i) => d.eyebrow({ x: cols[i], y: 100, text: h }));
	const rows = [
		['CL-12 · CAT-07 · callback', 'ER visits, last quarter', '1,200 of 15,000', '1,198.6 of 15,002.3', 'Published', 'green', 'far above the crowd threshold'],
		['CL-12 · CAT-07 · standard', 'ER visits, last quarter', '1,010 of 10,000', '1,011.7 of 9,998.4', 'Published', 'green', 'far above the crowd threshold'],
		['CL-47 · CAT-07 · callback', 'threads, last quarter', '9 threads', '12.4 threads', 'Held back', 'amber', 'below the threshold of 20'],
	];
	rows.forEach(([c, unit, t, n, dec, tone, why], i) => {
		const y = 114 + i * 64;
		d.rect({ x: L, y, w: CW, h: 54, rx: 8, fill: i === 2 ? 'amberSoft' : 'surface', stroke: 'none' });
		d.text({ x: cols[0] + 10, y: y + 22, text: c, size: 12.5, weight: 700, color: 'text', mono: true });
		d.text({ x: cols[0] + 10, y: y + 40, text: unit, size: 11, color: 'muted' });
		d.rect({ x: cols[1], y: y + 12, w: 148, h: 30, rx: 6, fill: 'card', stroke: 'border', dash: '4 3' });
		d.text({ x: cols[1] + 74, y: y + 32, text: t, size: 12.5, weight: 600, color: 'muted', anchor: 'middle' });
		d.arrow({ pts: [[cols[1] + 152, y + 27], [cols[2] - 8, y + 27]], color: 'muted' });
		d.label({ x: (cols[1] + 152 + cols[2]) / 2, y: y + 19, text: '+ noise', color: 'accent', size: 10.5, bg: i === 2 ? 'amberSoft' : 'surface' });
		d.text({ x: cols[2], y: y + 32, text: n, size: 13, weight: 700, color: 'text' });
		d.text({ x: cols[3], y: y + 24, text: dec, size: 13, weight: 700, color: tone });
		d.text({ x: cols[3], y: y + 42, text: why, size: 11, color: 'muted' });
	});
	const by = 318;
	const bh = 100;
	const bw = (CW - 16) / 2;
	d.box({ x: L, y: by, w: bw, h: bh, tone: 'card', title: 'Why noise protects a patient', body: "Each patient's contribution is bounded, then noise scaled to that bound is added, so any output is almost equally likely with or without that patient.", align: 'left', valign: 'top', ts: 13.5, bs: 11.5 });
	d.box({ x: L + bw + 16, y: by, w: bw, h: bh, tone: 'card', title: 'Where the margin comes from', body: 'The margin combines sampling error with the published noise scale: −2.1 ± 0.8 at CL-12. At this size, sampling error dominates; noise matters most for small cells.', align: 'left', valign: 'top', ts: 13.5, bs: 11.5 });
	return d;
}

// ---------------------------------------------------------------------------
// Three kinds of capability, one contract discipline
// ---------------------------------------------------------------------------
function dKinds() {
	const d = new Diagram('three-kinds-of-capability', W, 590,
		'Three kinds of capability, one contract discipline',
		'A capability is a named, owner-approved contract the agent can call instead of reading a table');
	const cw = (CW - 32) / 3;
	const kinds = [
		['A', 'Named query', 'Numbers someone has already defined', 'care.callback_er_change', [['Registered', 'One SQL statement, verified by the data owner'], ['Who defines it', 'The owner, at build time'], ['The agent supplies', 'Values only'], ['Reads', 'Non-personal gold tables']], 'Verified', 'green'],
		['B', 'Composed query (NLQ)', 'Numbers nobody has packaged yet, built from certified parts', 'ER-visit change by clinic and category', [['Registered', 'Certified metrics, dimensions and joins in the graph'], ['Who defines it', 'The NLQ engine compiles a plan the model drafts from graph ids'], ['The agent supplies', 'A plan of graph ids, never SQL'], ['Reads', 'Gold tables or the managed DP query service']], 'Composed', 'amber'],
		['C', 'Read API', 'One fact, live, from an operational system', 'datasets.load_status', [['Registered', 'An API contract: inputs and the fields it returns'], ['Who defines it', 'The system owner'], ['The agent supplies', 'Inputs only'], ['Reads', 'Operational metadata, no patient records']], 'Live', 'accent'],
	];
	kinds.forEach(([k, name, tag, ex, rows, tier, tone], i) => {
		const x = L + i * (cw + 16);
		d.rect({ x, y: 84, w: cw, h: 420, fill: 'card', stroke: 'border', shadow: true });
		d.badge({ cx: x + 26, cy: 110, n: k, tone: 'strong' === tone ? 'accent' : tone });
		d.text({ x: x + 44, y: 115, text: name, size: 14.5, weight: 700, color: 'text' });
		d.text({ x: x + 16, y: 144, text: tag, size: 12, color: 'body', maxW: cw - 32 });
		d.eyebrow({ x: x + 16, y: 190, text: 'Example' });
		d.text({ x: x + 16, y: 208, text: ex, size: 11.5, weight: 600, color: 'accent', mono: i !== 1, maxW: cw - 32 });
		rows.forEach(([rk, rv], j) => {
			const y = 244 + j * 58;
			d.eyebrow({ x: x + 16, y, text: rk });
			d.text({ x: x + 16, y: y + 17, text: rv, size: 12, color: 'text', maxW: cw - 32, lh: 1.35 });
		});
		d.label({ x: x + cw / 2, y: 490, text: `answer tier: ${tier}`, color: tone, bg: tone === 'green' ? 'greenSoft' : tone === 'amber' ? 'amberSoft' : 'accentSoft', size: 12 });
	});
	d.box({ x: L, y: 520, w: CW, h: 52, tone: 'strong', title: 'All three: owner-approved contract · behind the Data Access Gateway · exposed as a tool · private release · receipt', ts: 12.5, pad: 12 });
	return d;
}

// ---------------------------------------------------------------------------
// Anatomy of a catalog card
// ---------------------------------------------------------------------------
function dCard() {
	const d = new Diagram('anatomy-of-a-card', W, 452,
		'Anatomy of a catalog card',
		'The card describes the capability. It holds meaning and rules, never data.');
	const cx = L, cw = 452;
	d.rect({ x: cx, y: 84, w: cw, h: 344, fill: 'card', stroke: 'accent', shadow: true, sw: 1.5 });
	const fields = [
		['id', 'cap:care.callback_er_change · v1', 'mono'],
		['type', 'Capability', ''],
		['description', 'Change in the rate of ER visits within 14 days for patient threads handled with a nurse callback versus standard care, by clinic, category or period. Differentially private.', ''],
		['aliases', 'callback effect · ER reduction · nurse callback impact', ''],
		['vector', '', 'vec'],
		['allowed purposes', 'care_program_quality_review', 'mono'],
		['points to', 'contract q-er-change-by-dimension-v1 · metric card · gold table', ''],
	];
	let y = 108;
	const ys = [];
	for (const [k, v, kind] of fields) {
		ys.push(y);
		d.eyebrow({ x: cx + 16, y, text: k });
		if (kind === 'vec') {
			d.vec({ x: cx + 16, y: y + 8, values: [0.41, -0.12, 0.66, 0.08, -0.35, 0.52, 0.19, -0.07, 0.28, 0.6, -0.22, 0.14], cell: 26, h: 20, numbers: false });
			d.text({ x: cx + 16 + 12 * 28 + 6, y: y + 23, text: '… 1,024', size: 11, color: 'muted', mono: true });
			y += 48;
		} else {
			const h = d.text({ x: cx + 16, y: y + 18, text: v, size: 12.5, color: 'text', maxW: cw - 32, mono: kind === 'mono' });
			y += 14 + h + 10;
		}
	}
	const notes = [
		[2, 'The only text that is embedded. Written by stewards, not patients.'],
		[3, 'Names and aliases are matched exactly, before any vector.'],
		[4, 'Computed from the description and aliases, never from data.'],
		[5, 'Policy filter: applied before search, so out-of-scope cards are never scored.'],
		[6, 'Follows the approved object; never leads it.'],
	];
	const nx = cx + cw + 36;
	notes.forEach(([i, n]) => {
		const fy = ys[i] - 4;
		d.line({ pts: [[cx + cw + 4, fy], [nx - 8, fy]], color: 'accent', dash: '3 3' });
		d.circle({ cx: nx - 4, cy: fy, r: 3, fill: 'accent' });
		d.text({ x: nx + 6, y: fy + 4, text: n, size: 12, color: 'body', maxW: R - nx - 6 });
	});
	return d;
}

// ---------------------------------------------------------------------------
// How the prompt finds the capability
// ---------------------------------------------------------------------------
function dMatch() {
	const d = new Diagram('semantic-match', W, 560,
		'How Priya\'s prompt finds the right capability',
		'Names first, then meaning, then the graph and the contract. Similarity proposes; the graph and the contract decide.');
	d.rect({ x: L, y: 80, w: CW, h: 44, fill: 'surface', stroke: 'border' });
	d.text({ x: L + 14, y: 107, text: '"Are nurse callbacks reducing ER visits for patients who message us about', size: 12.5, color: 'text' });
	const pre = '"Are nurse callbacks reducing ER visits for patients who message us about ';
	const hx = L + 14 + measure(pre, 12.5) / SAFETY + 6;
	d.rect({ x: hx - 3, y: 92, w: measure('medication side effects', 12.5, 700) + 6, h: 22, rx: 4, fill: 'greenSoft', stroke: 'green', sw: 1 });
	d.text({ x: hx, y: 107, text: 'medication side effects', size: 12.5, weight: 700, color: 'green' });
	d.text({ x: hx + measure('medication side effects', 12.5, 700) + 6, y: 107, text: '?"', size: 12.5, color: 'text' });
	// step 1
	d.badge({ cx: L + 11, cy: 154, n: 1, tone: 'green' });
	d.text({ x: L + 30, y: 159, text: 'Names first: an approved alias matches exactly', size: 13, weight: 700, color: 'text' });
	d.text({ x: L + 30, y: 179, text: '"medication side effects" → term card CAT-07. No vector involved: deterministic and auditable.', size: 12, color: 'body' });
	// step 2
	d.badge({ cx: L + 11, cy: 216, n: 2, tone: 'accent' });
	d.text({ x: L + 30, y: 221, text: 'Meaning next: the rest of the intent is embedded and compared with in-scope capability cards', size: 13, weight: 700, color: 'text' });
	d.text({ x: L + 30, y: 245, text: 'query vector for "are nurse callbacks reducing ER visits"', size: 11.5, color: 'muted' });
	d.vec({ x: L + 360, y: 232, values: [0.38, -0.1, 0.61, 0.12, -0.3, 0.49, 0.22, -0.02, 0.31, 0.55], cell: 22, h: 18, numbers: false });
	const tx = [L + 30, L + 296, L + 434, L + 528, L + 610];
	['Capability card', 'Semantic score', 'Lexical', 'Fused', 'Graph + contract'].forEach((h, i) => d.eyebrow({ x: tx[i], y: 284, text: h }));
	d.line({ pts: [[L + 24, 292], [R, 292]], color: 'border' });
	const rows = [
		['care.callback_er_change', 0.86, '#1', '#1', '✓ compares programs by clinic', 'green'],
		['care.er_visits_by_clinic', 0.74, '#2', '#2', '✕ no program comparison', 'red'],
		['care.callback_volume_by_clinic', 0.69, '#3', '#3', '✕ volume, not outcome', 'red'],
	];
	rows.forEach(([n, sc, lr, fr, g, tone], i) => {
		const y = 314 + i * 36;
		if (i === 0) d.rect({ x: L + 22, y: y - 18, w: CW - 22, h: 30, rx: 6, fill: 'greenSoft', stroke: 'none' });
		d.text({ x: tx[0], y, text: n, size: 12, weight: 600, color: 'text', mono: true });
		d.rect({ x: tx[1], y: y - 12, w: 90, h: 14, rx: 3, fill: 'surface2', stroke: 'none' });
		d.rect({ x: tx[1], y: y - 12, w: 90 * sc, h: 14, rx: 3, fill: i === 0 ? 'green' : 'borderStrong', stroke: 'none' });
		d.text({ x: tx[1] + 98, y, text: sc.toFixed(2), size: 11.5, weight: 700, color: 'text', mono: true });
		d.text({ x: tx[2], y, text: lr, size: 12, color: 'body' });
		d.text({ x: tx[3], y, text: fr, size: 12, weight: 700, color: 'text' });
		d.text({ x: tx[4], y, text: g, size: 11.5, weight: 600, color: tone });
	});
	const ry = 314 + 3 * 36;
	d.text({ x: tx[0], y: ry, text: 'care.readmission_risk_forecast', size: 12, color: 'borderStrong', mono: true });
	d.text({ x: tx[1], y: ry, text: 'never scored: out of scope for this purpose', size: 11.5, weight: 600, color: 'borderStrong' });
	// step 3
	d.badge({ cx: L + 11, cy: 474, n: 3, tone: 'accent' });
	d.text({ x: L + 30, y: 479, text: 'The graph and the contract decide', size: 13, weight: 700, color: 'text' });
	d.text({ x: L + 30, y: 499, text: 'A close score is not enough. The winner must measure the metric the prompt asked for (ER-visit change), allow the', size: 12, color: 'body' });
	d.text({ x: L + 30, y: 517, text: 'requested break-down (clinic), and fit every slot of its contract. Here only care.callback_er_change does.', size: 12, color: 'body' });
	d.text({ x: L, y: 546, text: 'Scores are illustrative. The agent never sees them: it receives card ids, alongside the signed package.', size: 11.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// A symbolic map of the two vector spaces: meaning as direction
// ---------------------------------------------------------------------------
function dSpace() {
	const d = new Diagram('vector-space-map', W, 500,
		'Meaning as direction: what an embedding looks like, symbolically',
		'Each item is an arrow in a space of meaning. A small angle means close meaning; cosine similarity is the cosine of that angle.');
	const pw = (CW - 24) / 2, py = 84, ph = 372, R0 = 132;
	const rad = (a) => (a * Math.PI) / 180;
	const tip = (ox, oy, ang, r) => [ox + r * Math.cos(rad(ang)), oy - r * Math.sin(rad(ang))];
	const panel = (px, tone, eyebrow, title) => {
		const tn = TONES[tone];
		d.rect({ x: px, y: py, w: pw, h: ph, fill: 'surface', stroke: tn.stroke, sw: 1.5 });
		d.eyebrow({ x: px + 14, y: py + 22, text: eyebrow, color: tn.stroke });
		d.text({ x: px + 14, y: py + 42, text: title, size: 13.5, weight: 700, color: 'text' });
		const ox = px + pw / 2, oy = py + 218;
		d.line({ pts: [[px + 24, oy], [px + pw - 24, oy]], color: 'border' });
		d.push((t) => `<path d="M${ox - R0},${oy} A${R0},${R0} 0 0 1 ${ox + R0},${oy}" fill="none" stroke="${t.border}" stroke-dasharray="2 5"/>`);
		return [ox, oy];
	};
	const arc = (ox, oy, a1, a2, r, color) => {
		const [x1, y1] = tip(ox, oy, a1, r), [x2, y2] = tip(ox, oy, a2, r);
		d.push((t) => `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} A${r},${r} 0 0 0 ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${t[color]}" stroke-width="2"/>`);
	};
	const legend = (x, y, rows) => rows.forEach(([n, tone, text, color], i) => {
		d.badge({ cx: x + 10, cy: y + i * 22 - 4, n, tone, r: 9 });
		d.text({ x: x + 26, y: y + i * 22, text, size: 11.5, color: color || 'body', mono: false });
	});

	// Left: patient messages
	const [ox, oy] = panel(L, 'amber', 'Data plane · restricted area', 'Portal messages, redacted');
	const dots = [[2, 47, 104, 'green'], [9, 57, 112, 'green'], [5, 68, 100, 'green'], [7, 22, 118, 'amber'], [8, 30, 106, 'amber'], [10, 150, 112, 'muted'], [6, 166, 100, 'muted']];
	for (const [n, a, r, c] of dots) {
		const [x, y] = tip(ox, oy, a, r);
		d.circle({ cx: x, cy: y, r: 8.5, fill: c });
		d.text({ x, y: y + 3.5, text: String(n), size: 9, weight: 700, color: 'bg', anchor: 'middle' });
	}
	const arrows = [['A', 40, 'green'], ['B', 78.7, 'green'], ['C', 133, 'accent']];
	for (const [k, a, c] of arrows) {
		const [x, y] = tip(ox, oy, a, R0);
		d.arrow({ pts: [[ox, oy], [x, y]], color: c, sw: 2.2 });
		const [bx, by] = tip(ox, oy, a, R0 + 18);
		d.badge({ cx: bx, cy: by, n: k, tone: c === 'green' ? 'green' : 'accent', r: 9.5 });
	}
	arc(ox, oy, 40, 78.7, 46, 'green');
	arc(ox, oy, 40, 133, 30, 'muted');
	d.circle({ cx: ox, cy: oy, r: 3, fill: 'text' });
	legend(L + 16, oy + 34, [
		['A', 'green', 'row 1 · dizzy on a new pill'],
		['B', 'green', 'row 3 · rash on an antibiotic'],
		['C', 'accent', 'row 4 · move an appointment'],
	]);
	d.text({ x: L + pw - 16, y: oy + 34, text: 'A · B   39°   cos 0.78', size: 11.5, weight: 700, color: 'green', anchor: 'end', mono: true });
	d.text({ x: L + pw - 16, y: oy + 56, text: 'A · C   93°   cos ≈ 0', size: 11.5, weight: 700, color: 'muted', anchor: 'end', mono: true });
	d.text({ x: L + 16, y: py + ph - 16, text: 'Dots: green side effects · amber parking · grey billing and records', size: 10.5, color: 'muted' });

	// Right: catalog cards and the query
	const rx = L + pw + 24;
	const [cx0, cy0] = panel(rx, 'accent', 'Knowledge Catalog · in scope only', 'Capability cards and a query');
	const sx = (cx0 + R0 * Math.cos(rad(130))).toFixed(1), sy = (cy0 - R0 * Math.sin(rad(130))).toFixed(1);
	d.push((t) => `<path d="M${cx0},${cy0} L${cx0 + R0},${cy0} A${R0},${R0} 0 0 0 ${sx},${sy} Z" fill="${t.accentSoft}" fill-opacity="0.75"/>`);
	const q = 72;
	const cards = [['1', q - 30.7, 'green'], ['2', q + 42.3, 'muted'], ['3', q - 46.4, 'muted']];
	for (const [n, a, c] of cards) {
		const [x, y] = tip(cx0, cy0, a, R0 - 4);
		d.arrow({ pts: [[cx0, cy0], [x, y]], color: c, sw: c === 'green' ? 2.2 : 1.5 });
		const [bx, by] = tip(cx0, cy0, a, R0 + 14);
		d.badge({ cx: bx, cy: by, n, tone: c === 'green' ? 'green' : 'card', r: 9 });
	}
	const [qx, qy] = tip(cx0, cy0, q, 104);
	d.arrow({ pts: [[cx0, cy0], [qx, qy]], color: 'accent', sw: 2.8 });
	d.label({ x: qx - 4, y: qy - 10, text: 'query', color: 'accent', size: 11, bg: 'accentSoft' });
	arc(cx0, cy0, q - 30.7, q, 54, 'green');
	const [ux, uy] = tip(cx0, cy0, 160, R0 - 4);
	d.line({ pts: [[cx0, cy0], [ux, uy]], color: 'borderStrong', dash: '3 4', sw: 1.4 });
	const [lbx, lby] = tip(cx0, cy0, 160, R0 + 14);
	d.badge({ cx: lbx, cy: lby, n: '✕', tone: 'red', r: 9 });
	d.circle({ cx: cx0, cy: cy0, r: 3, fill: 'text' });
	legend(rx + 16, cy0 + 34, [
		['1', 'green', 'callback_er_change   31° · cos 0.86', 'green'],
		['2', 'card', 'er_visits_by_clinic   42° · cos 0.74'],
		['3', 'card', 'callback_volume       46° · cos 0.69'],
		['✕', 'red', 'readmission_risk_forecast: outside scope', 'muted'],
	]);
	d.text({ x: rx + 16, y: py + ph - 16, text: 'Shaded: the space this purpose may search. Nothing outside it is scored.', size: 10.5, color: 'muted' });
	d.text({ x: W / 2, y: 482, text: 'Real embeddings have hundreds to thousands of dimensions; this map flattens them to two so the angles can be seen.', size: 11.5, color: 'muted', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// The math behind the privacy guardrail
// ---------------------------------------------------------------------------
function dMath() {
	const d = new Diagram('dp-math', W, 690,
		'The math behind the guardrail',
		'Four formulas carry the whole privacy treatment. Parameter values are illustrative; the privacy team sets them.');
	const MATH = "'Cambria Math', 'STIX Two Math', 'Latin Modern Math', Georgia, 'Times New Roman', serif";
	const sup = (str) => esc(str).replace(/\^\{([^}]*)\}/g, '<tspan baseline-shift="super" font-size="70%">$1</tspan>').replace(/_\{([^}]*)\}/g, '<tspan baseline-shift="sub" font-size="68%">$1</tspan>');
	const eq = (x, y, str, size = 16.5, color = 'text') => d.push((t) => `<text x="${x}" y="${y}" font-size="${size}" fill="${t[color]}" font-family="${MATH}" font-style="italic" xml:space="preserve">${sup(str)}</text>`);
	const cw = (CW - 16) / 2, ch = 248;
	const panel = (i, title, body) => {
		const x = L + (i % 2) * (cw + 16), y = 84 + Math.floor(i / 2) * (ch + 16);
		d.rect({ x, y, w: cw, h: ch, fill: 'card', stroke: 'border', shadow: true });
		d.badge({ cx: x + 26, cy: y + 26, n: i + 1, tone: 'accent' });
		d.text({ x: x + 44, y: y + 31, text: title, size: 14, weight: 700, color: 'text' });
		d.rect({ x: x + 14, y: y + 50, w: cw - 28, h: 92, rx: 8, fill: 'code', stroke: 'none' });
		body(x, y);
		return [x, y];
	};
	panel(0, 'The promise: ε-differential privacy', (x, y) => {
		eq(x + 30, y + 88, 'Pr[ M(D) ∈ S ]  ≤  e^{ε} · Pr[ M(D′) ∈ S ]');
		d.text({ x: x + 30, y: y + 120, text: 'D and D′ are any two datasets that differ by one patient', size: 11.5, color: 'muted' });
		d.text({ x: x + 16, y: y + 168, text: 'Whatever the release M publishes, it is almost equally likely with or without any one patient.', size: 12, color: 'body', maxW: cw - 32 });
		d.text({ x: x + 16, y: y + 214, text: 'ε = 1 per weekly release: e¹ ≈ 2.7. It adds up across weeks, so the budget is set per patient.', size: 12, weight: 600, color: 'accent', maxW: cw - 32 });
	});
	panel(1, 'Bound, then add noise: the Laplace mechanism', (x, y) => {
		eq(x + 30, y + 82, 'Δ = 2    (one thread per patient per week, in two counts)', 13.5);
		eq(x + 30, y + 112, 'c̃  =  c  +  Lap(b),     b = Δ / ε = 2');
		d.text({ x: x + 30, y: y + 134, text: 'c is the true count; c̃ is the only count that is ever published', size: 11.5, color: 'muted' });
		d.text({ x: x + 16, y: y + 168, text: 'Bounding contributions first is what makes Δ known. The noise is scaled to hide one patient, not a crowd.', size: 12, color: 'body', maxW: cw - 32 });
		d.text({ x: x + 16, y: y + 214, text: 'Typical noise per weekly cell: ± 2.8 (standard deviation √2·b). A weekly count of 77 might publish as 78.7.', size: 12, weight: 600, color: 'accent', maxW: cw - 32 });
	});
	panel(2, 'The cohort rule: a minimum crowd, at release', (x, y) => {
		eq(x + 30, y + 88, 'release an aggregate only if   ñ  ≥  τ ,    τ = 20');
		d.text({ x: x + 30, y: y + 120, text: 'ñ is the sum of noisy weekly cells, never the true count', size: 11.5, color: 'muted' });
		d.text({ x: x + 16, y: y + 168, text: 'The table keeps every noisy cell; the Gateway applies τ at release, at no extra budget.', size: 12, color: 'body', maxW: cw - 32 });
		d.text({ x: x + 16, y: y + 214, text: 'CL-47: 9 threads, noisy total 12.4 < 20  →  held back.', size: 12, weight: 600, color: 'amber', maxW: cw - 32 });
	});
	panel(3, 'The margin Priya sees', (x, y) => {
		eq(x + 30, y + 80, 'r̂ = ẽ / ñ ,      d̂ = r̂_{callback} − r̂_{standard}', 15);
		eq(x + 30, y + 114, 'margin ≈ ± 1.96 · √( Σ [ r(1−r)/n  +  k·2b^{2}/n^{2} ] )', 14.5);
		d.text({ x: x + 30, y: y + 134, text: 'sampling (threads as independent) + noise from k weekly cells', size: 11.5, color: 'muted' });
		d.text({ x: x + 16, y: y + 168, text: 'CL-12, last quarter: rates 8.0% vs 10.1%, n = 15,000 and 10,000, k = 13 weeks.', size: 12, color: 'body', maxW: cw - 32 });
		d.text({ x: x + 16, y: y + 214, text: 'd̂ = −2.1 points: sampling ± 0.73, noise ± 0.24, combined ± 0.77.', size: 12, weight: 600, color: 'green', maxW: cw - 32 });
	});
	d.box({ x: L, y: 84 + 2 * (ch + 16), w: CW, h: 56, tone: 'accent', title: 'Post-processing is free', body: 'Rates, changes, margins and repeated requests computed from the noisy table spend no additional privacy budget.', ts: 13.5, bs: 12, shadow: false });
	return d;
}

// ---------------------------------------------------------------------------
// 00 / 02 · The four questions: access, reason, act, remember
// One layout for the opening (hero) and the closing reprise, so they never drift.
// ---------------------------------------------------------------------------
function dPillars(mode = 'open') {
	const open = mode === 'open';
	const d = open
		? new Diagram('00-four-questions', W, 626,
			'Agents change the question governance must answer',
			'Access, reason, act, remember: four pillars, one policy engine, one rule beneath them all.')
		: new Diagram('02-four-questions-answered', W, 626,
			'The four questions, answered for Priya',
			'Three pillars built, one left open on purpose. The same rule held beneath all of them.');
	const gap = 12, colW = (CW - 3 * gap) / 4, xs = [0, 1, 2, 3].map((i) => L + i * (colW + gap));
	const cxs = xs.map((x) => x + colW / 2);
	// Row A
	let fanY;
	const lw = 300, rx = L + lw + 44;
	if (open) {
		const rw = R - rx;
		d.eyebrow({ x: L, y: 92, text: 'Today · built for people' });
		d.eyebrow({ x: rx, y: 92, text: 'Next · built for agents', color: 'accent' });
		d.box({ x: L, y: 100, w: lw, h: 76, tone: 'neutral', title: 'Can this user access this table?', body: 'A person or service account with a grant on a dataset, checked when a query starts', ts: 14, bs: 11.5, pad: 12 });
		d.arrow({ pts: [[L + lw + 8, 138], [rx - 8, 138]], color: 'accent', sw: 1.75 });
		d.box({ x: rx, y: 100, w: rw, h: 76, tone: 'accent', title: 'What context may an agent access, reason over, act on and remember?', body: 'An agent acting as a user: grants plus runtime controls on every call', ts: 14, bs: 11.5, pad: 12 });
		fanY = 176;
	} else {
		d.box({ x: L, y: 96, w: CW, h: 56, tone: 'accent', title: 'What context may an agent access, reason over, act on and remember?', body: "Priya's answer: two private numbers, an honest margin, one held-back clinic and a receipt", ts: 14, bs: 11.5, pad: 8 });
		fanY = 152;
	}
	// fan-out
	const busY = 196;
	d.line({ pts: [[open ? (rx + R) / 2 : W / 2, fanY], [open ? (rx + R) / 2 : W / 2, busY]], color: 'accent', sw: 1.5 });
	d.line({ pts: [[cxs[0], busY], [cxs[3], busY]], color: 'accent', sw: 1.5 });
	cxs.forEach((cx, i) => d.arrow({ pts: [[cx, busY], [cx, 212]], color: i === 3 ? 'amber' : 'accent', sw: 1.5, dash: i === 3 ? '4 3' : undefined }));
	// columns
	const cols = [
		{ verb: 'Access', pillar: 'Purpose', what: 'What it asks for · intent-bound access',
			q: 'Is this access justified for this task, this agent and the user it acts for, right now?',
			built: 'Context Broker checks identity, authorization and purpose · signed package · authorized subgraph · only a human widens a purpose',
			chips: ['Context Broker', 'signed package', 'subgraph'], status: ['Built here', 'accent'] },
		{ verb: 'Reason', pillar: 'Trust', what: 'What it relies on · fit data, honest answers',
			q: 'Is the data behind the answer fit to rely on today, and does the answer say how far?',
			built: 'Quality System verdict and lease · quality floor at release · tier and margin · lineage on the receipt',
			chips: ['verdict + lease', 'quality floor', 'margin + tier'], status: ['Built here + companion post', 'purple'] },
		{ verb: 'Act', pillar: 'Capabilities', what: 'How it interacts · bounded tools, not raw data',
			q: 'Does it reach data only through bounded, owner-approved tools? Here, every tool reads.',
			built: 'Capability contracts: verified, composed, live · cards in the graph · Data Access Gateway stands in as the caller',
			chips: ['contracts', 'cards', 'Gateway'], status: ['Built here', 'accent'] },
		{ verb: 'Remember', pillar: 'Memory', what: 'What it retains · time-bounded recall',
			q: 'Can it keep references without leaking data, and check permission again on recall?',
			built: 'Handed on, not built: labels with purpose and expiry · receipts · every memory write a governed release',
			chips: [{ text: 'agent stack · future paper', tone: 'amber' }], status: ['Open · future paper', 'amber'] },
	];
	let chipBottom = 0;
	cols.forEach((c, i) => {
		const x = xs[i], mem = i === 3, dash = mem ? '4 3' : undefined;
		// verb strip
		d.box({ x, y: 214, w: colW, h: 30, tone: mem ? 'amber' : 'strong', title: c.verb.toUpperCase(), ts: 12.5, pad: 4, dash, rx: 8 });
		// pillar
		d.box({ x, y: 252, w: colW, h: 62, tone: mem ? 'neutral' : 'accent', title: c.pillar, body: c.what, badge: i + 1, align: 'left', ts: 14, bs: 11, pad: 10, dash });
		// question or what was built
		d.box({ x, y: 322, w: colW, h: 108, tone: 'card', body: open ? c.q : c.built, align: 'left', valign: 'top', bs: open ? 12 : 11.5, pad: 12, dash, shadow: !mem });
		// mechanisms / status
		if (open) {
			d.eyebrow({ x: x + 2, y: 452, text: mem ? 'Out of scope here' : 'Built with', color: mem ? 'amber' : 'muted' });
			chipBottom = Math.max(chipBottom, 460 + d.chips({ x, y: 460, maxW: colW, items: c.chips.map((t) => (typeof t === 'string' ? { text: t, tone: 'accent' } : t)), size: 10.5, h: 20, mono: false }));
		} else {
			d.eyebrow({ x: x + 2, y: 452, text: 'Status', color: 'muted' });
			d.chips({ x, y: 460, maxW: colW, items: [{ text: c.status[0], tone: c.status[1] }], size: 10.5, h: 20, mono: false });
		}
	});
	// cross-cutting band (pillars 1 to 3), dashed over memory
	if (chipBottom > 514) throw new Error(`dPillars: chips end at ${chipBottom}, past the band`);
	const by = 526, bh = 32, bEnd = xs[3] - gap / 2;
	d.rect({ x: L, y: by, w: bEnd - L, h: bh, fill: 'surface2', stroke: 'border', rx: 8, sw: 1 });
	d.rect({ x: xs[3], y: by, w: colW, h: bh, fill: 'none', stroke: 'amber', rx: 8, sw: 1, dash: '4 3' });
	d.text({ x: (L + bEnd) / 2, y: by + 20.5, text: 'Built here for all three: identity and delegation · one policy engine · broker and Gateway enforce · receipts', size: 11.5, color: 'body', anchor: 'middle', weight: 600 });
	d.text({ x: cxs[3], y: by + 20.5, text: 'agent stack', size: 11.5, color: 'amber', anchor: 'middle', weight: 600 });
	// boundary rule
	d.rect({ x: L, y: 568, w: CW, h: 40, fill: 'accent', stroke: 'accent', rx: 10, sw: 1 });
	d.text({ x: W / 2, y: 593, text: 'Boundary rule: data stays in the data plane. Only knowledge about the data and differentially private answers cross.', size: 12.5, weight: 700, color: 'onStrong', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 01 · From a platform for people to an estate for agents (the foundation kept)
// ---------------------------------------------------------------------------
function dHero() {
	const d = new Diagram('01-foundation-kept', W, 660,
		'From a data platform for people to a data estate for agents',
		'Every layer above the foundation changes. The foundation stays. That pivot is what this post builds.');
	const lx = L, tx = L + 122, tw = 268, ax = tx + tw + 42, aw = R - ax;
	const rows = [
		['Reader', 'A person who interprets and decides', 'An agent acting as a user: it reasons, acts and remembers'],
		['Question', 'Can this user access this table?', 'What context may it access, reason over, act on and remember?'],
		['Interface', 'Tables and SQL', 'Capabilities: named, owner-approved contracts'],
		['Meaning', 'A catalog people browse', 'Cards and a knowledge graph, scoped before search'],
		['Control', 'Once, when a query starts', 'Policy enforced on every call, by purpose, run as the caller'],
		['Release', 'Rows', 'Meaning and differentially private answers only'],
		['After release', 'Whatever a person remembers', 'Labelled with purpose and lineage for the agent layer'],
	];
	const hy = 104, py = 134, rh = 54, pad = 6, ph = rows.length * rh + pad * 2;
	// headers
	d.eyebrow({ x: tx + 16, y: hy, text: 'Today · built for people', color: 'muted' });
	d.text({ x: tx + 16, y: hy + 20, text: 'Role-based access to tables', size: 14.5, weight: 700, color: 'body' });
	d.eyebrow({ x: ax + 18, y: hy, text: 'Next · built for agents', color: 'accent' });
	d.text({ x: ax + 18, y: hy + 20, text: 'Governed capabilities over private data', size: 14.5, weight: 700, color: 'text' });
	// panels
	d.rect({ x: tx, y: py, w: tw, h: ph, fill: 'surface', stroke: 'border', rx: 14, sw: 1 });
	d.rect({ x: ax, y: py, w: aw, h: ph, fill: 'accentSoft', stroke: 'accent', rx: 14, sw: 1.25 });
	const line = (txt, x, cy, size, weight, color, maxW) => {
		const parts = maxW ? wrap(txt, maxW, size, weight) : String(txt).split('\n');
		const lh = size * 1.4, y0 = cy - ((parts.length - 1) * lh) / 2 + size * 0.36;
		parts.forEach((pt, i) => d.text({ x, y: y0 + i * lh, text: pt, size, weight, color }));
	};
	rows.forEach(([lbl, today, next], i) => {
		const y = py + pad + i * rh, cy = y + rh / 2;
		if (i > 0) {
			d.line({ pts: [[tx + 16, y], [tx + tw - 16, y]], color: 'border', sw: 1 });
			d.line({ pts: [[ax + 18, y], [ax + aw - 18, y]], color: 'accent', sw: 0.6 });
		}
		line(lbl, lx, cy, 12.5, 700, 'muted');
		line(today, tx + 16, cy, 12.5, 400, 'body');
		d.arrow({ pts: [[tx + tw + 10, cy], [ax - 10, cy]], color: 'accent', sw: 1.75 });
		line(next, ax + 18, cy, 12.5, 600, 'text', aw - 36);
	});
	// foundation
	const fy = py + ph + 18;
	d.rect({ x: tx, y: fy, w: R - tx, h: 56, fill: 'amberSoft', stroke: 'amber', rx: 12, sw: 1.25 });
	line('Foundation', lx, fy + 28, 12.5, 700, 'amber');
	d.text({ x: tx + 16, y: fy + 23, text: 'KEPT, NOT REPLACED', size: 10, weight: 700, color: 'amber', spacing: 0.8 });
	d.text({ x: tx + 16, y: fy + 43, text: 'patient data in the data plane  ·  registry  ·  access approval  ·  per-query enforcement  ·  audit', size: 12.5, color: 'text' });
	// how
	const hwy = fy + 56 + 34;
	line('How', lx, hwy, 12.5, 700, 'muted');
	const items = [['Build the path once: eleven bricks', 'accent'], ['Govern every ask at run time', 'accent'], ['Raw data never leaves', 'red']];
	let x = tx + 16;
	items.forEach(([t, c], i) => {
		d.text({ x, y: hwy + 4.5, text: t, size: 13, weight: 700, color: c });
		x += measure(t, 13, 700) + 14;
		if (i < items.length - 1) { d.circle({ cx: x, cy: hwy, r: 2.2, fill: 'borderStrong' }); x += 14; }
	});
	return d;
}

// ---------------------------------------------------------------------------
// 28 · The authorized subgraph: identity + purpose + policy
// ---------------------------------------------------------------------------
function dSubgraph() {
	const d = new Diagram('28-authorized-subgraph', W, 540,
		'Each agent sees a subgraph of the catalog, not a list of approved questions',
		'Owners approve reusable parts and permitted compositions. Policy carves out what this agent may discover and call.');
	// formula row
	const fy = 84, fh = 46, bw = 150;
	const parts = [['Agent identity', 'quality insights agent v3'], ['Purpose', 'care_program_quality_review'], ['Policy', 'grants, consent, rules now']];
	parts.forEach(([t, b], i) => {
		const x = L + i * (bw + 26);
		d.box({ x, y: fy, w: bw, h: fh, tone: 'card', title: t, body: b, ts: 12.5, bs: 10.5, pad: 6 });
		d.text({ x: x + bw + 13, y: fy + fh / 2 + 6, text: i < 2 ? '+' : '=', size: 18, weight: 700, color: 'muted', anchor: 'middle' });
	});
	const sx = L + 3 * (bw + 26);
	d.box({ x: sx, y: fy, w: R - sx, h: fh, tone: 'strong', title: 'Authorized subgraph', body: 'versioned, written into every receipt', ts: 13.5, bs: 11, pad: 6 });

	// graph
	const lx = L, c = [L + 112, L + 282, L + 452], nw = 150, nh = 38;
	const rows = [['Capability', 168], ['Metric', 240], ['Dimension', 312], ['Data product', 384]];
	// region
	d.rect({ x: c[0] - 12, y: 150, w: nw * 2 + 44, h: 290, fill: 'accentBand', stroke: 'accent', dash: '5 4', rx: 14, sw: 1.25 });
	d.text({ x: c[0] - 2, y: 434, text: 'Authorized subgraph for this agent and purpose', size: 11, weight: 700, color: 'accent' });
	rows.forEach(([k, y]) => d.text({ x: lx, y: y + nh / 2 + 4, text: k.toUpperCase(), size: 10, weight: 700, color: 'muted', spacing: 0.6 }));
	const node = (col, row, text, kind = 'in') => {
		const x = c[col], y = rows[row][1];
		const tone = kind === 'in' ? 'accent' : kind === 'new' ? 'amber' : 'neutral';
		d.box({ x, y, w: nw, h: nh, tone, title: text, ts: 11.5, pad: 6, mono: false, dash: kind === 'hidden' || kind === 'new' ? '4 3' : undefined, shadow: kind === 'in' });
		return { x, y, cx: x + nw / 2, top: y, bot: y + nh, l: x, r: x + nw, cy: y + nh / 2 };
	};
	// edges first so nodes sit on top
	const cxs = c.map((x) => x + nw / 2), ry = rows.map(([, y]) => y);
	const e = (pts, color = 'accent', dash) => d.line({ pts, color, dash, sw: 1.4 });
	e([[cxs[0], ry[0] + nh], [cxs[0], ry[1]]]);
	e([[cxs[1], ry[0] + nh], [cxs[1], ry[0] + nh + 10], [cxs[0] + 30, ry[0] + nh + 10], [cxs[0] + 30, ry[1]]]);
	e([[cxs[1], ry[0] + nh], [cxs[1], ry[1]]]);
	e([[cxs[0], ry[1] + nh], [cxs[0], ry[2]]]);
	e([[cxs[0], ry[2] + nh], [cxs[0], ry[3]]]);
	e([[cxs[2], ry[0] + nh], [cxs[2], ry[1]]], 'borderStrong', '3 3');
	// blocked edge: metric -> drug class
	d.line({ pts: [[c[0] + nw - 20, ry[1] + nh], [c[1] + 20, ry[2]]], color: 'red', dash: '4 3', sw: 1.5 });
	// proposed new edge: gold table -> pharmacy claims
	d.line({ pts: [[c[0] + nw, ry[3] + nh / 2], [c[2], ry[3] + nh / 2]], color: 'amber', dash: '4 3', sw: 1.5 });

	node(0, 0, 'care.callback_er_change');
	node(1, 0, 'care.er_visits_by_clinic');
	node(2, 0, 'readmission_forecast', 'hidden');
	node(0, 1, 'ER visit rate, 14 days');
	node(1, 1, 'Thread volume');
	node(2, 1, 'Readmission rate', 'hidden');
	node(0, 2, 'Clinic');
	node(1, 2, 'Drug class');
	node(2, 2, 'Patient age band', 'hidden');
	node(0, 3, 'callback_er_weekly');
	node(2, 3, 'pharmacy_claims', 'new');
	d.label({ x: (c[0] + nw + c[1]) / 2, y: (ry[1] + nh + ry[2]) / 2 + 4, text: '✕ not composable', color: 'red', bg: 'redSoft', size: 10.5 });
	d.label({ x: c[1] + nw / 2, y: ry[3] + nh / 2 + 4.5, text: 'new edge: impact check', color: 'amber', bg: 'amberSoft', size: 10.5 });
	d.text({ x: c[2] + nw / 2, y: 160, text: 'outside: not shown, not counted', size: 10.5, color: 'muted', anchor: 'middle', weight: 600 });

	// rules panel
	const px = c[2] + nw + 22, pw = R - px;
	const rules = [
		['Nodes do not imply edges', 'Seeing two concepts never grants combining them.', 'red'],
		['Three checks, in order', 'Structure, then meaning, then policy. Passing one says nothing about the next.', 'accent'],
		['Growth needs approval', 'A new edge runs a policy-impact analysis before any subgraph can widen.', 'amber'],
	];
	rules.forEach(([t, b, tone], i) => d.box({ x: px, y: 150 + i * 104, w: pw, h: 98, tone, title: t, body: b, badge: i + 1, align: 'left', valign: 'top', ts: 12, bs: 11, pad: 10 }));
	d.text({ x: L, y: 494, text: 'Knowledge graph: what exists and how it relates.  Capability: what can be done.  Policy: who may do it, for which purpose, now.', size: 11.5, color: 'body' });
	d.text({ x: L, y: 520, text: 'A new question needs a new capability only when it needs a new part.', size: 12.5, weight: 700, color: 'accent' });
	return d;
}

// ---------------------------------------------------------------------------
// 29 · Five authorization questions: acquire, derive, retain, share, act
// ---------------------------------------------------------------------------
function dFiveQuestions() {
	const d = new Diagram('29-five-questions', W, 458,
		'Releasing the answer is not the end: five authorization questions, not one',
		'Followed on Priya\'s answer. Each step is its own decision, made at the moment it happens.');
	const bw = 148, gap = 16, xs = [0, 1, 2, 3, 4].map((i) => L + i * (bw + gap));
	const stages = [
		['Acquire', 'What may it learn?', 'Authorized subgraph, capability, Gateway, private release', 'CL-12: −2.1 ± 0.8 points'],
		['Derive', 'What may it conclude?', 'Metric contracts, composition checks, release ledger', '"strongest at one clinic"'],
		['Retain', 'What may it keep?', 'Agent layer, against the answer\'s labels', 'kept until the label\'s expiry'],
		['Share', 'Whom may it tell?', 'Agent layer: a release guard on every message and handoff', 'Priya ✓   vendor email ✕'],
		['Act', 'What may it do in the world?', 'Agent layer: action authorization, separate from read', 'Expand callbacks: a person approves'],
	];
	// brackets
	const by = 96;
	const bracket = (x1, x2, text, color) => {
		d.line({ pts: [[x1, by + 10], [x1, by], [x2, by], [x2, by + 10]], color, sw: 1.5 });
		d.label({ x: (x1 + x2) / 2, y: by + 4, text, color, size: 11, bg: 'bg' });
	};
	bracket(xs[0] + 6, xs[1] + bw - 6, 'Built in this post', 'accent');
	bracket(xs[2] + 6, xs[4] + bw - 6, 'Agent layer: judged against the answer\'s labels', 'amber');
	stages.forEach(([t, q, g, ex], i) => {
		const tone = i < 2 ? 'accent' : 'amber';
		const x = xs[i];
		d.box({ x, y: 122, w: bw, h: 66, tone, title: t, body: q, badge: i + 1, ts: 14, bs: 11.5, pad: 8 });
		if (i < 4) d.arrow({ pts: [[x + bw + 2, 155], [x + bw + gap - 2, 155]], color: i < 1 ? 'accent' : 'amber', sw: 1.5 });
		d.eyebrow({ x: x + 4, y: 214, text: 'Governed by' });
		d.box({ x, y: 222, w: bw, h: 76, tone: 'card', body: g, bs: 11.5, pad: 9, align: 'left', valign: 'top' });
		d.eyebrow({ x: x + 4, y: 322, text: 'On Priya\'s answer' });
		d.box({ x, y: 330, w: bw, h: 52, tone: i >= 2 ? 'amber' : 'code', body: ex, bs: 11, pad: 9, align: 'left', valign: 'top', shadow: false });
	});
	d.rect({ x: L, y: 398, w: CW, h: 42, fill: 'accent', stroke: 'accent', rx: 10 });
	d.text({ x: L + CW / 2, y: 424, text: 'Permission to read is not permission to act in the world. Every outbound step is a governed release.', size: 13, weight: 700, color: 'onStrong', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 30 · Two gateways, one policy engine
// ---------------------------------------------------------------------------
function dTwoGateways() {
	const d = new Diagram('30-two-gateways', W, 776,
		'The runtime enforcement front door, and the data\'s only door',
		'Every agent call lands on the broker first: identity, authorization and purpose. The Gateway then decides again, authoritatively.');
	const bx = L, pw = 300, dx = R - pw, py = 150, ph = 504;
	// agent
	d.box({ x: bx, y: 84, w: pw, h: 44, tone: 'card', title: 'AI agent', body: 'decides what to call: catalog, quality or data', ts: 12.5, bs: 11, pad: 5 });
	d.arrow({ pts: [[bx + pw / 2, 128], [bx + pw / 2, py - 2]], color: 'accent' });
	const panel = (x, tone, title, eyebrow, sub, steps, foot, gap) => {
		d.rect({ x, y: py, w: pw, h: ph, fill: tone === 'strong' ? 'accentBand' : 'accentSoft', stroke: 'accent', rx: 14, sw: tone === 'strong' ? 2 : 1.25, shadow: true });
		d.text({ x: x + 18, y: py + 28, text: title, size: 16, weight: 700, color: 'text' });
		d.eyebrow({ x: x + 18, y: py + 48, text: eyebrow, color: 'accent' });
		const sh = d.text({ x: x + 18, y: py + 66, text: sub, size: 11.5, color: 'muted', maxW: pw - 36 });
		let y = py + 66 + sh + 22;
		steps.forEach(([t, b, chips], i) => {
			d.badge({ cx: x + 28, cy: y - 4, n: i + 1, tone: 'accent' });
			d.text({ x: x + 46, y, text: t, size: 13, weight: 700, color: 'text' });
			let h = 4;
			if (b) h = d.text({ x: x + 46, y: y + 17, text: b, size: 11.5, color: 'body', maxW: pw - 62 });
			if (chips) h += d.chips({ x: x + 46, y: y + 8 + h, maxW: pw - 62, items: chips, size: 10.5, h: 20, mono: false }) + 6;
			y += 20 + h + gap;
		});
		const fl = wrap(foot, pw - 36, 11.5, 700).length;
		d.text({ x: x + 18, y: py + ph - 14 - (fl - 1) * 16, text: foot, size: 11.5, weight: 700, color: 'accent', maxW: pw - 36 });
	};
	panel(bx, 'accent', 'Context Broker', "Runtime enforcement front door", 'Every agent call lands here first. A stateless API gateway, like Azure APIM, AWS API Gateway or Apigee', [
		['Authenticate', "the agent's token and the user it acts for"],
		['Authorize', 'ask policy: may it make this call, now?'],
		['Verify purpose', 'ask policy: is the call inside its declared purpose?'],
		['Enforce and forward', 'the call, carrying the policy decision, to the service the agent addressed', [{ text: 'Knowledge Catalog', tone: 'accent' }, { text: 'Quality System', tone: 'accent' }, { text: 'Data Access Gateway', tone: 'accent' }]],
		['Pass back', 'the response, unchanged; each service applies the decision itself'],
	], 'Chooses nothing, keeps nothing. The agent decides what to call.', 6);
	panel(dx, 'strong', 'Data Access Gateway', "Faces the data · the only door", 'The only component that can execute against the data plane', [
		['Verify', 'the package signature; trust nothing upstream'],
		['Stand in as the caller', 'execute as Priya via the agent, never a service account'],
		['Authorize, authoritatively', 'this exact query and this exact release'],
		['Run the capability', null, [{ text: 'Verified SQL', tone: 'green' }, { text: 'Composed NLQ', tone: 'amber' }, { text: 'Live API', tone: 'accent' }]],
		['Release privately', 'held back · margin · quality · label · receipt'],
	], 'Touches data only here, and only as the caller.', 8);
	// policy engine in the middle
	const mx = bx + pw + 36, mw = dx - mx - 36;
	d.box({ x: mx, y: 300, w: mw, h: 92, tone: 'card', title: 'Policy engine', body: 'one decision point', ts: 13, bs: 11, pad: 8 });
	d.arrow({ pts: [[bx + pw + 2, 330], [mx - 2, 330]], color: 'muted', tail: true });
	d.arrow({ pts: [[dx - 2, 362], [mx + mw + 2, 362]], color: 'muted', tail: true });
	d.label({ x: mx + mw / 2, y: 420, text: 'asked on every call', color: 'muted', size: 10.5 });
	// broker -> gateway and back
	d.arrow({ pts: [[bx + pw + 2, 206], [dx - 2, 206]], color: 'accent', sw: 1.75 });
	d.label({ x: (bx + pw + dx) / 2, y: 200, text: 'call, decision enforced', color: 'accent', size: 11 });
	d.arrow({ pts: [[dx - 2, 246], [bx + pw + 2, 246]], color: 'muted', dash: '5 4' });
	d.label({ x: (bx + pw + dx) / 2, y: 240, text: 'private answer', color: 'muted', size: 11 });
	// services below the broker, data plane below the gateway
	const sy = py + ph + 22;
	d.box({ x: bx, y: sy, w: 144, h: 46, tone: 'accent', title: 'Knowledge Catalog', body: 'meaning, never data', ts: 12, bs: 10.5, pad: 5 });
	d.box({ x: bx + 156, y: sy, w: 144, h: 46, tone: 'accent', title: 'Quality System', body: 'quality and trust', ts: 12, bs: 10.5, pad: 5 });
	d.arrow({ pts: [[bx + 72, py + ph + 2], [bx + 72, sy - 2]], color: 'muted', tail: true });
	d.arrow({ pts: [[bx + 228, py + ph + 2], [bx + 228, sy - 2]], color: 'muted', tail: true });
	d.box({ x: dx, y: sy, w: pw, h: 46, tone: 'card', title: 'Data plane', body: 'patient data stays here', ts: 12, bs: 10.5, pad: 5 });
	d.arrow({ pts: [[dx + pw / 2, py + ph + 2], [dx + pw / 2, sy - 2]], color: 'accent', tail: true });
	d.text({ x: W / 2, y: 758, text: 'Neither gateway makes policy; both enforce it. Two doors, checked independently, one rulebook.', size: 13, weight: 700, color: 'accent', anchor: 'middle' });
	return d;
}


// ---------------------------------------------------------------------------
// 31 · The promise, as two curves (Laplace densities on neighbouring datasets)
// ---------------------------------------------------------------------------
function dLaplace() {
	const d = new Diagram('31-two-curves', W, 540,
		'The promise, as two curves',
		'One count, with and without one patient. Laplace noise with b = Δ / ε = 2, so ε = 1.');
	const px0 = L + 30, px1 = L + 470, py0 = 140, py1 = 410, x0 = 66, x1 = 90, fmax = 0.27, b = 2;
	const X = (v) => px0 + ((v - x0) / (x1 - x0)) * (px1 - px0);
	const Y = (f) => py1 - (f / fmax) * (py1 - py0);
	const lap = (v, mu) => Math.exp(-Math.abs(v - mu) / b) / (2 * b);
	const curve = (mu) => { const pts = []; for (let v = x0; v <= x1 + 1e-9; v += 0.1) pts.push([X(v), Y(lap(v, mu))]); return pts; };
	const area = (mu) => `M${X(x0).toFixed(1)},${py1} ` + curve(mu).map(([x, y]) => `L${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + ` L${X(x1).toFixed(1)},${py1} Z`;
	const stroke = (mu) => curve(mu).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
	d.rect({ x: L, y: 92, w: 500, h: 380, fill: 'surface', stroke: 'border', rx: 12 });
	d.path({ d: area(77), fill: 'accent', stroke: 'none', opacity: 0.14 });
	d.path({ d: area(79), fill: 'amber', stroke: 'none', opacity: 0.14 });
	d.path({ d: stroke(77), stroke: 'accent', sw: 2 });
	d.path({ d: stroke(79), stroke: 'amber', sw: 2 });
	d.line({ pts: [[px0, py1], [px1, py1]], color: 'borderStrong' });
	[70, 74, 77, 79, 82, 86, 90].forEach((v) => {
		d.line({ pts: [[X(v), py1], [X(v), py1 + 5]], color: 'borderStrong' });
		d.text({ x: X(v), y: py1 + 19, text: String(v), size: 11, color: 'muted', anchor: 'middle' });
	});
	d.text({ x: (px0 + px1) / 2, y: py1 + 38, text: 'published count', size: 11.5, color: 'muted', anchor: 'middle' });
	d.label({ x: X(72.6), y: Y(0.23), text: 'D: without, c = 77', color: 'accent', bg: 'surface' });
	d.label({ x: X(83.6), y: Y(0.23), text: 'D′: with, c = 79', color: 'amber', bg: 'surface' });
	// markers
	const mark = (v, txt, color) => {
		d.line({ pts: [[X(v), py1], [X(v), Y(Math.max(lap(v, 77), lap(v, 79))) - 4]], color, dash: '3 3', sw: 1.25 });
		d.circle({ cx: X(v), cy: Y(lap(v, 77)), r: 3.5, fill: 'accent' });
		d.circle({ cx: X(v), cy: Y(lap(v, 79)), r: 3.5, fill: 'amber' });
		d.label({ x: X(v), y: Y(Math.max(lap(v, 77), lap(v, 79))) - 12, text: txt, color, bg: 'surface' });
	};
	mark(78, 'ratio 1.0', 'text');
	mark(83, 'ratio e¹ ≈ 2.7', 'red');
	d.text({ x: L + 16, y: 116, text: 'probability of each output', size: 11, color: 'muted' });
	// right panel
	const rx = L + 524, rw = R - rx;
	d.rect({ x: rx, y: 92, w: rw, h: 380, fill: 'card', stroke: 'border', rx: 12, shadow: true });
	d.eyebrow({ x: rx + 16, y: 116, text: 'Read it as an engineer' });
	const items = [
		['The curves overlap almost everywhere', 'Any single output is plausible under both datasets, so seeing it reveals little about the patient.'],
		['The ratio is capped, everywhere', 'Between the centers it falls toward 1. Beyond them it reaches e^ε, here 2.7. That cap is the definition.'],
		['Noise is set by the bound, not the data', 'b = Δ / ε. A larger group gets no more noise; a larger bound gets more.'],
		['ε is a policy choice', 'A 2.7× cap on the odds is meaningful, not absolute. The privacy team sets ε and publishes it.'],
	];
	let iy = 136;
	items.forEach(([h, b2], i) => {
		d.badge({ cx: rx + 26, cy: iy + 6, n: i + 1, tone: 'accent', r: 9 });
		const th = d.text({ x: rx + 42, y: iy + 10, text: h, size: 12, weight: 700, color: 'text', maxW: rw - 56, lh: 1.3 });
		const used = d.text({ x: rx + 42, y: iy + 10 + th + 2, text: b2, size: 11.5, color: 'body', maxW: rw - 56 });
		iy += 10 + th + used + 8;
	});
	d.text({ x: L, y: 500, text: 'For the picture, the patient\'s whole bound Δ = 2 sits on one count. In the real release it is split across threads and ER visits, with at most the same total effect.', size: 11.5, color: 'muted', maxW: CW });
	return d;
}

// ---------------------------------------------------------------------------
// 32 · Noise is fixed; the group is not
// ---------------------------------------------------------------------------
function dNoiseScale() {
	const d = new Diagram('32-noise-is-fixed', W, 486,
		'The noise is the same size; the group is not',
		'Relative noise on a quarterly total (13 weekly cells), by group size. Both axes are logarithmic.');
	const px0 = L + 64, px1 = R - 20, py0 = 104, py1 = 384;
	const lx0 = Math.log10(5), lx1 = Math.log10(30000), ly0 = Math.log10(0.0003), ly1 = Math.log10(3);
	const X = (n) => px0 + ((Math.log10(n) - lx0) / (lx1 - lx0)) * (px1 - px0);
	const Y = (r) => py1 - ((Math.log10(r) - ly0) / (ly1 - ly0)) * (py1 - py0);
	const sd = Math.sqrt(13) * Math.SQRT2 * 2; // ≈ 10.2 threads
	d.rect({ x: px0, y: py0, w: X(20) - px0, h: py1 - py0, fill: 'amberSoft', stroke: 'none', rx: 0 });
	d.text({ x: px0 + 8, y: py1 - 26, text: 'usually held back', size: 11, weight: 700, color: 'amber' });
	d.text({ x: px0 + 8, y: py1 - 11, text: 'rule uses the noisy total', size: 11, color: 'amber' });
	[10, 100, 1000, 10000].forEach((n) => {
		d.line({ pts: [[X(n), py0], [X(n), py1]], color: 'border', dash: '2 4' });
		d.text({ x: X(n), y: py1 + 18, text: n.toLocaleString('en-US'), size: 11, color: 'muted', anchor: 'middle' });
	});
	[[1, '100%'], [0.1, '10%'], [0.01, '1%'], [0.001, '0.1%']].forEach(([r, t]) => {
		d.line({ pts: [[px0, Y(r)], [px1, Y(r)]], color: 'border', dash: '2 4' });
		d.text({ x: px0 - 8, y: Y(r) + 4, text: t, size: 11, color: 'muted', anchor: 'end' });
	});
	d.line({ pts: [[px0, py1], [px1, py1]], color: 'borderStrong' });
	d.line({ pts: [[px0, py0], [px0, py1]], color: 'borderStrong' });
	d.text({ x: (px0 + px1) / 2, y: py1 + 38, text: 'count in the group, last quarter', size: 11.5, color: 'muted', anchor: 'middle' });
	d.text({ x: L, y: py0 - 10, text: 'noise ÷ count', size: 11, color: 'muted' });
	const pts = []; for (let n = 5; n <= 30000; n *= 1.1) pts.push([X(n), Y(sd / n)]);
	d.path({ d: pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' '), stroke: 'accent', sw: 2.25 });
	const pt = (n, txt, color, dx = 10, dy = -10, anchor = 'start') => {
		d.circle({ cx: X(n), cy: Y(sd / n), r: 5, fill: color });
		d.label({ x: X(n) + dx, y: Y(sd / n) + dy, text: txt, color, anchor, bg: 'bg' });
	};
	pt(9, 'CL-47 · 9 threads · ±113%', 'amber', 12, -6);
	pt(20, 'τ = 20 · ±51%', 'muted', 12, -4);
	pt(1010, 'CL-12 standard ER visits · ±1.0%', 'text', 12, -6);
	pt(15000, 'CL-12 callback threads · ±0.07%', 'green', -10, -14, 'end');
	d.text({ x: L, y: 452, text: `Every quarterly total carries noise of about ±${sd.toFixed(1)} threads (one standard deviation: √13 × √2 × b), whatever the group size.`, size: 12, weight: 600, color: 'text', maxW: CW });
	d.text({ x: L, y: 472, text: 'On a large group that is invisible. On a small group it is the whole number, which is exactly where re-identification risk lives.', size: 11.5, color: 'muted', maxW: CW });
	return d;
}

// ---------------------------------------------------------------------------
// 33 · One account per patient: what a quarter spends
// ---------------------------------------------------------------------------
function dBudget() {
	const d = new Diagram('33-one-account', W, 430,
		'One privacy account per patient, many ways to spend it',
		'An illustrative quarter. Every release charges every patient it could include, present or not.');
	const cap = 30, bx0 = L + 4, bx1 = R - 4, by = 118, bh = 46;
	const X = (e) => bx0 + (e / cap) * (bx1 - bx0);
	d.rect({ x: bx0, y: by, w: bx1 - bx0, h: bh, fill: 'surface', stroke: 'borderStrong', rx: 8, dash: '4 4' });
	let e = 0;
	const seg = (w, fill, op) => { d.rect({ x: X(e) + 1, y: by + 3, w: X(e + w) - X(e) - 2, h: bh - 6, fill, stroke: 'none', rx: 4, opacity: op }); e += w; };
	for (let i = 0; i < 13; i++) seg(1, 'accent', 0.85);
	const s1 = e; for (let i = 0; i < 4; i++) seg(0.5, 'purple', 0.8);
	const s2 = e; seg(13, 'amber', 0.75);
	const used = e;
	[[0, 13, 'accent', '13 weekly builds · ε = 1 each'], [s1, s2, 'purple', '4 DP-service queries'], [s2, used, 'amber', 'Rebuild of history after classifier v2 · 13']].forEach(([a, b2, c, t], i) => {
		d.line({ pts: [[X(a) + 2, by + bh + 8], [X(b2) - 2, by + bh + 8]], color: c, sw: 2 });
		d.text({ x: (X(a) + X(b2)) / 2, y: by + bh + 26 + (i === 1 ? 16 : 0), text: t, size: 11.5, weight: 600, color: c, anchor: 'middle' });
	});
	d.line({ pts: [[X(cap), by - 14], [X(cap), by + bh + 4]], color: 'red', sw: 2 });
	d.label({ x: X(cap) - 6, y: by - 18, text: `spent ${used} of a budget of ${cap} for the period`, color: 'red', anchor: 'end' });
	const cy = 236, cw = (CW - 2 * 14) / 3;
	const cards = [
		['green', 'Costs nothing', 'Reading the gold table, computing rates, margins and differences, and asking the same question again. Post-processing of noisy output spends no budget.'],
		['amber', 'Costs as much as the quarter', 'Rebuilding history re-releases every week it touches. Reclassifying thirteen weeks spends thirteen, so a new classifier version is a budget decision.'],
		['red', 'Refunds nothing', 'Retiring version 1 stops new reads, but what was released from it stays counted. The accountant composes every version ever released.'],
	];
	cards.forEach(([tone, t, b2], i) => d.box({ x: L + i * (cw + 14), y: cy, w: cw, h: 128, tone, title: t, body: b2, align: 'left', valign: 'top', ts: 13, bs: 11.5 }));
	d.text({ x: L, y: 398, text: 'When the account is empty, fine-grained releases pause until the next period. Simple addition is shown; the accountant uses the tightest valid bound.', size: 11.5, color: 'muted', maxW: CW });
	return d;
}

// ---------------------------------------------------------------------------
// 34 · Spending budget safely: a transaction, not a counter
// ---------------------------------------------------------------------------
function dTxn() {
	const d = new Diagram('34-budget-transaction', W, 520,
		'Spending budget safely: a transaction, not a counter',
		'A shared counter lets two agents overspend together. A reservation cannot.');
	const steps = [
		['Reserve', 'Atomically hold the cost, keyed by the request id. Refuse if the account cannot cover it.'],
		['Execute', 'Run the approved mechanism. Noise is drawn here.'],
		['Commit', 'Record the actual spend with the receipt or build record.'],
		['Reconcile', 'Settle retries, failures and abandoned requests.'],
	];
	const sw = (CW - 3 * 26) / 4;
	steps.forEach(([t, b2], i) => {
		const x = L + i * (sw + 26);
		d.box({ x, y: 92, w: sw, h: 104, tone: i === 1 ? 'amber' : 'accent', title: t, body: b2, badge: i + 1, align: 'left', valign: 'top', ts: 13.5, bs: 11.5 });
		if (i < 3) d.arrow({ pts: [[x + sw + 3, 144], [x + sw + 23, 144]], color: 'accent' });
	});
	// race panel
	const ry = 222, rw = 388;
	d.rect({ x: L, y: ry, w: rw, h: 228, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 16, y: ry + 24, text: 'The race, with and without a reservation' });
	d.text({ x: L + 16, y: ry + 48, text: 'Budget left: ε = 0.5. Agents A and B each need 0.4, at once.', size: 12, weight: 600, color: 'text', maxW: rw - 32 });
	d.box({ x: L + 16, y: ry + 66, w: rw - 32, h: 62, tone: 'red', title: 'Shared counter', body: 'Both read 0.5, both run, 0.8 is spent. Overspent.', align: 'left', ts: 12.5, bs: 11.5 });
	d.box({ x: L + 16, y: ry + 140, w: rw - 32, h: 72, tone: 'green', title: 'Atomic reservation', body: 'A reserves 0.4, leaving 0.1. B\'s reservation is refused; B waits for the next period.', align: 'left', ts: 12.5, bs: 11.5 });
	// rules
	const rx = L + rw + 18, rrw = R - rx;
	d.eyebrow({ x: rx, y: ry + 24, text: 'Three rules the accountant enforces' });
	const rules = [
		['green', 'A retry with the same request id', 'returns the first result; it never draws new noise or spends twice.'],
		['green', 'A failure before noise is drawn', 'is refunded: nothing was released, nothing was learned.'],
		['red', 'A failure after noise is drawn', 'is charged. Nobody can prove the noisy result was never seen.'],
	];
	rules.forEach(([tone, t, b2], i) => d.box({ x: rx, y: ry + 38 + i * 64, w: rrw, h: 56, tone, title: t, body: b2, align: 'left', ts: 12.5, bs: 11.5, pad: 12 }));
	d.text({ x: L, y: 480, text: 'Applies wherever budget is actually spent: gold-table builds and managed DP-service queries. Gold-table reads spend nothing.', size: 11.5, color: 'muted', maxW: CW });
	d.text({ x: L, y: 500, text: 'A region that cannot reach the accountant cannot reserve, so it releases nothing that needs budget.', size: 11.5, color: 'muted', maxW: CW });
	return d;
}

// ---------------------------------------------------------------------------
const diagrams = [dHero, () => dPillars('built'), dGaps, dCombination, dBoundary, dTrace, dTables, dTwoSpaces, dEmbedding, dSpace, dBuild, dThemes, dClassifier, dGold, dNoise, dMath, dKinds, dContract, dAnswer, dCard, dRuntime, dScope, dMatch, dMemory, dRouter, dSystem, dClosed, dSubgraph, dFiveQuestions, dTwoGateways, dLaplace, dNoiseScale, dBudget, dTxn];

mkdirSync(PUBLIC_DIR, { recursive: true });
[() => dPillars('open'), ...diagrams].forEach((make, idx) => {
	const d = make();
	if (idx > 0) d.name = `${String(idx).padStart(2, '0')}-${d.name.replace(/^\d+-/, '')}`;
	for (const [mode, theme] of Object.entries(THEMES)) {
		const file = `${d.name}${mode === 'dark' ? '-dark' : ''}.svg`;
		writeFileSync(join(HERE, file), d.render(theme));
		copyFileSync(join(HERE, file), join(PUBLIC_DIR, file));
	}
	console.log(`✓ ${d.name}`);
});
console.log(`\n${diagrams.length * 2} SVGs written to ${HERE}\nand mirrored to ${PUBLIC_DIR}`);
