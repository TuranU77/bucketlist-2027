# Bucketlist website maintenance

## Sources and update contract

Canonical sources:
- Bucketlist: `page_7da21e14c7ec8191b3f186f713cf6b41`, https://chatgpt.com/space/page_7da21e14c7ec8191b3f186f713cf6b41
- Dolomites detail: `page_5a9a716f8a408191a3ccbdaadbed714a`, https://chatgpt.com/space/page_5a9a716f8a408191a3ccbdaadbed714a

When asked to update the website from Dot, read both Pages in their current state using the Pages connector, then update `data/source-pages.json`. Keep `pages[0]` as the bucketlist and `pages[1]` as the tour detail. Each Page has `id`, `title`, `url`, `updatedAt`, `sequence`, and `blocks` with each block's `id` and `markdown`. Preserve complete text, all planning qualifications, alternatives, costs, and safety notes. Omit visualize/image blocks that cannot render publicly. Set `syncedAt` to the actual ISO timestamp. Never fabricate confirmed reservations or new verification.

The same JSON file also contains `experiences`: card descriptors with `match` (source heading prefix), `id`, `title`, `place`, `category`, `month` (0 if unknown), optional `months`, `date`, `status`, `art`, `word`, and `description`. Update these when source dates, summaries, statuses or categories change; card dates must agree with the snapshot. New level-one headings become cards automatically; add intentional descriptors and art. Available art: `kunst`, `documenta`, `berge`, `wissen`, `sport`, `film`. Prefer using these existing options. One JSON file is sufficient for ordinary content updates. If a single source section includes two experiences, preserve that distinction in the count.

Check `node scripts/validate.mjs`, `node --check app.js`, and `node scripts/build.mjs` before publishing. Commit to `main` only when publication is requested or already authorized. GitHub Actions deploys automatically. Use the GitHub connector to edit the same file when local files are unavailable; read the current file first and use its current SHA. Do not copy credentials, calendar internals, or private access tokens into public files.

## Design and behavior

Keep the German mobile-first layout, minimum 16px body text, accessible native dialog, keyboard navigation, and reduced-motion behavior. No analytics, paid services or additional frameworks required. Browser search/category/month filters stay local. Pages are sources, not a public editing interface. Do not claim automatic source synchronization unless an actual supported automation has been set up and verified.
