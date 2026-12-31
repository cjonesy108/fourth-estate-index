import Link from "next/link";
import { Metadata } from "next";
import { api } from "@/lib/api";
import { listDirectoryJournalists, listDirectoryOutlets, mergeJournalistList } from "@/lib/directory";
import { listOutlets } from "@/lib/ownership";

export const metadata: Metadata = {
  title: "Overview — Fourth Estate Index",
  description:
    "Company opportunity, current state, and the help sought for the Fourth Estate Index.",
};

export default async function OverviewPage() {
  let apiRows = null;
  try {
    apiRows = await api.journalists.list();
  } catch {
    apiRows = null;
  }
  const journalists = mergeJournalistList(apiRows);
  const listed = listDirectoryJournalists().length;
  const apiScored = journalists.filter((j) => j.composite_score !== null).length;
  const directoryScored = listDirectoryJournalists().filter((j) => j.directory_status === "scored").length;
  const scored = apiRows ? apiScored : directoryScored;
  const directoryOutlets = listDirectoryOutlets().length;
  const ownershipOutlets = listOutlets().length;

  return (
    <main className="max-w-3xl mx-auto px-6 py-16">
      <p
        className="uppercase mb-3"
        style={{
          fontFamily: "var(--font-sans)",
          fontSize: 13,
          letterSpacing: "var(--tracking-eyebrow)",
          color: "var(--red-700)",
          fontWeight: 700,
        }}
      >
        One-page overview
      </p>
      <h1
        className="mb-4"
        style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2.6rem", color: "var(--navy-800)" }}
      >
        Fourth Estate Index
      </h1>
      <p className="leading-relaxed mb-10" style={{ fontFamily: "var(--font-serif)", fontSize: "1.15rem" }}>
        An open, source-linked score for journalists against the SPJ Code of Ethics, plus
        ownership and funding maps. Early, with a clear direction. Built by one person.
      </p>

      <section className="mb-10">
        <h2 className="text-2xl mb-3" style={{ fontFamily: "var(--font-serif)", fontWeight: 600, color: "var(--navy-800)" }}>
          The opportunity
        </h2>
        <p className="leading-relaxed mb-3">
          Newsrooms already claim a professional standard. Almost no public product measures
          named journalists against that standard with source links, or shows who controls
          and funds the outlet, in a form a reader can check. Opaque raters fill part of
          that gap. An open index can sit beside them.
        </p>
        <p className="leading-relaxed">
          The company case is a data moat in scored corpora and ownership graphs, distribution
          through a browser extension, and a product that newsrooms, readers, and platforms
          can inspect. Scoring, ownership, the extension, and appeals are the full product.
        </p>
      </section>

      <section className="mb-10">
        <h2 className="text-2xl mb-3" style={{ fontFamily: "var(--font-serif)", fontWeight: 600, color: "var(--navy-800)" }}>
          Current state
        </h2>
        <ul className="list-disc pl-5 space-y-2 leading-relaxed">
          <li>
            {listed} journalists listed across {directoryOutlets} directory outlets.
            {scored} currently have a published composite score. Pending is not a zero.
          </li>
          <li>
            Ownership graph covers {ownershipOutlets} outlets, with voting control kept
            separate from 13F economic stakes. Outlet pages now show that file, including{" "}
            <Link href="/outlet/new-york-times" className="underline" style={{ color: "var(--text-link)" }}>
              The New York Times
            </Link>
            , which is not yet in the scored journalist cohort.
          </li>
          <li>
            Browser extension works unpacked. Chrome Web Store listing is not live.
            Appeals are described in the methodology and are not yet a public form.
          </li>
          <li>This is a solo project. Coverage is a small scored cohort, not a census.</li>
        </ul>
      </section>

      <section className="mb-10">
        <h2 className="text-2xl mb-3" style={{ fontFamily: "var(--font-serif)", fontWeight: 600, color: "var(--navy-800)" }}>
          Help sought
        </h2>
        <p className="leading-relaxed mb-3">
          The builder is looking for help scaling this into a company. Useful help is
          distribution, introductions, product feedback, and co-building — especially from
          people who can put the index in front of a large audience without changing the
          open methodology.
        </p>
        <p className="leading-relaxed">
          <Link href="/" className="underline" style={{ color: "var(--text-link)" }}>
            Index
          </Link>
          {" · "}
          <Link href="/ownership" className="underline" style={{ color: "var(--text-link)" }}>
            Ownership
          </Link>
          {" · "}
          <Link href="/methodology" className="underline" style={{ color: "var(--text-link)" }}>
            Methodology
          </Link>
          {" · "}
          <Link href="/vision" className="underline" style={{ color: "var(--text-link)" }}>
            Where this is going
          </Link>
        </p>
      </section>
    </main>
  );
}
