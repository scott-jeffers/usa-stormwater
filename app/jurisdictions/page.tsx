import type { Metadata } from "next";
import { pageMeta } from "@/lib/site";
import { jurisdictionRows } from "@/lib/jurisdictions";
import { JurisdictionsExplorer } from "@/components/JurisdictionsExplorer";
import { SearchMeta } from "@/components/SiteSearch";

export const metadata: Metadata = pageMeta(
  "/jurisdictions/",
  "Jurisdictions",
  "Every U.S. federal, state, regional, county and city stormwater design manual in the Atlas, filterable by state, level and manual type."
);

export default function JurisdictionsPage() {
  const rows = jurisdictionRows();
  return (
    <main className="space-y-9">
      <SearchMeta type="Resource" />
      <header className="space-y-3.5">
        <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem]">Jurisdictions</h1>
        <p className="page-lead">
          {rows.length} manual records from states, counties, cities and districts. Select a state on the map or filter the list; the address keeps your
          filters, so a filtered list can be bookmarked or shared.
        </p>
      </header>
      <JurisdictionsExplorer rows={rows} />
    </main>
  );
}
