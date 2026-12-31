import Link from "next/link";
import {
  GROUP_LABEL,
  PARTY_LABEL,
  editorialForOutlet,
  editorialMeta,
  fecMeta,
  giverPartyForPerson,
  countedFecRecordsForPerson,
  editorOccupationPeople,
  editorOccupationRecords,
} from "@/lib/editorial";

const GROUPS = ["masthead", "opinion", "editorial_board"] as const;

export function EditorialLeadershipSection({
  directoryOutletSlug,
}: {
  directoryOutletSlug: string;
}) {
  const outlet = editorialForOutlet(directoryOutletSlug);
  if (!outlet) return null;

  const meta = editorialMeta();
  const fec = fecMeta();
  const counts = fec.roster_summary.giver_counts;

  return (
    <section className="mb-12">
      <h2
        className="mb-3"
        style={{ fontFamily: "var(--font-serif)", fontWeight: 600, fontSize: "1.4rem", color: "var(--navy-800)" }}
      >
        Editorial leadership
      </h2>
      <p className="text-sm leading-relaxed mb-4 max-w-2xl" style={{ color: "var(--text-muted)" }}>
        Editors and editorial-board members are listed separately from reporters.
        Each role is tied to a public Times or Times Company page. Scores stay
        on the same SPJ rubric as reporter profiles. No score is published until
        the written corpus meets the usual thresholds. These profiles are collecting.
      </p>
      <p className="text-xs leading-relaxed mb-6 max-w-2xl" style={{ color: "var(--text-faint)" }}>
        {outlet.collection_note} Roster as of {meta.as_of}.{" "}
        <a href={outlet.company_people_url} className="underline" target="_blank" rel="noopener noreferrer">
          Times Company people page
        </a>
        {" · "}
        <a href={outlet.masthead_url} className="underline" target="_blank" rel="noopener noreferrer">
          Masthead
        </a>
        {" · "}
        <a href={outlet.editorial_board_url} className="underline" target="_blank" rel="noopener noreferrer">
          Editorial board page
        </a>
      </p>

      <div
        className="mb-8 p-5"
        style={{ background: "var(--surface-card)", border: "1px solid var(--border-default)" }}
      >
        <p
          className="uppercase mb-2"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            letterSpacing: "var(--tracking-eyebrow)",
            color: "var(--red-700)",
            fontWeight: 700,
          }}
        >
          FEC gifts by named leadership
        </p>
        <p className="text-sm leading-relaxed mb-3" style={{ color: "var(--text-muted)" }}>
          {fec.rule} Date range {fec.date_range.start} to {fec.date_range.end}.
          Looked up {fec.roster_summary.people_searched} named people.{" "}
          {fec.roster_summary.people_with_employer_match} had at least one
          employer-matched gift.
        </p>
        <div className="flex flex-wrap gap-6 mb-3">
          <Count label="Democrat only" value={counts.D} />
          <Count label="Republican only" value={counts.R} />
          <Count label="Both parties" value={counts.mixed} />
          <Count label="No employer match" value={counts.none} />
        </div>
        <ul className="text-xs leading-relaxed space-y-1" style={{ color: "var(--text-faint)" }}>
          {fec.caveats.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        {fec.editor_occupation_summary.people_count > 0 && (
          <div className="mt-4">
            <p className="text-xs leading-relaxed mb-3" style={{ color: "var(--text-muted)" }}>
              Separate occupation check, not limited to this roster: people who
              listed a Times employer and an occupation containing “editor.”
              One person counted once. {fec.editor_occupation_summary.giver_counts.D} gave
              only to Democrats, {fec.editor_occupation_summary.giver_counts.R} only to
              Republicans, {fec.editor_occupation_summary.giver_counts.mixed} to both.
              Itemized gifts ran from {fec.editor_occupation_summary.first_gift} to{" "}
              {fec.editor_occupation_summary.last_gift}. Occupation is self-reported
              and can include copy, graphics, or section editors who are not on
              the masthead.
            </p>
            <ul className="text-xs space-y-1" style={{ color: "var(--text-muted)" }}>
              {editorOccupationPeople().map((person) => {
                const first = editorOccupationRecords().find(
                  (row) => row.contributor_name === person.contributor_name
                );
                return (
                  <li key={person.contributor_name}>
                    {person.contributor_name} · {person.occupation || "editor"} ·{" "}
                    {person.giver_party === "D" ? "Democrat" : person.giver_party === "R" ? "Republican" : person.giver_party} ·{" "}
                    {person.row_count} row{person.row_count === 1 ? "" : "s"} · $
                    {person.amount.toLocaleString("en-US")}
                    {first && (
                      <>
                        {" · "}
                        <a href={first.source_url} className="underline" target="_blank" rel="noopener noreferrer">
                          FEC
                        </a>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {GROUPS.map((group) => {
        const people = outlet.people.filter((p) => p.group === group);
        if (!people.length) return null;
        return (
          <div key={group} className="mb-8">
            <h3
              className="mb-3 text-sm uppercase tracking-wide"
              style={{ color: "var(--text-muted)", fontWeight: 700 }}
            >
              {GROUP_LABEL[group]}
            </h3>
            <ul className="divide-y" style={{ borderTop: "1px solid var(--border-hairline)", borderBottom: "1px solid var(--border-hairline)" }}>
              {people.map((person) => {
                const party = giverPartyForPerson(person.slug);
                const gifts = countedFecRecordsForPerson(person.slug);
                return (
                  <li key={person.slug} className="py-3 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <Link href={`/journalist/${person.slug}`} className="font-medium hover:underline" style={{ color: "var(--navy-800)" }}>
                        {person.full_name}
                      </Link>
                      <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {person.role}
                        {person.verification !== "confirmed" ? " · role not reconfirmed in 2026" : ""}
                        {" · collecting"}
                      </p>
                    </div>
                    <p className="text-xs" style={{ color: "var(--text-faint)" }}>
                      {party === "none"
                        ? "No FEC gift with Times employer"
                        : `${gifts.length} FEC row${gifts.length === 1 ? "" : "s"} · ${PARTY_LABEL[party]}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      {outlet.unconfirmed.length > 0 && (
        <div className="mb-8">
          <h3 className="mb-2 text-sm uppercase tracking-wide" style={{ color: "var(--text-muted)", fontWeight: 700 }}>
            Not confirmed as current board members
          </h3>
          <ul className="space-y-3">
            {outlet.unconfirmed.map((row) => (
              <li key={row.full_name} className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                <span className="font-medium" style={{ color: "var(--navy-800)" }}>{row.full_name}.</span>{" "}
                {row.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {outlet.not_current.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm uppercase tracking-wide" style={{ color: "var(--text-muted)", fontWeight: 700 }}>
            Previously in these roles, not listed as current
          </h3>
          <ul className="space-y-3">
            {outlet.not_current.map((row) => (
              <li key={row.full_name} className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                <span className="font-medium" style={{ color: "var(--navy-800)" }}>{row.full_name}.</span>{" "}
                {row.reason}{" "}
                {row.sources[0] && (
                  <a href={row.sources[0].url} className="underline" target="_blank" rel="noopener noreferrer">
                    Source
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-2xl tabular-nums" style={{ fontFamily: "var(--font-serif)", fontWeight: 700, color: "var(--navy-800)" }}>
        {value}
      </div>
      <div className="text-xs uppercase tracking-wide mt-1" style={{ color: "var(--text-muted)" }}>
        {label}
      </div>
    </div>
  );
}
