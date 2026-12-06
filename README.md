# Bucketlist 2027 · Jahresplaner

Public calendar: https://turanu77.github.io/bucketlist-2027/
Repository: https://github.com/TuranU77/bucketlist-2027

Mobile-first year calendar based on two Dot Pages, with twelve month grids, an enlarged month view, marked multi-day ranges, optional alternatives and full details on click. Wishes without a precise day stay separate. No accounts, trackers, external fonts or runtime dependencies. Public content is a versioned snapshot, not a live connection to personal Pages.

## Preview and checks

```sh
node scripts/validate.mjs
node --check app.js
node scripts/build.mjs
python3 -m http.server 4173 --directory dist --bind 127.0.0.1
```

## GitHub Pages

Enable Settings → Pages → Source: **GitHub Actions**. The workflow publishes `main` and offers a manual run. All updates, including data-only commits, automatically deploy at the same URL. No private Page tokens or credentials belong in the repository.

## Update through Dot

Ask Dot: “Aktualisiere meine Bucketlist-Website aus den beiden verknüpften Pages. Übernimm die aktuellen vollständigen Textblöcke in data/source-pages.json im Repository und veröffentliche die Änderung.”

Dot needs write access to this GitHub repository. The website cannot independently access private Pages. See [AGENTS.md](AGENTS.md) for the precise update contract. Nothing polls or synchronizes in the background. No recurring automation is configured.
