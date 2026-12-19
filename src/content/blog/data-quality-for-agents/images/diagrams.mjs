// Diagram generator for "Data Quality for Agentic Systems".
//
// Run from the repo root:
//   node src/content/blog/data-quality-for-agents/images/diagrams.mjs
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/data-quality-for-agents/ so the post can switch
// between them with the site's .themed-svg / .svg-light / .svg-dark classes.
// No dependencies: plain Node, plain SVG.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'data-quality-for-agents';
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
			`<defs>${markers}${shadow}${this.css ? `<style>${this.css(t)}</style>` : ''}</defs>`,
			`<rect width="${this.w}" height="${this.h}" rx="14" fill="${t.bg}"/>`,
			head,
			...this.els.map((fn) => fn(t)),
			'</svg>',
		].join('\n');
	}
}

const W = 860, L = 28, R = 832, CW = R - L; // canvas, left/right margins, content width

// Shared helper: vertically centred text, optionally wrapped.
function centred(d, txt, x, cy, size, weight, color, maxW) {
	const parts = maxW ? wrap(txt, maxW, size, weight) : String(txt).split('\n');
	const lh = size * 1.4, y0 = cy - ((parts.length - 1) * lh) / 2 + size * 0.36;
	parts.forEach((pt, i) => d.text({ x, y: y0 + i * lh, text: pt, size, weight, color }));
}

// ---------------------------------------------------------------------------
// 00 · Hero: from quality alerts to a quality control
// ---------------------------------------------------------------------------
function dHero() {
	const d = new Diagram('00-at-a-glance', W, 660,
		'From quality alerts to a quality control',
		'When the reader is an agent, quality has to be decided by the platform, not noticed by a person.');
	const lx = L, tx = L + 122, tw = 268, ax = tx + tw + 42, aw = R - ax;
	const rows = [
		['Last check', 'A person who notices an odd number', 'The platform, before any read'],
		['Result', 'An alert in a channel', 'A verdict with an owner, a reason and a next step'],
		['Rules', 'A file that changes quietly', 'Owned, versioned and fixed once published'],
		['Lifetime', 'A pass that lasts for ever', 'A verdict with a lease, then unverified'],
		['Reach', 'Lives inside the job that ran it', 'Any reader can ask: may I use this now?'],
		['On failure', 'Log the error and carry on', 'A policy guardrail: fail closed, named owner'],
		['Success', 'Alerts raised', 'Bad answers served, time to containment'],
	];
	const hy = 104, py = 134, rh = 54, pad = 6, ph = rows.length * rh + pad * 2;
	d.eyebrow({ x: tx + 16, y: hy, text: 'Traditional data quality systems', color: 'muted' });
	d.text({ x: tx + 16, y: hy + 20, text: 'Checks that raise alerts', size: 14.5, weight: 700, color: 'body' });
	d.eyebrow({ x: ax + 18, y: hy, text: 'Agentic data quality · a control', color: 'accent' });
	d.text({ x: ax + 18, y: hy + 20, text: 'A verdict every reader can ask for', size: 14.5, weight: 700, color: 'text' });
	d.rect({ x: tx, y: py, w: tw, h: ph, fill: 'surface', stroke: 'border', rx: 14, sw: 1 });
	d.rect({ x: ax, y: py, w: aw, h: ph, fill: 'accentSoft', stroke: 'accent', rx: 14, sw: 1.25 });
	rows.forEach(([lbl, today, next], i) => {
		const y = py + pad + i * rh, cy = y + rh / 2;
		if (i > 0) {
			d.line({ pts: [[tx + 16, y], [tx + tw - 16, y]], color: 'border', sw: 1 });
			d.line({ pts: [[ax + 18, y], [ax + aw - 18, y]], color: 'accent', sw: 0.6 });
		}
		centred(d, lbl, lx, cy, 12.5, 700, 'muted');
		centred(d, today, tx + 16, cy, 12.5, 400, 'body', tw - 32);
		d.arrow({ pts: [[tx + tw + 10, cy], [ax - 10, cy]], color: 'accent', sw: 1.75 });
		centred(d, next, ax + 18, cy, 12.5, 600, 'text', aw - 36);
	});
	const fy = py + ph + 18;
	d.rect({ x: tx, y: fy, w: R - tx, h: 56, fill: 'amberSoft', stroke: 'amber', rx: 12, sw: 1.25 });
	centred(d, 'Foundation', lx, fy + 28, 12.5, 700, 'amber');
	d.text({ x: tx + 16, y: fy + 23, text: 'KEPT, NOT REPLACED', size: 10, weight: 700, color: 'amber', spacing: 0.8 });
	d.text({ x: tx + 16, y: fy + 43, text: 'existing checking tools, schedulers, retries and alerts, now detectors that feed the control', size: 12.5, color: 'text' });
	const hwy = fy + 56 + 34;
	centred(d, 'How', lx, hwy, 12.5, 700, 'muted');
	const items = [['One judge', 'accent'], ['Rules that cannot be quietly changed', 'accent'], ['Verdicts with a lease', 'amber']];
	let x = tx + 16;
	items.forEach(([t, c], i) => {
		d.text({ x, y: hwy + 4.5, text: t, size: 13, weight: 700, color: c });
		x += measure(t, 13, 700) + 14;
		if (i < items.length - 1) { d.circle({ cx: x, cy: hwy, r: 2.2, fill: 'borderStrong' }); x += 14; }
	});
	return d;
}

// ---------------------------------------------------------------------------
// 01 · Where quality sits: zooming into the Quality System
// ---------------------------------------------------------------------------
function dZoom() {
	const d = new Diagram('where-quality-sits', W, 470,
		'Where quality sits in the agentic data estate',
		'The Quality System from the whole-system picture, opened up');
	// left: the estate, simplified
	d.rect({ x: L, y: 84, w: 370, h: 360, fill: 'surface', stroke: 'border', rx: 14 });
	d.eyebrow({ x: L + 16, y: 106, text: 'The agentic data estate' });
	const sx = L + 20, sw = 190;
	const stack = [['AI agent', 'calls capabilities', 'card'], ['Context Broker', 'runtime enforcement front door', 'accent'], ['Data Access Gateway', 'runs as the caller', 'strong'], ['Data plane', 'clinical data', 'card']];
	stack.forEach(([t, b, tone], i) => {
		const y = 124 + i * 78;
		d.box({ x: sx, y, w: sw, h: 54, tone, title: t, body: b, ts: 13, bs: 11.5, pad: 8, shadow: false });
		if (i < 3) d.arrow({ pts: [[sx + sw / 2, y + 54], [sx + sw / 2, y + 76]], color: 'accent' });
	});
	const qx = sx + sw + 26, qy = 202, qw = 124;
	d.box({ x: qx, y: qy, w: qw, h: 54, tone: 'amber', title: 'Quality System', body: 'trust signals', ts: 12, bs: 11, pad: 4, shadow: false });
	d.arrow({ pts: [[sx + sw + 2, 229], [qx - 2, 229]], color: 'amber' });
	d.arrow({ pts: [[sx + sw + 2, 307], [qx + qw / 2, 307], [qx + qw / 2, qy + 56]], color: 'amber', dash: '4 3' });
	d.arrow({ pts: [[sx + sw + 2, 385], [qx + qw / 2 + 24, 385], [qx + qw / 2 + 24, qy + 56]], color: 'muted', dash: '2 3' });
	d.label({ x: qx + qw / 2 + 20, y: 404, text: 'measurements only', color: 'muted', size: 10.5, bg: 'surface' });
	// zoom wedge
	const px = 430, pw = R - px;
	d.push((t) => `<path d="M${qx + qw},${qy} L${px},84 L${px},444 L${qx + qw},${qy + 54} Z" fill="${t.amberSoft}" fill-opacity="0.35" stroke="none"/>`);
	d.rect({ x: px, y: 84, w: pw, h: 360, fill: 'card', stroke: 'amber', rx: 14, sw: 1.5, shadow: true });
	d.eyebrow({ x: px + 18, y: 108, text: 'Inside the Quality System', color: 'amber' });
	const steps = [
		['Measure at the data', 'Checks run where the data lives. Counts and rates come back, never rows.'],
		['Judge in one place', 'One service applies the owned, published version of the rules.'],
		['Issue a lease', 'A verdict holds only until its lease ends, by the server\'s clock.'],
		['Answer every reader', 'Allow, allow with a caveat, or deny, always with a reason and an owner.'],
	];
	steps.forEach(([t, b], i) => {
		const y = 122 + i * 79;
		d.box({ x: px + 16, y, w: pw - 32, h: 72, tone: 'card', title: t, body: b, align: 'left', valign: 'top', ts: 13.5, bs: 11.5, pad: 10, badge: i + 1, shadow: false });
	});
	d.text({ x: W / 2, y: 462, text: 'The policy engine asks before it issues the context package. The Gateway asks again before it releases an answer.', size: 11.5, color: 'muted', anchor: 'middle' });
	return d;
}

// ---------------------------------------------------------------------------
// 02 · Agents remove the last quality check
// ---------------------------------------------------------------------------
function dLastCheck() {
	const d = new Diagram('the-last-check', W, 380,
		'Agents remove the last quality check',
		'The same defect, read by a person and read by an agent');
	const lane = (y, label, tone, steps, endTone, endText) => {
		d.eyebrow({ x: L, y: y - 10, text: label, color: tone === 'accent' ? 'accent' : 'muted' });
		const bw = 150, gap = 18;
		steps.forEach(([time, txt], i) => {
			const x = L + i * (bw + gap);
			d.box({ x, y, w: bw, h: 74, tone: 'card', title: time, body: txt, ts: 12.5, bs: 11.5, pad: 10, align: 'left', valign: 'top', shadow: false });
			if (i < steps.length - 1) d.arrow({ pts: [[x + bw + 2, y + 37], [x + bw + gap - 2, y + 37]], color: 'muted' });
		});
		const ex = L + steps.length * (bw + gap);
		d.box({ x: ex, y, w: R - ex, h: 74, tone: endTone, title: endText[0], body: endText[1], ts: 12.5, bs: 11.5, pad: 10, align: 'left', valign: 'top', shadow: false });
	};
	lane(110, 'When people read the data', 'muted', [['22:00', 'Nightly load misses half the clinics'], ['09:10', 'An analyst opens the weekly report'], ['09:12', '"That number looks odd." Asks the owner']], 'green', ['Contained', 'The defect stops at a person who doubted it']);
	lane(250, 'When an agent reads the data', 'accent', [['22:00', 'Nightly load misses half the clinics'], ['09:00:05', 'The agent answers Priya'], ['09:00:20', 'A report and an email follow']], 'red', ['Served', 'Nobody stopped to doubt it. It reached three readers in a minute']);
	d.text({ x: L, y: 362, text: 'The strategy: make quality a control the platform enforces, not a message people may react to.', size: 12.5, weight: 700, color: 'accent' });
	return d;
}

// ---------------------------------------------------------------------------
// 03 · Four gaps that alerting cannot close
// ---------------------------------------------------------------------------
function dGaps() {
	const d = new Diagram('four-gaps', W, 446,
		'Why alerting alone stalls: four gaps',
		'Better checks do not close them. They are gaps in how a result is owned, kept and used.');
	const cw = (CW - 16) / 2, ch = 160;
	const cards = [
		['No owner', 'An alert goes to a channel. Nobody is named to act.', 'The agent keeps reading while the alert waits.'],
		['No expiry', 'A pass from last week still looks like a pass.', 'The agent trusts a result for a pipeline that stopped running.'],
		['No reach', 'A result lives in the job that made it.', 'Reports, other teams and agents cannot ask whether they may use the data now.'],
		['No memory of the rules', 'The rule file changed and nobody can say when.', 'A past answer cannot be tied to the rules that judged it.'],
	];
	cards.forEach(([t, today, agents], i) => {
		const x = L + (i % 2) * (cw + 16), y = 88 + Math.floor(i / 2) * (ch + 16);
		// layered card: an amber card underneath, the content card on top, offset so the
		// amber shows as a band that follows the rounded left edge
		d.rect({ x, y, w: cw, h: ch, fill: 'amber', stroke: 'none', rx: 12, shadow: true });
		d.rect({ x: x + 5, y, w: cw - 5, h: ch, fill: 'card', stroke: 'border', rx: 12 });
		d.badge({ cx: x + 28, cy: y + 26, n: i + 1, tone: 'amber' });
		d.text({ x: x + 46, y: y + 31, text: t, size: 14.5, weight: 700, color: 'text' });
		d.eyebrow({ x: x + 22, y: y + 62, text: 'Today' });
		d.text({ x: x + 22, y: y + 80, text: today, size: 12.5, color: 'body', maxW: cw - 44 });
		d.eyebrow({ x: x + 22, y: y + 112, text: 'With agents', color: 'red' });
		d.text({ x: x + 22, y: y + 130, text: agents, size: 12.5, weight: 600, color: 'text', maxW: cw - 44 });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 04 · Measure at the data, judge in one place
// ---------------------------------------------------------------------------
function dMeasure() {
	const d = new Diagram('measure-and-judge', W, 470,
		'Commitment 1: measure at the data, judge in one place',
		'Checks run next to the data and send back measurements. One service turns them into a verdict.');
	const engines = [['Warehouse', 'SQL checks run here'], ['Lakehouse', 'Spark checks run here']];
	engines.forEach(([t, b], i) => {
		const y = 104 + i * 150;
		d.rect({ x: L, y, w: 210, h: 120, fill: 'surface', stroke: 'border', rx: 12 });
		d.eyebrow({ x: L + 16, y: y + 24, text: 'Data platform' });
		d.text({ x: L + 16, y: y + 48, text: t, size: 15, weight: 700, color: 'text' });
		d.text({ x: L + 16, y: y + 70, text: b, size: 12, color: 'body' });
		d.label({ x: L + 16, y: y + 100, text: 'rows stay here', color: 'amber', size: 11, bg: 'amberSoft', anchor: 'start' });
	});
	// measurement chips
	const mx = L + 236;
	d.eyebrow({ x: mx, y: 116, text: 'What travels: measurements' });
	const ms = [['row_count', '48,212'], ['null_rate(clinic)', '0.001'], ['duplicate_rate', '0.0%'], ['load_lag', '0.4 h'], ['schema_hash', 'matches v3']];
	ms.forEach(([k, v], i) => {
		const y = 132 + i * 34;
		d.rect({ x: mx, y, w: 216, h: 26, rx: 13, fill: 'accentSoft', stroke: 'accent', sw: 1 });
		d.text({ x: mx + 12, y: y + 17.5, text: k, size: 11.5, color: 'body', mono: true });
		d.text({ x: mx + 204, y: y + 17.5, text: v, size: 11.5, weight: 700, color: 'text', anchor: 'end' });
	});
	d.text({ x: mx, y: 322, text: '✕  never rows, never credentials', size: 12, weight: 700, color: 'red' });
	d.text({ x: mx, y: 344, text: 'the plan, what to measure, comes from the server', size: 11.5, color: 'muted' });
	const bx = mx - 14;
	d.line({ pts: [[L + 212, 164], [bx, 164]], color: 'accent', sw: 1.5 });
	d.line({ pts: [[L + 212, 314], [bx, 314]], color: 'accent', sw: 1.5 });
	d.line({ pts: [[bx, 164], [bx, 314]], color: 'accent', sw: 1.5 });
	d.arrow({ pts: [[bx, 214], [mx - 4, 214]], color: 'accent' });
	// judge
	const jx = mx + 240;
	d.arrow({ pts: [[mx + 218, 214], [jx - 4, 214]], color: 'accent', sw: 2 });
	d.box({ x: jx, y: 160, w: 120, h: 108, tone: 'strong', title: 'Judge', body: 'the Data Quality Server applies rules v3', ts: 15, bs: 11.5, pad: 10 });
	// verdict
	const vx = jx + 140;
	d.arrow({ pts: [[jx + 122, 214], [vx - 4, 214]], color: 'accent', sw: 2 });
	d.rect({ x: vx, y: 140, w: R - vx, h: 150, fill: 'card', stroke: 'green', rx: 12, sw: 1.5, shadow: true });
	d.eyebrow({ x: vx + 14, y: 162, text: 'Verdict · Dec 9, 22:40' });
	d.text({ x: vx + 14, y: 184, text: 'portal_threads', size: 12.5, weight: 700, color: 'text', mono: true });
	d.text({ x: vx + 14, y: 210, text: 'PASS · all rules', size: 14, weight: 700, color: 'green' });
	d.text({ x: vx + 14, y: 234, text: 'valid until Dec 11, 00:40', size: 11.5, weight: 600, color: 'body' });
	d.text({ x: vx + 14, y: 256, text: 'rules v3 · owner:', size: 11.5, color: 'muted' });
	d.text({ x: vx + 14, y: 274, text: 'clinical data owner', size: 11.5, color: 'muted' });
	// equivalence
	d.box({ x: L, y: 384, w: CW, h: 62, tone: 'accent', title: 'One definition of good, proven across engines', body: 'A hand-built set of test cases shows a second engine produces the same measurements for the same data, by test, not by assumption.', ts: 13.5, bs: 12, shadow: false });
	return d;
}

// ---------------------------------------------------------------------------
// 05 · Rules are owned, versioned and fixed once published
// ---------------------------------------------------------------------------
function dVersions() {
	const d = new Diagram('versioned-rules', W, 400,
		'Commitment 2: rules are owned, versioned and fixed once published',
		'Changing a rule means publishing a new version. Every verdict names the version that produced it.');
	const vs = [
		['v1', 'published', 'locked · retired', 'neutral'],
		['v2', 'published', 'locked · live', 'green'],
		['v3', 'shadow', 'runs alongside, decides nothing', 'amber'],
		['v3', 'promoted', 'locked · live', 'green'],
	];
	const bw = 172, gap = 32, y = 110;
	vs.forEach(([v, st, sub, tone], i) => {
		const x = L + i * (bw + gap);
		d.box({ x, y, w: bw, h: 96, tone, title: `Rules ${v}`, body: `${st}\n${sub}`, ts: 15, bs: 12, dash: tone === 'amber' ? '5 4' : undefined, shadow: false });
		if (i < vs.length - 1) d.arrow({ pts: [[x + bw + 2, y + 48], [x + bw + gap - 2, y + 48]], color: 'muted' });
	});
	const x2 = L + (bw + gap) + bw / 2, x4 = L + 3 * (bw + gap) + bw / 2;
	d.arrow({ pts: [[x4, y + 98], [x4, y + 128], [x2, y + 128], [x2, y + 100]], color: 'accent', dash: '5 4' });
	d.label({ x: (x2 + x4) / 2, y: y + 132, text: 'roll back: move the pointer to v2 · recorded, Data Owners only', color: 'accent', size: 11.5, bg: 'bg' });
	d.label({ x: x4, y: y - 16, text: 'IN FORCE POINTER ▾', color: 'accent', size: 10.5, bg: 'bg' });
	// verdict stamps
	d.eyebrow({ x: L, y: 290, text: 'Every verdict carries its rules' });
	d.chips({ x: L, y: 300, maxW: CW, mono: true, size: 11.5, items: [{ text: 'verdict 0911 · rules v2 · clinical data owner', tone: 'neutral' }, { text: 'verdict 0912 · rules v2 · shadow v3 agrees', tone: 'neutral' }, { text: 'verdict 0915 · rules v3', tone: 'green' }] });
	d.text({ x: L, y: 368, text: 'Everyone signed in can read the rules and the evidence. Only Data Owners can publish a version or move the pointer.', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 06 · Evidence expires
// ---------------------------------------------------------------------------
function dExpiry() {
	const d = new Diagram('evidence-expires', W, 420,
		'Commitment 3: evidence expires, every verdict carries a lease',
		'A pass holds only until its lease ends. After that it reads unverified, never good. A failure never ages into a pass.');
	const ax = L + 150, aw = R - ax;
	const t0 = 0, t1 = 34.5; // hours from Dec 9 22:40 to Dec 11 09:10
	const X = (h) => ax + (h / t1) * aw;
	const ticks = [[0, 'Dec 9 22:40'], [23.45, 'Dec 10 22:07'], [26, 'Dec 11 00:40'], [34.33, '09:00']];
	const rowY = [140, 230];
	// row 1: pass then unverified
	d.text({ x: L, y: rowY[0] + 20, text: 'portal_threads', size: 12.5, weight: 700, color: 'text', mono: true });
	d.text({ x: L, y: rowY[0] + 38, text: 'last pass', size: 11.5, color: 'muted' });
	d.rect({ x: X(0), y: rowY[0], w: X(26) - X(0), h: 44, rx: 8, fill: 'greenSoft', stroke: 'green' });
	d.text({ x: X(0) + 12, y: rowY[0] + 27, text: 'PASS · lease of 26 h', size: 12.5, weight: 700, color: 'green' });
	d.rect({ x: X(26), y: rowY[0], w: X(t1) - X(26), h: 44, rx: 8, fill: 'surface2', stroke: 'borderStrong', dash: '4 3' });
	d.text({ x: X(26) + 12, y: rowY[0] + 27, text: 'UNVERIFIED', size: 12.5, weight: 700, color: 'muted' });
	// row 2: fail stays fail
	d.text({ x: L, y: rowY[1] + 20, text: 'any dataset', size: 12.5, weight: 700, color: 'text', mono: true });
	d.text({ x: L, y: rowY[1] + 38, text: 'after a fail', size: 11.5, color: 'muted' });
	d.rect({ x: X(0), y: rowY[1], w: X(t1) - X(0), h: 44, rx: 8, fill: 'redSoft', stroke: 'red' });
	d.text({ x: X(0) + 12, y: rowY[1] + 27, text: 'FAIL · stays a failure until a new evaluation passes', size: 12.5, weight: 700, color: 'red' });
	// markers
	ticks.forEach(([h, lbl], i) => {
		const x = X(h);
		d.line({ pts: [[x, 112], [x, 296]], color: 'borderStrong', dash: '2 4', sw: 1 });
		d.text({ x: i === 1 ? x - 4 : i === 2 ? x + 4 : x, y: 318, text: lbl, size: 11, weight: 600, color: 'muted', anchor: i === 0 ? 'start' : i === 1 ? 'end' : i === 2 ? 'start' : 'end' });
	});
	d.label({ x: X(23.45), y: 106, text: 'gate stops the nightly load', color: 'red', size: 11, anchor: 'end', bg: 'bg' });
	d.label({ x: X(26), y: 124, text: 'lease ends', color: 'muted', size: 11, bg: 'bg' });
	d.label({ x: X(34.33), y: 106, text: 'Priya asks', color: 'accent', size: 11, anchor: 'end', bg: 'bg' });
	d.box({ x: L, y: 344, w: CW, h: 56, tone: 'accent', title: 'The server stamps the end from its own clock', body: 'A pipeline that stops running does not keep a green mark for ever. Its lease simply runs out, and it reads unverified.', ts: 13.5, bs: 12, shadow: false });
	return d;
}

// ---------------------------------------------------------------------------
// 07 · May I use this now? The decision
// ---------------------------------------------------------------------------
function dDecision() {
	const d = new Diagram('may-i-use-this-now', W, 440,
		'Commitment 4: quality is an input to every access decision',
		'Every reader asks one question, may I use this now?, and gets one of three answers with a reason');
	const gx = L, cx0 = L + 132, cw = 104;
	const cols = ['Pass', 'Warn', 'Fail'];
	d.eyebrow({ x: cx0, y: 104, text: 'Latest rule result' });
	cols.forEach((c, j) => d.text({ x: cx0 + j * (cw + 6) + cw / 2, y: 126, text: c, size: 12.5, weight: 700, color: 'text', anchor: 'middle' }));
	const rows = [['Lease valid', ['allow', 'caveat', 'deny']], ['Lease ended', ['caveat', 'caveat', 'deny']], ['Never evaluated', ['deny', 'deny', 'deny']]];
	const tone = { allow: ['greenSoft', 'green', 'Allow'], caveat: ['amberSoft', 'amber', 'Caveat'], deny: ['redSoft', 'red', 'Deny'] };
	rows.forEach(([r, cells], i) => {
		const y = 140 + i * 66;
		centred(d, r, gx, y + 28, 12.5, 700, 'muted', 120);
		cells.forEach((c, j) => {
			const [f, s, t] = tone[c];
			const x = cx0 + j * (cw + 6);
			d.rect({ x, y, w: cw, h: 56, rx: 10, fill: f, stroke: s, sw: 1.25 });
			d.text({ x: x + cw / 2, y: y + 33, text: t, size: 13, weight: 700, color: s, anchor: 'middle' });
		});
	});
	d.text({ x: L, y: 360, text: '"We do not know" is a visible state, not a green one.', size: 12.5, weight: 700, color: 'red' });
	// response card
	const rx = cx0 + 3 * (cw + 6) + 34, rw = R - rx;
	d.arrow({ pts: [[rx - 28, 206], [rx - 4, 206]], color: 'accent' });
	d.rect({ x: rx, y: 104, w: rw, h: 270, fill: 'code', stroke: 'border', rx: 12, shadow: true });
	d.eyebrow({ x: rx + 16, y: 126, text: 'What the agent receives, 09:00' });
	const lines = [['dataset', 'portal_threads'], ['decision', 'allow_with_caveat'], ['reason', 'lease ended 00:40'], ['last verified', 'Dec 9, 22:40'], ['rules', 'v3'], ['owner', 'clinical data owner'], ['duties', 'state the caveat'], ['next step', 'nightly load to re-run']];
	lines.forEach(([k, v], i) => {
		const y = 152 + i * 25;
		d.text({ x: rx + 16, y, text: k, size: 11.5, color: 'muted', mono: true });
		d.text({ x: rx + 128, y, text: v, size: 12, weight: k === 'decision' ? 700 : 500, color: k === 'decision' ? 'amber' : 'text', mono: true });
	});
	d.text({ x: rx + 16, y: 360, text: 'The caveat travels with the answer.', size: 12, weight: 600, color: 'accent' });
	d.text({ x: L, y: 418, text: 'The policy engine asks before issuing the context package; the Gateway asks again before release, so a verdict that changes mid-flight is seen.', size: 11.5, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 08 · Fail closed, with a named owner
// ---------------------------------------------------------------------------
function dFailClosed() {
	const d = new Diagram('fail-closed', W, 470,
		'Commitment 5: fail closed, with a named owner and an automatic response',
		'If the gate cannot get an answer, it stops the job. People start at the fix, not at the discovery.');
	const y = 112, bw = 128, gap = 26;
	['Extract', 'Load', 'Quality gate'].forEach((t, i) => {
		const x = L + i * (bw + gap);
		d.box({ x, y, w: bw, h: 56, tone: i === 2 ? 'strong' : 'card', title: t, body: i === 2 ? 'asks the server' : '', ts: 13.5, bs: 11.5, shadow: false });
		if (i < 2) d.arrow({ pts: [[x + bw + 2, y + 28], [x + bw + gap - 2, y + 28]], color: 'muted' });
	});
	const gx = L + 2 * (bw + gap) + bw;
	const outs = [['allow', 'Publish the table', 'green', 'green'], ['fail · hold', 'Stop the job · page the owner with the pre-agreed response', 'red', 'red'], ['no answer', 'Stop the job · fail closed', 'red', 'red']];
	d.line({ pts: [[gx + 2, y + 28], [gx + 40, y + 28]], color: 'muted', sw: 1.5 });
	d.line({ pts: [[gx + 40, 112], [gx + 40, 216]], color: 'muted', sw: 1.5 });
	outs.forEach(([k, t, tone, c], i) => {
		const oy = 92 + i * 52;
		d.arrow({ pts: [[gx + 40, oy + 20], [gx + 104, oy + 20]], color: c });
		d.text({ x: gx + 72, y: oy + 13, text: k, color: c, size: 11, weight: 700, anchor: 'middle' });
		d.box({ x: gx + 106, y: oy, w: R - gx - 106, h: 40, tone, title: t, ts: 12.5, pad: 8, shadow: false });
	});
	d.text({ x: L, y: 270, text: 'It never logs the problem and carries on.', size: 12.5, weight: 700, color: 'red' });
	// agents
	d.eyebrow({ x: L, y: 316, text: 'Agents are readers and sensors, not fixers' });
	const can = [['See the state of any dataset', true], ['Flag a number that looks wrong', true], ['Change a rule', false], ['Write a result', false]];
	const cw = (CW - 3 * 12) / 4;
	can.forEach(([t, ok], i) => d.box({ x: L + i * (cw + 12), y: 328, w: cw, h: 60, tone: ok ? 'green' : 'red', title: `${ok ? '✓' : '✕'}  ${t}`, ts: 12.5, pad: 10, shadow: false }));
	d.text({ x: L, y: 424, text: 'A flag from an agent is a signal for the owner, never an edit to the rules or the evidence.', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 09 · One night, two outcomes
// ---------------------------------------------------------------------------
function dNight() {
	const d = new Diagram('one-night', W, 470,
		'What it changes: one night',
		'A nightly load of portal_threads starts at 22:00 and the upstream feed is down');
	const ax = L + 120, aw = R - ax;
	const times = [['22:00', 0.02], ['22:07', 0.26], ['00:40', 0.55], ['09:00', 0.86]];
	const X = (f) => ax + f * aw;
	times.forEach(([t, f]) => {
		d.line({ pts: [[X(f), 96], [X(f), 404]], color: 'border', dash: '2 4', sw: 1 });
		d.text({ x: X(f), y: 424, text: t, size: 11.5, weight: 700, color: 'muted', anchor: 'middle' });
	});
	const lane = (y, title, tone, events, end) => {
		d.rect({ x: L, y, w: CW, h: 132, fill: tone === 'accent' ? 'accentBand' : 'surface', stroke: 'none', rx: 12 });
		d.text({ x: L + 14, y: y + 28, text: title, size: 13.5, weight: 700, color: tone === 'accent' ? 'accent' : 'text', maxW: 100, lh: 1.25 });
		events.forEach(([f, t, c]) => {
			d.circle({ cx: X(f), cy: y + 40, r: 6, fill: c });
			d.text({ x: X(f) + 10, y: y + 64, text: t, size: 11.5, color: 'body', maxW: aw * 0.27 });
		});
		d.box({ x: X(0.76), y: y + 78, w: R - X(0.76) - 10, h: 42, tone: end[1], title: end[0], ts: 12.5, pad: 8, shadow: false });
	};
	lane(100, 'Today', 'muted', [[0.02, 'Load starts', 'muted'], [0.26, 'Check logs an error; the job carries on', 'red'], [0.55, 'Nothing marks the table unchecked', 'muted']], ['Bad answer served', 'red']);
	lane(256, 'With the control', 'accent', [[0.02, 'Load starts', 'muted'], [0.26, 'Gate stops the run; the lease is not renewed', 'accent'], [0.55, 'Lease ends: reads unverified', 'amber']], ['Caveated answer', 'amber']);
	d.text({ x: L, y: 456, text: 'The difference is not a smarter check. The platform acts without waiting for a person to notice.', size: 12, weight: 600, color: 'accent' });
	return d;
}

// ---------------------------------------------------------------------------
// 10 · Who can do what
// ---------------------------------------------------------------------------
function dRoles() {
	const roles = ['Data Owner', 'Evaluation Owner', 'Platform team', 'Leadership', 'Agents'];
	const acts = [
		['Define what "good" means', ['own', '', '', '', '']],
		['Publish a version, move the pointer', ['own', '', '', '', 'never']],
		['Run evaluations, set the lease', ['', 'own', '', '', 'never']],
		['Operate the server and decision log', ['', '', 'own', '', '']],
		['Set the coverage standard', ['', '', '', 'own', '']],
		['Read rules and evidence', ['can', 'can', 'can', 'can', 'can']],
		['Ask "may I use this now?"', ['can', 'can', 'can', 'can', 'can']],
		['Flag a number that looks wrong', ['can', 'can', 'can', 'can', 'can']],
	];
	const d = new Diagram('who-can-do-what', W, 516,
		'Who is accountable, and who can do what',
		'Ownership is decided before any check runs. An alert nobody owns is not allowed to exist.');
	const x0 = L + 250, cw = (R - x0) / roles.length, y0 = 140, rh = 38;
	roles.forEach((r, i) => d.text({ x: x0 + i * cw + cw / 2, y: 112, text: r, size: 12, weight: 700, color: r === 'Agents' ? 'accent' : 'text', anchor: 'middle', maxW: cw - 6, lh: 1.25 }));
	d.line({ pts: [[L, y0 - 6], [R, y0 - 6]], color: 'borderStrong' });
	acts.forEach(([a, cells], r) => {
		const y = y0 + r * rh;
		if (r % 2 === 0) d.rect({ x: L, y: y - 2, w: CW, h: rh - 4, rx: 6, fill: 'surface', stroke: 'none' });
		d.text({ x: L + 12, y: y + 20, text: a, size: 12.5, color: 'text' });
		cells.forEach((c, i) => {
			const cx = x0 + i * cw + cw / 2, cy = y + rh / 2 - 2;
			if (c === 'own') { d.circle({ cx, cy, r: 9, fill: 'accent' }); }
			else if (c === 'can') { d.circle({ cx, cy, r: 6, fill: 'bg', stroke: 'accent', sw: 1.75 }); }
			else if (c === 'never') d.text({ x: cx, y: cy + 5, text: '✕', size: 14, weight: 700, color: 'red', anchor: 'middle' });
			else d.circle({ cx, cy, r: 2.5, fill: 'borderStrong' });
		});
	});
	const ly = y0 + acts.length * rh + 22;
	d.circle({ cx: L + 8, cy: ly - 4, r: 7, fill: 'accent' });
	d.text({ x: L + 22, y: ly, text: 'accountable', size: 12, color: 'muted' });
	d.circle({ cx: L + 128, cy: ly - 4, r: 5, fill: 'bg', stroke: 'accent', sw: 1.75 });
	d.text({ x: L + 140, y: ly, text: 'can', size: 12, color: 'muted' });
	d.text({ x: L + 186, y: ly + 1, text: '✕', size: 13, weight: 700, color: 'red' });
	d.text({ x: L + 204, y: ly, text: 'never', size: 12, color: 'muted' });
	d.text({ x: L, y: ly + 30, text: 'Running an evaluation needs an explicit role of its own. Nobody gets it by seniority alone.', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 11 · How it fits the tools we already have
// ---------------------------------------------------------------------------
function dFits() {
	const d = new Diagram('fits-existing-tools', W, 400,
		'Existing tools become detectors that feed the control',
		'Nothing is replaced. What changes is that results drive decisions instead of a dashboard.');
	const lx = L, lw = 330, rx = R - 400, rw = 400;
	const rows = [['Collect and compute', 'Judge and remember'], ['Alert the people in the job', 'Answer everyone outside the job'], ['A result that lasts as long as the process', 'A verdict with a lease'], ['Rules in a file', 'Versioned, owned rules tied to every verdict']];
	d.eyebrow({ x: lx + 16, y: 104, text: 'Existing checking tools · detectors', color: 'muted' });
	d.eyebrow({ x: rx + 18, y: 104, text: 'The control layer · new', color: 'accent' });
	const py = 118, rh = 54, ph = rows.length * rh + 12;
	d.rect({ x: lx, y: py, w: lw, h: ph, fill: 'surface', stroke: 'border', rx: 14 });
	d.rect({ x: rx, y: py, w: rw, h: ph, fill: 'accentSoft', stroke: 'accent', rx: 14, sw: 1.25 });
	rows.forEach(([a, b], i) => {
		const y = py + 6 + i * rh, cy = y + rh / 2;
		if (i > 0) { d.line({ pts: [[lx + 16, y], [lx + lw - 16, y]], color: 'border' }); d.line({ pts: [[rx + 18, y], [rx + rw - 18, y]], color: 'accent', sw: 0.6 }); }
		centred(d, a, lx + 16, cy, 12.5, 400, 'body', lw - 32);
		d.arrow({ pts: [[lx + lw + 10, cy], [rx - 10, cy]], color: 'accent', sw: 1.75 });
		centred(d, b, rx + 18, cy, 12.5, 600, 'text', rw - 36);
	});
	d.text({ x: L, y: py + ph + 34, text: 'They keep doing what they do well: reading many sources, scheduling, retrying and alerting people.', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 12 · How we measure it
// ---------------------------------------------------------------------------
function dMeasures() {
	const d = new Diagram('measures', W, 340,
		'Measure outcomes, not alerts',
		'Six measures for the pilot. Targets are set from the pilot baseline.');
	const tiles = [
		['Bad answers served', 'How often a defect reached an answer', '↓', 'green'],
		['Time to containment', 'First failure to data denied or caveated', '↓', 'green'],
		['Coverage', 'Agent-facing datasets with owned, versioned rules', '↑', 'green'],
		['Valid-evidence rate', 'Decisions made on evidence whose lease had not ended', '↑', 'green'],
		['Unverified rate', 'How often data reads unchecked; a rise means a pipeline stopped', '◉', 'amber'],
		['False holds', 'Good data the control stopped; keeps it honest', '↓', 'green'],
	];
	const tw = (CW - 2 * 16) / 3, th = 98;
	tiles.forEach(([t, b, dir, c], i) => {
		const x = L + (i % 3) * (tw + 16), y = 92 + Math.floor(i / 3) * (th + 16);
		d.rect({ x, y, w: tw, h: th, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		d.text({ x: x + 18, y: y + 32, text: t, size: 14, weight: 700, color: 'text' });
		d.text({ x: x + tw - 18, y: y + 34, text: dir, size: 20, weight: 700, color: c, anchor: 'end' });
		d.text({ x: x + 18, y: y + 60, text: b, size: 12, color: 'body', maxW: tw - 36 });
	});
	d.text({ x: L, y: 322, text: '↓ lower is better   ↑ higher is better   ◉ watch the trend', size: 12, color: 'muted' });
	return d;
}

// ---------------------------------------------------------------------------
// 13 · The path
// ---------------------------------------------------------------------------
function dPath() {
	const d = new Diagram('the-path', W, 304,
		'The path: pilot, widen, standard',
		'Each stage is proven before the next is scoped');
	const st = [
		['Pilot', 'A few high-value datasets, one Data Owner each, existing tools feeding the control, the six measures reported.', 'accent'],
		['Widen', 'The gate becomes mandatory for new agent-facing datasets. Notifications on every change of state.', 'accent'],
		['Standard', 'Every dataset agents read carries owned rules, a verdict with a lease, and a decision they can ask for.', 'green'],
	];
	const bw = (CW - 2 * 40) / 3;
	st.forEach(([t, b, tone], i) => {
		const x = L + i * (bw + 40);
		d.box({ x, y: 96, w: bw, h: 146, tone, title: t, body: b, align: 'left', valign: 'top', ts: 16, bs: 12.5, badge: i + 1, pad: 16 });
		if (i < 2) d.arrow({ pts: [[x + bw + 6, 169], [x + bw + 34, 169]], color: 'accent', sw: 2 });
	});
	d.text({ x: L, y: 280, text: 'Agents work only with trusted data, under configured policy. The platform decides, in seconds.', size: 12.5, weight: 600, color: 'accent' });
	return d;
}

// ---------------------------------------------------------------------------
// The lease flow: define, compute, judge, read and decide (animated)
// ---------------------------------------------------------------------------
function dLease() {
	const WW = 1160, RR = WW - 28;
	const d = new Diagram('lease-flow', WW, 806,
		'Rows stay put. Measures go up. A verdict with a lease comes back.',
		'Jobs measure next to the data and send only measures. The Data Quality Server judges, remembers and answers with a verdict that expires.');
	d.css = () => `
		.flow { stroke-dasharray: 7 6; animation: flow 1.1s linear infinite; }
		.flow-slow { stroke-dasharray: 5 6; animation: flow 1.8s linear infinite; }
		@keyframes flow { to { stroke-dashoffset: -26; } }
		.lease-arc { animation: drain 8s linear infinite; }
		@keyframes drain { from { stroke-dashoffset: 0; } to { stroke-dashoffset: 175.9; } }
		.tick { opacity: 0; animation: tick 8s steps(1, end) infinite both; }
		.tick.t0 { opacity: 1; animation-delay: 0s; } .tick.t1 { animation-delay: -6s; } .tick.t2 { animation-delay: -4s; } .tick.t3 { animation-delay: -2s; }
		@keyframes tick { 0% { opacity: 1; } 25% { opacity: 0; } 100% { opacity: 0; } }
		.pkt { animation: pkt 3.6s ease-in-out infinite both; }
		.pkt.p1 { animation-delay: -1.2s; } .pkt.p2 { animation-delay: -2.4s; }
		@keyframes pkt {
			0% { transform: translateX(-74px); opacity: 0; }
			18% { opacity: 1; }
			62% { transform: translateX(0); opacity: 1; }
			100% { transform: translateX(26px); opacity: 0; }
		}
		@media (prefers-reduced-motion: reduce) {
			.flow, .flow-slow, .lease-arc, .tick, .pkt { animation: none; }
			.pkt { opacity: 1; transform: none; }
		}`;
	const flow = (pts, color, cls = 'flow') => d.push((t) => `<path d="${roundedPath(pts, 6)}" fill="none" stroke="${t[color]}" stroke-width="2" class="${cls}" marker-end="url(#ah-${color})"/>`);
	const head = (x, y, n, title) => {
		d.badge({ cx: x, cy: y, n, tone: 'accent' });
		d.text({ x: x + 20, y: y + 5, text: title, size: 14, weight: 700, color: 'text', spacing: 1.6 });
	};
	const lock = (x, y, c = 'muted') => {
		d.push((t) => `<path d="M${x + 2},${y} v-3 a3,3 0 0 1 6,0 v3" fill="none" stroke="${t[c]}" stroke-width="1.3"/>`);
		d.rect({ x, y, w: 10, h: 8, rx: 1.5, fill: 'none', stroke: c, sw: 1.3 });
	};
	const ICONS = {
		funnel: '<path d="M2,3 H16 L10.5,9.5 V15 L7.5,16.5 V9.5 Z"/>',
		db: '<ellipse cx="9" cy="4" rx="7" ry="2.5"/><path d="M2,4 V14 C2,15.4 5.1,16.5 9,16.5 S16,15.4 16,14 V4"/><path d="M2,9 C2,10.4 5.1,11.5 9,11.5 S16,10.4 16,9"/>',
		scales: '<path d="M9,2 V16 M5,16 H13 M3,5 H15"/><path d="M3,5 L0.8,11 H5.2 Z M15,5 L12.8,11 H17.2 Z"/><circle cx="9" cy="3" r="1"/>',
		check: '<path d="M2.5,9.5 L7,14 L15.5,4.5"/>',
		layers: '<path d="M9,2 L16,5.5 L9,9 L2,5.5 Z"/><path d="M2,9 L9,12.5 L16,9"/><path d="M2,12.5 L9,16 L16,12.5"/>',
		search: '<circle cx="7.5" cy="7.5" r="5"/><path d="M11.3,11.3 L16,16"/>',
		pipeline: '<rect x="1.5" y="1.5" width="6" height="6" rx="1.5"/><rect x="10.5" y="10.5" width="6" height="6" rx="1.5"/><path d="M4.5,7.5 V10.5 A3,3 0 0 0 7.5,13.5 H10.5"/>',
		robot: '<rect x="2.5" y="6" width="13" height="10" rx="2.5"/><path d="M9,6 V3.2"/><circle cx="9" cy="2.4" r="1"/><circle cx="6.5" cy="11" r="1.1"/><circle cx="11.5" cy="11" r="1.1"/><path d="M0.8,10 V13 M17.2,10 V13"/>',
		refresh: '<path d="M15,7 A6.5,6.5 0 0 0 3.4,5.2"/><path d="M3,1.8 V5.6 H6.8"/><path d="M3,11 A6.5,6.5 0 0 0 14.6,12.8"/><path d="M15,16.2 V12.4 H11.2"/>',
		shield: '<path d="M9,1.5 L15.5,4 V9 C15.5,13 12.5,15.5 9,17 C5.5,15.5 2.5,13 2.5,9 V4 Z"/><path d="M6,9 L8,11 L12,7"/>',
		padlock: '<rect x="3" y="8" width="12" height="9" rx="2"/><path d="M5.5,8 V5.5 A3.5,3.5 0 0 1 12.5,5.5 V8"/>',
	};
	const icon = (name, x, y, color = 'muted', size = 18) => d.push((t) => `<g transform="translate(${x} ${y}) scale(${size / 18})" fill="none" stroke="${t[color]}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`);
	const pill = (x, y, text, { tone = 'neutral', size = 10.5, mono = true, weight = 500 } = {}) => {
		const w = measure(text, size, weight, mono) + 16, h = 22;
		const map = { neutral: ['surface2', 'border', 'body'], accent: ['accentSoft', 'accent', 'accent'], red: ['redSoft', 'red', 'red'], amber: ['amberSoft', 'amber', 'amber'], green: ['greenSoft', 'green', 'green'], dark: ['text', 'text', 'bg'] };
		const [f, st, c] = map[tone];
		d.push((t) => `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="11" fill="${t[f]}" stroke="${t[st]}" stroke-width="1"/>`);
		d.text({ x: x + w / 2, y: y + 15, text, size, weight, color: c, anchor: 'middle', mono });
		return w;
	};
	const cpill = (cx, y, lines, tone) => {
		const w = Math.max(...lines.map((ln) => measure(ln, 10, 600, true))) + 16, h = lines.length * 15 + 10;
		const map = { accent: ['accentSoft', 'accent', 'accent'], amber: ['amberSoft', 'amber', 'amber'], dark: ['text', 'text', 'bg'] };
		const [f, st, c] = map[tone];
		d.push((t) => `<rect x="${(cx - w / 2).toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="9" fill="${t[f]}" stroke="${t[st]}" stroke-width="1"/>`);
		lines.forEach((ln, i) => d.text({ x: cx, y: y + 17 + i * 15, text: ln, size: 10, weight: 600, color: c, anchor: 'middle', mono: true }));
	};

	const lx = 28, lw = 290, mx = 410, mw = 330, rx = 832, rw = RR - rx, top = 84, bot = 600;
	// ---- 1 DEFINE
	const dh = 228;
	d.rect({ x: lx, y: top, w: lw, h: dh, fill: 'card', stroke: 'border', rx: 14, shadow: true });
	head(lx + 22, top + 26, 1, 'DEFINE');
	icon('funnel', lx + lw - 42, top + 16, 'muted', 20);
	d.text({ x: lx + 22, y: top + 56, text: 'Data Owners write the rules of one dataset.', size: 12.5, weight: 600, color: 'text' });
	const vy = top + 106;
	[['v1', 'neutral'], ['v2', 'neutral'], ['v3', 'accent']].forEach(([v, tone], i) => {
		const x = lx + 22 + i * 86;
		d.rect({ x, y: vy, w: 68, h: 32, rx: 8, fill: tone === 'accent' ? 'accentSoft' : 'surface', stroke: tone === 'accent' ? 'accent' : 'border', sw: tone === 'accent' ? 2 : 1.25 });
		lock(x + 12, vy + 17, tone === 'accent' ? 'accent' : 'muted');
		d.text({ x: x + 30, y: vy + 21, text: v, size: 13, weight: 700, color: 'text', mono: true });
		if (i < 2) d.text({ x: x + 77, y: vy + 21, text: '→', size: 12, color: 'muted', anchor: 'middle' });
	});
	const v3x = lx + 22 + 2 * 86 + 34;
	pill(v3x - 60, vy - 38, 'IN FORCE POINTER', { tone: 'accent', size: 10, weight: 700 });
	d.push((t) => `<path d="M${v3x - 5},${vy - 14} L${v3x + 5},${vy - 14} L${v3x},${vy - 7} Z" fill="${t.accent}"/>`);
	d.text({ x: lx + 140, y: vy + 52, text: '‹ roll back', size: 10.5, color: 'muted', anchor: 'middle', mono: true });
	d.text({ x: v3x, y: vy + 52, text: 'advance ›', size: 10.5, color: 'muted', anchor: 'middle', mono: true });
	d.text({ x: lx + 22, y: top + 186, text: 'Data Owners publish numbered, unchangeable versions. Changing which one counts is moving one pointer.', size: 11.5, color: 'body', maxW: lw - 40 });

	// ---- 2 COMPUTE
	const cy0 = top + dh + 16;
	d.rect({ x: lx, y: cy0, w: lw, h: bot - cy0, fill: 'card', stroke: 'border', rx: 14, shadow: true });
	head(lx + 22, cy0 + 26, 2, 'COMPUTE');
	icon('db', lx + lw - 42, cy0 + 16, 'muted', 20);
	d.text({ x: lx + 22, y: cy0 + 52, text: 'A job next to the data measures it.', size: 12.5, weight: 600, color: 'text' });
	const gx = lx + 22, gy = cy0 + 98, gw = 132, gh = 92;
	d.rect({ x: gx, y: gy, w: gw, h: gh, rx: 8, fill: 'surface2', stroke: 'border' });
	for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) d.rect({ x: gx + 10 + c * 29, y: gy + 10 + r * 13, w: 22, h: 5, rx: 2.5, fill: 'borderStrong', stroke: 'none', opacity: 0.7 });
	const scx = gx + gw / 2, scy = gy + gh / 2;
	d.rect({ x: scx - 20, y: scy - 26, w: 40, h: 40, rx: 9, fill: 'card', stroke: 'green', sw: 1.75 });
	d.push((t) => `<path d="M${scx},${scy - 17} l9,3.5 v6 c0,6 -4,9 -9,11 c-5,-2 -9,-5 -9,-11 v-6 Z" fill="none" stroke="${t.green}" stroke-width="1.6"/><path d="M${scx - 4},${scy - 5} l3,3 l5,-6" fill="none" stroke="${t.green}" stroke-width="1.6"/>`);
	{ const tw = measure('CLIENT SDK', 9, 700, true) + 14; pill(scx - tw / 2, scy + 23, 'CLIENT SDK', { tone: 'green', size: 9, weight: 700 }); }
	const bx = gx + gw + 14;
	d.push((t) => `<line x1="${bx}" y1="${gy - 10}" x2="${bx}" y2="${gy + gh + 8}" stroke="${t.green}" stroke-width="1.5" stroke-dasharray="4 4"/>`);
	pill(bx - 62, gy - 32, 'ZERO-ROW BOUNDARY', { tone: 'green', size: 9.5, weight: 700 });
	const mxs = bx + 8;
	const pkt = (k, fn) => { d.push(() => `<g class="pkt p${k}">`); const w = fn(); d.push(() => '</g>'); return w; };
	pkt(0, () => pill(mxs, gy - 2, 'null_rate 0.001', { tone: 'accent', size: 10 }));
	pkt(1, () => pill(mxs, gy + 34, 'rows 48,212', { tone: 'accent', size: 10 }));
	const frw = pkt(2, () => pill(mxs, gy + 70, 'fail_rate 0.0004', { tone: 'accent', size: 10 }));
	let ex = gx;
	['SQL', 'Spark', 'Python', 'Custom'].forEach((e) => { ex += pill(ex, gy + gh + 16, e, { mono: false, size: 11 }) + 6; });
	d.text({ x: lx + 22, y: bot - 30, text: 'Only measures and instants leave. The rows stay where they are.', size: 11.5, color: 'body', maxW: lw - 44 });

	// ---- 3 JUDGE
	d.push((t) => `<rect x="${mx - 6}" y="${top - 6}" width="${mw + 12}" height="${bot - top + 12}" rx="18" fill="none" stroke="${t.accent}" stroke-opacity="0.3" stroke-width="5"/>`);
	d.rect({ x: mx, y: top, w: mw, h: bot - top, fill: 'card', stroke: 'accent', rx: 14, sw: 2 });
	head(mx + 22, top + 26, 3, 'JUDGE');
	icon('scales', mx + mw - 42, top + 16, 'accent', 22);
	d.text({ x: mx + 22, y: top + 56, text: 'The Data Quality Server is the only judge.', size: 12.5, weight: 600, color: 'text' });
	let px = mx + 22;
	px += pill(px, top + 72, 'rules v3 thresholds', { size: 10 }) + 6;
	d.text({ x: px + 2, y: top + 88, text: '+', size: 13, weight: 700, color: 'muted' }); px += 16;
	px += pill(px, top + 72, 'fresh measures', { tone: 'accent', size: 10 }) + 6;
	d.text({ x: px, y: top + 88, text: '⇒', size: 13, weight: 700, color: 'muted' });
	pill(mx + 22, top + 102, 'a verdict per rule · a state per dimension');
	d.rect({ x: mx + 22, y: top + 136, w: mw - 44, h: 32, rx: 8, fill: 'redSoft', stroke: 'red', sw: 1.25 });
	d.push((t) => `<path d="M${mx + 38},${top + 146} l6.5,12 h-13 Z" fill="none" stroke="${t.red}" stroke-width="1.4" stroke-linejoin="round"/>`);
	d.text({ x: mx + 52, y: top + 157, text: 'Missing or expired evidence is never a pass', size: 11, weight: 700, color: 'red' });
	d.eyebrow({ x: mx + 22, y: top + 198, text: 'What the server remembers' });
	const mem = [['Evidence', 'every measure and when it was measured', 'row_count · 12 s ago'], ['Rule versions', 'never edited after publishing', 'v1 · v2 · v3 locked'], ['Decision log', 'each question and its answer', 'req_9a1 → ALLOW']];
	mem.forEach(([t, b, m], i) => {
		const y = top + 212 + i * 72;
		d.rect({ x: mx + 22, y, w: mw - 44, h: 62, rx: 9, fill: 'surface', stroke: 'border' });
		d.circle({ cx: mx + 38, cy: y + 20, r: 4, fill: 'green' });
		d.text({ x: mx + 50, y: y + 24, text: t, size: 13.5, weight: 700, color: 'text' });
		d.text({ x: mx + 50, y: y + 41, text: b, size: 11, color: 'body' });
		d.text({ x: mx + 50, y: y + 55, text: m, size: 10, color: 'muted', mono: true });
		lock(mx + mw - 46, y + 28);
	});
	const gby = bot - 62;
	d.rect({ x: mx + 22, y: gby, w: mw - 44, h: 44, rx: 9, fill: 'greenSoft', stroke: 'green', sw: 1.25 });
	for (let i = 0; i < 3; i++) d.rect({ x: mx + 34, y: gby + 13 + i * 7, w: 22, h: 3.5, rx: 1.5, fill: 'green', stroke: 'none', opacity: 0.6 });
	d.push((t) => `<line x1="${mx + 32}" y1="${gby + 36}" x2="${mx + 58}" y2="${gby + 9}" stroke="${t.red}" stroke-width="1.8"/>`);
	d.text({ x: mx + 68, y: gby + 18, text: 'It never holds a row of your data', size: 11.5, weight: 700, color: 'text' });
	d.text({ x: mx + 68, y: gby + 34, text: 'and has no way to reach it.', size: 11.5, weight: 700, color: 'text' });

	// ---- 4 READ AND DECIDE
	d.rect({ x: rx, y: top, w: rw, h: bot - top, fill: 'card', stroke: 'border', rx: 14, shadow: true });
	head(rx + 20, top + 26, 4, 'READ AND DECIDE');
	icon('check', rx + rw - 40, top + 16, 'muted', 20);
	d.text({ x: rx + 20, y: top + 56, text: 'People, pipelines and AI agents read the same facts.', size: 12.5, weight: 600, color: 'text', maxW: rw - 40 });
	const cw2 = (rw - 48) / 2;
	[['Web portal', 'layers'], ['CLI', 'search'], ['Pipeline gate', 'pipeline'], ['AI agent', 'robot']].forEach(([c, ic], i) => {
		const x = rx + 20 + (i % 2) * (cw2 + 8), y = top + 90 + Math.floor(i / 2) * 38;
		d.rect({ x, y, w: cw2, h: 30, rx: 7, fill: 'surface', stroke: 'border' });
		icon(ic, x + 10, y + 7, 'body', 16);
		d.text({ x: x + 34, y: y + 20, text: c, size: 12, weight: 600, color: 'text' });
	});
	d.text({ x: rx + 20, y: top + 186, text: 'all four ask the same server', size: 10, color: 'muted', mono: true });
	const dec = [['ALLOW', 'go ahead', 'green'], ['ALLOW WITH CAVEAT', 'proceed with duties', 'amber'], ['DENY', 'stop and ask', 'red']];
	dec.forEach(([k, v, c], i) => {
		const y = top + 200 + i * 38;
		d.rect({ x: rx + 20, y, w: rw - 40, h: 30, rx: 7, fill: `${c}Soft`, stroke: c, sw: i === 0 ? 2 : 1.25 });
		d.text({ x: rx + 32, y: y + 20, text: k, size: 11.5, weight: 700, color: c, mono: true });
		d.text({ x: rx + rw - 32, y: y + 20, text: v, size: 10.5, color: 'body', anchor: 'end' });
	});
	const ay = top + 324;
	d.rect({ x: rx + 20, y: ay, w: rw - 40, h: 114, rx: 9, fill: 'surface', stroke: 'borderStrong' });
	d.text({ x: rx + 32, y: ay + 20, text: 'THE ANSWER', size: 10.5, weight: 700, color: 'text', spacing: 0.8 });
	d.text({ x: rx + rw - 32, y: ay + 20, text: 'decide', size: 10.5, color: 'muted', anchor: 'end' });
	d.line({ pts: [[rx + 32, ay + 28], [rx + rw - 32, ay + 28]], color: 'border' });
	[['VERDICT', 'ALLOW'], ['REASON', 'every rule in limit'], ['RULE_VERSION', '3'], ['VALID_UNTIL', 'lease end (+26 h)']].forEach(([k, v], i) => {
		const y = ay + 48 + i * 18;
		d.text({ x: rx + 32, y, text: k, size: 9.5, weight: 600, color: 'muted', mono: true });
		d.text({ x: rx + 122, y, text: v, size: 10, color: 'text', mono: true });
	});
	d.text({ x: rx + 20, y: ay + 140, text: 'The same valid_until is on every surface: one instant, stamped by the server. Every answer expires. When the lease ends, the reader asks again.', size: 11, color: 'body', maxW: rw - 40 });

	// ---- arrows between panels (animated)
	const g1 = lx + lw, g2 = mx, gl = (g1 + g2) / 2;
	flow([[g1 + 2, vy + 16], [g2 - 8, vy + 16]], 'accent');
	cpill(gl, vy - 36, ['a rule', 'version'], 'accent');
	const fy = gy + 81;
	flow([[mxs + frw + 2, fy], [g2 - 8, fy]], 'accent');
	cpill(gl, fy - 62, ['measures', '+ instants', 'no rows'], 'accent');
	flow([[g2 - 8, bot - 46], [g1 + 4, bot - 46]], 'text', 'flow-slow');
	cpill(gl, bot - 38, ['plan: what', 'to measure'], 'dark');
	const g3 = mx + mw, g4 = rx, gm = (g3 + g4) / 2;
	flow([[g4 - 4, top + 120], [g3 + 8, top + 120]], 'accent');
	d.circle({ cx: g4 - 2, cy: top + 120, r: 4, fill: 'accent' });
	cpill(gm, top + 54, ['asks: may', 'I use this', 'data?'], 'accent');
	flow([[g3 + 8, top + 344], [g4 - 4, top + 344]], 'text', 'flow-slow');
	cpill(gm, top + 356, ['verdict', 'reason', 'version', '+ lease'], 'dark');
	// lease clock
	const ccx = gm, ccy = top + 222, cr = 28;
	flow([[ccx, ccy - cr - 4], [ccx, top + 128]], 'amber', 'flow-slow');
	d.circle({ cx: ccx, cy: ccy, r: cr, fill: 'card', stroke: 'border', sw: 3 });
	d.push((t) => `<circle cx="${ccx}" cy="${ccy}" r="${cr}" fill="none" stroke="${t.amber}" stroke-width="3" stroke-linecap="round" stroke-dasharray="175.9" transform="rotate(-90 ${ccx} ${ccy})" class="lease-arc"/>`);
	['26:00:00', '19:30:00', '13:00:00', '06:30:00'].forEach((tx, i) => d.push((t) => `<text x="${ccx}" y="${ccy + 3.5}" font-size="9.5" font-weight="700" fill="${t.amber}" text-anchor="middle" font-family="${MONO}" class="tick t${i}">${tx}</text>`));
	cpill(ccx, ccy + cr + 10, ['lease ends:', 'ask again'], 'amber');

	// ---- when it goes wrong
	const wy = bot + 32;
	d.eyebrow({ x: lx, y: wy, text: 'When it goes wrong' });
	const cardIcons = ['refresh', 'shield', 'padlock'];
	const cards = [
		['STALE EVIDENCE', 'amber', [['past its lease', 'neutral'], ['UNVERIFIED', 'neutral'], ['CAVEAT', 'amber']], 'The state is never a pass. The reader gets a caveat, not a clean allow, until a run measures again.'],
		['A RULE FAILS', 'red', [['fail_rate > limit', 'neutral'], ['FAIL · hold', 'neutral'], ['DENY · no lease', 'red']], 'A fresh measure breaks a rule marked hold: stop, and ask who owns the dataset.'],
		['ROLL BACK A RULE', 'accent', [['pointer v3 → v2', 'neutral'], ['judge uses v2', 'neutral'], ['next lease: v2', 'accent']], 'One pointer moves. Nothing is recomputed and no row is touched.'],
	];
	const cwid = (RR - lx - 32) / 3;
	cards.forEach(([t, c, chips, txt], i) => {
		const x = lx + i * (cwid + 16), y = wy + 12;
		d.rect({ x, y, w: cwid, h: 112, fill: 'card', stroke: 'border', rx: 12, shadow: true });
		icon(cardIcons[i], x + 16, y + 14, c, 20);
		d.text({ x: x + 42, y: y + 29, text: t, size: 13, weight: 700, color: 'text', spacing: 1.2 });
		let cx2 = x + 18;
		chips.forEach(([ct, tone], j) => {
			cx2 += pill(cx2, y + 44, ct, { tone, size: 10 });
			if (j < chips.length - 1) { d.text({ x: cx2 + 7, y: y + 59, text: '→', size: 12, color: 'muted', anchor: 'middle' }); cx2 += 14; }
		});
		d.text({ x: x + 18, y: y + 88, text: txt, size: 11, color: 'body', maxW: cwid - 36 });
	});
	// legend
	const ly = wy + 156;
	const leg = [['accent', false, 'goes to the server'], ['text', false, 'comes back'], ['amber', true, 'when a lease runs out'], ['green', true, 'the zero-row boundary']];
	let lxx = lx;
	leg.forEach(([c, dash, label]) => {
		const x0 = lxx;
		d.push((t) => `<line x1="${x0}" y1="${ly - 4}" x2="${x0 + 26}" y2="${ly - 4}" stroke="${t[c]}" stroke-width="2.5"${dash ? ' stroke-dasharray="5 4"' : ''}/>`);
		d.text({ x: x0 + 34, y: ly, text: label, size: 11.5, color: 'muted' });
		lxx += 34 + measure(label, 11.5) + 28;
	});
	return d;
}

// ---------------------------------------------------------------------------
// Quality as a policy guardrail
// ---------------------------------------------------------------------------
function dGuardrail() {
	const d = new Diagram('quality-guardrail', W, 470,
		'Quality as a policy guardrail',
		'The verdict and its lease enter the policy decision beside identity and purpose. Advice becomes enforcement.');
	const ins = [['Who', 'quality insights agent, acting for Priya', 'card'], ['Purpose', 'care-program quality review', 'card'], ['Quality', 'verdict, rule version, lease from the Data Quality Server', 'amber']];
	ins.forEach(([k, v, tone], i) => {
		const y = 96 + i * 82;
		d.box({ x: L, y, w: 230, h: 68, tone, title: k, body: v, align: 'left', valign: 'top', ts: 13, bs: 11.5, pad: 12, shadow: tone === 'card' });
		d.arrow({ pts: [[L + 232, y + 34], [L + 258, y + 34], [L + 258, 219], [L + 276, 219]], color: i === 2 ? 'amber' : 'muted', sw: i === 2 ? 2 : 1.5 });
	});
	d.box({ x: L + 280, y: 156, w: 200, h: 126, tone: 'strong', title: 'Policy engine', body: 'decides every call, on current policy and the current lease', ts: 15, bs: 12, pad: 14 });
	const outs = [['ALLOW', 'proceed, until the lease ends', 'green'], ['ALLOW WITH CAVEAT', 'duties: state the caveat · cite the last verified instant · nothing irreversible', 'amber'], ['DENY', 'a hold, a failure or no evidence: no grant overrides it', 'red']];
	const ox = L + 520, ow = R - ox;
	outs.forEach(([k, v, c], i) => {
		const y = 96 + i * 82;
		d.arrow({ pts: [[L + 482, 219], [ox - 26, 219], [ox - 26, y + 34], [ox - 2, y + 34]], color: c, sw: 1.75 });
		d.rect({ x: ox, y, w: ow, h: 68, rx: 10, fill: `${c}Soft`, stroke: c, sw: 1.25 });
		d.text({ x: ox + 14, y: y + 24, text: k, size: 12, weight: 700, color: c, mono: true });
		d.text({ x: ox + 14, y: y + 42, text: v, size: 11, color: 'body', maxW: ow - 28 });
	});
	// expiry band
	d.eyebrow({ x: L, y: 368, text: 'Every expiry follows the lease' });
	d.chips({ x: L, y: 380, maxW: CW, mono: true, size: 11, items: [{ text: 'context package expires ≤ lease end', tone: 'accent' }, { text: 'answer valid_until = lease end', tone: 'accent' }, { text: 'memory claim expires ≤ lease end', tone: 'accent' }] });
	d.text({ x: L, y: 444, text: 'A grant widens what a reader may use. It never widens what is trustworthy.', size: 12.5, weight: 700, color: 'accent' });
	return d;
}

// ---------------------------------------------------------------------------
const diagrams = [dZoom, dLease, dLastCheck, dGaps, dMeasure, dVersions, dExpiry, dDecision, dGuardrail, dFailClosed, dNight, dRoles, dFits, dMeasures, dPath];

mkdirSync(PUBLIC_DIR, { recursive: true });
[dHero, ...diagrams].forEach((make, idx) => {
	const d = make();
	if (idx > 0) d.name = `${String(idx).padStart(2, '0')}-${d.name.replace(/^\d+-/, '')}`;
	for (const [mode, theme] of Object.entries(THEMES)) {
		const file = `${d.name}${mode === 'dark' ? '-dark' : ''}.svg`;
		writeFileSync(join(HERE, file), d.render(theme));
		copyFileSync(join(HERE, file), join(PUBLIC_DIR, file));
	}
	console.log(`✓ ${d.name}`);
});
console.log(`\n${(diagrams.length + 1) * 2} SVGs written to ${HERE}\nand mirrored to ${PUBLIC_DIR}`);
