import Link from "next/link";
import {
  LAYER_LABEL,
  contributionsForOutlet,
  controlChain,
  controlSnapshot,
  economicHolders,
  formatAsOf,
  formatPct,
  getEntity,
  officersOf,
  ownershipSlugForDirectory,
  publicParent,
} from "@/lib/ownership";

export function OwnershipSection({
  directoryOutletSlug,
}: {
  directoryOutletSlug: string;
}) {
  const slug = ownershipSlugForDirectory(directoryOutletSlug);
  const entity = slug ? getEntity(slug) : undefined;
  if (!slug || !entity) {
    return (
      <section
        className="mb-12 p-5"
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
          Ownership
        </p>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          Ownership data for this outlet is still in progress.
        </p>
      </section>
    );
  }

  const snap = controlSnapshot(slug);
  const parent = publicParent(slug);
  const chain = controlChain(slug);
  const holders = parent ? economicHolders(parent.slug) : [];
  const giving = contributionsForOutlet(directoryOutletSlug);
  const dualClass = Boolean(
    parent?.control_summary?.toLowerCase().includes("dual-class") ||
      entity.control_summary.toLowerCase().includes("dual-class") ||
      entity.control_summary.toLowerCase().includes("class b")
  );
  const officers = [
    ...officersOf(slug),
    ...(parent ? officersOf(parent.slug) : []),
    ...chain.flatMap((step) => officersOf(step.entity.slug)),
  ].filter(
    (row, i, all) => all.findIndex((x) => x.person.slug === row.person.slug) === i
  );

  return (
    <section
      className="mb-12 p-5"
      style={{ background: "var(--surface-card)", border: "1px solid var(--border-default)" }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3 mb-3">
        <p
          className="uppercase"
          style={{
            fontFamily: "var(--font-sans)",
            fontSize: 12,
            letterSpacing: "var(--tracking-eyebrow)",
            color: "var(--red-700)",
            fontWeight: 700,
          }}
        >
          Ownership
        </p>
        <Link href={`/ownership/${slug}`} className="text-sm" style={{ color: "var(--text-link)" }}>
          Full ownership file →
        </Link>
      </div>
      <p className="leading-relaxed mb-4" style={{ fontFamily: "var(--font-serif)", fontSize: "1.05rem" }}>
        {entity.control_summary}
      </p>

      <dl className="grid gap-4 sm:grid-cols-2 text-sm mb-5">
        <div>
          <dt className="text-xs uppercase tracking-wide mb-1" style={{ color: "var(--text-muted)" }}>
            Voting control
          </dt>
          <dd>
            {snap.href ? (
              <Link href={snap.href} className="hover:underline" style={{ color: "var(--text-heading)" }}>
                {snap.label}
              </Link>
            ) : (
              snap.label
            )}
            <span style={{ color: "var(--text-muted)" }}> · {snap.detail}</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide mb-1" style={{ color: "var(--text-muted)" }}>
            Dual-class
          </dt>
          <dd>
            {dualClass
              ? parent
                ? `Yes. ${parent.control_summary}`
                : "Yes. Voting shares and economic shares are not the same."
              : parent
              ? `No dual-class controller recorded for ${parent.ticker ?? parent.name}.`
              : "No public dual-class issuer on this chain."}
          </dd>
        </div>
      </dl>

      {chain.length > 1 && (
        <div className="mb-5">
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
            Control path
          </p>
          <ol className="text-sm space-y-1">
            {chain.map((step, i) => (
              <li key={step.entity.slug}>
                <span style={{ color: "var(--text-faint)" }}>{i + 1}. </span>
                {step.entity.slug === slug ? (
                  step.entity.name
                ) : (
                  <Link href={`/ownership/${step.entity.slug}`} className="hover:underline">
                    {step.entity.name}
                  </Link>
                )}
                {step.via && (
                  <span style={{ color: "var(--text-muted)" }}>
                    {" "}
                    · {step.via.type.replace("_", " ")}
                    {step.via.pct_voting != null ? ` · ${formatPct(step.via.pct_voting)} voting` : ""}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mb-5">
        <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
          Major holders — economic stake, not voting control
        </p>
        {holders.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {parent
              ? "No 13F rows in the seed yet for this issuer."
              : "No public float. Institutional 13F stakes do not apply."}
          </p>
        ) : (
          <ul className="text-sm space-y-1">
            {holders.slice(0, 5).map(({ entity: holder, edge }) => (
              <li key={holder.slug}>
                <Link href={`/ownership/${holder.slug}`} className="hover:underline">
                  {holder.name}
                </Link>
                <span className="tabular-nums"> {formatPct(edge.pct_economic)}</span>
                <span style={{ color: "var(--text-muted)" }}>
                  {" "}
                  of {parent?.ticker ?? parent?.name}
                  {dualClass ? " Class A economic" : " economic"} · {formatAsOf(edge.as_of)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {officers.length > 0 && (
        <div className="mb-5">
          <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
            Officers
          </p>
          <ul className="text-sm space-y-1">
            {officers.map((o) => (
              <li key={o.person.slug}>
                <Link href={`/ownership/${o.person.slug}`} className="hover:underline">
                  {o.person.name}
                </Link>
                <span style={{ color: "var(--text-muted)" }}> · {o.role}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p className="text-xs uppercase tracking-wide mb-2" style={{ color: "var(--text-muted)" }}>
          Officer and controller FEC
        </p>
        {giving.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            No officer FEC rows are seeded for this outlet yet.
          </p>
        ) : (
          <ul className="space-y-3">
            {giving.map((g) => (
              <li key={`${g.entity}-${g.layer}-${g.cycle}`} className="text-sm">
                <Link href={`/ownership/${g.entity}`} className="hover:underline font-medium">
                  {getEntity(g.entity)?.name ?? g.entity}
                </Link>
                <span style={{ color: "var(--text-muted)" }}> · {LAYER_LABEL[g.layer]}</span>
                <p className="mt-1 leading-relaxed" style={{ color: "var(--text-body)" }}>
                  {g.summary}
                </p>
                <p className="text-xs mt-1" style={{ color: "var(--text-faint)" }}>
                  {g.amount_label} ·{" "}
                  <a href={g.source_url} className="hover:underline" target="_blank" rel="noreferrer">
                    {g.source_label}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
