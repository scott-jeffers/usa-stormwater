/**
 * The Stormwater Atlas MCP server at /mcp. Stateless and read-only; it reads
 * this version's own published /data files through the ASSETS binding, so
 * preview versions read their own data. Each tool call logs one line with the
 * tool name and argument names (no values), visible in Workers Logs.
 */
import { AtlasData, handleMcpHttp, httpFetcher } from "../lib/mcp/server";
import type { Env } from "./types";

let data: AtlasData | null = null;
let dataOrigin = "";

export function mcp(request: Request, env: Env): Promise<Response> {
  const origin = new URL(request.url).origin;
  if (!data || dataOrigin !== origin) {
    const assets = ((input: RequestInfo | URL, init?: RequestInit) => env.ASSETS.fetch(input as Request | string | URL, init)) as typeof fetch;
    data = new AtlasData(httpFetcher(origin, assets));
    dataOrigin = origin;
  }
  // One log line per tool call (tool name and argument names only, no values or
  // client details), so Workers Logs can show which tools are used.
  return handleMcpHttp(request, data, (entry) => console.log(JSON.stringify({ mcp_tool: entry.tool, args: entry.args, ok: entry.ok })));
}
