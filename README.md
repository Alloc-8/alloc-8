# Alloc-8 website

The public site at [alloc-8.co.uk](https://alloc-8.co.uk): one static page.

All the content lives in `index.html` as plain HTML, so search engines and
people without JavaScript get everything. Vite bundles the stylesheet, a small
script and the images. There is no framework.

## Run it

```sh
npm install
npm run dev       # http://localhost:5173
npm run build     # writes dist/
npm run preview   # serves dist/ to check the real build
```

Cloudflare Pages builds with `npm run build` and serves `dist/`.

## Where things are

| Path | What it is |
| --- | --- |
| `index.html` | Every word on the page, the meta tags and the structured data |
| `src/styles/main.css` | All styles. Colours, type sizes and spacing are the variables at the top |
| `src/main.ts` | Header, phone menu, the scrolling screenshot tour, the demo form |
| `src/fonts/` | Radio Canada Big and Radio Canada, self-hosted (SIL Open Font License) |
| `src/img/` | Optimised images, generated. Do not edit by hand |
| `screens-src/` | Source screenshots at 2x, and `screens.json` which lists the sizes to make |
| `brand/` | Source logos |
| `scripts/build-images.mjs` | Regenerates `src/img/` and the icons in `public/` |
| `scripts/og/` | The page that the social sharing image is a picture of. `npm run og` re-renders it with Chrome |
| `src/video/` | The hero film in three sizes; the page picks one to suit the screen. They are made in a separate project kept outside this repo (`alloc-8-film`, next to this folder), which has its own README |
| `functions/api/join.ts` | Cloudflare Pages Function that emails the demo form through Resend |
| `public/` | Files served as they are: icons, `robots.txt`, `sitemap.xml`, `_headers`, the sharing image |

## Changing things

**Words.** Edit `index.html`. If you change a question or answer in the
Questions section, change the matching entry in the `FAQPage` block in the
`<head>` too: search engines expect the two to say the same thing.

**A screenshot.** Replace the PNG in `screens-src/` (same file name, taken at
2x) and run `npm run images`. If its shape changed, update the `width` and
`height` on its `<img>` in `index.html`; the script prints each picture's size.
The screenshots show made-up people and organisations. Keep it that way.

**Colours and type.** The variables at the top of `src/styles/main.css`. The
contrast ratios for the current palette are in the comment there; re-check
them if you change a colour.

## The demo form

`functions/api/join.ts` needs the `RESEND_API_KEY` environment variable set in
Cloudflare Pages. It sends to `info@cyber-panda.co.uk`. To try it locally:

```sh
npm run build
npx wrangler pages dev dist --binding RESEND_API_KEY=<key>
```

## Before going live with a change

- `npm run build` finishes without warnings.
- The page still reads properly with JavaScript turned off.
- Update `<lastmod>` in `public/sitemap.xml`.
