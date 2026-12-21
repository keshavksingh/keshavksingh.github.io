// Shared diagram kit for the blog's hand-built SVG diagrams.
//
// Each post keeps its own generator (images/diagrams.mjs) and imports the theme
// tokens, text measurement and the Diagram builder from here, so every post's
// visuals share one look in light and dark mode.
// No dependencies: plain Node, plain SVG.

// ---------------------------------------------------------------------------
// Themes: matched to the site's tokens in src/styles/global.css
// ---------------------------------------------------------------------------
export const THEMES = {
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

export const TONES = {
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

export const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
export const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
export const MARKER_COLORS = ['muted', 'accent', 'green', 'red', 'amber', 'purple', 'text', 'borderStrong'];

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------------------------------------------------------------------------
// Text measurement: Helvetica advance widths (per 1000 em), with a small safety
// factor so system UI fonts that run slightly wider still fit.
// ---------------------------------------------------------------------------
export const REG = { ' ': 278, a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611, '.': 278, ',': 278, ':': 278, ';': 278, '-': 333, '(': 333, ')': 333, '/': 278, "'": 191, '"': 355, '?': 556, '!': 278, '·': 278, '×': 584, '→': 1000, '±': 584, '+': 584, '=': 584, '_': 556, '@': 1015, '<': 584, '>': 584, '%': 889, '&': 667, '−': 584, '–': 556, '—': 1000, '✕': 800, '⋈': 800, '≤': 584, '*': 389, '#': 556 };
export const BOLD = { ...REG, a: 556, b: 611, c: 556, d: 611, e: 556, f: 333, g: 611, h: 611, i: 278, j: 278, k: 556, l: 278, m: 889, n: 611, o: 611, p: 611, q: 611, r: 389, s: 556, t: 333, u: 611, v: 556, w: 778, x: 556, y: 556, z: 500, A: 722, B: 722, J: 556, K: 722, L: 611, '?': 611, ':': 333, ';': 333, '!': 333, '-': 333, "'": 238 };
export const SAFETY = 1.05;

export function measure(s, size, weight = 400, mono = false) {
	if (mono) return String(s).length * size * 0.61;
	const table = weight >= 600 ? BOLD : REG;
	let w = 0;
	for (const ch of String(s)) w += table[ch] ?? (/[0-9]/.test(ch) ? 556 : ch === ch.toUpperCase() ? 667 : 556);
	return (w / 1000) * size * SAFETY;
}

export function wrap(text, maxW, size, weight = 400, mono = false) {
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
export function roundedPath(pts, r = 7) {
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
// Dash animation for Diagram.flow(). Respects the reader's reduced-motion setting.
export const FLOW_CSS = `
.flow { stroke-dasharray: 7 6; animation: kflow 1.1s linear infinite; }
.flow-slow { stroke-dasharray: 6 6; animation: kflow 1.9s linear infinite; }
@keyframes kflow { to { stroke-dashoffset: -26; } }
@media (prefers-reduced-motion: reduce) { .flow, .flow-slow { animation: none; } }`;

export class Diagram {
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

	// An animated arrow: dashes travel along the path in the direction of flow.
	// Use it only for live traffic (requests, context, data), never for plain sequence.
	flow({ pts, color = 'accent', sw = 1.75, r = 7, slow = false, head = true }) {
		this.animated = true;
		const d = roundedPath(pts, r);
		return this.push((t) => `<path d="${d}" fill="none" stroke="${t[color]}" stroke-width="${sw}" class="${slow ? 'flow-slow' : 'flow'}" stroke-linejoin="round" stroke-linecap="round"${head ? ` marker-end="url(#ah-${color})"` : ''}/>`);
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
			`<defs>${markers}${shadow}${this.animated || this.css ? `<style>${this.animated ? FLOW_CSS : ''}${this.css ? this.css(t) : ''}</style>` : ''}</defs>`,
			`<rect width="${this.w}" height="${this.h}" rx="14" fill="${t.bg}"/>`,
			head,
			...this.els.map((fn) => fn(t)),
			'</svg>',
		].join('\n');
	}
}

export const W = 860, L = 28, R = 832, CW = R - L; // canvas, left/right margins, content width
