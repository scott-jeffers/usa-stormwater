import { redirect } from "next/navigation";

// The design archive was merged on 2026-12-02: its drawings and agency libraries moved to the
// design library (/details/) and its worked examples to /examples/. Netlify also redirects /archive/.
export default function ArchivePage() {
  redirect("/details/");
}
