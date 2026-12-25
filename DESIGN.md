# Design

**The idea:** the site looks like a sheet being drawn by the pen plotter Arghya built.
Light theme: an engineering pad. Dark theme: a green cutting mat.

## Colour (`src/styles/tokens.css`)

| Name | Light | Dark | Used for |
|---|---|---|---|
| `--bg` | #E3EDDC | #0F4035 | the pad |
| `--grid` | #CFDDC6 | #1B5144 | ruled squares |
| `--sheet` | #F8FBF5 | #164D40 | sheets lying on the pad |
| `--ink` | #17213B | #F1F6EC | text |
| `--p1` | #2337C6 | #F4C63A | pen one: links, buttons, drawn lines |
| `--p2` | #C8261A | #FF9C85 | pen two: only what is live or current |
| `--graphite` | #56606B | #A9C7B8 | secondary text |

Text keeps a contrast of at least 4.5 to 1 in both themes.

## Type

Anek (Latin and Bangla). Headings at weight 800 and 75% width, set tight. Body at normal width,
18 px on desktop and 17 px on phones, under 75 characters a line. Single-stroke Hershey letters appear only
as drawings, never as text someone has to read.

## Layout

Left aligned. Square corners on sheets, 5 px on buttons and fields. Each section has its own shape:
hanging sheets, a drum, a table, a pen line, a workbench. No repeated card grid.

## Motion

One big moment per page; everything else answers something the visitor did. Things are drawn, wiped or
moved. Nothing fades in and slides up. Every effect has a still version for reduced motion and for visitors
without JavaScript.

| Effect | Where | File |
|---|---|---|
| Agentic build | first visit to the home page | `src/effects/build.ts` |
| Liquid cursor reveal | portrait | `src/effects/liquid.ts` |
| 3D page flythrough, with a page curl in browsers that support HTML-in-Canvas | selected work | `src/effects/flythrough.ts`, `curl.ts` |
| Cylinder carousel | achievements | `src/effects/drum.ts` |
| Genie | opening and closing a certificate | `src/effects/genie.ts` |
| Self-drawing pen line | journey | `src/effects/journey.ts` |
| Object momentum | tray in the footer | `src/effects/tray.ts` |
| Clip-path reveal | project pictures | `src/pages/work/` |
| Particle disintegration | page not found | `src/effects/disintegrate.ts` |

To remove an effect, delete its file and the line that imports it; the section keeps its still version.

## Never

Gradient text, glass cards, glowing borders, neon on black, a background blob, a small label above every
heading, section numbers, three equal icon cards, typewriter lines, pulsing dots, counters running up
from zero, or a sentence that does not name something real.
