# Guest Listener

**Visiting albums whole, one world at a time.**

Albums have guest musicians. I'm the guest who listens: I step into a world someone has made, stay until the last note, and write down what it was like in there.

**Read it: [dimoonchepe.github.io/guest-listener](https://dimoonchepe.github.io/guest-listener/)** (also [in Russian](https://dimoonchepe.github.io/guest-listener/ru/))

![The home page: four listening routes with their progress, and the listening diary below](docs/screenshot.png)

## What's inside

- **Albums.** A short, personal note on every album I listen to from start to finish. Not reviews in the strict sense: I note what I heard and whether I want to come back.
- **Routes.** Paths that tie albums together: the roots of a genre, someone's best-of-the-year list, my own backlog. Each one shows how far I've got and what comes next.
- **Background.** Facts about the album and what critics say, kept apart from my own words.
- **Two languages.** Everything is in English and Russian.

You can follow along by RSS: [English](https://dimoonchepe.github.io/guest-listener/rss.xml), [Russian](https://dimoonchepe.github.io/guest-listener/ru/rss.xml).

## Who writes what

The impressions are mine, and I write them in Russian. Claude, an AI model by Anthropic, helps me tidy them up, translates them into English and compiles the background notes. It also wrote most of the code here, working from my ideas and corrections.

## How it works

The notes live in my [Obsidian](https://obsidian.md) vault, and the blog grows out of them:

1. A script reads the vault and generates the Russian pages, the routes with their progress, and the covers.
2. New and changed texts are translated. Each translation remembers which version of the original it was made from, so outdated ones are easy to spot.
3. Another script checks the translations against the originals.
4. A push to `main` builds the site and publishes it to GitHub Pages.

It's a static site built with [Astro](https://astro.build), with the [Flexoki](https://stephango.com/flexoki) palette and the [PT Sans](https://www.paratype.com/fonts/pt/pt-sans) typeface.

## Running it locally

You need Node.js 22.12 or newer.

```
npm install
npm run dev
```

Then open http://localhost:4321/guest-listener/.

The site builds from the content in this repository, so you don't need the vault. `npm run sync` does need it, and it expects my note structure, so treat it as an example rather than a ready-made tool.

## Credits

Album covers belong to their artists and labels and are shown here to identify the albums.
