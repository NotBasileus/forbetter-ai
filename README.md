# For Better AI

A public feed of real-world results from AI that helps people and the planet. Each entry is rated for maturity, significance and strength of evidence, and links to its sources.

- Entries live in `data/entries/`, one JSON file each. `CLAUDE.md` describes the format and the rules.
- `python3 build.py` validates them and builds the static site into `_site/`.
- Every push to `main` builds and publishes the site to GitHub Pages (`.github/workflows/deploy.yml`).
- A nightly scheduled Claude run adds new entries (`prompts/collector.md`); a twice-monthly run re-checks recent entries and refreshes the search report (`prompts/digest.md`); a backfill run adds past results from June 12, 2017 onward, one year and category at a time (`prompts/backfill.md`, tracked in `data/backfill.json`).
- The front page loads every entry from `data/<year>.json` files built from the entries, and filters them in the browser by any field. Filters are kept in the address, so any view can be shared as a link.

## Preview locally

```
python3 build.py
python3 -m http.server -d _site 8000
```

Then open http://localhost:8000.

## Custom domain

Set `domain` in `data/site.json` (for example `forbetter.ai`). The build writes the `CNAME` file GitHub Pages needs. Then point the domain's DNS at GitHub Pages as described in GitHub's documentation, and turn on "Enforce HTTPS" in the repository's Pages settings.
