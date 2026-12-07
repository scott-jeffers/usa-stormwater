import type { Metadata } from "next";
import { HumanReview } from "@/components/HumanReview";

// Private working page for the paper's human review sample. Not linked from the
// site, left out of the sitemap, and blocked from search engines. The page itself
// holds no answers; they load only with the reviewer's key.
export const metadata: Metadata = {
  title: "Human review",
  robots: { index: false, follow: false, nocache: true },
};

export default function ReviewPage() {
  return (
    <main className="mx-auto w-full max-w-5xl" data-pagefind-ignore="all">
      <HumanReview />
    </main>
  );
}
