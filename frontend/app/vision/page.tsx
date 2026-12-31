import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Where this is going — Fourth Estate Index",
  description: "The full product, why it can become a company, and the help sought.",
};

export default function VisionPage() {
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
        Direction
      </p>
      <h1
        className="mb-6"
        style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2.6rem", color: "var(--navy-800)" }}
      >
        Where this is going
      </h1>
      <p className="leading-relaxed mb-8" style={{ fontFamily: "var(--font-serif)", fontSize: "1.15rem" }}>
        The full product is a journalist score against the SPJ Code, ownership and funding
        maps, a browser extension that shows the score on the page being read, and an
        appeals process for anyone scored. It can become a company because the scored
        corpus and ownership graph compound into a data moat, the extension is a
        distribution channel, and the work is an open alternative to opaque raters such as
        GDI. Coverage today is a small scored cohort, and the ownership layer is further
        along but still in progress. The builder is looking for help scaling this into a
        company.
      </p>
      <p>
        <Link href="/overview" className="underline" style={{ color: "var(--text-link)" }}>
          One-page overview →
        </Link>
      </p>
    </main>
  );
}
