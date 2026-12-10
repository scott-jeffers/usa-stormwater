import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFlag, parseFlagIssue, renderComment, suggestedValues, type FlagIssue } from "../lib/flags/check";
import { reportErrorHref } from "../lib/reportError";

const pages = [
  { page: 1, text: "CITY STORMWATER DESIGN MANUAL 2019 EDITION. Effective January 1, 2019." },
  {
    page: 12,
    text:
      "Bioretention areas shall be designed to drain completely within 48 hours of the end of the storm. " +
      "The bottom of the facility shall be at least 2 feet above the seasonal high water table.",
  },
  {
    page: 13,
    text: "Ponding depth over the planting bed shall not exceed 12 inches. Detention shall be provided for the 2-, 10- and 100-year storms.",
  },
];

const doc = {
  design_parameters: { max_drawdown_hours: 72, shwt_separation_inches: 24, bioretention_ponding_depth_inches: 12 },
  design_criteria: { design_storm_return_periods_years: [2, 10, 25, 100], water_quality_volume_method: "First inch of rainfall" },
  evidence: [
    { field: "design_parameters.max_drawdown_hours", excerpt: "drain completely within 72 hours", page_or_section: "p. 12" },
    { field: "design_parameters.shwt_separation_inches", excerpt: "at least 2 feet above the seasonal high water table", page_or_section: "p. 12" },
    { field: "design_parameters.bioretention_ponding_depth_inches", excerpt: "Ponding depth over the planting bed shall not exceed 12 inches", page_or_section: "p. 13" },
    { field: "design_criteria.design_storm_return_periods_years", excerpt: "Detention shall be provided for the 2-, 10- and 100-year storms", page_or_section: "p. 13" },
  ],
};

const flag = (f: Partial<FlagIssue>): FlagIssue => ({
  record: "test-city", field: null, current: null, suggested: null, problem: "wrong",
  page: null, source: null, sourcePdf: null, sitePage: null, ...f,
});

test("parseFlagIssue reads the issue-form body", () => {
  const body = [
    "### Record (slug)", "", "austin-tx", "",
    "### Field", "", "design_parameters.max_drawdown_hours", "",
    "### Value shown on the site", "", "72 hours", "",
    "### Suggested correction", "", "48 hours", "",
    "### What is wrong?", "", "Manual says 48.", "",
    "### Page in the source manual", "", "_No response_", "",
  ].join("\n");
  const f = parseFlagIssue(body);
  assert.equal(f.record, "austin-tx");
  assert.equal(f.field, "design_parameters.max_drawdown_hours");
  assert.equal(f.suggested, "48 hours");
  assert.equal(f.page, null);
});

test("parseFlagIssue accepts a pasted page address as the record", () => {
  assert.equal(parseFlagIssue("### Record (slug)\n\nhttps://www.stormwateratlas.com/Austin-TX/\n").record, "austin-tx");
});

test("flag with the right number is likely correct", () => {
  const r = checkFlag({ flag: flag({ field: "design_parameters.max_drawdown_hours", suggested: "48 hours" }), doc, sources: [pages] });
  assert.equal(r.verdict, "likely-correct");
  assert.equal(r.added[0]!.hits[0]!.page, 12);
});

test("flag that contradicts a verified value is likely wrong", () => {
  const r = checkFlag({ flag: flag({ field: "design_parameters.bioretention_ponding_depth_inches", suggested: "18 inches" }), doc, sources: [pages] });
  assert.equal(r.verdict, "likely-incorrect");
});

test("unit spellings count: 24 inches is written as 2 feet", () => {
  const r = checkFlag({ flag: flag({ field: "design_parameters.shwt_separation_inches", suggested: "36 inches" }), doc, sources: [pages] });
  assert.equal(r.verdict, "likely-incorrect");
  assert.ok(r.citations[0]!.valueInQuote);
});

test("list flag dropping a storm the source doesn't name is likely correct", () => {
  const r = checkFlag({ flag: flag({ field: "design_criteria.design_storm_return_periods_years", suggested: "2, 10, 100" }), doc, sources: [pages] });
  assert.equal(r.verdict, "likely-correct");
  assert.deepEqual(r.removed.map((x) => x.number), ["25"]);
});

test("suggestion equal to the current value is likely wrong", () => {
  const r = checkFlag({ flag: flag({ field: "design_parameters.bioretention_ponding_depth_inches", suggested: "12 in" }), doc, sources: [pages] });
  assert.equal(r.verdict, "likely-incorrect");
});

test("unreadable source or unknown record can't be checked", () => {
  assert.equal(checkFlag({ flag: flag({ field: "design_parameters.max_drawdown_hours", suggested: "48" }), doc, sources: [] }).verdict, "could-not-check");
  assert.equal(checkFlag({ flag: flag({ field: "x" }), doc: null, sources: [pages] }).verdict, "could-not-check");
});

test("no suggestion or no field needs a person", () => {
  assert.equal(checkFlag({ flag: flag({ field: "design_parameters.max_drawdown_hours" }), doc, sources: [pages] }).verdict, "needs-review");
  assert.equal(checkFlag({ flag: flag({ field: "other", suggested: "48" }), doc, sources: [pages] }).verdict, "needs-review");
});

test("comment carries the dedupe marker and a PDF page link", () => {
  const r = checkFlag({ flag: flag({ field: "design_parameters.max_drawdown_hours", suggested: "48 hours" }), doc, sources: [pages] });
  const c = renderComment(r, { key: "abc123", pdfUrl: "https://example.gov/manual.pdf", date: "2026-12-14" });
  assert.match(c, /^<!-- flag-check:v1 key=abc123 -->/);
  assert.match(c, /manual\.pdf#page=12/);
  assert.match(c, /likely correct/);
});

test("report link prefills the current value and source page", () => {
  const u = new URL(reportErrorHref("austin-tx", "design_parameters.max_drawdown_hours", "Max drawdown", {
    current: "72 hours", page: "PDF p. 12", sourceUrl: "https://example.gov/m.pdf#page=12",
  }));
  assert.equal(u.searchParams.get("template"), "data-error.yml");
  assert.equal(u.searchParams.get("current"), "72 hours");
  assert.equal(u.searchParams.get("page"), "PDF p. 12");
  assert.equal(u.searchParams.get("source_pdf"), "https://example.gov/m.pdf#page=12");
  assert.equal(u.searchParams.get("site_page"), "https://www.stormwateratlas.com/austin-tx/");
});

test("suggestions are converted to the field's unit", () => {
  assert.deepEqual(suggestedValues("2 days", "design_parameters.max_drawdown_hours"), ["48"]);
  assert.deepEqual(suggestedValues("3 ft", "design_parameters.shwt_separation_inches"), ["36"]);
  assert.deepEqual(suggestedValues("2 1/2 feet", "design_parameters.shwt_separation_inches"), ["30"]);
  assert.deepEqual(suggestedValues("2, 10 and 100-year", "design_criteria.design_storm_return_periods_years"), ["2", "10", "100"]);
});

test("a number with the wrong unit nearby doesn't count", () => {
  // "2 feet" is on the same page as "drain", but 2 days = 48 hours must be written as hours or days.
  const r = checkFlag({ flag: flag({ field: "design_parameters.max_drawdown_hours", suggested: "2 hours" }), doc, sources: [pages] });
  assert.equal(r.added[0]!.hits.length, 0);
});

test("adding a storm the source names is likely correct", () => {
  const d = { ...doc, design_criteria: { ...doc.design_criteria, design_storm_return_periods_years: [2, 100] }, evidence: [] };
  const r = checkFlag({ flag: flag({ field: "design_criteria.design_storm_return_periods_years", suggested: "2, 10, 100" }), doc: d, sources: [pages] });
  assert.equal(r.verdict, "likely-correct");
});
