import { getCollection } from 'astro:content';
import { Marked } from 'marked';
import { href, type Lang } from './i18n';

const images = import.meta.glob<{ default: ImageMetadata }>('../assets/covers/*.jpg', { eager: true });
export const coverOf = (file: string | null) => (file ? images[`../assets/covers/${file}`]?.default : undefined);

export type Section = 'review' | 'context' | 'press' | 'takeaway' | 'sources';
const sections = (body = '') => Object.fromEntries(body.split(/^## /m).slice(1).map((p) => { const i = p.indexOf('\n'); return [p.slice(0, i).trim(), p.slice(i).trim()]; })) as Partial<Record<Section, string>>;

/** Markdown с внутренними ссылками album:… и journey:… */
export const render = (text: string, lang: Lang) => {
	const md = new Marked({
		walkTokens(t) { if (t.type === 'link') t.href = t.href.replace(/^album:(.*)$/, (_: string, s: string) => href(lang, `albums/${s}/`)).replace(/^journey:(.*)$/, (_: string, s: string) => href(lang, `journeys/${s}/`)); },
	});
	return md.parse(text, { async: false }) as string;
};
export const plain = (text: string) => render(text, 'ru').replace(/<[^>]+>/g, '').replace(/&#39;/g, '’').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
export const excerpt = (text: string, max = 260) => {
	const t = plain(text);
	if (t.length <= max) return t;
	const cut = t.slice(0, max), end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
	return end > max * 0.45 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[,:;—-]$/, '') + '…';
};

export async function getAlbums(lang: Lang) {
	const en = new Map((await getCollection('albumsEn')).map((e) => [e.id, e]));
	return (await getCollection('albumsRu'))
		.map((e) => {
			const tr = lang === 'en' ? en.get(e.id) : undefined;
			return { slug: e.id, ...e.data, textLang: (lang === 'en' && tr ? 'en' : 'ru') as Lang, text: sections(tr?.body ?? e.body) };
		})
		.sort((a, b) => +b.date - +a.date || b.order - a.order);
}
export type Album = Awaited<ReturnType<typeof getAlbums>>[number];

export async function getJourneys(lang: Lang) {
	const en = new Map((await getCollection('journeysEn')).map((e) => [e.id, e.data]));
	return (await getCollection('journeysRu'))
		.map((e) => {
			const d = e.data, tr = lang === 'en' ? en.get(e.id) : undefined;
			const total = d.steps.length, passed = d.steps.filter((s) => s.done).length;
			const status = d.finished || passed === total ? 'done' : passed ? 'active' : 'planned';
			return {
				slug: e.id, ...d, ...(tr ? { title: tr.title, goal: tr.goal, intro: tr.intro, outro: tr.outro } : {}),
				stages: d.stages.map((s, i) => ({ ...s, ...(tr?.stages[i] ?? {}) })),
				textLang: (lang === 'en' && tr ? 'en' : 'ru') as Lang,
				total, passed, status: status as 'done' | 'active' | 'planned',
				next: d.kind === 'route' && status !== 'done' ? d.steps.findIndex((s) => !s.done) : -1,
			};
		})
		.sort((a, b) => ['active', 'planned', 'done'].indexOf(a.status) - ['active', 'planned', 'done'].indexOf(b.status) || (b.started ?? '').localeCompare(a.started ?? ''));
}
export type Journey = Awaited<ReturnType<typeof getJourneys>>[number];
export type Stop = Journey['steps'][number];
