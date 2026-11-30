# Clan Orb

Website for Orb, a multi-game online community founded in 2000 (tag `{-o-}`).

## Audience

Most visitors are players of **World of Warcraft**, **Starsiege: Tribes** or **GTA Online**. They usually arrive directly on that game's page rather than the home page, so the game pages matter most:

- **WoW (`/wow`):** guild members and other WoW players checking the guild roster, character pages (gear, alts, 3D model), guild stats and neighborhood. They know WoW terms (realms, item level, alts), so use them without explaining them.
- **Tribes (`/tribes`):** mostly veterans of the 1998 game coming back to it, plus some newcomers. They want the live server browser, downloads and community links. Newcomers need to see clearly how to get the game running. Link to original hosts rather than rehosting files.
- **GTA Online (`/gta`):** crew members and GTA players looking for the crew roster, vehicle reference and quick-lookup guides (safe codes, locations, payouts). Keep these scannable, since people often read them mid-session on a second screen or phone.

Each game page should make sense to someone who has never heard of Orb.

Smaller groups:

- **Orb members:** gallery, history, other game pages (Elite, Palia, Warframe).
- **Prospective members:** learning who Orb is. Joining is referral-based, through Discord; there are no open applications.
- **The maintainer:** the site is also a place to tinker and show work.

## Goals

- Be the community's home and keep its history (about page, timeline, gallery).
- Provide useful live game tools (server browser, WoW roster, downloads).
- Modernize the codebase over time.
- Keep its personality: retro feel, easter eggs, Webamp, visual effects. Don't flatten this into a generic modern site.

## Tone

Casual, friendly, a bit of humor. Ethos: be a nice person, no politics, all skill levels welcome, don't take it too seriously.

## How to work

- **Keep diffs small.** Do what was asked. Ask before adding a dependency, refactoring nearby code or adding extra features. The one standing exception is older Svelte syntax (below).
- **Update older Svelte syntax.** When editing a file that has it (`export let`, `$:`, `on:click`, `<slot />` and the like), convert that file to current Svelte 5 syntax.
- **Formatting:** follow `.prettierrc` (tabs, single quotes, no trailing commas, width 100). Many older files use 4 spaces: keep their style when editing them, and don't reformat unless asked. Don't run `npm run format`, which rewrites the whole project.

## Git

By default, use git only to read (`status`, `diff`, `log`, `show`, `blame`).

- **Committing:** only when explicitly asked, for that request only. Stage just the files that belong to the change, using `git add <paths>` rather than `git add -A`.
- **Everything else is off limits** unless the maintainer explicitly asks: no `push`, `checkout`, `restore`, `stash`, `reset`, `merge`, `rebase` or other commands that change the repository, the working tree or a remote.

## Comments and text

- Don't add comments by default.
- Where a comment is warranted, it generally belongs on a top-level function or method and is 1-2 lines at most.
- The exception is a kludge or an unclear mapping, which should be explained where it happens.
- Never add comments or page text that relate to the prompt or conversation: no restating the request, describing what changed or explaining a choice to the person who asked. Code and site copy must read correctly to someone who never saw the prompt.

## Styling

- Use Tailwind 4 utilities with the theme tokens (`text-orb-highlight`, `bg-bg-deep`, `border-border-faint`, `shadow-panel`). Avoid hard-coded colors where a token exists.
- Reuse the shared classes in `src/lib/themes/orb-default.css` (`orb-card`, `badge-*`, `alert-*`, `btn-*`, `field-*`) before writing new ones. `/styleguide` shows them.
- Bare elements (`h1`, `h2`, `section`, `button`, `a`, `ul`) are already styled globally. Check that before adding classes.
- Use a scoped `<style>` block only for what Tailwind can't express well, such as keyframes and layered effects.
- Layouts must work on mobile.

## Code layout

| What | Where |
| --- | --- |
| Pages and page-specific components | `src/routes/<page>/` |
| Shared components | `src/lib/components/` |
| Types | `src/lib/types/<topic>.ts` |
| Static data | `src/lib/data/<topic>/` |
| Large data fetched by the browser | `static/data/` |
| Server-only logic | `src/lib/server/` |
| API endpoints | `src/routes/api/<topic>/+server.ts` |

Keep types, data and server logic out of components.

- Wrap page content in `Container` (`$lib/ThemeHandler.svelte`).
- Give each page a title and meta description in `<svelte:head>`.
- New pages are linked from `navItems` in `src/routes/Nav.svelte`.
- For cached server fetches, prefer `cacheFetch` in `src/lib/server/cacheHandler.ts`. The `getCachedJson`/`setCachedJson` functions are the older API.

## Stack and commands

SvelteKit 2, Svelte 5, TypeScript (strict), Tailwind 4, Postgres (cache), `adapter-node`.

- `npm run dev`: dev server
- `npm run build`, then `npm start`: production build
- `npm run check`: type check
- `npm run lint`: ESLint and Prettier

There are no tests. `check` and ESLint already report errors on the existing code, so don't expect a clean run: make sure your changes add no new ones.

Environment variables live in `.env` (never commit it): `DATABASE_URL`, `STEAM`, `BLIZZARD_CLIENT_ID`, `BLIZZARD_CLIENT_SECRET`, `NODE_ENV`.
