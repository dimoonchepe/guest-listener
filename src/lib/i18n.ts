export type Lang = 'en' | 'ru';
export const LANGS: Lang[] = ['en', 'ru'];

/** en живёт в корне, ru в /ru/ */
export const langPaths = () => [{ params: { lang: undefined }, props: { lang: 'en' as Lang } }, { params: { lang: 'ru' }, props: { lang: 'ru' as Lang } }];
export const href = (lang: Lang, path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${lang === 'ru' ? 'ru/' : ''}${path}`;

const ruPlural = new Intl.PluralRules('ru');
const plural = (n: number, one: string, few: string, many: string) => `${n} ${{ one, few, many }[ruPlural.select(n) as 'one' | 'few' | 'many'] ?? many}`;

export const ui = {
	en: {
		site: 'Guest Listener',
		banner: 'A person in headphones and socks stands before a door set among album covers. The door is ajar, and warm light from another world falls through it.',
		tagline: 'Visiting albums whole, one world at a time.',
		description: 'Short notes on every album I listen to, tied together by routes through genres and lists.',
		albums: 'Albums', journeys: 'Routes', about: 'About', guestbook: 'Guestbook', skip: 'Skip to content', other: 'По-русски',
		nowOn: 'On the trail now', next: 'Next', diary: 'Listening diary', all: 'All albums',
		read: 'More', showing: (n: number) => (n === 1 ? '1 album' : `${n} albums`),
		progress: (a: number, b: number) => `${a} of ${b}`,
		score: { love: 'Loved it', like: 'Liked it', ok: 'It’s all right', pass: 'Not for me', dislike: 'Disliked it' },
		owned: 'In my collection', listen: (h: string) => `Listen on ${h}`, listened: 'Listened', invite: 'Know this album? Leave a few words in the guestbook',
		pending: 'Not translated yet, so here is the Russian original.', pendingShort: 'In Russian',
		notes: 'Background', notesBy: 'Compiled by Claude from the sources and reviews it read. The review above is mine.', notesWho: 'Who wrote this',
		context: 'About the album', press: 'What others say', takeaway: 'What it means for the route', sources: 'Sources',
		prev: 'Previous stop', nextStop: 'Next stop',
		started: 'Started', finished: 'Finished', active: 'In progress', done: 'Completed', planned: 'Not started yet',
		here: 'Next up', branch: 'Side path', ahead: 'Still ahead', visited: 'Already heard', whole: 'What came of it',
		wheel: 'There is no order here: a wheel picks the next album.',
		journeysLead: 'Each route follows one question or one list. I hop between them, so several are usually open at once.',
	},
	ru: {
		site: 'Guest Listener',
		banner: 'Человек в наушниках и носках стоит перед дверью в ряду обложек. Дверь приоткрыта, и из другого мира падает тёплый свет.',
		tagline: 'Прихожу в альбомы целиком, мир за миром.',
		description: 'Короткие заметки обо всех прослушанных альбомах, связанные маршрутами по жанрам и спискам.',
		albums: 'Альбомы', journeys: 'Маршруты', about: 'О блоге', guestbook: 'Гостевая', skip: 'К содержанию', other: 'In English',
		nowOn: 'Сейчас в пути', next: 'Дальше', diary: 'Дневник прослушиваний', all: 'Все альбомы',
		read: 'Подробнее', showing: (n: number) => plural(n, 'альбом', 'альбома', 'альбомов'),
		progress: (a: number, b: number) => `${a} из ${b}`,
		score: { love: 'В восторге', like: 'Понравился', ok: 'Нормально', pass: 'Мимо', dislike: 'Не понравился' },
		owned: 'В моей коллекции', listen: (h: string) => `Слушать на ${h}`, listened: 'Прослушан', invite: 'Знаешь этот альбом? Оставь пару слов в гостевой',
		pending: '', pendingShort: '',
		notes: 'Справка', notesBy: 'Собрал Claude по источникам и рецензиям, которые прочитал. Отзыв выше мой.', notesWho: 'Кто это написал',
		context: 'Об альбоме', press: 'Что пишут другие', takeaway: 'Вывод для маршрута', sources: 'Источники',
		prev: 'Предыдущая остановка', nextStop: 'Следующая остановка',
		started: 'Начат', finished: 'Завершён', active: 'В пути', done: 'Пройден', planned: 'Ещё не начат',
		here: 'Следующий', branch: 'Ветка', ahead: 'Впереди', visited: 'Уже прослушано', whole: 'Что из этого вышло',
		wheel: 'Порядка здесь нет: следующий альбом выбирает колесо.',
		journeysLead: 'Каждый маршрут идёт за одним вопросом или одним списком. Я перескакиваю с одного на другой, поэтому обычно открыто сразу несколько.',
	},
};
export const EMOJI = { love: '😍', like: '👍', ok: '👌', pass: '🫳', dislike: '👎' };

export const date = (d: Date | string, lang: Lang, year = true) =>
	new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(d));

/** «🇷🇴Romania» → флаг и название на нужном языке */
export const country = (c: string | null, lang: Lang) => {
	if (!c) return null;
	const flag = [...c].filter((x) => { const n = x.codePointAt(0)!; return n >= 0x1f1e6 && n <= 0x1f1ff; });
	if (flag.length !== 2) return c;
	const code = flag.map((x) => String.fromCharCode(x.codePointAt(0)! - 0x1f1e6 + 65)).join('');
	return `${flag.join('')} ${new Intl.DisplayNames([lang], { type: 'region' }).of(code)}`;
};
export const host = (url: string) => {
	const h = new URL(url).hostname.replace(/^www\./, '');
	return h === 'music.youtube.com' ? 'YouTube Music' : h.endsWith('youtube.com') ? 'YouTube' : h.endsWith('bandcamp.com') ? 'Bandcamp' : h;
};
