// Obsidian → блог. Главный экземпляр живёт в хранилище; здесь всё русское и вся структура перезаписывается.
//   npm run sync -- "/путь/к/My Brain"     (или переменная VAULT)
// Пишет: src/content/albums/ru, src/content/journeys/ru, src/assets/covers. В хранилище не пишет ничего.
// Переводы (…/en) не трогает, а в конце печатает, каких не хватает и какие устарели.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import YAML from 'yaml';
import JSON5 from 'json5';
import sharp from 'sharp';

const VAULT = process.argv[2] ?? process.env.VAULT;
if (!VAULT || !fs.existsSync(VAULT)) {
	console.error('Укажи путь к хранилищу: npm run sync -- "/путь/к/My Brain"');
	process.exit(1);
}
const ROOT = path.resolve(import.meta.dirname, '..');
const out = (...p) => path.join(ROOT, 'src', ...p);
const NOTES = path.join(VAULT, 'Куча');
const COVERS = path.join(VAULT, '~', 'attachments');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'journeys.config.json'), 'utf8'));
const warnings = [];

// ---------- мелочи ----------
const arr = (v) => (v == null || v === '' ? [] : [].concat(v)).filter(Boolean);
const unlink = (s) => String(s ?? '').replace(/^\[\[|\]\]$/g, '').split('|')[0].trim();
const CYR = { а:'a',б:'b',в:'v',г:'g',ґ:'g',д:'d',е:'e',ё:'e',є:'ye',ж:'zh',з:'z',и:'i',і:'i',ї:'yi',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',ð:'d',þ:'th',ł:'l',ø:'o',æ:'ae',œ:'oe',ß:'ss',đ:'d',ı:'i' };
const slugify = (s) => [...s.toLowerCase().replace(/['’]/g, '')].map((c) => CYR[c] ?? c).join('')
	.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir) : []);
const write = (file, text) => { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text); };

const readNote = (name) => {
	const file = path.join(NOTES, `${name}.md`);
	if (!fs.existsSync(file)) return null;
	const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
	const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
	return { name, fm: m ? YAML.parse(m[1]) ?? {} : {}, body: m ? raw.slice(m[0].length) : raw };
};

const SCORES = { '😍': 'love', '👍': 'like', '👌': 'ok', '🫳': 'pass', '👎': 'dislike' };
const parseName = (name) => {
	const m = name.match(/^(\d{4}) (.+?) - (.+)$/);
	return m ? { year: +m[1], artist: m[2], album: m[3] } : { year: null, artist: name, album: '' };
};
const albumCache = new Map();
/** Всё, что известно об альбоме из свойств заметки (отзыв разбирается отдельно). */
const album = (name) => {
	if (albumCache.has(name)) return albumCache.get(name);
	const note = readNote(name), p = parseName(name), fm = note?.fm ?? {};
	const status = arr(fm['Album Status']).map((s) => unlink(s).replace(/\uFE0F/g, ''));
	if (!note) warnings.push(`нет заметки альбома: ${name}`);
	const a = {
		name, note, slug: slugify(name),
		artist: arr(fm.Artists).map(unlink).join(' & ') || p.artist,
		album: String(fm.Album ?? p.album),
		year: +(fm.Year ?? p.year) || null,
		score: SCORES[arr(fm.Score).map((s) => unlink(s).replace(/[{}]/g, '').trim())[0]] ?? null,
		owned: status.includes('💿'), done: status.includes('🚩'), ahead: status.includes('🧭'),
		country: arr(fm.Country).map(unlink)[0] ?? null,
		tags: arr(fm.Hashtags).map((t) => t.replace(/^#/, '')),
		url: fm.URL ? String(fm.URL).replace(/[?&](si|drli)=[^&]*/g, '') : null,
		coverFile: fm.Cover ? unlink(fm.Cover) : null,
	};
	albumCache.set(name, a);
	return a;
};

const covers = new Set();
const cover = async (a) => {
	if (!a.coverFile) return null;
	const file = `${a.slug}.jpg`, dst = out('assets', 'covers', file), src = path.join(COVERS, a.coverFile);
	covers.add(file);
	if (fs.existsSync(dst)) return file;
	if (!fs.existsSync(src)) { covers.delete(file); warnings.push(`нет обложки: ${a.coverFile}`); return null; }
	await sharp(src).resize(800, 800, { fit: 'inside', withoutEnlargement: true }).flatten({ background: '#fff' }).jpeg({ quality: 82, mozjpeg: true }).toFile(dst);
	return file;
};

// ---------- отзыв: разные форматы заметок → пять секций ----------
const SECTION = [
	[/^(ключевые впечатления|впечатления|отзыв|отклик)/i, 'review', false],
	[/^первое впечатление/i, 'review', true],
	[/^что пишут другие/i, 'press', false],
	[/^(вывод|вектор на будущее|место на маршруте)/i, 'takeaway', false],
	[/^источники/i, 'sources', false],
	[/^контекст/i, 'context', false],
];
const parseReview = (body) => {
	const s = { review: [], context: [], press: [], takeaway: [], sources: [] };
	let cur = 'review';
	const text = body.replace(/```[\s\S]*?```/g, '').replace(/^!\[\[.*\]\]\s*$/gm, '').replace(/^---\s*$/gm, '');
	const open = (label, rest) => {
		const hit = SECTION.find(([re]) => re.test(label));
		cur = hit ? hit[1] : 'context';
		const keep = !hit || hit[2];
		const line = `${keep ? `**${label}:** ` : ''}${rest}`.trim();
		if (line) s[cur].push(line);
	};
	for (let block of text.split(/\n\s*\n|\n(?=[*-] +\*\*)|\n(?=> \[!)|(?<=^#.*)\n/m)) {
		block = block.trim();
		if (!block) continue;
		let m;
		if ((m = block.match(/^#+ +([^\n]+)$/))) { cur = (SECTION.find(([re]) => re.test(m[1])) ?? [, 'context'])[1]; continue; }
		if ((m = block.match(/^> \[!\w+\][-+]? *([^\n]*)\n?([\s\S]*)$/))) { open(m[1], m[2].replace(/^> ?/gm, '')); continue; }
		if (/^\*\*\d{4}-\d\d-\d\d\*\* ·/.test(block)) continue; // служебная строка с датой, оценкой и маршрутом
		block = block.replace(/^[*-] +(?=\*\*)/, '').replace(/\s\*$/, '');
		if ((m = block.match(/^\*\*([^*\n]{3,60}):\*\* *([\s\S]*)$/))) { open(m[1], m[2]); continue; }
		if ((m = block.match(/^(Контекст|Источники): *([\s\S]*)$/))) { open(m[1], m[2]); continue; }
		s[cur].push(block);
	}
	if (s.review[0]) s.review[0] = s.review[0].replace(/^(😍|👍|👌|🫳|👎)\s*/u, '');
	return s;
};

// ---------- маршруты ----------
const routeNames = list(NOTES).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3).normalize('NFC'))
	.filter((n) => { const r = n.startsWith('🧭') && readNote(n); return r && arr(r.fm.Categories).map(unlink).includes('Music Journey'); });
const routeSlug = (n) => config[n]?.slug ?? slugify(n);

const section = (body, title) => {
	const parts = body.split(/^## +/m).slice(1);
	const hit = parts.find((p) => p.split('\n')[0].trim() === title);
	return hit ? hit.slice(hit.indexOf('\n') + 1).trim() : '';
};
const journal = (body) => [...section(body, 'Журнал').matchAll(/^\*\*(\d{4}-\d\d-\d\d) · (?:🏁 *)?\[\[([^\]|]+)(?:\|[^\]]*)?\]\][^*]*\*\*\s*(.*)$/gm)]
	.map((m) => ({ date: m[1], name: m[2].normalize('NFC'), text: m[3].replace(/^(🏁|Ветка\.)\s*/u, '') }));

const routes = routeNames.map((name) => {
	const note = readNote(name);
	const view = note.body.match(/dv\.view\("[^"]*journey",\s*(\{[\s\S]*?\})\s*\);/);
	const scheme = view ? JSON5.parse(view[1]) : null;
	if (!view && !/js\/views\/wheel/.test(note.body)) warnings.push(`не понял схему маршрута: ${name}`);
	return { name, slug: routeSlug(name), color: config[name]?.color ?? 'cyan', icon: config[name]?.icon ?? 'trail', note, scheme, journal: journal(note.body) };
});

// какие альбомы публикуем: всё из журналов маршрутов + заметки с Blog: true
const posts = new Map();
for (const r of routes) for (const e of r.journal) if (!posts.has(e.name)) posts.set(e.name, e);
for (const f of list(NOTES)) {
	if (!f.endsWith('.md') || posts.has(f.slice(0, -3).normalize('NFC'))) continue;
	const name = f.slice(0, -3), n = readNote(name);
	if (n.fm.Blog === true) posts.set(name.normalize('NFC'), { name, date: n.body.match(/\*\*(\d{4}-\d\d-\d\d)\*\*/)?.[1] ?? String(n.fm.Added), text: '' });
}

// вики-ссылки: альбом и маршрут блога → album:/journey: (сайт сам подставит язык), остальное → просто текст
const links = (text) => text.replace(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
	const t = target.trim().normalize('NFC');
	const p = parseName(t);
	const label = alias ?? (p.year ? `${p.artist} — ${p.album}` : t.replace(/^🧭 /u, ''));
	if (posts.has(t)) return `[${label}](album:${slugify(t)})`;
	if (routeNames.includes(t)) return `[${label}](journey:${routeSlug(t)})`;
	return label;
});

const inRoutes = new Map(); // альбом → маршруты
const mark = (n, r) => inRoutes.set(n, [...new Set([...(inRoutes.get(n) ?? []), r.slug])]);
for (const r of routes) {
	if (r.scheme) {
		r.steps = r.scheme.steps.map((s) => arr(s)[0]);
		r.branches = (r.scheme.branches ?? []).map((b) => ({ from: b.from, items: b.items }));
	} else {
		// колесо: все альбомы, у которых маршрут указан в Sources и стоит 🧭 или 🚩
		r.steps = list(NOTES).filter((f) => f.endsWith('.md') && !f.startsWith('🧭')).map((f) => f.slice(0, -3))
			.filter((n) => { const x = readNote(n); return arr(x.fm.Sources).map((s) => unlink(s).normalize('NFC')).includes(r.name) && (album(n).done || album(n).ahead); })
			.sort((a, b) => (posts.get(a.normalize('NFC'))?.date ?? '9').localeCompare(posts.get(b.normalize('NFC'))?.date ?? '9') || a.localeCompare(b));
		r.branches = [];
	}
	for (const n of [...r.steps, ...r.branches.flatMap((b) => b.items), ...r.journal.map((e) => e.name)]) mark(n.normalize('NFC'), r);
}

// ---------- запись ----------
for (const d of [out('content', 'albums', 'ru'), out('content', 'albums', 'en'), out('content', 'journeys', 'ru'), out('content', 'journeys', 'en'), out('assets', 'covers')]) fs.mkdirSync(d, { recursive: true });
const written = { albums: new Set(), journeys: new Set() };
const translate = [];
const check = (kind, slug, ext, source, title) => {
	const f = out('content', kind, 'en', slug + ext);
	if (!fs.existsSync(f)) return translate.push(`нет     ${kind}/en/${slug}${ext}  (${title})`);
	const have = fs.readFileSync(f, 'utf8').match(/^\s*"?source"?:\s*"?([0-9a-f]+)/m)?.[1];
	if (have !== source) translate.push(`устарел ${kind}/en/${slug}${ext}  (${title})`);
};

let order = 0;
for (const [name, e] of [...posts].sort((a, b) => a[1].date.localeCompare(b[1].date))) {
	const a = album(name);
	const s = parseReview(a.note?.body ?? '');
	if (!s.review.length) { s.review.push(e.text); warnings.push(`в заметке нет отзыва, взят журнал маршрута: ${name}`); }
	// хеш считаем до подстановки ссылок: новый альбом в блоге не должен «состаривать» старые переводы
	const raw = Object.entries(s).filter(([, v]) => v.length).map(([k, v]) => `## ${k}\n\n${v.join('\n\n').replace(/^\p{Ll}/u, (c) => c.toUpperCase())}`).join('\n\n') + '\n';
	const body = links(raw), source = hash(raw);
	const fm = {
		artist: a.artist, album: a.album, year: a.year, date: e.date, order: order++, score: a.score, owned: a.owned,
		journeys: inRoutes.get(name) ?? [], country: a.country, tags: a.tags, url: a.url, cover: await cover(a), source,
	};
	write(out('content', 'albums', 'ru', `${a.slug}.md`), `---\n${YAML.stringify(fm, { lineWidth: 0 })}---\n\n${body}`);
	written.albums.add(`${a.slug}.md`);
	check('albums', a.slug, '.md', source, `${a.artist} — ${a.album}`);
}

for (const r of routes) {
	const stop = async (n) => {
		const a = album(n), nn = n.normalize('NFC');
		return { slug: a.slug, artist: a.artist, album: a.album, year: a.year, cover: await cover(a), score: a.score, done: a.done || posts.has(nn), post: posts.has(nn) };
	};
	const logic = section(r.note.body, 'Логика маршрута') || section(r.note.body, 'Этапы');
	const intro = [], stages = [];
	for (const p of logic.split(/\n\s*\n/)) {
		const m = p.trim().match(/^\*\*([IVXL]+)\. (.+?)\.?\*\*\s*([\s\S]*)$/);
		if (m) stages.push({ title: m[2], text: /^\d+\./.test(m[3]) ? '' : links(m[3]) });
		else if (p.trim() && !/^(🏁|\d+\.)/u.test(p.trim())) intro.push(links(p.trim()));
	}
	const zones = r.scheme?.zones ?? [];
	if (stages.length !== zones.length) warnings.push(`${r.name}: этапов в тексте ${stages.length}, в схеме ${zones.length}`);
	const finale = section(r.note.body, 'Журнал').match(/^\*\*\d{4}-\d\d-\d\d · финиш\.\*\*\s*(.*)$/m)?.[1];
	const text = {
		title: r.name.replace(/^🧭 /u, ''),
		goal: String(r.note.fm.Goal ?? '').replace(/\.$/, ''),
		intro: intro.join('\n\n'),
		stages: stages.map((x, i) => ({ from: zones[i] ?? 0, ...x })),
		outro: links(section(r.note.body, 'Итог') || finale || ''),
	};
	const source = hash(JSON.stringify(text).replace(/\]\((album|journey):[^)]*\)/g, ']'));
	const data = {
		source, color: r.color, icon: r.icon, kind: r.scheme ? 'route' : 'wheel',
		started: r.note.fm.Started ? String(r.note.fm.Started) : null, finished: r.note.fm.Finished ? String(r.note.fm.Finished) : null,
		...text,
		steps: await Promise.all(r.steps.map(stop)),
		branches: await Promise.all(r.branches.map(async (b) => ({ from: b.from, items: await Promise.all(b.items.map(stop)) }))),
	};
	write(out('content', 'journeys', 'ru', `${r.slug}.json`), JSON.stringify(data, null, '\t') + '\n');
	written.journeys.add(`${r.slug}.json`);
	check('journeys', r.slug, '.json', source, text.title);
}

// то, чего больше нет в хранилище, только называем: удалять решаешь ты
for (const kind of ['albums', 'journeys']) for (const f of list(out('content', kind, 'ru'))) if (!f.startsWith('.') && !written[kind].has(f)) warnings.push(`лишний файл, в хранилище такого уже нет: ${kind}/ru/${f}`);

console.log(`Альбомов: ${written.albums.size}, маршрутов: ${written.journeys.size}, обложек: ${covers.size}`);
if (warnings.length) console.log('\nОбрати внимание:\n' + warnings.map((w) => '  ' + w).join('\n'));
console.log(translate.length ? `\nНужен перевод (${translate.length}):\n` + translate.map((t) => '  ' + t).join('\n') : '\nВсе переводы на месте.');
