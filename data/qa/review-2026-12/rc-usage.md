# API and MCP usage (step 4): not available in this pass

Checked 2026-12-15 on Scott's PC.

- `wrangler` is not installed globally and `npx --no-install wrangler whoami` finds no local copy; there is no wrangler config file in the user profile, so there is no wrangler login.
- The Claude app's built-in browser is not signed in to dash.cloudflare.com (it shows the sign-in page). Per the brief, I did not sign in.
- The Cloudflare connector in the Claude app is connected to Scott's account and lists a Worker named `stormwater-atlas` (created 2026-12-10, last deployed 2026-12-15 09:06 UTC), plus `outfall-api` and others. That connector (the deprecated "Workers Bindings" server) has no analytics or logs tools, so it cannot report request counts.

So there are no numbers yet for requests to `/mcp`, requests to `/data/*`, or total site traffic.

## How to get them

Any one of these is enough:

1. Sign in to dash.cloudflare.com in the Claude app's browser, then ask for the usage check again. Workers & Pages > stormwater-atlas > Metrics (and Logs, if Workers Logs / observability is on) gives requests by path and status; the zone's Analytics > Traffic gives totals.
2. Run `npx wrangler login` yourself once on this PC; then `wrangler tail stormwater-atlas` shows live requests, and the GraphQL Analytics API can give 30-day counts by path.
3. Add the newer Cloudflare API MCP server (https://mcp.cloudflare.com/mcp) as a connector; it covers the GraphQL Analytics API.

Note: if Workers observability/logging is off, Cloudflare keeps only aggregate counts (no per-request user agent), so per-client MCP usage would need logging turned on, or a small counter added in the Worker, before it can be measured going forward.
