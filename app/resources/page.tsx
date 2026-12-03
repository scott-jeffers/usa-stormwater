import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/site";
import { DATASET_VERSION } from "@/lib/dataset";
import { SearchMeta } from "@/components/SiteSearch";

export const metadata: Metadata = pageMeta(
  "/resources/",
  "Resources",
  "Open data downloads, the design library of standard details and drawings, worked examples and sample plans, federal guidance, and how the Stormwater Atlas is built and checked."
);

const ITEMS = [
  { href: "/data/", h: "Open data and API", p: `A free JSON API with no key (manuals.json, a full record per manual at /data/manuals/{slug}.json, program results and the details catalog), plus every value as CSV, a data dictionary, citation file and changelog. Dataset ${DATASET_VERSION}, CC BY 4.0.` },
  { href: "/programs/", h: "Program results", p: "What other agencies have tried for street sweeping, catch basin cleaning, trash control and more, what it cost and whether it worked, with the strength of the evidence. Compare costs and results side by side on the Compare page." },
  { href: "/compare/", h: "Compare manuals", p: "Put up to four stormwater design manuals side by side: design storms, water-quality methods, software, BMPs and key design values, each with its citation check." },
  { href: "/details/", h: "Design library", p: "Standard detail sheets from state DOTs, cities and manufacturers and the drawings printed in design manuals, in one search by type, source and state, each linked to the owner's PDF or CAD file and to the model manual clause it carries out." },
  { href: "/examples/", h: "Worked examples and sample plans", p: "Step-by-step design calculations, sample plan sheets and plan-review checklists from U.S. stormwater manuals, each linked to its page in the source PDF." },
  { href: "/manual/evidence/", h: "Evidence for the model manual", p: "How each number in the model manual was chosen: state-by-state values, hand checks, agreement and climate tests." },
  { href: "/federal/", h: "Federal guidance", p: "EPA, FHWA and other federal stormwater manuals and how they relate to state requirements." },
  { href: "/about/", h: "About and methods", p: "Where the data comes from, how quotes are checked against the PDFs, what the grades mean, and how to report an error." },
];

export default function ResourcesPage() {
  return (
    <main className="w-read mx-auto space-y-8">
      <SearchMeta type="Resource" />
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Resources</h1>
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
