# arghya.online

The portfolio of Arghya Deb Sikder (অর্ঘ্য দেব সিকদার). A static site built with [Astro](https://astro.build):
every fact on it comes from `content/portfolio.json`.

The résumé has a small website of its own, `arghyadeb.cv`, in the folder and repository [MyCV](https://github.com/arghyadebsikder/MyCV).
It takes its words from this repository, so one change here updates both.

## See it on your computer

On Windows, double-click **`start-website.bat`**. The first run installs what the site needs (a minute or two),
then the site opens in your browser. It needs [Node.js](https://nodejs.org) 22.23.4 or newer.

From a terminal: `npm ci`, then `npm run dev`.

## Change what the site says

You do not need to touch any code.

1. Double-click `tools/portfolio-form.html`. It works without internet.
2. Press **Open my current file** and choose `content/portfolio.json`.
3. Add or edit entries, then press **Download**.
4. Put the result on GitHub:
   - If you got `portfolio.json`: open the `content` folder of the repository, choose *Add file*, *Upload files*, and drop it there.
   - If you got `portfolio-update.zip` (you added pictures): unzip it, open the repository's first page, choose
     *Add file*, *Upload files*, and drag the whole `content` folder in.
5. Vercel rebuilds the site by itself. The CV website picks the change up within a day; to have it at once, start
   *Publish* under *Actions* in its repository.

If the file has a mistake, the build stops, names the problem, and the site that is already online stays as it is.

### For now: every visitor goes to arghyadeb.cv

The `redirects` part of `vercel.json` sends every address of www.arghya.online to the CV website. It is a temporary redirect, so
browsers do not remember it. To open the portfolio again, delete that part (and the comma before it), push, and set
`"portfolioOpen"` to `true` in `pages.json` of the MyCV repository. On your computer the portfolio works as always.

### What happens with more or less content

| You have | The site does |
|---|---|
| No entries in a section | No section, page or menu link for it |
| One or two featured projects | They sit side by side; three or four fly past as you scroll |
| Fewer than three achievements | Flat cards instead of the turning drum |
| More than ten achievements | Up to ten featured ones on the drum, all of them in the list |
| No address of a CV website in the site settings | The résumé opens in a pop-up on the portfolio, with a page of its own |
| No picture | A line drawing made for that entry |
| A project with a drawing chosen | The front page shows the drawing, the project's own page shows the photos |
| A project with a small game chosen | The game is on the front page and on the project's own page |
| Seven or more projects of two or more kinds | A filter appears on the Work page |

## Things worth doing

**[docs/what-to-add.md](docs/what-to-add.md) is the full checklist** of what is still missing and what to check. In short:

- **Portrait:** `content/images/portrait.webp` was cut out of the old profile picture. Upload your original photo
  through the form for a sharper drawing; a PNG or WebP with the background removed looks best.
- **Video résumé:** (the CV website has its own videos and covers, in `pages.json` and `thumbnails/` over there) link and cover picture are under *About me* in the form. The cover is `content/images/thumbnail.webp`, made from
  `thumbnail.jpg`, which stays on your computer.
- **Browser tab:** the icon is the picture under *Site settings*, *Picture for the browser tab* (now `tab-icon.webp`, your head and shoulders cut out of the portrait). Empty means the face from the portrait.
- **Project photos:** a project without one shows its drawing. The form lists what is missing under *About me*.
- **New certificates:** choose a photo or scan under *Certificate picture* in the form. The form takes pictures, not PDFs.
- **Contact form:** messages go through FormSubmit (free, no account) to your inbox. The first message ever sent brings
  an email from FormSubmit with an activation link; press it once and the form works from then on. If your email
  address changes, change it under *Site settings* too and activate it again. With an empty address the button opens
  the visitor's email app instead.
- **Search engines:** after publishing, add the site to Google Search Console and Bing Webmaster Tools and submit
  `https://www.arghya.online/sitemap.xml`.

## Pictures

The form shrinks each picture to at most 1600 pixels and saves it as WebP. When the site is built, every picture is
served as AVIF, with WebP for older browsers, in several sizes so phones download the small one.

`content/certificates/` is for your original certificate files. Git ignores it; the site only uses the copies in
`content/images/`.

## Where things are

```
content/            your words (portfolio.json) and pictures (images/)
docs/               the checklist of what to add
public/             files served as they are: résumé PDF, icon, robots.txt
src/pages/          one file per address
src/sections/       the parts of the home page
src/components/     pieces used on several pages
src/effects/        one file per effect (see DESIGN.md)
src/games/          the small games; list.ts has their names, rules and score marks
src/lib/            reading and checking data, drawings, charts, the mouse pointer
src/schema/         the rules for portfolio.json, shared with the form
src/styles/         colours, type and shared styles
tools/              the data form; its source is in tools/form/
tests/              checks
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | The site on your computer, updating as you edit |
| `npm run build` | The finished site in `dist/` |
| `npm run check` | Type check |
| `npm test` | Checks the data rules |
| `npm run test:variants` | Builds with empty, huge and broken content |
| `npm run form` | Rebuilds the data form after changing the rules or `tools/form/` |

Codeforces numbers are fetched when the site is built and refreshed in the visitor's browser once a day.
VJudge numbers are fetched when the site is built. If a site cannot be reached, the saved copy next to the code is used
(`src/lib/codeforces-snapshot.json`, `src/lib/vjudge-snapshot.json`). Beecrowd blocks this, so its number is typed into the form.
