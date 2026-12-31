import Link from "next/link";
import { api } from "@/lib/api";
import { JournalistSummary } from "@/lib/types";
import { directoryMeta, mergeJournalistList } from "@/lib/directory";
import { letterGrade, scoreToPct } from "@/lib/score";
import JournalistTable from "./JournalistTable";
import GradeSeal from "./components/GradeSeal";
import Rule from "./components/Rule";

const PILLARS = [
  { n: "01", name: "Seek Truth & Report It", blurb: "Accuracy, verification, and sourcing. Does the reporting hold up to the record?" },
  { n: "02", name: "Minimize Harm", blurb: "Compassion in coverage. Are subjects and the vulnerable treated with care?" },
  { n: "03", name: "Act Independently", blurb: "Freedom from conflict — no favors, no undisclosed ties, no paid influence." },
  { n: "04", name: "Be Accountable", blurb: "Corrections, transparency of method, and answering for mistakes in public." },
];

const OWNERSHIP_EXAMPLES = [
  { href: "/outlet/new-york-times", label: "The New York Times" },
  { href: "/outlet/npr", label: "NPR" },
  { href: "/outlet/the-guardian", label: "The Guardian" },
  { href: "/outlet/new-york-post", label: "New York Post" },
];

export default async function Home() {
  let apiRows: JournalistSummary[] | null = null;
  try {
    apiRows = await api.journalists.list();
  } catch {
    apiRows = null;
  }

  const journalists = mergeJournalistList(apiRows);
  const meta = directoryMeta();
  const leaders = journalists.filter((j) => j.composite_score !== null).slice(0, 3);

  return (
    <main>
      <section style={{ background: "var(--paper-100)", borderBottom: "1px solid var(--border-hairline)" }}>
        <div className="max-w-5xl mx-auto px-6 py-16 text-center">
          <p
            className="uppercase mb-5"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              letterSpacing: "var(--tracking-eyebrow)",
              color: "var(--red-700)",
              fontWeight: 700,
            }}
          >
            The free press, held to its own code
          </p>
          <h1
            className="mx-auto max-w-3xl"
            style={{
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: "clamp(2.2rem, 5.5vw, 3.8rem)",
              lineHeight: 1.05,
              color: "var(--navy-800)",
            }}
          >
            Fourth Estate Index
          </h1>
          <p
            className="mx-auto max-w-2xl mt-6"
            style={{ fontFamily: "var(--font-serif)", fontSize: "1.2rem", lineHeight: 1.6 }}
          >
            An open, source-linked score for journalists against the profession’s own ethics
            code, plus transparent ownership and funding maps. Built so anyone can see how
            the information ecosystem actually works.
          </p>
          <div className="flex flex-wrap gap-3 justify-center mt-8">
            <a
              href="#index"
              className="px-5 py-2.5 text-sm font-medium"
              style={{ background: "var(--navy-800)", color: "var(--paper-100)" }}
            >
              View the index
            </a>
            <Link
              href="/methodology"
              className="px-5 py-2.5 text-sm font-medium"
              style={{ border: "1px solid var(--navy-800)", color: "var(--navy-800)" }}
            >
              How scoring works
            </Link>
            <Link
              href="/ownership"
              className="px-5 py-2.5 text-sm font-medium"
              style={{ border: "1px solid var(--navy-800)", color: "var(--navy-800)" }}
            >
              Ownership maps
            </Link>
          </div>
          <div className="max-w-sm mx-auto mt-12">
            <Rule />
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-14">
        <p
          className="uppercase mb-2"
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
        <h2
          className="mb-4"
          style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2rem", color: "var(--navy-800)" }}
        >
          Where this is going
        </h2>
        <p className="leading-relaxed max-w-3xl" style={{ fontFamily: "var(--font-serif)", fontSize: "1.1rem" }}>
          The full product is a journalist score against the SPJ Code, ownership and funding
          maps, a browser extension that shows the score on the page being read, and an
          appeals process for anyone scored. It can become a company because the scored
          corpus and ownership graph compound into a data moat, the extension is a
          distribution channel, and the work is an open alternative to opaque raters such as
          GDI. Coverage today is a small scored cohort, and the ownership layer is further
          along but still in progress. The builder is looking for help scaling this into a
          company.{" "}
          <Link href="/overview" className="underline" style={{ color: "var(--text-link)" }}>
            One-page overview →
          </Link>
        </p>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-14">
        <p
          className="uppercase mb-2"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 13,
            letterSpacing: "var(--tracking-eyebrow)",
            color: "var(--red-700)",
            fontWeight: 700,
          }}
        >
          Control and funding
        </p>
        <h2
          className="mb-4"
          style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2rem", color: "var(--navy-800)" }}
        >
          Ownership on the outlet page
        </h2>
        <p className="mb-5 max-w-3xl leading-relaxed" style={{ color: "var(--text-body)" }}>
          Voting control and economic stake are listed separately. Open an outlet to see
          the controller, dual-class status where it applies, major holders, and officer
          FEC rows where the seed has them.
        </p>
        <ul className="flex flex-wrap gap-3">
          {OWNERSHIP_EXAMPLES.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="inline-block px-4 py-2 text-sm"
                style={{
                  background: "var(--surface-card)",
                  border: "1px solid var(--border-default)",
                  color: "var(--navy-800)",
                }}
              >
                {item.label} →
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {leaders.length > 0 && (
        <section className="max-w-5xl mx-auto px-6 pb-14">
          <p
            className="uppercase mb-2"
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: 13,
              letterSpacing: "var(--tracking-eyebrow)",
              color: "var(--red-700)",
              fontWeight: 700,
            }}
          >
            Highest composite on record
          </p>
          <h2
            className="mb-8"
            style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2rem", color: "var(--navy-800)" }}
          >
            Current leaders
          </h2>
          <div className="grid gap-5 md:grid-cols-3">
            {leaders.map((j) => (
              <Link
                key={j.slug}
                href={`/journalist/${j.slug}`}
                className="block p-5"
                style={{
                  background: "var(--surface-card)",
                  border: "1px solid var(--border-default)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <p style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1.25rem", color: "var(--text-heading)" }}>
                      {j.full_name}
                    </p>
                    <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                      {j.primary_outlet}
                      {j.beat ? ` · ${j.beat}` : ""}
                    </p>
                  </div>
                  <GradeSeal score={j.composite_score} size={72} />
                </div>
                <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                  Composite {scoreToPct(j.composite_score)} · Grade {letterGrade(j.composite_score)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section style={{ background: "var(--navy-900)", color: "var(--paper-100)" }}>
        <div className="max-w-5xl mx-auto px-6 py-14">
          <p
            className="text-center uppercase mb-3"
            style={{ letterSpacing: "var(--tracking-eyebrow)", color: "var(--navy-300)", fontSize: 13, fontWeight: 700 }}
          >
            The rubric
          </p>
          <h2
            className="text-center mb-6"
            style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2.2rem" }}
          >
            Four pillars of the SPJ Code
          </h2>
          <div className="max-w-xs mx-auto mb-10">
            <Rule faint />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((p) => (
              <div key={p.n} style={{ borderTop: "2px solid var(--navy-400)", paddingTop: 16 }}>
                <p className="mb-2" style={{ fontFamily: "var(--font-serif)", fontWeight: 700, fontSize: "1.6rem", color: "var(--navy-300)" }}>
                  {p.n}
                </p>
                <p className="mb-2" style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1.05rem" }}>
                  {p.name}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--navy-200)" }}>
                  {p.blurb}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 py-14">
        <div
          className="p-6"
          style={{ background: "var(--surface-card)", border: "1px solid var(--border-default)" }}
        >
          <h2
            className="mb-2"
            style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "1.7rem", color: "var(--navy-800)" }}
          >
            Browser extension
          </h2>
          <p className="leading-relaxed mb-4" style={{ color: "var(--text-body)" }}>
            See the article and journalist scores on the page you are reading. Pending is
            not a zero. Chrome Web Store is not live yet — install takes a ZIP and Load unpacked.
          </p>
          <Link href="/extension" className="text-sm font-medium" style={{ color: "var(--text-link)" }}>
            Download the extension →
          </Link>
        </div>
      </section>

      <section id="index" className="max-w-5xl mx-auto px-6 pb-16">
        <div className="flex items-end justify-between mb-6 gap-4">
          <div>
            <p
              className="uppercase mb-2"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 13,
                letterSpacing: "var(--tracking-eyebrow)",
                color: "var(--red-700)",
                fontWeight: 700,
              }}
            >
              Full standings
            </p>
            <h2 style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2rem", color: "var(--navy-800)" }}>
              The Index
            </h2>
          </div>
          <Link href="/methodology" className="text-sm" style={{ color: "var(--text-link)" }}>
            How scoring works →
          </Link>
        </div>
        <div style={{ background: "var(--surface-card)", border: "1px solid var(--border-default)" }}>
          <div className="p-5">
            {journalists.length === 0 ? (
              <div className="p-8 text-center" style={{ color: "var(--text-muted)" }}>
                <p className="mb-2 font-medium">Data collection in progress.</p>
                <p className="text-sm">
                  Profiles will appear here as data is gathered and verified. No scores are
                  published until they are defensible.
                </p>
              </div>
            ) : (
              <JournalistTable journalists={journalists} />
            )}
          </div>
        </div>
        <footer className="pt-8 mt-8 text-sm" style={{ color: "var(--text-faint)", borderTop: "1px solid var(--border-hairline)" }}>
          <p className="mb-2">
            Scoring methodology grounded in the{" "}
            <a
              href="https://www.spj.org/ethicscode.asp"
              className="underline"
              target="_blank"
              rel="noopener noreferrer"
            >
              SPJ Code of Ethics
            </a>
            . Built and maintained by one person.{" "}
            <Link href="/methodology" className="underline">
              Full methodology →
            </Link>
            {" · "}
            <Link href="/overview" className="underline">
              Overview →
            </Link>
          </p>
          <p>
            Directory v{meta.version} · {meta.as_of}. Pending rows are listed journalists
            whose corpus is still being collected — not a score of zero.
          </p>
        </footer>
      </section>
    </main>
  );
}
