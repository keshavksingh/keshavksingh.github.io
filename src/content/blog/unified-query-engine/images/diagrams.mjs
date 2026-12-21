// Diagram generator for "How I Turned Spark Connect Into a Multi-Tenant Query Engine".
//
// Run from the repo root:
//   node src/content/blog/unified-query-engine/images/diagrams.mjs [NN ...]
//
// Writes <name>.svg (light) and <name>-dark.svg (dark) next to this file, and mirrors
// both into public/images/blog/unified-query-engine/ for the .themed-svg markup.
// Shares its look with every other post through ../../diagram-kit.mjs.

import { writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { THEMES, Diagram, W, L, R, CW } from '../../diagram-kit.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG = 'unified-query-engine';
const PUBLIC_DIR = join(HERE, '../../../../..', 'public/images/blog', SLUG);

const TONES = { card: ['card', 'border'], accent: ['accentSoft', 'accent'], purple: ['purpleSoft', 'purple'], green: ['greenSoft', 'green'], amber: ['amberSoft', 'amber'], red: ['redSoft', 'red'], neutral: ['surface', 'border'] };
const USERS = [['Jane', 'jane@company.com', 'accent'], ['Alex', 'alex@company.com', 'amber'], ['Sam', 'sam@company.com', 'purple']];

// Card with a title and optional detail, centred or left-aligned.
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

// ---------------------------------------------------------------------------
// 00 · Where does user identity go?
// ---------------------------------------------------------------------------
function f00() {
	const d = new Diagram('00-identity-split', W, 690,
		'Where does user identity go?',
		'Separate the compute identity (who runs the query) from the data identity (who accesses the data).');
	const pw = (CW - 24) / 2;
	const panel = (px, split) => {
		const tone = split ? 'green' : 'red';
		d.rect({ x: px, y: 100, w: pw, h: 440, fill: `${tone}Soft`, stroke: tone, rx: 14, sw: 1.25 });
		d.eyebrow({ x: px + 16, y: 124, text: split ? 'Identity-Split · per-user credentials' : 'Traditional · shared service principal', color: tone });
		const uw = (pw - 32 - 20) / 3;
		const U = USERS.map(([n, , c], i) => {
			const x = px + 16 + i * (uw + 10);
			d.rect({ x, y: 140, w: uw, h: 34, fill: 'card', stroke: split ? c : 'border', rx: 17, sw: split ? 1.5 : 1.25 });
			d.circle({ cx: x + 18, cy: 157, r: 6, fill: c });
			d.text({ x: x + 30, y: 161.5, text: n, size: 12, weight: 700, color: 'text' });
			return { cx: x + uw / 2, b: 174 };
		});
		const ew = 170, ex = px + pw / 2 - ew / 2, ey = 222;
		d.rect({ x: ex, y: ey, w: ew, h: 44, fill: split ? 'card' : 'surface2', stroke: 'borderStrong', rx: 10, sw: 1.5, shadow: true });
		d.text({ x: ex + ew / 2, y: ey + 20, text: 'Query engine', size: 12.5, weight: 800, color: 'text', anchor: 'middle' });
		d.text({ x: ex + ew / 2, y: ey + 35, text: split ? 'compute only' : 'authenticates as itself', size: 10, color: 'muted', anchor: 'middle' });
		U.forEach((u, i) => {
			const c = split ? USERS[i][2] : 'muted';
			d.arrow({ pts: [[u.cx, u.b + 2], [u.cx, 198], [ex + ew / 2 + (i - 1) * 40, 198], [ex + ew / 2 + (i - 1) * 40, ey - 3]], color: c, sw: 1.5, r: 6 });
		});
		const srcs = ['ADLS', 'BigQuery', 'Snowflake'];
		const sy = 312, sw2 = uw;
		const S = srcs.map((n, i) => {
			const x = px + 16 + i * (uw + 10);
			d.rect({ x, y: sy, w: sw2, h: 54, fill: 'card', stroke: 'border', rx: 9, shadow: true });
			d.text({ x: x + sw2 / 2, y: sy + 22, text: n, size: 12, weight: 700, color: 'text', anchor: 'middle' });
			d.text({ x: x + sw2 / 2, y: sy + 40, text: split ? USERS[i][0].toLowerCase() + '@' : 'svc-acct', size: 10.5, weight: 600, color: split ? USERS[i][2] : 'muted', anchor: 'middle', mono: true });
			return { cx: x + sw2 / 2, y: sy };
		});
		S.forEach((s, i) => {
			const sx0 = ex + ew / 2 + (i - 1) * 40;
			const pts = [[sx0, ey + 46], [sx0, 290], [s.cx, 290], [s.cx, s.y - 3]];
			if (split) d.flow({ pts, color: USERS[i][2], sw: 1.75, r: 6 });
			else d.arrow({ pts, color: 'muted', dash: '5 4', sw: 1.5, r: 6 });
		});
		// audit log
		const ay = 392, ah = 132;
		d.rect({ x: px + 16, y: ay, w: pw - 32, h: ah, fill: 'card', stroke: tone, rx: 10, sw: 1.5 });
		d.eyebrow({ x: px + 30, y: ay + 22, text: 'Storage audit log', color: tone });
		const rows = split ? USERS.map(([, e], i) => [e, srcs[i]]) : srcs.map((s) => ['platform-svc-acct', s]);
		rows.forEach(([who, what], i) => {
			const y = ay + 46 + i * 20;
			d.text({ x: px + 30, y, text: who, size: 11, weight: 600, color: split ? USERS[i][2] : 'body', mono: true });
			d.text({ x: px + pw - 30, y, text: `→ ${what}`, size: 11, color: 'body', mono: true, anchor: 'end' });
		});
		d.text({ x: px + 30, y: ay + ah - 14, text: split ? 'Full per-user traceability.' : 'Who accessed what? Unknown.', size: 12, weight: 800, color: tone });
	};
	panel(L, false);
	panel(L + pw + 24, true);
	d.eyebrow({ x: L, y: 576, text: 'What the split changes' });
	const og = 14, ow = (CW - 2 * og) / 3;
	[['Audit trails become real', 'The storage provider\'s native log records the individual.'],
	 ['Least privilege becomes possible', 'Each credential carries only its user\'s permissions.'],
	 ['Self-service becomes real', 'Register credentials, query immediately. No ticket.']].forEach(([t, dt], i) => {
		const x = L + i * (ow + og);
		d.rect({ x, y: 590, w: ow, h: 80, fill: 'card', stroke: 'border', rx: 10, shadow: true });
		d.rect({ x, y: 590, w: 4, h: 80, fill: 'green', stroke: 'none', rx: 2 });
		d.text({ x: x + 16, y: 614, text: t, size: 12.5, weight: 800, color: 'text' });
		d.text({ x: x + 16, y: 634, text: dt, size: 10.5, color: 'body', maxW: ow - 30, lh: 1.35 });
	});
	return d;
}

// ---------------------------------------------------------------------------
// 01 · How a query flows through the system
// ---------------------------------------------------------------------------
function f01() {
	const d = new Diagram('01-system-architecture', W, 616,
		'Shared compute, isolated identity',
		'Every query runs on shared Spark pools in its own session, tagged with the user who submitted it.');
	const MR = 596;
	// row 1
	const y1 = 108;
	d.rect({ x: L, y: y1, w: 150, h: 56, fill: 'card', stroke: 'border', rx: 28 });
	USERS.forEach(([n, , c], i) => d.circle({ cx: L + 26 + i * 18, cy: y1 + 28, r: 8, fill: c, stroke: 'card', sw: 2 }));
	d.text({ x: L + 86, y: y1 + 33, text: 'Users', size: 12.5, weight: 700, color: 'text' });
	const fe = node(d, { x: L + 186, y: y1, w: 170, h: 56, title: 'React frontend', detail: 'browse, query, review' });
	const api = node(d, { x: L + 392, y: y1, w: MR - L - 392, h: 56, title: 'FastAPI', detail: 'auth · credentials · AI SQL', tone: 'accent' });
	d.flow({ pts: [[L + 152, y1 + 28], [fe.x - 3, y1 + 28]], color: 'accent', sw: 1.5 });
	d.flow({ pts: [[fe.r + 2, y1 + 28], [api.x - 3, y1 + 28]], color: 'accent', sw: 1.5 });
	d.label({ x: (fe.r + api.x) / 2, y: y1 + 20, text: 'REST', size: 10, color: 'muted', bg: 'bg' });
	// row 2
	const wk = node(d, { x: api.x, y: 216, w: api.w, h: 56, title: 'Celery workers ×3', detail: 'dispatch · cleanup · spill', tone: 'accent' });
	d.flow({ pts: [[api.cx, api.b + 2], [api.cx, wk.y - 3]], color: 'accent', sw: 1.5 });
	d.label({ x: api.cx + 6, y: 198, text: 'dispatch', size: 10, color: 'muted', anchor: 'start', bg: 'bg' });
	// pools
	const py = 330, ph = 110;
	d.rect({ x: L, y: py, w: MR - L, h: ph, fill: 'purpleSoft', stroke: 'purple', rx: 12, sw: 1.25 });
	d.eyebrow({ x: L + 14, y: py + 22, text: 'Spark pools · shared by every user', color: 'purple' });
	const pg = 12, pcw = (MR - L - 28 - 2 * pg) / 3;
	const P = ['A', 'B', 'C'].map((n, i) => {
		const x = L + 14 + i * (pcw + pg);
		node(d, { x, y: py + 34, w: pcw, h: 60, title: `Pool ${n}`, detail: 'Master + Worker + Connect' });
		return { cx: x + pcw / 2, b: py + 96, y: py + 36 };
	});
	// workers -> pools
	d.line({ pts: [[wk.cx, wk.b], [wk.cx, 300]], color: 'purple', sw: 1.5 });
	d.line({ pts: [[P[0].cx, 300], [P[2].cx, 300]], color: 'purple', sw: 1.5 });
	P.forEach((p) => d.flow({ pts: [[p.cx, 300], [p.cx, py - 3]], color: 'purple', sw: 1.5 }));
	d.label({ x: P[1].cx - 64, y: 304, text: 'gRPC · spark.query.user_id', size: 10, color: 'purple', bg: 'bg', mono: true });
	// sources
	const sy = 500;
	d.rect({ x: L, y: sy - 24, w: MR - L, h: 112, fill: 'surface', stroke: 'border', rx: 12 });
	d.eyebrow({ x: L + 14, y: sy - 4, text: 'Data sources · each user\'s own credentials' });
	const srcs = [['Azure', 'ADLS · OneLake · SQL'], ['AWS', 'S3'], ['GCP', 'GCS · BigQuery'], ['SaaS', 'Snowflake · Databricks']];
	const sg = 10, scw = (MR - L - 28 - 3 * sg) / 4;
	srcs.forEach(([t, dt], i) => node(d, { x: L + 14 + i * (scw + sg), y: sy + 8, w: scw, h: 64, title: t, detail: dt }));
	P.forEach((p, i) => {
		d.flow({ pts: [[p.cx, py + ph + 2], [p.cx, sy - 27]], color: USERS[i][2], sw: 1.5, slow: true });
		d.label({ x: p.cx + 6, y: py + ph + 20, text: `as ${USERS[i][0].toLowerCase()}@`, size: 10, color: USERS[i][2], anchor: 'start', bg: 'bg', mono: true });
	});
	// coordination
	const cx0 = 626, cw = R - cx0;
	d.eyebrow({ x: cx0, y: y1 - 8, text: 'Coordination' });
	const pgc = node(d, { x: cx0, y: y1, w: cw, h: 56, title: 'PostgreSQL 16', detail: 'Fernet-encrypted credentials', align: 'start' });
	const rd = { x: cx0, y: 216, w: cw, h: 224 };
	d.rect({ ...rd, fill: 'amberSoft', stroke: 'amber', rx: 10, sw: 1.5, shadow: true });
	d.text({ x: cx0 + 12, y: 240, text: 'Redis 7', size: 12.5, weight: 700, color: 'text' });
	d.text({ x: cx0 + 12, y: 256, text: 'the coordination bus', size: 10.5, color: 'muted' });
	[['spark:token:{user}:{account}', 'encrypted tokens'], ['pool semaphores', 'Lua acquire / release'], ['circuit:{pool}', 'breaker state']].forEach(([k, v], i) => {
		const y = 274 + i * 52;
		d.rect({ x: cx0 + 10, y, w: cw - 20, h: 42, fill: 'card', stroke: 'border', rx: 7 });
		d.text({ x: cx0 + 20, y: y + 17, text: k, size: 9.5, weight: 700, color: 'text', mono: true });
		d.text({ x: cx0 + 20, y: y + 32, text: v, size: 10, color: 'muted' });
	});
	d.arrow({ pts: [[api.r + 3, api.cy], [cx0 - 3, api.cy]], color: 'muted', sw: 1.5 });
	d.label({ x: (api.r + cx0) / 2, y: api.cy - 8, text: 'read', size: 10, color: 'muted', bg: 'bg' });
	d.flow({ pts: [[wk.r + 3, wk.cy], [cx0 - 3, wk.cy]], color: 'amber', sw: 1.5 });
	d.label({ x: (wk.r + cx0) / 2, y: wk.cy - 8, text: 'store', size: 10, color: 'amber', bg: 'bg' });
	d.flow({ pts: [[MR + 2, py + 66], [cx0 - 3, py + 66]], color: 'amber', sw: 1.5 });
	d.label({ x: (MR + cx0) / 2, y: py + 58, text: 'read', size: 10, color: 'amber', bg: 'bg' });
	void pgc;
	// scale note
	d.rect({ x: cx0, y: sy - 24, w: cw, h: 112, fill: 'greenSoft', stroke: 'green', rx: 12, sw: 1.25 });
	d.text({ x: cx0 + 14, y: sy + 2, text: '16 containers', size: 18, weight: 800, color: 'green' });
	d.text({ x: cx0 + 14, y: sy + 22, text: 'at 10 users or 50.', size: 11, color: 'body' });
	d.text({ x: cx0 + 14, y: sy + 46, text: 'Only Redis keys scale', size: 11, weight: 700, color: 'text' });
	d.text({ x: cx0 + 14, y: sy + 62, text: 'with users.', size: 11, weight: 700, color: 'text' });
	return d;
}

// ---------------------------------------------------------------------------
// 02 · The credential lifecycle
// ---------------------------------------------------------------------------
function f02() {
	const d = new Diagram('02-credential-lifecycle', W, 624,
		'Encrypt, route, destroy',
		'A credential is encrypted before it is stored and decrypted only inside the process that needs it.');
	const phases = [
		['Phase 1', 'Encrypted at rest', 'PostgreSQL', 'accent', [
			['User registers', 'client_secret'],
			['Fernet encrypt', 'Python cryptography'],
			['PostgreSQL', 'encrypted_client_secret'],
		]],
		['Phase 2', 'Query-time transit', 'PostgreSQL → Redis', 'amber', [
			['API decrypts', 'client_secret'],
			['Azure AD OAuth2', 'or S3 keys, GCS JSON'],
			['Re-encrypt', 'ref_count++'],
		]],
		['Phase 3', 'JVM consumption', 'Redis → Hadoop', 'purple', [
			['Credential provider', 'reads user_id from conf'],
			['FernetDecryptor', 'pure Java, zero deps'],
			['Authenticate', 'bearer token to storage'],
		]],
		['Phase 4', 'Cleanup', 'after the query', 'green', [
			['ref_count--', 'per finished query'],
			['Delete key if 0', 'last query out'],
			['TTL safety net', 'expires even if cleanup fails'],
		]],
	];
	const g = 18, cw = (CW - 3 * g) / 4, y0 = 100, ch = 352;
	const STATE = [['p', 'e', 'e'], ['p', 'p', 'e'], ['e', 'p', 'p'], [null, null, null]];
	const cols = phases.map(([ph, name, where, c, steps], i) => {
		const x = L + i * (cw + g);
		d.rect({ x, y: y0, w: cw, h: ch, fill: `${c}Soft`, stroke: c, rx: 12, sw: 1.25 });
		d.eyebrow({ x: x + 14, y: y0 + 22, text: ph, color: c });
		d.text({ x: x + 14, y: y0 + 44, text: name, size: 14, weight: 800, color: 'text' });
		d.text({ x: x + 14, y: y0 + 62, text: where, size: 10.5, color: 'muted' });
		const S = steps.map(([t, dt], j) => {
			const y = y0 + 82 + j * 88;
			const n = node(d, { x: x + 12, y, w: cw - 24, h: 60, title: t, detail: dt, mono: t.includes('_') || t.includes('--'), dmono: !dt.includes(' ') });
			const st = STATE[i][j];
			if (st) d.circle({ cx: n.r - 10, cy: n.y + 10, r: 4, fill: st === 'e' ? 'green' : 'amber' });
			return n;
		});
		S.forEach((s, j) => { if (j < 2) d.flow({ pts: [[s.cx, s.b + 2], [s.cx, S[j + 1].y - 3]], color: c, sw: 1.5 }); });
		return { x, r: x + cw, S };
	});
	// between phases
	for (let i = 0; i < 3; i++) {
		const a = cols[i].S[2], b = cols[i + 1].S[0];
		d.flow({ pts: [[a.r + 2, a.cy], [a.r + g / 2 + 6, a.cy], [a.r + g / 2 + 6, b.cy], [b.x - 3, b.cy]], color: 'muted', sw: 1.5, r: 6 });
	}
	// Redis hash card
	d.circle({ cx: L + 6, cy: 470, r: 4, fill: 'green' });
	d.text({ x: L + 16, y: 474, text: 'held encrypted', size: 10.5, color: 'muted' });
	d.circle({ cx: L + 126, cy: 470, r: 4, fill: 'amber' });
	d.text({ x: L + 136, y: 474, text: 'plaintext, only in the memory of the process using it', size: 10.5, color: 'muted' });
	const hy = 498;
	d.rect({ x: L, y: hy, w: CW * 0.56, h: 104, fill: 'card', stroke: 'border', rx: 12, shadow: true });
	d.eyebrow({ x: L + 16, y: hy + 22, text: 'Redis hash, one per user and account' });
	d.text({ x: L + 16, y: hy + 44, text: 'spark:token:abc123:datalake01', size: 12, weight: 700, color: 'text', mono: true });
	[['token', 'Fernet-encrypted'], ['expiry', 'epoch milliseconds'], ['ref_count', 'concurrent queries']].forEach(([k, v], i) => {
		const x = L + 16 + i * 148;
		d.label({ x, y: hy + 72, text: k, size: 10.5, color: 'amber', anchor: 'start', bg: 'amberSoft', padX: 6, mono: true });
		d.text({ x, y: hy + 92, text: v, size: 10.5, color: 'muted' });
	});
	// invariant
	const ix = L + CW * 0.56 + 18, iw = R - ix;
	d.rect({ x: ix, y: hy, w: iw, h: 104, fill: 'greenSoft', stroke: 'green', rx: 12, sw: 1.25 });
	d.eyebrow({ x: ix + 16, y: hy + 22, text: 'The invariant', color: 'green' });
	d.text({ x: ix + 16, y: hy + 46, text: 'No plaintext credential ever', size: 13, weight: 800, color: 'text' });
	d.text({ x: ix + 16, y: hy + 64, text: 'persists in Redis.', size: 13, weight: 800, color: 'text' });
	d.text({ x: ix + 16, y: hy + 86, text: 'One Fernet key, shared by API, workers and JVMs.', size: 10.5, color: 'body', maxW: iw - 32 });
	return d;
}

// ---------------------------------------------------------------------------
// 03 · Pool management
// ---------------------------------------------------------------------------
function f03() {
	const d = new Diagram('03-pool-management', W, 470,
		'Pools are fungible',
		'Isolation happens at the session level, so any user\'s query can run on any healthy pool.');
	const y = 112, h = 64;
	const steps = [
		['Query request', 'from any user', 'neutral'],
		['Round-robin', 'next pool in the list', 'card'],
		['Circuit check', 'open? skip to the next', 'red'],
		['Lua acquire', 'atomic, no TOCTOU race', 'amber'],
	];
	const g = 26, w = (CW - 3 * g) / 4;
	const N = steps.map(([t, dt, tone], i) => {
		const n = node(d, { x: L + i * (w + g), y, w, h, title: t, detail: dt, tone, ts: 13 });
		if (i > 0) d.flow({ pts: [[L + i * (w + g) - g + 2, y + h / 2], [n.x - 3, y + h / 2]], color: 'accent', sw: 1.5 });
		return n;
	});
	// skip loop
	d.arrow({ pts: [[N[2].cx, N[2].y - 2], [N[2].cx, y - 16], [N[1].cx, y - 16], [N[1].cx, N[1].y - 3]], color: 'red', dash: '4 3', sw: 1.5, r: 6 });
	d.label({ x: (N[1].cx + N[2].cx) / 2, y: y - 12, text: 'open: try the next pool', size: 10, color: 'red', bg: 'bg' });
	// pools with slot bars
	const py = 232, ph = 124;
	d.rect({ x: L, y: py, w: 580, h: ph, fill: 'purpleSoft', stroke: 'purple', rx: 12, sw: 1.25 });
	d.eyebrow({ x: L + 14, y: py + 22, text: 'Spark pools · 10 concurrent queries each, by default', color: 'purple' });
	const pools = [['Pool A', 2, 'acquired', 'green'], ['Pool B', 6, 'acquired', 'green'], ['Pool C', 10, 'full', 'red']];
	const pg = 14, pw = (580 - 28 - 2 * pg) / 3;
	const P = pools.map(([n, used, st, c], i) => {
		const x = L + 14 + i * (pw + pg), yy = py + 36;
		d.rect({ x, y: yy, w: pw, h: 74, fill: 'card', stroke: 'border', rx: 9, shadow: true });
		d.text({ x: x + 12, y: yy + 20, text: n, size: 12.5, weight: 800, color: 'text' });
		d.text({ x: x + pw - 12, y: yy + 20, text: `${used}/10`, size: 11, weight: 700, color: c, anchor: 'end', mono: true });
		const bw = (pw - 24 - 9 * 3) / 10;
		for (let k = 0; k < 10; k++) d.rect({ x: x + 12 + k * (bw + 3), y: yy + 32, w: bw, h: 14, fill: k < used ? (c === 'red' ? 'red' : 'purple') : 'surface2', stroke: 'none', rx: 3 });
		d.text({ x: x + 12, y: yy + 64, text: used === 10 ? 'at capacity' : `${10 - used} slots free`, size: 10.5, color: 'muted' });
		return { cx: x + pw / 2, y: yy, b: yy + 74 };
	});
	d.flow({ pts: [[N[3].cx, N[3].b + 2], [N[3].cx, 210], [P[1].cx, 210], [P[1].cx, py - 3]], color: 'green', sw: 1.5, r: 8 });
	d.label({ x: P[1].cx + 60, y: 214, text: 'slot acquired', size: 10, color: 'green', bg: 'bg' });
	// busy error
	const bx = 632, bw2 = R - bx;
	const be = node(d, { x: bx, y: py + 20, w: bw2, h: 64, title: 'PoolBusyError', detail: 'every pool at capacity', tone: 'red', mono: true });
	d.arrow({ pts: [[N[3].r - 20, N[3].b + 2], [N[3].r - 20, be.y - 3]], color: 'red', dash: '4 3', sw: 1.5 });
	// release
	const ry = 384;
	const rel = node(d, { x: L + 14, y: ry, w: 2 * pw + pg, h: 52, title: 'Lua release', detail: 'atomic, when the query finishes', tone: 'amber' });
	P.slice(0, 2).forEach((p) => d.arrow({ pts: [[p.cx, p.b + 2], [p.cx, ry - 3]], color: 'muted', sw: 1.25 }));
	d.text({ x: L + 28 + 2 * (pw + pg), y: ry + 30, text: 'Routing state lives in Redis.', size: 10.5, color: 'muted' });
	// config note
	d.rect({ x: bx, y: ry - 30, w: bw2, h: 82, fill: 'surface', stroke: 'border', rx: 10 });
	d.text({ x: bx + 12, y: ry - 8, text: 'Pool list is a JSON', size: 11, weight: 700, color: 'text' });
	d.text({ x: bx + 12, y: ry + 8, text: 'environment variable:', size: 11, weight: 700, color: 'text' });
	d.text({ x: bx + 12, y: ry + 28, text: '3 pools to 5 is a', size: 10.5, color: 'body' });
	d.text({ x: bx + 12, y: ry + 42, text: 'config change.', size: 10.5, color: 'body' });
	return d;
}

// ---------------------------------------------------------------------------
// 04 · Circuit breaker
// ---------------------------------------------------------------------------
function f04() {
	const d = new Diagram('04-circuit-breaker', W, 540,
		'Not all errors are equal',
		'Bad SQL should not take a pool out of rotation. Only connection failures trip the breaker.');
	// classifier side
	const er = node(d, { x: L, y: 104, w: 330, h: 40, title: 'An error occurs', tone: 'neutral' });
	d.diamond({ cx: L + 165, cy: 200, w: 170, h: 64, text: 'Error classifier', tone: 'purple', size: 12 });
	d.arrow({ pts: [[er.cx, er.b + 2], [er.cx, 166]], color: 'muted', sw: 1.5 });
	const app = { x: L, y: 268, w: 156, h: 96 };
	const con = { x: L + 174, y: 268, w: 156, h: 96 };
	const errCard = (b, name, kind, items, tone) => {
		const [fill, stroke] = TONES[tone];
		d.rect({ ...b, fill, stroke, rx: 10, sw: 1.5, shadow: true });
		d.eyebrow({ x: b.x + 12, y: b.y + 20, text: kind, color: tone });
		d.text({ x: b.x + 12, y: b.y + 38, text: name, size: 10.5, weight: 800, color: 'text', mono: true });
		items.forEach((t, i) => d.text({ x: b.x + 12, y: b.y + 58 + i * 14, text: t, size: 10, color: 'body' }));
	};
	errCard(app, 'SparkApplicationError', 'User error', ['bad SQL', 'missing table, type error'], 'accent');
	errCard(con, 'SparkConnectionError', 'Infrastructure', ['gRPC UNAVAILABLE', 'broken pipe, DNS failure'], 'red');
	d.arrow({ pts: [[L + 80, 200], [app.x + app.w / 2, 200], [app.x + app.w / 2, app.y - 3]], color: 'accent', sw: 1.5, r: 6 });
	d.arrow({ pts: [[L + 250, 200], [con.x + con.w / 2, 200], [con.x + con.w / 2, con.y - 3]], color: 'red', sw: 1.5, r: 6 });
	const ok = node(d, { x: app.x, y: 396, w: app.w, h: 56, title: 'Returned to user', detail: 'pool stays healthy', tone: 'green' });
	d.arrow({ pts: [[ok.cx, app.y + app.h + 2], [ok.cx, ok.y - 3]], color: 'accent', sw: 1.5 });
	// state machine
	const sx = 404, sw = R - sx;
	d.rect({ x: sx, y: 104, w: sw, h: 418, fill: 'surface', stroke: 'border', rx: 14 });
	d.eyebrow({ x: sx + 16, y: 128, text: 'Per-pool state machine · in Redis' });
	const st = (x, y, name, dt, tone) => {
		const [fill, stroke] = TONES[tone];
		d.rect({ x, y, w: 150, h: 56, fill, stroke, rx: 10, sw: 1.75, shadow: true });
		d.text({ x: x + 75, y: y + 24, text: name, size: 13, weight: 800, color: tone, anchor: 'middle', mono: true });
		d.text({ x: x + 75, y: y + 42, text: dt, size: 10.5, color: 'body', anchor: 'middle' });
		return { x, y, r: x + 150, b: y + 56, cx: x + 75, cy: y + 28 };
	};
	const C = st(sx + sw / 2 - 75, 168, 'CLOSED', 'normal operation', 'green');
	const O = st(R - 16 - 150, 352, 'OPEN', 'all queries rejected', 'red');
	const H = st(sx + 16, 352, 'HALF_OPEN', 'probe with 1 query', 'amber');
	d.arrow({ pts: [[C.r + 2, C.cy], [O.cx, C.cy], [O.cx, O.y - 3]], color: 'red', sw: 1.75, r: 8 });
	d.text({ x: O.cx - 8, y: C.b + 38, text: '5 consecutive', size: 10.5, weight: 700, color: 'red', anchor: 'end' });
	d.text({ x: O.cx - 8, y: C.b + 52, text: 'connection failures', size: 10.5, weight: 700, color: 'red', anchor: 'end' });
	d.arrow({ pts: [[O.x - 2, O.cy - 10], [H.r + 3, H.cy - 10]], color: 'amber', sw: 1.75 });
	d.label({ x: (O.x + H.r) / 2, y: O.cy - 16, text: '30s cooldown', size: 10.5, color: 'amber', bg: 'surface' });
	d.arrow({ pts: [[H.r + 2, H.cy + 14], [O.x - 3, H.cy + 14]], color: 'red', sw: 1.5, dash: '4 3' });
	d.label({ x: (O.x + H.r) / 2, y: H.cy + 34, text: '1 failure', size: 10.5, color: 'red', bg: 'surface' });
	d.arrow({ pts: [[H.cx, H.y - 2], [H.cx, C.cy], [C.x - 3, C.cy]], color: 'green', sw: 1.75, r: 8 });
	d.text({ x: H.cx + 8, y: C.b + 45, text: '1 success', size: 10.5, weight: 700, color: 'green' });
	// feed from connection error
	d.flow({ pts: [[con.x + con.w + 2, con.y + 30], [sx + 36, con.y + 30], [sx + 36, 148], [C.cx, 148], [C.cx, C.y - 3]], color: 'red', sw: 1.5, r: 6 });
	d.label({ x: (con.x + con.w + sx + 36) / 2 + 2, y: con.y + 24, text: 'count', size: 10, color: 'red', bg: 'bg' });
	d.text({ x: sx + 16, y: 470, text: 'circuit:{pool}', size: 10.5, weight: 700, color: 'text', mono: true });
	['state', 'failure_count', 'opened_at'].reduce((x, k) => { d.label({ x, y: 470, text: k, size: 10, color: 'purple', anchor: 'start', bg: 'purpleSoft', padX: 6, mono: true }); return x + k.length * 6.2 + 22; }, sx + 120);
	d.text({ x: sx + sw / 2, y: 504, text: 'One worker\'s failure stops every worker routing to that pool.', size: 10.5, color: 'muted', anchor: 'middle' });
	d.text({ x: sx + sw - 16, y: 128, text: 'defaults', size: 10, color: 'muted', anchor: 'end' });
	return d;
}

// ---------------------------------------------------------------------------
// 05 · Delta spill
// ---------------------------------------------------------------------------
function f05() {
	const d = new Diagram('05-delta-spill', W, 560,
		'Instant preview, background spill',
		'Results up to 100K rows return inline. Anything larger is written to the user\'s own storage.');
	const y = 104, h = 56;
	const a = node(d, { x: L, y, w: 150, h, title: 'Submit SQL', detail: 'via Spark Connect', tone: 'neutral' });
	const b = node(d, { x: L + 176, y, w: 170, h, title: 'collect(100,001)', detail: 'one row past the limit', mono: true });
	d.flow({ pts: [[a.r + 2, a.cy], [b.x - 3, a.cy]], color: 'accent', sw: 1.5 });
	d.diamond({ cx: L + 452, cy: y + h / 2, w: 150, h: 64, text: '> 100K rows?', tone: 'amber', size: 12 });
	d.flow({ pts: [[b.r + 2, a.cy], [L + 377 - 3, a.cy]], color: 'accent', sw: 1.5 });
	const fast = node(d, { x: 640, y, w: R - 640, h, title: 'Return all rows', detail: 'straight to the browser', tone: 'green' });
	d.flow({ pts: [[L + 527 + 2, a.cy], [fast.x - 3, a.cy]], color: 'green', sw: 1.5 });
	d.label({ x: (L + 527 + fast.x) / 2, y: a.cy - 8, text: 'no', size: 10.5, color: 'green', bg: 'bg' });
	// spill path
	const sy = 208, sh = 140;
	d.rect({ x: L, y: sy, w: CW, h: sh, fill: 'amberSoft', stroke: 'amber', rx: 12, sw: 1.25 });
	d.eyebrow({ x: L + 16, y: sy + 22, text: 'Spill path · in the background', color: 'amber' });
	d.flow({ pts: [[L + 452, y + h / 2 + 33], [L + 452, sy - 3]], color: 'amber', sw: 1.5 });
	d.label({ x: L + 460, y: sy - 18, text: 'yes', size: 10.5, color: 'amber', anchor: 'start', bg: 'bg' });
	const steps = [
		['100K preview', 'shown now + "full export available"'],
		['ref_count++', 'keeps credentials alive'],
		['Preflight', 'create and delete .write_test'],
		['Celery worker', 'Delta overwrite, user\'s creds'],
	];
	const g = 18, w = (CW - 32 - 3 * g) / 4;
	const S = steps.map(([t, dt], i) => {
		const n = node(d, { x: L + 16 + i * (w + g), y: sy + 40, w, h: 76, title: t, detail: dt, mono: t.includes('_'), ts: 12.5 });
		if (i > 0) d.flow({ pts: [[L + 16 + i * (w + g) - g + 2, n.cy], [n.x - 3, n.cy]], color: 'amber', sw: 1.5 });
		return n;
	});
	// governance boundary
	const gy = 384, gh = 150;
	d.rect({ x: L, y: gy, w: CW, h: gh, fill: 'greenSoft', stroke: 'green', rx: 14, sw: 1.75, dash: '7 4' });
	d.eyebrow({ x: L + 16, y: gy + 22, text: 'User\'s own storage · the governance boundary', color: 'green' });
	const dt = node(d, { x: S[3].x, y: gy + 40, w: S[3].w, h: 76, title: 'Delta table', detail: 'user\'s ADLS, S3 or GCS path' });
	d.flow({ pts: [[S[3].cx, S[3].b + 2], [S[3].cx, dt.y - 3]], color: 'green', sw: 1.75 });
	// pages
	const pages = ['Page 1', 'Page 2', 'Page N'];
	const px0 = S[1].x, pw = 82;
	d.text({ x: px0, y: gy + 50, text: 'PyArrow streaming read · no Spark needed', size: 10.5, weight: 700, color: 'green' });
	pages.forEach((p, i) => {
		const x = px0 + i * (pw + 12);
		d.rect({ x, y: gy + 62, w: pw, h: 44, fill: 'card', stroke: 'border', rx: 6, shadow: true });
		d.path({ d: `M${x + pw - 14},${gy + 62} L${x + pw},${gy + 76}`, stroke: 'border', sw: 1.25 });
		d.text({ x: x + pw / 2, y: gy + 89, text: p, size: 11, weight: 700, color: 'text', anchor: 'middle' });
	});
	d.flow({ pts: [[dt.x - 3, dt.cy], [px0 + 3 * (pw + 12) - 6, dt.cy]], color: 'green', sw: 1.5, head: false });
	const cl = node(d, { x: L + 16, y: gy + 40, w: S[0].w, h: 76, title: 'ref_count--', detail: 'delete creds when the last page is served', mono: true, tone: 'card' });
	d.flow({ pts: [[px0 - 3, gy + 84], [cl.r + 3, gy + 84]], color: 'green', sw: 1.5 });
	d.text({ x: L + 16, y: gy + gh - 12, text: 'The data never leaves the user\'s governance boundary.', size: 11.5, weight: 700, color: 'green' });
	return d;
}

// ---------------------------------------------------------------------------
// 06 · Natural language SQL
// ---------------------------------------------------------------------------
function f06() {
	const d = new Diagram('06-ai-sql-pipeline', W, 600,
		'The AI is a second interface to the same engine',
		'Local table ranking, the user\'s own Claude key, and a human who approves every query before it runs.');
	// prompt
	d.rect({ x: L, y: 100, w: CW, h: 44, fill: 'surface', stroke: 'border', rx: 22 });
	d.text({ x: L + 20, y: 127, text: '"Show me top customers by revenue last quarter"', size: 13, weight: 700, color: 'text' });
	d.text({ x: R - 20, y: 127, text: 'natural language', size: 10.5, color: 'muted', anchor: 'end' });
	// three stages
	const g = 20, w = (CW - 2 * g) / 3, y = 176, h = 300;
	const stage = (i, eb, title, tone) => {
		const x = L + i * (w + g);
		d.rect({ x, y, w, h, fill: `${tone}Soft`, stroke: tone, rx: 12, sw: 1.25 });
		d.eyebrow({ x: x + 14, y: y + 22, text: eb, color: tone });
		d.text({ x: x + 14, y: y + 42, text: title, size: 13.5, weight: 800, color: 'text' });
		return x;
	};
	const x1 = stage(0, '1 · Rank tables locally', 'Semantic table ranking', 'purple');
	const x2 = stage(1, '2 · Generate with BYOK', 'SQL generation', 'accent');
	const x3 = stage(2, '3 · Human in the loop', 'Review and approve', 'green');
	[[x1, x2], [x2, x3]].forEach(([a, b]) => d.flow({ pts: [[a + w + 2, y + 150], [b - 3, y + 150]], color: 'accent', sw: 1.75 }));
	d.flow({ pts: [[x1 + w / 2, 146], [x1 + w / 2, y - 3]], color: 'purple', sw: 1.5 });
	// stage 1
	const iw = w - 28;
	const c1 = node(d, { x: x1 + 14, y: y + 58, w: iw, h: 44, title: 'User\'s explored tables', detail: '"TableName: col1, col2"', ds: 10, dmono: true });
	d.diamond({ cx: x1 + w / 2, cy: y + 140, w: 120, h: 44, text: '> 30 tables?', tone: 'card', size: 11.5 });
	d.arrow({ pts: [[c1.cx, c1.b + 2], [c1.cx, y + 117]], color: 'purple', sw: 1.5 });
	const c3 = node(d, { x: x1 + 14, y: y + 184, w: iw, h: 50, title: 'ONNX embeddings', detail: 'bge-small-en-v1.5 · ~130 MB', ds: 10 });
	d.arrow({ pts: [[c1.cx, y + 163], [c1.cx, c3.y - 3]], color: 'purple', sw: 1.5 });
	d.text({ x: c1.cx + 8, y: y + 176, text: 'yes', size: 10, weight: 700, color: 'purple' });
	d.text({ x: x1 + 14, y: y + 256, text: 'Cosine rank, keep the top 30.', size: 10.5, weight: 600, color: 'text' });
	d.text({ x: x1 + 14, y: y + 272, text: '≤ 30: send all. Zero external calls.', size: 10.5, color: 'muted' });
	// stage 2
	const k = node(d, { x: x2 + 14, y: y + 58, w: iw, h: 50, title: 'User\'s own API key', detail: 'Fernet-decrypted, then discarded', ds: 10, tone: 'amber' });
	const sp = node(d, { x: x2 + 14, y: y + 122, w: iw, h: 50, title: 'System prompt', detail: 'CREATE TABLE DDL + Spark SQL rules', ds: 10 });
	const cl = node(d, { x: x2 + 14, y: y + 196, w: iw, h: 50, title: 'Claude', detail: 'temperature 0.0 · JSON out', ds: 10, tone: 'accent' });
	d.arrow({ pts: [[sp.cx, sp.b + 2], [sp.cx, cl.y - 3]], color: 'accent', sw: 1.5 });
	d.arrow({ pts: [[k.x - 2, k.cy], [k.x - 8, k.cy], [k.x - 8, cl.cy], [cl.x - 3, cl.cy]], color: 'amber', sw: 1.25, r: 5 });
	d.text({ x: x2 + 14, y: y + 272, text: 'Usage billed to the user\'s account.', size: 10.5, color: 'muted' });
	// stage 3
	const out = { x: x3 + 14, y: y + 58, w: iw, h: 74 };
	d.rect({ ...out, fill: 'card', stroke: 'border', rx: 9, shadow: true });
	['{ "sql": …,', '  "explanation": …,', '  "confidence": 0.0-1.0 }'].forEach((t, i) => d.text({ x: out.x + 12, y: out.y + 22 + i * 17, text: t, size: 10.5, color: 'text', mono: true }));
	d.text({ x: x3 + 14, y: y + 154, text: 'Confidence, colour-coded', size: 10.5, weight: 700, color: 'text' });
	[['≥ 0.8', 'green'], ['≥ 0.5', 'amber'], ['< 0.5', 'red']].forEach(([t, c], i) => d.label({ x: x3 + 14 + i * 64, y: y + 178, text: t, size: 10.5, color: c, anchor: 'start', bg: `${c}Soft`, padX: 8, mono: true }));
	const ed = node(d, { x: x3 + 14, y: y + 196, w: iw, h: 50, title: 'Monaco editor', detail: 'review and edit the SQL', ds: 10 });
	d.text({ x: x3 + 14, y: y + 272, text: 'Never executes on its own.', size: 10.5, weight: 600, color: 'green' });
	void ed;
	// approve & run -> same pipeline
	const ay = 504;
	d.flow({ pts: [[x3 + w / 2, y + h + 2], [x3 + w / 2, ay - 3]], color: 'green', sw: 1.75 });
	d.rect({ x: x3, y: ay, w, h: 44, fill: 'green', stroke: 'green', rx: 22 });
	d.text({ x: x3 + w / 2, y: ay + 27, text: 'Approve & Run', size: 13, weight: 800, color: 'onStrong', anchor: 'middle' });
	d.rect({ x: L, y: ay, w: x3 - L - 20, h: 44, fill: 'surface', stroke: 'border', rx: 10 });
	d.text({ x: L + 16, y: ay + 20, text: 'Same execution pipeline as hand-written SQL', size: 12, weight: 700, color: 'text' });
	d.text({ x: L + 16, y: ay + 36, text: 'pools · credential resolution · circuit breaker · Delta spill', size: 10.5, color: 'muted' });
	d.arrow({ pts: [[x3 - 3, ay + 22], [x3 - 17, ay + 22]], color: 'green', sw: 1.5 });
	d.text({ x: L, y: 578, text: 'Rate limit: 20 AI requests per minute per user (Redis sliding window).', size: 10.5, color: 'muted' });
	return d;
}

const ALL = { '00': f00, '01': f01, '02': f02, '03': f03, '04': f04, '05': f05, '06': f06 };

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
