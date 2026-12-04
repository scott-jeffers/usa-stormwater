/**
 * Netlify Function: the Stormwater Atlas MCP server at /mcp.
 * Stateless and read-only; it reads the site's own published /data files.
 * The /mcp address is set by the rewrite in netlify.toml.
 */
import { AtlasData, handleMcpHttp, httpFetcher } from "../../lib/mcp/server";

let data: AtlasData | null = null;
let dataOrigin = "";

async function mcp(req: Request): Promise<Response> {
  // Read from the same deploy that served the request, so previews read their own data.
  const origin = new URL(req.url).origin || process.env.URL || "https://www.stormwateratlas.com";
  if (!data || dataOrigin !== origin) {
    data = new AtlasData(httpFetcher(origin));
    dataOrigin = origin;
  }
  return handleMcpHttp(req, data);
}

export default mcp;
