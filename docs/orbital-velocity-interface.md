# Orbital Velocity: brand and interface guidelines

How the game looks and behaves outside the 3D view: windows, controls, the flight instruments and the words on them. Read it before building or changing any game UI, and keep it current when a rule or a component changes.

The code it describes:

| What | Where |
| --- | --- |
| The stylesheet: Tailwind, its colors and `gameUi.css` | `src/routes/orbital-velocity/ov.css` |
| Tokens and classes | `src/routes/orbital-velocity/gameUi.css` |
| Shared components | `src/routes/orbital-velocity/ui/` |
| Flight instruments | `src/routes/orbital-velocity/hud.ts`, `radar.ts` |
| Event and comm boxes | `src/routes/orbital-velocity/messages.ts` |
| Title screen | `src/routes/orbital-velocity/MainMenu.svelte` |

## Its own stylesheet

The game shares the page with the site's header and its account and Discord modals, but no styles. `.game-ui` is the border:

- `ov.css` is all the game uses, with its own copy of Tailwind. It only reaches `.game-ui` and what's inside it.
- The site's stylesheets only reach what's outside `.game-ui`. Shared site classes (`btn-*`, `field-*`, `orb-card`) and site components do nothing in the game, and changes to the site's styles don't show in it.
- `vite.gameStyles.ts` adds both limits when the CSS is built, with `:where()`, so they don't change which rule wins. A change to it, or to `vite.config.ts`, needs the `play` server restarted.
- A new Tailwind color in the game needs a line in the `@theme` of `ov.css`. A class name kept outside `src/routes/orbital-velocity/` isn't found, unless `ov.css` gets a `@source` for it.
- Anything the game draws has to be inside a `.game-ui` element, or it has no styles from here.

`+layout.svelte` loads the stylesheet and fonts, and `+layout.server.ts` leaves out the site's footer. `GameFrame` (`$lib/components/GameFrame.svelte`) is the site's side: the page around the game in the small view.

## Identity

Orbital Velocity is a space trader in the spirit of Escape Velocity, drawn in 3D. The interface takes EV's structure and none of its 1990s chrome:

- **From EV:** a column of instruments down the right side (radar, bars, hyperspace, target), windows built as a list beside a detail view, one obvious main action at the bottom right, and a key for everything.
- **Our own:** flat, thin-lined panels in one blue on near-black, with no bevels, textures, soft gradients on controls or rounded corners. The 3D view is the picture; the interface is the instrument glass in front of it and should never compete with it.

Three marks carry the identity. Use them, and don't invent a fourth:

1. **The bracket corner.** Targets in space get corner brackets. Every window, panel and instrument has the same bright corner (`game-frame`, `drawBox`), so the interface looks like the targeting system.
2. **The slanted title and its streak.** A white, uppercase title skewed 12° with a blue glow, over a line that fades to the right (`game-title`, `game-streak`). It comes from the VELOCITY wordmark on the title screen.
3. **The lit left edge.** Choices have a 2px bar down their left side: tiles, menu items, rows in a list. It brightens on hover and when they're on. Buttons outside the title menu are solid instead, so they stand out from blue text.

The name is written "Orbital Velocity", or "OV" in notes. In the wordmark, ORBITAL is widely spaced blue capitals over a large slanted white VELOCITY. Don't redraw it or set it in another typeface.

## Color

The palette is the site's default blue, fixed, so the site's themes stop at the game's edge. All of it is set on `.game-ui`.

Two colors carry most of it. Lines, lit edges and bars are mixed from `--orb-highlight`, and the window and instrument surfaces from `--orb-bg-deep`, so changing either one changes the whole game.

| Role | Token | Value | Tailwind |
| --- | --- | --- | --- |
| Values, titles, whatever is on | white | `#fff` | `text-white` |
| Names of settings and values, tabs, reading text, lines that light up | `--orb-highlight` | `#66ccff` | `text-orb-highlight` |
| Notes, anything only read beside something else | `--orb-muted` | light gray | `text-orb-muted` |
| Metadata, units | `--orb-subtle` | darker gray | `text-orb-subtle` |
| Text in fields, links | `--orb-link` | `#c1e6ff` | |
| Lines | `--orb-border-faint`, `--orb-border`, `--orb-border-strong` | highlight at 15, 40 and 80% | `border-border-faint` … |
| Window surface, solid so that nothing underneath shows through | `--game-panel` | `--orb-bg-deep` (`#02070e`) | |
| Shadow around windows, menus and tips | `--game-shadow` | a thin black edge and a wide black shadow | `shadow-(--game-shadow)` |
| Window header and footer bars | `--game-bar` | highlight at 5% | |
| Picture wells | `--game-well` | black at 55% | |
| Behind a window | `--game-scrim` | black at 40% | |
| Hover, selected | `--game-lit`, `--game-lit-strong` | highlight at 14 and 24% | |
| A plotted course | `--game-course` | `#34d399` | `text-(--game-course)` |
| Missions: offers, news of them on landing, and what they want, on the map and in flight | `--game-mission` | `#ffe14d` | `text-(--game-mission)` |
| Another player on the map | `--game-pilot` | `--game-radar-player` | `text-(--game-pilot)` |
| A special captain's name, everywhere | `--game-captain` | `#9d9bff` | `text-(--game-captain)` |
| An elite captain's name, everywhere | `--game-elite` | `#ff86cf` | `text-(--game-elite)` |
| Gold stamps | `--game-gold` | `#f0c040` | `text-(--game-gold)` |
| A ship's tier, 1 to 6: gray, white, green, blue, purple, orange | `--game-tier-1` to `--game-tier-6` | `#9d9d9d`, `#fff`, `#1eff00`, `#3d95ff`, `#b968ff`, `#ff8000` | `var(--game-tier-{tier})` |
| Systems with a station that pays the pilot, on the map | `--game-tribute` | `#b36bff` | `text-(--game-tribute)` |
| Tools only testers have | `--game-tester` | `#c77dff` | `game-tone-tester` |
| Tools only admins have, or only the dev machine | `--game-admin` | `#ff9a4d` | `game-tone-admin` |
| The Sandbox window's second color | `--game-tool` | `#f2c98a` | |
| Section headings | `--game-heading` | `--game-accent` | `text-(--game-heading)` |
| The warm color beside the blue: section headings, the open tab | `--game-accent` | `#e8b45a` | `text-(--game-accent)` |
| Edge and fill of whatever is on | `--game-on` | `--orb-highlight` | |
| Solid buttons, picked tiles | `--game-solid` | `--orb-highlight` | |
| Text on them | `--game-solid-ink` | `#04121f` | |
| Trouble | `--orb-danger`, `--orb-danger-muted` | `#e05a5a`, `#e8afaf` | |
| Caution | `--orb-warning` | `#ffc44d` | |

Rules:

- Blue is the interface. Other colors always mean something: green is a course or something friendly, yellow is a mission, red is danger, amber is caution, and the instrument colors below belong to their bars.
- **Choices show how they go down.** Where a player picks between things to do to or say to someone, friendly ones are green (`--orb-success`), hostile ones red (`--orb-danger`), and business and anything neutral stays blue. Color only the edge, icon and small line (`game-tile-friendly`, `game-tile-hostile`), never the whole box, and keep the wording clear without the color. Do this in anything new, and in older windows as they’re worked on.
- **Names have colors.** Special captains are periwinkle, elite captains pink and other players teal, wherever their names show in flight (`names.ts`). Use none of them for anything else outside the card game.
- The warm gold (`--game-accent`) is for section headings and the open tab, everywhere. Headings over a picture, as on the landing screen, are white. The large tabs of a place (`PlaceTabs`) show the open one with a gold line, a gold icon and a faint tint, never a solid fill. Keep it off buttons, links and anything else that’s picked or on, which stay blue, and don’t use it for cautions.
- White is for the thing being looked at or the state that's on. If everything is white, nothing is.
- **Tester tools are purple, editor and tuner tools pink and admin tools orange, everywhere.** Everything only they can see gets the color, so it's plain at a glance that players don't have it. Pink is for what editors and tuners use to change the game, such as Ship Studio and the Codex's Edit, and it ranks between the other two. `game-tone-tester`, `game-tone-creator` or `game-tone-admin` on a button, or around a few controls, changes the lines, text and fills inside. Entries in `RadialMenu`, `SpaceMenu` and `MainMenu` take a `tone`, and so does `GameWindow`, which colors only its kicker and streak, so what's in it still reads as usual. Something several have goes by who it's meant for. Never use them for anything players have.
- The Sandbox window (`game-sandbox`) is the one place with a second color. Sand is for headings and whatever is on, gray for notes, and blue for names and what can be pressed.
- **Text goes by its job.** Headings are gold, names and labels full blue, what they’re set to white, and notes gray (`text-orb-muted`, `text-orb-subtle`). Anything that can be pressed is blue, white or solid, never gray. The grays take on the color inside a `game-tone-*`.
- In Report an issue (`ReportIssue.svelte`), questions are white, How bad goes from blue over amber to red, and the bounty is green, as credits coming in are.
- The room of a bar is a picture, so it has lights of its own, a set for each radio station that bars play (`barRooms.ts`). It's also the one place with pixel art. Both stay in the picture and the holograms over it: the words use the usual colors. What can be clicked in it has a name tag and glows when it's pointed at.
- No hard-coded colors in components. If a color is missing, add a token.

### Instrument colors

Tokens too, though they're drawn on the canvas: `readHudPalette` in `hud.ts` reads them when the game starts, and nothing drawn over the flight view has a color of its own. They're used only for these, in the HUD or anywhere else the same quantity shows.

| | Token | Value |
| --- | --- | --- |
| Shield | `--game-shield` | `#4da3ff` |
| Hull | `--game-hull` | `#ffb04d` |
| Fuel | `--game-fuel` | `#7ee08a` |
| Afterburner | `--game-afterburner` | `#ff6a3d` |
| Weapon power | `--game-power` | `#c79bff` |
| Nearly empty (under 25%) | `--orb-danger` | `#e05a5a` |
| A ship without power | `--game-disabled` | `#9b9da1` |
| Names and numbers | `--game-ink` | `#fff` |
| Instrument box and its lines | `--game-hud-panel`, `--game-hud-line` | surface at 72%, highlight at 18% |
| Around words drawn over space | `--game-hud-outline` | black at 75% |
| Radar: ships, places, other pilots | `--game-radar-ship`, `--game-radar-object`, `--game-radar-player` | `#a9bccf`, `#6d8fb8`, `#1fffe0` |
| Command grid: its lines, and where artillery can fire | `--game-grid`, `--game-grid-arc` | `#38e1ff`, `#ffc24d` |

## Type

One family: **Ropa Sans**, for everything, including on the canvas. Hierarchy comes from size, case, spacing and color, not from weight (it has one) or a second typeface. The title screen's small notes are still in Noto Sans, and the names under the ships in the ships line-up are in **Rajdhani** (600, 18px).

| Style | Size | Case and spacing | Class |
| --- | --- | --- | --- |
| Window title | 36px, slanted | uppercase, 0.02em | `game-title` |
| Name of a place to linger in, such as a bar | 48px, or 36px on a phone, slanted | uppercase | `game-title game-title-large` (`prominent` on `GameWindow`) |
| Panel or entry title | 24px, slanted | uppercase | `game-title game-title-small` |
| Kicker over a title | 14px | uppercase, 0.3em | `game-kicker` |
| Section heading | 16px, with a line after it | uppercase, 0.12em | `game-heading` |
| Label, caption | 13px | uppercase, 0.12em | `game-label` |
| Button, tab | 16px (small 14px) | uppercase, 0.08em | |
| Body | 16px, line height 1.4 | sentence case | inherited |
| Names in lists | 16–20px | sentence case, 0.04em | `game-text` |
| Small text | 14px | | `text-sm` |

- 13px is the smallest size, and only for uppercase labels. Reading text is never under 14px.
- Numbers that change or line up in a column get `tabular-nums`.
- Uppercase is for controls, labels and titles. Sentences, names and descriptions stay in sentence case.

## Space and size

A 4px grid. Use the tokens, or the matching Tailwind steps (`gap-1` to `gap-6`).

| Token | Size | Use |
| --- | --- | --- |
| `--game-gap-xs` | 4px | Between a label and its field, between segments |
| `--game-gap-sm` | 8px | Between buttons, inside a control |
| `--game-gap` | 12px | Between rows in a window |
| `--game-gap-lg` | 16px | Between columns, around a panel |
| `--game-gap-xl` | 24px | Between unrelated groups |
| `--game-pad` | 20px | Window padding (16px on phones) |
| `--game-control` | 36px | Height of a button, tab or tile |
| `--game-control-small` | 28px | Height of a field, a small button, a row in a tool |

- Every control is one of the two heights, so rows of mixed controls line up. Don't pad a control by hand: use `game-btn-small` for the short one.
- Corners are square everywhere. Lines are 1px, and 2px only for the three identity marks and for what's selected.
- No shadows except `--game-shadow`, the heavy one around windows, menus and tips. No gradients except the streak, a heading's line, the fade behind a full-screen title and the boxes for secondaries.
- Transitions are 0.15s on color only (`--game-quick`), except on buttons and tiles, where a lighter fill with a crisp, slanted edge slides in from the left over 0.5s (`--game-ease`). Nothing else slides, nothing bounces or glows on hover, and all of it stops under reduced motion (`isCalm()`).

## Layout

### Windows

Everything a player opens is a `GameWindow`. It's always the same four parts, in the same places:

```
┌ KICKER                                              ┐
│ TITLE                              [tools]    [ ✕ ] │   header
│ ━━━━━━━━━━━━━───────                                │   streak
│                                                     │
│ body                                                │   scrolls
│                                                     │
├─────────────────────────────────────────────────────┤
│ status                         [secondary] [MAIN ▸] │   footer
└                                                     ┘
```

- **Closing** is the ✕ at the top right and Esc, on every window. Don't add a Close button to the footer.
- **Event dialog** (`EventDialog`): the one window without a ✕, as it's for what the pilot has to acknowledge or decide. It opens over whatever is open, which stays there and waits. One choice is a main button in the footer, which Enter and Esc press too. Two or three are tiles in the body with number keys, and Esc does nothing. News that needs no answer goes in the events box at the top center instead.
- **Footer:** status on the left (what's picked, whether it saved), buttons on the right with the main one last and the only `game-btn-primary` in the window. A window with nothing to do has no footer.
- **The pilot's credits** are always shown with `ui/Credits.svelte`, or `drawStatus` on the canvas. Both read the one `CreditCounter` that `GameCanvas` keeps (`creditCounter.svelte.ts`), so every change rolls to the new amount in green or red. With reduced motion the number jumps there and only the color shows. Prices and pay use `formatCredits`.
- **A port is left, not closed:** its main action is Undock or Take off, so it has no ✕. Every screen of a port has `PortStats` in the footer: credits, the ship, and how full its hold, seats and magazines are. The note to the right of Passengers (Cargo if the ship has no seats) opens the same music player as in flight. It sits over the port window, which stays in place and waits until the player closes.
- **Sizes:** there are three, set with `size`, and `GameWindow` gives each its width and height. Don't add others or override them. A `full` window that gains from more room, such as the Codex, can bind `maximized`, which adds a button beside the ✕ that makes it cover the whole view.
  - `small` (42rem wide) is only as high as what's inside, for something short that comes up while playing: a hail, a boarded ship, the ship being destroyed, a message beacon, who's online, an event dialog.
  - `medium` (64rem wide, 53rem high) is what a window is if nothing is set: ports, the bar, the status window, Options, How to Play, reporting an issue. The height doesn't change with what's inside, so nothing jumps between tabs, and longer content scrolls.
  - `full` takes all the room there is, up to 112rem wide: the shipyard, the outfitter, the map, the Codex.
- **Flying on:** `flying` is for a window the pilot uses while flying, which is only a hail so far. Clicks in it leave the keyboard to the game. With `calm` it looks like any other window. With `combat` it moves and scales into a narrower one (28rem) at the top left, or at the bottom in narrow views, and dims nothing behind it.
- **Edges:** `flush` lets what's inside, such as a map, reach the edges and scroll by itself.
- **List beside detail** is the standard shape for anything with many entries: cards or tiles on the left, and on the right a picture in a well, then `EntryDetails`, then stats. On a phone the detail goes on top.

- **Showroom** is the shape for buying things (the shipyard and the outfitter): a `ShowStage` with its name and maker over it, a `ShowRail` of what's for sale under that, and on the right the text and stats, with the price and the buy button always in view at the bottom. The buy button is the window's main action, so leaving is a secondary button there. The window is `full` and `flush`. The pad and the maker's mark take the maker's drive color, which only ever stands for the maker. A weapon's pad takes the color of its shots, and other equipment the interface's blue. The outfitter lists the kinds of equipment in a column on the left, and has a tab for each part of the pilot's own ship, and one for what's in storage. A showroom shouldn't read as a table of numbers: the shipyard groups a ship's numbers under a few headings as `Gauges`, shows amounts that don't suit a bar as `game-readout` boxes, keeps a few numbers with icons over the picture, has the long text on a Background tab that opens first, and leaves the costs to a purchase window. The outfitter has no tabs: its text is one line, with everything an item changes listed under it as `ItemRows`, and it leaves the costs to a purchase window too.

- **Market** (`Trade.svelte`) is a commodities board, after Elite Dangerous: no pictures, short rows under a heading for each kind of cargo (`CARGO_GROUPS`), and the picked row filled in. Each price has its difference from the good's usual price (`base`), in green when it's over and red when it's under, with an arrow and a bar. Two large tabs (`PlaceTabs`) split it: Buy lists what the port sells (`soldHere`), and Sell what it buys, with what's in the hold at the top. It opens on Sell for a pilot who brought something the port buys, and on Buy otherwise. What stands out here is over the board, and the picked good, its range and the orders are at the right. On a phone the orders are a short bar that stays at the bottom.

- **The travelling merchant's shop** (`MerchantWindow`) is a list beside a detail, opened from a hail while flying. His portrait and what he says are on top, the list is under a heading for each kind, and the picture is the pilot's own ship with the exhaust, paint or confetti on it, so they see what they'd get. It turns by itself in a `ShowStage`, which can be dragged and zoomed with the wheel, and the curiosities zoom too. Buy has the price on it, and once it's theirs the same button puts it on or takes it off.

- **Status** is a rail beside a page: cards with a picture for the pilot and the ship, and the other pages under short headings, each with an icon. The pages read at a glance, like an inventory: pictures, large numbers, `Blocks` and squares with dashed ones for what's free, rather than lists of names and values. On a phone the rail lies flat along the top.
- **The Codex** is a rail beside a page too, under chapter headings, with cards without frames for a section and an article for an entry: its name and description at the top left, the views in one row under that, the main facts in large type, then Good and Bad, and the other facts as plain rows under headings. The comments are beside those, and a button at the top goes to them. They're at the bottom for places and on narrow screens. Names of other entries are underlined links. On narrow screens the rail is a row at the top.

Full-screen viewers (Ships, Outfitting, Space objects) use `ScreenHeader` instead: the same title, streak and ✕ over the view, a hint line under it, and a `game-frame` panel on the right for the picked entry.

Tools that tune the game are a `game-sidebar` down the left (`TunePanel`), so the view stays visible. They follow the same footer rule.

### Flight view

```
                 [events]                     ┌ system     ┐
                                              ├ radar      ┤
                                              ├ your ship  ┤
   3D view                                    ├ hyperspace ┤
                                              ├ target     ┤
                                              ├ music      ┤
                                              ├ FPS, ms    ┤
                                              ├ pilot      ┤
                                              └ credits    ┘
[radio]       hint lines, centered
              [1][2][3][4][5]
                                          [commands] [Menu]
```

- **The instrument column** is hidden while landed. Otherwise it's top right, 150px wide and shown at 1.5 times that where there's room, each instrument in the same box (`drawBox`) with 4px between them: the system's name, radar with the number of pilots in the system at its bottom the button for its range in one corner and the ping's ring in the other, your ship, hyperspace, target, music, FPS and latency, pilot, credits. Credits always stay at the bottom. The order is fixed, and a new instrument joins the column rather than floating somewhere else.
- **Music** is the same height as Credits. It shows the player's state or the time elapsed, with progress along the bottom. Click it or press Shift+M to open `MusicPlayer`. The time, track and credits sit above the seek bar. Previous, Play or Pause, Next and volume go together just below it. The playlist scrolls separately. On short screens the controls scroll too if pinning them would cover the list.
- **Every instrument can be clicked** (`HudButtons`, a see-through `game-instrument` button over each one): the system's name opens the Codex, the radar a map of the system (or with the right button a menu for that spot), hyperspace the map, target the list of targets (or with the right button a menu for the target), FPS and latency the performance window (or with the right button a menu with Options), the pilot's name and credits the Pilot tab, the number of pilots who's online, and the bars and your ship the status window. A new instrument needs something to open too, and its button's title says what, with the key.
- Each instrument has a caption in small capitals at its top left and its main number at the top right. The hyperspace box has the destination there instead of a caption. Bars are cut into blocks, so a glance gives a rough count. Beside a picture of a ship, bars stand upright: shield on the left, hull on the right. Power, heat and the hold are lines at the bottom of your ship's box, each with a name, a short bar and a number, and fuel is the same kind of line in the hyperspace box. The target's facts are the same kind of line without the bar. On phones, and where your ship's box doesn't fit, plain bars take its place.
- **Your ship** is seen from above, nose up unless the pilot flips it with a right-click, with the eight zones of its shield around it: blue is fine, amber and orange are heating up, and red and broken is burned out. A targeted ship is drawn the same way, always nose up, with an arrow on the side you're on.
- The target box is always there on a wide view, at the same height, and says how to pick a target when there is none, so the column doesn't jump.
- The column never runs under the command bar. Where the view is too short for all of it, the pictures shrink, then the column does, then the target's facts and picture go and then your ship's picture, and the names and numbers stay. Your ship's box is the last to go. Instruments give up pictures before they shrink text.
- **Secondaries** (`SlotTile`) are square boxes at the bottom middle, over the command bar, one per slot and a fifth for fighters or drones: the key on a slanted plate over the top edge, what's left top right, an icon, and the name. Empty ones and ones with none left are faint until they're pointed at. The box takes the color of what's in it (`--slot-tone`), and goes gray while it can't be used. On a ship without power they're all gray and flicker (`game-slots-dead`, `game-slots-glitch`). The icon stays nearly white, in shades of one color. The fill drains away while it reloads. `SlotIcon` draws the icons: fighter abilities and bombs from `slotArt.ts`, and the rest from `AmmoIcon`'s plain shapes with one side shaded. Everything else at the bottom stays above them. The outfitter uses the same boxes.
- **Hint lines** sit at the bottom middle, 18px, one line per thing that's going on, such as what the target needs. They don't repeat what a box already says: the course and a target's distance are only there where the view is too narrow for the jump gauge.
- **Events** are the box at the top center: what just happened, one plain sentence each without a full stop ("The radar is offline"). Up to eight stack in the box (three on a phone). Answers to a key fade after about 2.5 seconds, news after 4.5, and trouble, which is red, after 6. The box is only there while there's something in it.
- **The jump gauge** is a fifth of the way down the view, only while the ship gets ready to jump or was just too close to. It has no box. The bar and its text are what matters, and the made-up readouts over and under it stay faint. Messages stay above it. In hyperspace the next system's name takes its place, in large letters with an outline.
- **The radio** is the box at the bottom left: the speaker's name, then what they say in white.
- **The command bar** is the bottom edge: who and where on the left, buttons on the right, Menu last.
- **Edge markers** are arrows at the edges of the view, a red one toward each hostile ship out of sight, a teal one toward each other player, and one in brackets toward the target, with the distance in 14px. The target's is blue, or yellow for a port a mission wants, gray without power and red if it's hostile. They stay clear of the instruments and boxes.
- Nothing else is drawn over the view, and the two message boxes stay at its edges. The middle of the screen belongs to the ship.

## Components

Use these before writing markup. If something is needed twice and isn't here, add it here.

| Component | For |
| --- | --- |
| `GameWindow` | Every window: header, ✕, body, status and actions. `beside` puts something 20rem wide to its right where both fit |
| `ScreenHeader` | The title, hint and ✕ of a full-screen viewer |
| `TunePanel` | A tool's sidebar with a picker, Save, Reset and Randomize |
| `LikePlanet` | Like for a planet's seed, with a tooltip that says where it goes |
| `TuneTabs` | Tabs, with a count on each if wanted, and those in `alerts` in yellow. `large` puts them in bigger boxes with the open one filled in gold, for the main parts of a window. Left and right move between them |
| `PlaceTabs` | The parts of a place in a port, such as the Port authority, as a row of large buttons with an icon and a line about what's there. `icon` draws each picture, and `news` marks one with something for the pilot. More than five are in rows of three on narrow screens, and of two on a phone. For editors and long lists, use `TuneTabs` |
| `StarsCard` | An Arcadian Stars card. With `missing`, dashed and gray, for one the pilot hasn’t got |
| `HoverTip` | Shows its `tip` next to it while the pointer is on it, in front of everything. With `reachable` and a button in it, a tap or keyboard focus shows it too |
| `CardPicture` | The picture on a card: a weapon, a helmet or an icon |
| `TargetList` | Everything in the system that can be targeted, with silhouettes and distances, beside the target box |
| `PerformanceWindow` | FPS, what's in the scene and the connection, with graphs, beside the FPS and latency box. It stays open while flying. Without `at` it goes where it's put, as beside the options, and `brief` is only the FPS |
| `LocalMap` | The square map of the system beside the instruments. Flying goes on while it's open, so it isn't a `GameWindow` |
| `RadialMenu` | The ring of less common actions, opened with Q around the pointer |
| `Segmented` | Two to four choices where one is always on (quality, view angle). An option can have a `color` where it means something, such as how bad an issue is |
| `IconFlyout` | Two to four choices behind one icon, which shows the one that's on. Clicking it lists them below, and picking one closes the list (view size and graphics quality in the menu's corner) |
| `Toggle` | A switch (applies at once) or a box (saved with the rest), with its label |
| `TuneSlider` | A number: label, slider with nudge arrows, exact value and unit in one row. Any other slider gets nudge arrows too |
| `TuneColor` | A color with its hex value |
| `TuneChoice` | A pick from a list, "Custom" when it's none of them |
| `TuneGroup` | A heading over settings that belong together, with a checkbox if the part can be switched off. In the Planet Creator it and every row in it get a `RandomButton` (`setDice`) |
| `PrevNext` | Stepping through a list: ◀ 3 of 33 ▶ |
| `LoadingBar` | How far along loading is, with what's loading under it |
| `Meter` | One bar, with an optional mark to compare against |
| `StatBars` | A table of meters with labels and numbers, and the difference when there's something to compare to |
| `Blocks` | A bar cut into blocks, like the ones on the flight instruments. Compared to something, blocks gained are white and blocks lost are hollow. `tone` gives it an instrument color |
| `Gauges` | A table of `Blocks` with labels, numbers and an arrow for more or less. `scale: 'wide'` is for numbers that run from a few to tens of thousands (shield, hull), `count` gives each one its own block (guns), and `changes` puts the difference in green or red after the number. For a showroom, where a glance should be enough; `StatBars` is for exact differences |
| `Costs` | What a purchase costs, line by line, with what's paid back in green, the total, and what's left or how much the pilot is short |
| `MakerMark` | A shipbuilder's mark in its drive color. Next to the maker's name, or alone on a button with the name as its `title` and `aria-label` |
| `EntryDetails` | Title, tags, description, note and facts of one thing |
| `ShowStage` | One thing for sale, large and turning on a lit pad. Dragging turns it. With a `length` and `meters`, the floor has squares to measure by, and with a `reach` it stands on that floor and fills the same share of the stage whatever its shape. With `space`, it's out among the stars instead of on a pad. `lean` sets how low the camera starts. With `live`, in a `GameWindow`, the game draws it on its own canvas and the stage is a hole in the window (`showroom.ts`); don't put anything see-through over such a stage and expect the window behind it |
| `PlaceIcon` | A place to visit in a port |
| `HelmetView` | A pilot's portrait, their helmet and shoulders in 3D. `live` for the one that's being looked at or is talking, still in lists. Square, sized by its class |
| `PilotShot` | Someone talking over the radio: their `HelmetView` in a cockpit, seen by its camera |
| `TargetIcon` | A kind of place in the target list, or a crate, in two shades of one color |
| `StatusIcon` | Line pictures for the status window: its pages, kinds of cargo, the ship's systems and a lock |
| `IssueIcon` | Line pictures for the kinds of issue reports and the parts of the game they’re about |
| `RatingBadge` | The mark of a combat rating, by its level: chevrons, then stars |
| `DieFace` | One of the 18 symbols on the dice in bars |
| `ShowRail` | A row of `ShowCard`s that scrolls sideways, also with the mouse wheel. `image` gives the address of a ready-made picture and `picture` draws one. `card` draws the whole card instead, such as a `ShipCard`, and `onmenu` hears a right-click |
| `ShowCard` | One card with a picture. `tag` puts a few words over the picture, such as an outfit’s size, and `backdropTag` puts them behind it on a `large` card, in big, faint capitals. `tier` goes in the top right corner in the tier's color, and `corner` puts a letter in the bottom right one. `large` gives the picture most of the card. With `headings`, its words grow with a card wider than a rail's |
| `ShipCard` | The card for a ship, wherever ships are shown as thumbnails to pick from: a large `ShowCard` with its class, tier and size. Give it the ship and the line under its name. Never build another one. Rows with a small picture beside text, such as escorts, are too small for it |
| `ObjectCard` | The same card for planets, stars, stations, phenomena and asteroids: a large `ShowCard` with the object's type behind its ready-made picture. Give it the picture's `tile`, a name and the line under it. It never has a frame. Never build another one |

| Class | For |
| --- | --- |
| `game-btn-primary` | The one main action of a window, solid blue with dark text |
| `game-btn-secondary` | Every other button, solid dark blue with white text. `aria-pressed="true"` shows it as on, in the main button's colors |
| `game-btn-danger` | Something that can't be undone |
| `game-btn-small`, `game-btn-icon` | The short height, and a square button with only a symbol |
| `game-key` | A key on a button or in a line: `Jump <kbd class="game-key">J</kbd>` |
| `game-tile`, `game-card` | A choice in a list, and its card form with a picture |
| `game-tile-friendly`, `game-tile-hostile` | On a `game-tile`: a green or red left edge and icon, for how whoever is hailed takes it. Neutral choices stay blue |
| `game-item`, `game-item-on` | A row with its own button, such as an upgrade to fit, and how it looks once it's on |
| `game-stack` | Around `game-tile`s that sit against each other with no gaps, so a click always lands on one |
| `game-pin`, `game-pin-empty` | A numbered marker on a picture, such as a hardpoint |
| `game-field` | Text fields, number fields and lists |
| `game-labelled` | A field with a `game-label` over it |
| `game-row` | A setting: name on the left, control on the right |
| `game-check`, `game-check-box`, `game-switch` | What `Toggle` is made of |
| `game-tag`, `game-tag-warning` | A short fact about an entry: its size, "Special" |
| `game-well` | The dark box behind any picture or map |
| `game-empty` | The line on a page with nothing else to show, in the middle of a flex column. Add `min-h-full` where the parent isn't one |
| `game-facts` | Names and values in two columns |
| `game-readout` | One number in a box with its `game-label` over it, for a few amounts side by side |
| `game-heading`, `game-rule` | Starting a section, and a plain line between two parts |
| `game-error` | Something went wrong |
| `game-instrument` | The see-through button over an instrument drawn on the canvas |
| `game-menu`, `game-menu-item` | A list of actions opened on what was clicked |
| `game-frame` | The panel with the bracket corners, under everything above |

The site's classes (`btn-*`, `tab`, `field-*`, `badge-*`, `orb-card`) and `Modal` are never used in the game.

## Behavior

- **Esc** closes whatever is in front, one layer at a time: a panel, the map, then the menu. In port it takes off.
- **Every action has a key**, shown on its button with `game-key`, and listed in `controlsGuide.ts`. Players can change their keys, so never write one into the page: use `Key.svelte`, `keyName`, or `padWords` for a hint that names the usual key.
- **Selected, pressed and focused** each look the same everywhere: selected is a lit fill with a bright edge, or solid blue with dark text on tiles and buttons, an open tab is gold, hover is a fainter fill with white text, or one shade lighter on what's already solid blue, focus is a 1px bright outline. State is never shown by color alone, since the edge or fill changes too.
- **Settings apply as they change.** Player options have no Save button, only Reset. Tools that write game data do have Save, and say "Not saved" until it's pressed.
- **Disabled** controls are 45% see-through and say why nearby, in muted text ("Needs 12 t of space").
- **Empty states** are one plain line in muted text where the content would be. When that leaves a whole page or a large panel with nothing else in it, the line is a `game-empty`, which is larger and in the middle of the room that's left. Each sentence is a `<span>` that starts on its own line, so none leaves a last word behind. Waiting for the server looks the same, so nothing jumps.
- **Loading** anything slow enough to make the picture stutter happens behind the loading screen (`loadingScreen`). Don't make another one. Something small that's only waiting for a download shows a `LoadingBar`.
- **Damage is the one exception to steady instruments.** While the ship's internals are damaged, HUD text (but not the event and comm boxes) and the status window's text scramble for a moment and settle back, the instrument column tears sideways, and the radar can show static with NO SIGNAL (`malfunctions.ts`, `scrambleText.ts`, `game-glitch`). It's meant to look broken, and it's the only place the interface flickers. All of it stops under reduced motion, apart from the still radar message.
- **Touch:** anything pressable is at least 28px high, and 36px where it's a main control. The flight buttons at the bottom of a phone screen are full height.

## Writing

- Plain words, the way one player would tell another: "Jump", "Take off", "Not explored yet". No sci-fi filler ("Initiating docking sequence") and no sales talk.
- Buttons are a verb, or a verb and its object: "Clear course", "Swap to the courier".
- Sentence case in sentences, and let the stylesheet do the capitals. Don't type labels in uppercase.
- Units go after the number with a space (`12 t`), except `%` and `°`.
- Don't put a count beside a heading. In a list of links, such as the Codex's sidebar, one is fine.
- Say what to do, not only what's wrong: "Needs 12 t of space", "M for the map".

## Adding to it

1. Look for a component, then a class, before writing anything new.
2. A new pattern goes in `gameUi.css` or `ui/`, built from the tokens, and into the tables above.
3. A new token needs a reason that the existing ones can't cover. Sizes and gaps stay on the 4px grid, and controls on the two heights.
4. Something drawn on the canvas uses the same colors, font and box as the HUD (`hud.ts`), so the two layers look like one.
