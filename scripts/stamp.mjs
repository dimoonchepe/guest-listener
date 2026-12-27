// Отмечает переводы как свежие: записывает в …/en хеш текущего русского текста.
//   npm run stamp -- 2012-panopticon-kentucky atmospheric-black     (без аргументов — все)
import fs from 'node:fs';
import path from 'node:path';
const only = process.argv.slice(2);
for (const [kind, re] of [['albums', /^(source: ).*$/m], ['journeys', /^(\s*"source": )"[^"]*"/m]]) {
	const dir = path.resolve(import.meta.dirname, '../src/content', kind);
	for (const f of fs.readdirSync(path.join(dir, 'en'))) {
		if (f.startsWith('.') || (only.length && !only.includes(path.parse(f).name))) continue;
		const ru = path.join(dir, 'ru', f);
		if (!fs.existsSync(ru)) { console.warn('нет русского оригинала:', kind, f); continue; }
		const src = fs.readFileSync(ru, 'utf8').match(/^\s*"?source"?:\s*"?([0-9a-f]+)/m)[1];
		const en = path.join(dir, 'en', f), text = fs.readFileSync(en, 'utf8');
		fs.writeFileSync(en, text.replace(re, `$1"${src}"`));
	}
}
