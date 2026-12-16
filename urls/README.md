# Links that keep working

Anyone may have shared, cited or bookmarked any URL this site has ever served: a
jurisdiction page, a requirement page, a model manual clause (`/manual/#c-6-1`), a
data file (`/data/values.csv`), a filtered view (`/jurisdictions/?state=TX`). These
files make sure a change never silently breaks one.

| File | What it is |
| --- | --- |
| `published.txt` | Every URL ever published. Append-only: never delete a line. |
| `manual-anchors.json` | Every model manual section and clause anchor, with its title, so a renumbering that makes an old link land on a different provision is caught. |
| `manual-anchor-aliases.json` | Old manual anchor -> current anchor, for when a renumbering can't be avoided. |
| `../public/_redirects` | Where moved pages now live (Cloudflare reads it; first match wins). |

## Checks

- `npm test` (`tests/urls.test.ts`) fails if a manual anchor disappears or now points
  at a different provision, or if a new anchor is not recorded.
- `npm run urls:check` (after `npm run build`) resolves every line of `published.txt`
  against `./out` the way Cloudflare serves it: Worker routes, then `_redirects`, then
  static files. It fails on a 404 or on a `#anchor` missing from its page. The deploy
  workflow runs it before every production deploy, so a breaking change can't go live.
- CI runs `npm run urls:check -- --strict`, which also fails when a build serves a URL
  that is not recorded yet. Run `npm run urls:record` and commit `published.txt`.

## When a check fails

Keep the old URL working; don't delete it from the list.

- Page moved or renamed: add a 301 in `public/_redirects` to where the content is now.
- Page removed: redirect to the closest page that still covers it.
- Data file renamed: keep writing the old name too (as `hand-checks.csv` is kept next to
  `ai-reviews.csv`), or redirect it.
- Manual renumbered: give new provisions new numbers where you can. Otherwise map each
  old id to the new one in `manual-anchor-aliases.json`.
- MCP tool or argument renamed: keep the old name as an alias (as `hand_checked_only`
  is kept for `ai_reviewed_only`). `published.txt` covers only web URLs.
