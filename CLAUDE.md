# Notes for Claude

- Every fact on the site comes from `content/portfolio.json`. Do not invent content; what is missing is listed in `docs/what-to-add.md`.
- Read `DESIGN.md` before changing how something looks, and `README.md` for the layout and commands.
- Smooth scrolling is Lenis 1.3.27 (pinned) in `src/effects/smooth-scroll.ts` with `src/styles/smooth-scroll.css`; pop-ups and menus call `SmoothScroll.lock(reason)` and `unlock(reason)`.
- The CV website (arghyadeb.cv, GitHub Pages) is a project of its own in the folder `MyCV` next to this one. It copies `content/portfolio.json`, the portrait, the cover of the video résumé, the tab icon and `public/resume.pdf` from here, so keep those names and places.
- After changing `src/schema/rules.mjs` or `tools/form/`, run `npm run form`.
- Only links that go to another page navigate. Everything else opens in the pop-up (`data-open`, see `src/components/Details.astro`).
