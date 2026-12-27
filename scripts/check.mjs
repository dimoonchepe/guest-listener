// Сверяет переводы с русским оригиналом: разделы, ссылки, кириллица, цифры.
//   npm run check -- 2012-vemod-venter-pa-stormene     (без аргументов — все)
// Ошибки надо исправить, цифры — просто просмотреть: «90-х» → «nineties» это нормально.
import fs from 'node:fs';
import path from 'node:path';
const only = process.argv.slice(2);
const dir = path.resolve(import.meta.dirname, '../src/content');
let errors = 0;
const err = (f, m) => { errors++; console.log(`ошибка  ${f}: ${m}`); };
const want = (f) => !f.startsWith('.') && (!only.length || only.includes(path.parse(f).name));
const src = (t) => t.match(/^\s*"?source"?:\s*"?([0-9a-f]+)/m)?.[1];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const seen = new Set();
for (const kind of ['albums', 'journeys']) for (const f of fs.readdirSync(path.join(dir, kind, 'ru')).filter(want)) {
	const name = `${kind}/en/${f}`, enFile = path.join(dir, kind, 'en', f);
	seen.add(path.parse(f).name);
	if (!fs.existsSync(enFile)) { err(name, 'нет перевода'); continue; }
	const ru = fs.readFileSync(path.join(dir, kind, 'ru', f), 'utf8'), en = fs.readFileSync(enFile, 'utf8');
	if (src(ru) !== src(en)) err(name, 'устарел или не отмечен (npm run stamp)');
	if (/[а-яё]/i.test(en)) err(name, `осталась кириллица: ${en.match(/.{0,20}[а-яё]+.{0,20}/i)[0]}`);
	if (kind === 'journeys') {
		const a = JSON.parse(ru), b = JSON.parse(en);
		if (a.stages.length !== b.stages?.length) err(name, `этапов ${b.stages?.length}, а должно быть ${a.stages.length}`);
		for (const k of ['title', 'goal', 'intro', 'outro']) if (!!a[k] !== !!b[k]) err(name, `не совпадает поле ${k}`);
		continue;
	}
	const body = (t) => t.replace(/^---[\s\S]*?\n---\n/, ''), r = body(ru), e = body(en);
	const heads = (t) => t.match(/^## .*/gm) ?? [], links = (t) => [...t.matchAll(/\]\((\S+?)\)(?=[^)]|$)/g)].map((m) => m[1]).sort();
	if (!same(heads(r), heads(e))) err(name, `разделы: ${heads(e).join(', ')}; нужно ${heads(r).join(', ')}`);
	if (!same(links(r), links(e))) err(name, 'ссылки не совпадают с оригиналом');
	const nums = (t) => new Set((t.replace(/https?:\S+/g, '').match(/\d+(?:[.,]\d+)*/g) ?? []).map((x) => x.replaceAll(',', '.')));
	const A = nums(r), B = nums(e), diff = [[...A].filter((x) => !B.has(x)), [...B].filter((x) => !A.has(x))];
	if (diff.flat().length) console.log(`цифры   ${name}: только в ru [${diff[0]}], только в en [${diff[1]}]`);
}
for (const n of only) if (!seen.has(n)) err(n, 'такого файла нет');
console.log(errors ? `\nОшибок: ${errors}` : '\nПереводы в порядке.');
process.exitCode = errors ? 1 : 0;
