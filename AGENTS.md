# Bucketlist website maintenance

## Sources and update contract

Canonical sources:
- Bucketlist: `page_7da21e14c7ec8191b3f186f713cf6b41`, https://chatgpt.com/space/page_7da21e14c7ec8191b3f186f713cf6b41
- Dolomites detail: `page_5a9a716f8a408191a3ccbdaadbed714a`, https://chatgpt.com/space/page_5a9a716f8a408191a3ccbdaadbed714a

When asked to update the website from Dot, read both Pages in their current state using the Pages connector, then update `data/source-pages.json`. Keep `pages[0]` as the bucketlist and `pages[1]` as the tour detail. Each Page has `id`, `title`, `url`, `updatedAt`, `sequence`, and `blocks` with each block's `id` and `markdown`. Preserve complete text, all planning qualifications, alternatives, costs, and safety notes. Omit visualize/image blocks that cannot render publicly. Set `syncedAt` to the actual ISO timestamp. Never fabricate confirmed reservations or new verification.

The same JSON file also contains `experiences`: experience descriptors with `match` (source heading prefix), `id`, `title`, `place`, `category`, `month` (0 if unknown), optional `months`, `date`, `status`, `art`, `word`, and `description`. Update these when source dates, summaries, statuses or categories change; card dates must agree with the snapshot. New source headings require experience descriptors and, when there are dates, corresponding calendar events. Category colors come from the experience category. Legacy art fields are unused by the calendar. One JSON file is sufficient for ordinary content updates. If a single source section includes two experiences, preserve that distinction in the count.

Check `node scripts/validate.mjs`, `node --check app.js`, and `node scripts/build.mjs` before publishing. Commit to `main` only when publication is requested or already authorized. GitHub Actions deploys automatically. Use the GitHub connector to edit the same file when local files are unavailable; read the current file first and use its current SHA. Do not copy credentials, calendar internals, or private access tokens into public files.

## Calendar data and design

The planner is exclusively for 2027. Do not add year navigation. Month navigation must stop at January and December 2027. The calendar is the core product. Preserve the twelve-month year grid, optional month view, Monday-first weekday alignment, and event details on click. Do not replace it with a landing page or experience cards.

`calendarEvents` in the same JSON file contains `id`, `experienceId`, `title`, `start` and `end` (inclusive ISO dates), optional `time`, `kind` (`primary` or `alternative`), and `status`. Update this along with the source snapshot. Keep alternatives separate; their visibility is a user-controlled toggle. Keep every date and planning qualifier faithful to the source Pages.

`flexibleEvents` contains `experienceId`, `title`, `window`, and `description`. Use this list for wishes with no specific day, rather than inventing calendar dates. Link each item to an existing experience. Do not mark whole search windows as booked days. Precise candidate dates may be shown with candidate status.

Calendar ranges use high-contrast diagonal stripes. Give each event an optional `color`: `violet`, `green`, `blue`, `orange`, `pink`, or `teal`. Reuse an experience's color for its alternatives. Choose different colors for overlapping ranges where possible. Add any number of ranges as separate `calendarEvents`; the calendar assigns non-overlapping lanes and shows every simultaneous range, with each stripe clickable. Never merge overlaps into one event or discard all but the first. Days with several events also offer a chooser when clicking the date number. Month-view event labels open the corresponding details directly. This supports Dot-authored ranges through the existing JSON update workflow; it does not create a live Dot synchronization.

## Shared behavior

Keep the German mobile-first layout, minimum 16px detail text, accessible native dialog, keyboard navigation, and reduced-motion behavior. No analytics, paid services or additional frameworks required. Calendar navigation and search stay local. Pages are sources, not a public editing interface. Do not claim automatic source synchronization unless an actual supported automation has been set up and verified.

Visual refinement: keep date numbers at fixed identical coordinates in marked and unmarked cells. Year grid rows have fixed height regardless of overlap count. Use thin solid color lanes; do not restore diagonal hatching or large color fields. Single-day circles must share the same 22px number slot and baseline as plain dates.

## Publication

Public calendar: https://turanu77.github.io/bucketlist-2027/
Repository: https://github.com/TuranU77/bucketlist-2027
Local Git remote uses the existing SSH identity. Pushes to main trigger the Pages workflow. The GitHub connector can currently read this public repo but its first write attempt returned 403 Resource not accessible by integration; do not claim connector write access without verifying it. Browser editing or an authorized Git checkout can publish changes.
