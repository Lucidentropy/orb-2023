# Orbital Velocity and the game hub

Orbital Velocity is a space trader inspired by Escape Velocity, played in the browser at `/orbital-velocity`. It's also the first game on the site's **game hub**, the shared realtime layer meant to carry future multiplayer games (lobby games such as Gartic Phone, Wordle or Cards Against Humanity style).

Keep this file current: decisions, open ideas and gotchas go here so each new chat starts from the same page.

## Status

- **Done:** game hub, home system with one port, flight, other players' ships shown live, reverse-thrust key.
- **Hidden for now:** the nav link has `localOnly: true` (shown grey, only on localhost), and `hooks.server.ts` returns 404 for `/orbital-velocity` and `/api/games` unless the request is a local dev one (`isLocalhostRequest`). To go public, drop `localOnly` and remove `/api/games` from `LOCAL_PATHS` in `src/lib/server/adminAccess.ts`.
- **Not started:** trading, outfits, ship choice, more systems, persistence, anything players can do to each other.

## Decisions

| Decision | Why |
| --- | --- |
| Identity is the site account; guests can play | Uses the existing auth and `/api/games/token`. Visitors who aren't signed in get a guest account automatically. |
| One Node process, socket attached from the init hook | No new pm2 process or server config. Caddy passes WebSocket upgrades through as is. Expected load is 4–10 players, maybe 10+. |
| One hub for every game | Token checks, rooms, limits and heartbeats are written once; each game only writes its own logic. |
| Orbital Velocity is a relay for now | Clients fly their own ship and the server checks and passes on positions. No server physics until there's interaction (combat, collisions). |
| Other ships drawn 150 ms in the past | Blending between real updates removes rubberbanding. Revisit when ships can interact, since everyone appears slightly behind. |
| No database state yet | Positions live in memory; a restart just reconnects everyone. |

## How it fits together

| Piece | File |
| --- | --- |
| Hub: sockets, auth, rooms, limits | `src/lib/server/games/hub.ts` |
| Registered games | `src/lib/server/games/registry.ts` |
| Orbital Velocity server logic | `src/lib/server/games/orbitalVelocity.ts` |
| Protocol and game-definition types | `src/lib/types/games.ts`, `src/lib/types/orbitalVelocity.ts` |
| Browser helper for any game page | `src/lib/client/gameSocket.ts` |
| System constants (radius, port, top speed) | `src/lib/data/orbitalVelocity/homeSystem.ts` |
| Page, canvas and ship playback | `src/routes/orbital-velocity/` |
| Token endpoint | `src/routes/api/games/token/+server.ts` |
| Production attach | `init` in `src/hooks.server.ts` |
| Dev attach | `gameHub()` plugin in `vite.config.ts` |

### Hub basics

- Sockets connect to `/ws/games/<slug>` and must send `{ type: 'auth', token }` within 10 seconds. The token comes from `POST /api/games/token` and lasts 5 minutes.
- One connection per player per game. A new tab replaces the old one (close code 4002).
- **Shared games** (`shared: true`) put everyone in one room, `MAIN`. **Lobby games** use 4-letter room codes with create, join, leave, a public room list, a host and a room status.
- A dropped player keeps their seat for `reconnectGraceMs`: 60 seconds by default for lobbies, none for shared rooms.
- Limits: 20 messages per second per player by default (going over 3× that closes the socket), 16 KB per message, 500 connections in total, 100 rooms per game.
- A game's code throwing is logged and contained. A `tick` that throws closes that room.

### Adding a game

1. Write a `GameDefinition` in `src/lib/server/games/<game>.ts` and add it to `registry.ts`.
2. Put the message types in `src/lib/types/<game>.ts`.
3. On the page, use `connectGame(slug, handlers, { guest })` from `$lib/client/gameSocket`.
4. Validate every client message on the server, the way `readShip` does.
5. Games that run heavy simulation on the server should use a `worker_thread`, so they can't slow page rendering.

## Orbital Velocity details

- **Flight:** turn 3.2 rad/s, thrust 320 px/s², top speed 600 px/s, no drag. The system edge (radius 5000) stops ships.
- **Controls:** arrows or WASD. Down/S turns to face against your momentum (EV's reverse). On phones: ◀, Reverse, Thrust, ▶.
- **Network:** clients send 15 updates a second while moving and one a second while idle. The server relays at 20 a second, stamping each update with the time it arrived. Clients draw other ships 150 ms behind, blending with velocity (Hermite).
- **Look:** placeholder arrow ships, a parallax starfield, the port in the centre and a radar.

## Ideas and next steps

Rough and unordered; move items up into Status when they're done.

- Ship classes from a small data list (the Bible's `shïp` resource as a guide), with placeholder art.
- Landing at the port: a port screen with a trade panel and an outfitter.
- Commodities and prices per port; more systems and hyperspace jumps (the Bible's `sÿst` and `spöb`).
- Saving player state (credits, cargo, ship) per account. That needs a migration.
- Name tags with account avatars; a chat line.
- Lobby games on the hub: Gartic Phone style drawing, a shared Wordle, a Cards Against Humanity style game.

## Gotchas

- **localhost and IPv6:** browsers may try `::1` first for `localhost`. The dev server uses `host: true` so both IPv4 and IPv6 work; with `0.0.0.0`, page loads worked but every WebSocket failed.
- **One dev server at a time:** two Vite dev servers in this folder share `node_modules/.vite` and break each other ("504 Outdated Optimize Dep", 500s, the header popping). Test against the running one. If it breaks, restart with `npx vite dev --force`.
- **Local builds are dev builds:** the local `.env` has `NODE_ENV=development`, so `npm run build` here compiles `dev` as `true`. The hub doesn't rely on `dev`; the Vite plugin leaves a marker instead.
- **Vite restarts keep the HTTP server:** the plugin swaps out its previous `upgrade` listener, or each socket would be handled twice.
- **Node's built-in WebSocket client** fires `error` but never `close` when a handshake is refused. Browsers do get the close.
- **The Claude browser pane** doesn't run animation frames, so the game only advances when it takes a screenshot. Check smoothness numerically or in a real browser.

## References

- Matt Burch's resource Bibles (EV Nova and EV Override) in `data/ev-bible/`, with sources in `SOURCES.md`. All of `data/` is gitignored, so they stay local.
- EV data extraction tools: https://andrews05.github.io/evstuff/#utilities
- The Cythera Guides archive of Ambrosia add-ons: http://www.cytheraguides.com/archives/ambrosia_addons/
