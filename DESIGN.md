# Design

**The idea:** the site looks like a sheet being drawn by the pen plotter Arghya built.
Light theme: deep blue ink on warm white paper. Dark theme: the same sheet inverted, warm white ink on deep blue.

## Colour (`src/styles/tokens.css`)

| Name | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | #F8F3E7 | #13205A | the paper |
| `--grid` | #E9E1CD | #213076 | ruled squares |
| `--sheet` | #FFFDF8 | #1B2A6B | sheets lying on it |
| `--ink` | #14204F | #FBF6E9 | text |
| `--p1` | #1F35B5 | #FBEBC8 | pen one: links, buttons, drawn lines |
| `--p2` | #C2311F | #FF9B83 | pen two: only what is live or current |
| `--graphite` | #565E7E | #BAC3E6 | secondary text |

No green anywhere.

Text keeps a contrast of at least 4.5 to 1 in both themes.

## Type

Anek (Latin and Bangla). Headings at weight 800 and 75% width, set tight. Body at normal width,
18 px on desktop and 17 px on phones, under 75 characters a line. Single-stroke Hershey letters appear only
as drawings, never as text someone has to read.

## Layout

Left aligned. Square corners on sheets, 5 px on buttons and fields. Each section has its own shape:
hanging sheets, a drum, a table, a pen line, a workbench. No repeated card grid.

## Motion

One big moment per page; everything else answers something the visitor did. Nothing changes suddenly: colours,
sheets and menus always take their time. Things are drawn, wiped or
moved. Nothing fades in and slides up. Every effect has a still version for reduced motion and for visitors
without JavaScript.

| Effect | Where | File |
|---|---|---|
| Agentic build: a crowd of cursors puts the page together | first visit to the home page; again with `/?build` | `src/effects/build.ts`, `src/effects/opening/` |
| A cord to pull; the new theme spreads out from its end the moment it has been pulled far enough, and the cord glides back up without bouncing past its place | header | `src/effects/cord.ts`, `theme.ts` |
| One theme everywhere: pages behind the back button, other open tabs and the CV website follow the newest choice | every page | `src/effects/theme-everywhere.ts` |
| Smooth scrolling (Lenis) | every page | `src/effects/smooth-scroll.ts` |
| Liquid cursor reveal, cut-out photo in front of a disc | portrait | `src/effects/liquid.ts` |
| 3D page flythrough, with a page curl in browsers that support HTML-in-Canvas | selected work | `src/effects/flythrough.ts`, `curl.ts` |
| Project drawings that move a little: the plotter writes Arghya, the lockers open, the forest sways | selected work, project pages, pop-ups | `src/effects/live-drawings.ts` |
| Cylinder carousel | achievements | `src/effects/drum.ts` |
| Genie | opening and closing any pop-up | `src/effects/genie.ts` |
| Charts and tally marks that draw themselves | problem solving | `src/effects/solving.ts` |
| Pen that draws the line and can be dragged; the line swings when crossed | journey | `src/effects/journey.ts` |
| Video player with a pen-wave timeline; the play button on the cover opens it in full screen, and nothing covers a paused video | video résumé, videos | `src/effects/player.ts` |
| Back to the top: the pen draws the line around the arrow as you read | every page, once the first screen is behind you | `src/components/ToTop.astro`, `src/effects/to-top.ts` |
| Object momentum: the parts drop on the letters of the first name and knock them down | tray in the footer | `src/effects/tray.ts` |
| Small games: drawn in the same two pens, one for each project and one for problem solving | selected work, problem solving, project pages | `src/games/`, `src/effects/games.ts` |
| Clip-path reveal | project pictures | `src/pages/work/` |
| Particle disintegration | page not found | `src/effects/disintegrate.ts` |

To remove an effect, delete its file and the line that imports it; the section keeps its still version.

## Pressing things

A link that leads to another page goes there. Every other button opens the pop-up in place. Buttons and pictures
cannot be selected or dragged by accident; reading text can always be selected.

## The mouse pointer

A rounded arrowhead, the same shape as the cursors in the opening. Ink colour on the page, pen two over anything that
can be pressed, a hand over things that can be dragged. The shapes are in `src/lib/pointer.ts`, the colours come from
`tokens.css`. Visitors who chose a high-contrast system pointer keep their own.

## Small games

A game belongs to something real on the page: the pen plotter, the locker, the forest, the switches of a number.
One rule, one kind of press, a round of about a minute, and at once the next one. They wait quietly until someone
presses Play, hold still when they are out of sight, and make no sound until asked. The best score stays on the
visitor's own device.

## Never

Gradient text, glass cards, glowing borders, neon on black, a background blob, a small label above every
heading, section numbers, three equal icon cards, typewriter lines, pulsing dots, counters running up
from zero, or a sentence that does not name something real.
