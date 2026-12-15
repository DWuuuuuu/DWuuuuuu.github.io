# Jeremy D. Wu

[Portfolio](https://dwuuuuuu.github.io/) · [Research PDF](https://dwuuuuuu.github.io/portfolio.pdf) · [Publications](https://dwuuuuuu.github.io/publications.html) · [BibTeX](https://dwuuuuuu.github.io/publications.bib)

I work on mathematical models in clinical AI, econometrics, causal inference and probability. The site pairs each research question with its assumptions, a comparison or example, and links to the paper and code.

## Run locally

GitHub Pages serves the root of this repository. There is no build step. From this directory run `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8000/).

## Editing guide

- **Selected work** lives in `index.html`. Give each project a permanent anchor and a `data-area` for the filters. Label simulated data and distinguish measured results from illustrative examples. Keep the sources close to each claim.
- **Papers** live in `publications.html`. Use each record’s ID as its key in `publications.bib`. Update both files, the topic counts, author order and publication status together. The search in `publications.js` also reads the method names in `data-keywords`.
- **Figures and demos** use local assets. The two Brownian views in `project-demos.js` use the same Gaussian increments and vertical scale. The bridge subtracts tW(1) from W(t). Check animation controls with reduced motion on and off.
- **Portfolio PDF** comes from `print/portfolio.html`. Print it in Chromium on US Letter paper at 100% with backgrounds enabled, no margins and no headers or footers. Save it as `portfolio.pdf`. Confirm both pages fit and all links use public URLs.
- **Before publishing**, check the project filters, figure dialogs, publication search, PDF links, narrow screens and dark mode. The résumé has its own print styles in `styles.css`.

The design adapts [Maria](https://github.com/xocothemes/maria). Its MIT notice and the licenses for the locally hosted Hanken Grotesk and Instrument Serif fonts are in `assets/`. The Epigram image comes from the product’s public solutions walkthrough.
