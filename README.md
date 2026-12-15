# daviddn.dev

My portfolio. Live at **[daviddn.dev](https://daviddn.dev)**.

I'm David Nguyen, a product designer in Los Angeles who builds what he designs. I study business at USC Marshall with a minor in Design for Digital Experiences, and I work at ShoSoft AI and my own studio, Wedge.

## The portfolio

[Work](https://daviddn.dev/) opens with ShoSoft and Reve, followed by products I started. Company and project pages are coming soon. [Ask](https://daviddn.dev/ask/) answers questions about my work. My [resume](https://daviddn.dev/cv/) is also available as a PDF.

Astro generates the HTML at every address. React handles navigation, the product previews and Ask. The site follows the system theme and reduced motion preference.

- `src/app/` contains the pages, previews and navigation.
- `src/data/work.js` lists projects and their media. The build removes unused media from the output.
- `scripts/check-site.mjs` checks the built links, media, anchors and sitemap.

## Privacy

The [privacy page](https://daviddn.dev/privacy/) explains visit counts, how Ask saves conversations, and how to request deletion.

## Run it

```bash
npm ci
npm run dev
```

Use Node 22. Run `npm run typecheck` and `npm run build` before shipping. Use `npm run preview` to review the static output. The production server handles analytics and Ask separately under `/a/`. A local static preview has no chat backend.

When the resume PDF changes, run `npm run resume` (Python with PyMuPDF) to redraw it for `/cv/`, and update `src/data/resume.js` to match.

Every push to `main` builds the site on GitHub and ships it to my server, where each deploy is a new release folder switched in by a symlink, with an automatic rollback if the home page check fails.

## Contact

[daviddn@usc.edu](mailto:daviddn@usc.edu) · [LinkedIn](https://linkedin.com/in/daviddn) · [Resume](https://daviddn.dev/cv/)
