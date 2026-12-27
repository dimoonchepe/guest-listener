import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const md = (lang: string) => glob({ pattern: '*.md', base: `./src/content/albums/${lang}`, generateId: ({ entry }) => entry.replace(/\.md$/, '') });
const json = (lang: string) => glob({ pattern: '*.json', base: `./src/content/journeys/${lang}`, generateId: ({ entry }) => entry.replace(/\.json$/, '') });

const text = {
	source: z.string(),
	title: z.string(),
	goal: z.string(),
	intro: z.string(),
	outro: z.string(),
};
const score = z.enum(['love', 'like', 'ok', 'pass', 'dislike']).nullable();
const stop = z.object({ slug: z.string(), artist: z.string(), album: z.string(), year: z.number().nullable(), cover: z.string().nullable(), score, done: z.boolean(), post: z.boolean() });

export const collections = {
	albumsRu: defineCollection({
		loader: md('ru'),
		schema: z.object({
			artist: z.string(), album: z.string(), year: z.number().nullable(),
			date: z.coerce.date(), order: z.number(), score, owned: z.boolean(),
			journeys: z.array(z.string()), country: z.string().nullable(), tags: z.array(z.string()),
			url: z.string().nullable(), cover: z.string().nullable(), source: z.string(),
		}),
	}),
	albumsEn: defineCollection({ loader: md('en'), schema: z.object({ source: z.string() }) }),
	journeysRu: defineCollection({
		loader: json('ru'),
		schema: z.object({
			...text,
			color: z.enum(['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'magenta', 'bone']),
			icon: z.enum(['trail', 'roots', 'spiral', 'mountains', 'planet', 'record', 'bolt', 'wheel']),
			kind: z.enum(['route', 'wheel']),
			started: z.string().nullable(), finished: z.string().nullable(),
			stages: z.array(z.object({ from: z.number(), title: z.string(), text: z.string() })),
			steps: z.array(stop),
			branches: z.array(z.object({ from: z.number(), items: z.array(stop) })),
		}),
	}),
	journeysEn: defineCollection({ loader: json('en'), schema: z.object({ ...text, stages: z.array(z.object({ title: z.string(), text: z.string() })) }) }),
};
