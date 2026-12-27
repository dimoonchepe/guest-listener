// @ts-check
import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Для своего домена: site = 'https://мойдомен', base = '/'
const site = 'https://dimoonchepe.github.io';
const base = '/guest-listener';

// английские страницы без перевода в карту сайта не попадают
const names = (kind, lang) => fs.readdirSync(new URL(`./src/content/${kind}/${lang}`, import.meta.url)).map((f) => f.replace(/\.\w+$/, ''));
const pending = new Set(['albums', 'journeys'].flatMap((k) => { const en = names(k, 'en'); return names(k, 'ru').filter((n) => !en.includes(n)).map((n) => `${site}${base.replace(/\/$/, '')}/${k}/${n}/`); }));

export default defineConfig({
	site,
	base,
	trailingSlash: 'always',
	integrations: [sitemap({ filter: (page) => !pending.has(page) })],
});
