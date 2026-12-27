import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getAlbums, render } from './data';
import { href, ui, type Lang } from './i18n';
export const feed = async (lang: Lang, ctx: APIContext) => rss({
	title: ui[lang].site, description: ui[lang].description, site: new URL(href(lang), ctx.site).href, customData: `<language>${lang}</language>`,
	items: (await getAlbums(lang)).filter((a) => a.textLang === lang).slice(0, 50).map((a) => ({
		title: `${a.artist} - ${a.album} (${a.year})`, pubDate: a.date, link: new URL(href(lang, `albums/${a.slug}/`), ctx.site).href,
		content: render(a.text.review ?? '', lang).replace(/href="\//g, `href="${ctx.site!.origin}/`),
	})),
});
