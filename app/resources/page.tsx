import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { DATASET_VERSION } from "@/lib/dataset";
import { SearchMeta } from "@/components/SiteSearch";

export const metadata: Metadata = pageMeta(
  "/resources/",
  "Resources",
  "Open data downloads, side-by-side manual comparison, worked examples and sample plans, and how the Stormwater Atlas is built and checked."
);

const ITEMS = [
  { href: "/data/", h: "Open data and API", p: `A free JSON API with no key (manuals.json, a full record per manual at /data/manuals/{slug}.json, program results and the details catalog), plus every value as CSV, a data dictionary, citation file and changelog. Dataset ${DATASET_VERSION}, CC BY 4.0.` },
  { href: "/compare/", h: "Compare manuals", p: "Put up to four stormwater design manuals side by side: design storms, water-quality methods, software, BMPs and key design values, each with its citation check." },
  { href: "/training/", h: "Training and certification", p: "Which stormwater credential each state requires to inspect a construction site, write a SWPPP or supervise erosion control, quoted from the permit, plus free federal and regional training materials." },
  { href: "/changes/", h: "What's changing", p: "Permits the Atlas cites that are being reissued, starting with EPA's 2027 Construction General Permit: key dates, what the drafts would change, and which records will be rechecked when each is final." },
  { href: "/examples/", h: "Worked examples and sample plans", p: "Step-by-step design calculations, sample plan sheets and plan-review checklists from U.S. stormwater manuals, each linked to its page in the source PDF." },
  { href: "/about/", h: "About and methods", p: "Where the data comes from, how quotes are checked against the PDFs, what the grades mean, and how to report an error." },
];

export default function ResourcesPage() {
  return (
    <main className="w-read space-y-8">
      <SearchMeta type="Resource" />
      <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">Resources</h1>
      <ul className="divide-y divide-edge border-y border-edge">
        {ITEMS.map((i) => (
          <li key={i.href} className="py-4">
            <Link href={i.href} className="text-lg font-semibold text-water-link hover:underline">{i.h}</Link>
            <p className="mt-1 text-fg-secondary">{i.p}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
