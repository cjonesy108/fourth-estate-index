import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { api } from "@/lib/api";
import { JournalistSummary } from "@/lib/types";
import JournalistTable from "@/app/JournalistTable";
import {
  directoryOutletProfile,
  getDirectoryOutlet,
  listDirectoryOutlets,
  mergeJournalistList,
} from "@/lib/directory";
import { OwnershipChip } from "@/app/ownership/chip";
import { OwnershipSection } from "@/app/ownership/section";
import { EditorialLeadershipSection } from "./editorial-section";
import { gradeColor, letterGrade } from "@/lib/score";

export function generateStaticParams() {
  return listDirectoryOutlets().map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const seeded = getDirectoryOutlet(params.slug);
  try {
    const outlet = await api.outlets.get(params.slug);
    return {
      title: `${outlet.name} — Fourth Estate Index`,
      description: `Journalistic integrity scores for ${outlet.journalist_count} ${outlet.name} reporters, grounded in the SPJ Code of Ethics.`,
    };
  } catch {
    if (seeded) {
      return {
        title: `${seeded.name} — Fourth Estate Index`,
        description: `Journalist directory and ownership for ${seeded.name}.`,
      };
    }
    return { title: "Outlet — Fourth Estate Index" };
  }
}

function ScoreBadge({
  label,
  score,
  large,
}: {
  label: string;
  score: number | null;
  large?: boolean;
}) {
  if (score === null) return null;
  const pct = Math.round(score * 100);
  const color = gradeColor(letterGrade(score));

  return (
    <div className="text-center">
      <div
        className={`tabular-nums ${large ? "text-4xl" : "text-2xl"}`}
        style={{ fontFamily: "var(--font-serif)", fontWeight: 700, color }}
      >
        {pct}
      </div>
      <div className="text-xs uppercase tracking-wide mt-1" style={{ color: "var(--text-muted)" }}>
        {label}
      </div>
    </div>
  );
}

export default async function OutletPage({
  params,
}: {
  params: { slug: string };
}) {
  let apiRows: JournalistSummary[] | null = null;
  try {
    apiRows = await api.journalists.list();
  } catch {
    apiRows = null;
  }
  const journalists = mergeJournalistList(apiRows);
  const outlet = directoryOutletProfile(params.slug, journalists);
  const seeded = getDirectoryOutlet(params.slug);
  if (!outlet || !seeded) notFound();

  return (
    <main className="max-w-4xl mx-auto px-6 py-16">
      <nav className="mb-8 text-sm" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:underline">
          Fourth Estate Index
        </Link>
        <span className="mx-2">›</span>
        <span style={{ color: "var(--text-heading)" }}>{outlet.name}</span>
      </nav>

      <header className="mb-10">
        <h1
          className="mb-1"
          style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: "2.4rem", color: "var(--navy-800)" }}
        >
          {outlet.name}
        </h1>
        <p className="text-sm mb-3" style={{ color: "var(--text-muted)" }}>
          {outlet.journalist_count} journalist{outlet.journalist_count !== 1 ? "s" : ""} in directory
        </p>
        <div className="mb-3">
          <OwnershipChip directoryOutletSlug={params.slug} />
        </div>
        <p className="text-sm leading-relaxed max-w-2xl" style={{ color: "var(--text-muted)" }}>
          {seeded.text_policy}
        </p>
      </header>

      <OwnershipSection directoryOutletSlug={params.slug} />

      <EditorialLeadershipSection directoryOutletSlug={params.slug} />

      {outlet.avg_composite !== null && (
        <section className="mb-12">
          <div className="p-6" style={{ background: "var(--surface-card)", border: "1px solid var(--border-default)" }}>
            <h2 className="text-xs font-medium uppercase tracking-wide mb-6" style={{ color: "var(--text-muted)" }}>
              Outlet averages
            </h2>
            <div className="flex gap-8 flex-wrap">
              <ScoreBadge label="Composite" score={outlet.avg_composite} large />
              <div className="w-px self-stretch hidden sm:block" style={{ background: "var(--border-hairline)" }} />
              <ScoreBadge label="Seek Truth" score={outlet.avg_pillar_1} />
              <ScoreBadge label="Minimize Harm" score={outlet.avg_pillar_2} />
              <ScoreBadge label="Act Independently" score={outlet.avg_pillar_3} />
              <ScoreBadge label="Be Accountable" score={outlet.avg_pillar_4} />
            </div>
          </div>
        </section>
      )}

      <section className="mb-12">
        <h2
          className="mb-6"
          style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1.4rem", color: "var(--navy-800)" }}
        >
          Journalists
        </h2>
        {outlet.journalists.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {seeded.queued
              ? "Queued as a next full-text outlet. No journalists seeded yet. Ownership is published above from the existing graph."
              : "No journalists in the directory for this outlet yet."}
          </p>
        ) : (
          <JournalistTable journalists={outlet.journalists} hideOutletFilter />
        )}
      </section>

      <footer className="pt-8 text-sm" style={{ borderTop: "1px solid var(--border-hairline)", color: "var(--text-faint)" }}>
        <p>
          Scoring methodology grounded in the{" "}
          <a
            href="https://www.spj.org/ethicscode.asp"
            className="underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            SPJ Code of Ethics
          </a>
          .{" "}
          <Link href="/methodology" className="underline">
            Full methodology →
          </Link>
        </p>
      </footer>
    </main>
  );
}
