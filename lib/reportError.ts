import { SITE_URL } from "./site";

const REPO = "https://github.com/scott-jeffers/usa-stormwater";

/** Longest prefilled value; GitHub and browsers cap the URL length. */
const MAX_PREFILL = 300;

export interface ReportErrorContext {
  /** The value as the site shows it (plain text). */
  current?: string | null;
  /** Where the value comes from, e.g. "PDF p. 37" or "Chapter 2, page 83". */
  page?: string | null;
  /** Source PDF or page link (with #page=N when known). */
  sourceUrl?: string | null;
}

function clip(s: string): string {
  const t = s.replace(/\s+/g, " ").trim();
  return t.length > MAX_PREFILL ? `${t.slice(0, MAX_PREFILL - 1)}…` : t;
}

/**
 * Link to a prefilled "Report a data error" GitHub issue
 * (.github/ISSUE_TEMPLATE/data-error.yml). Flags cost nothing on Cloudflare:
 * the visitor files the issue on GitHub, and the weekly flag check
 * (.github/workflows/flag-check.yml) re-reads the source for each one.
 */
export function reportErrorHref(
  slug: string,
  field?: string,
  label?: string,
  ctx: ReportErrorContext = {}
): string {
  const params = new URLSearchParams({
    template: "data-error.yml",
    title: `Data error: ${slug}${label ? ` — ${label}` : ""}`,
    record: slug,
    site_page: `${SITE_URL}/${slug}/`,
  });
  if (field) params.set("field", field);
  if (ctx.current) params.set("current", clip(ctx.current));
  if (ctx.page) params.set("page", clip(ctx.page));
  if (ctx.sourceUrl) params.set("source_pdf", ctx.sourceUrl);
  return `${REPO}/issues/new?${params.toString()}`;
}
