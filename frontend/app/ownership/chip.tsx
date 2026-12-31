import Link from "next/link";
import { ownershipChipForDirectory } from "@/lib/ownership";

export function OwnershipChip({
  directoryOutletSlug,
}: {
  directoryOutletSlug: string;
}) {
  const chip = ownershipChipForDirectory(directoryOutletSlug);
  if (!chip) return null;

  return (
    <p className="text-sm leading-relaxed" style={{ color: "var(--text-body)" }}>
      <span className="text-xs uppercase tracking-wide mr-2" style={{ color: "var(--text-muted)" }}>
        Ownership
      </span>
      <Link href={chip.href} className="hover:underline">
        {chip.line}
      </Link>
      {chip.pending && (
        <>
          <span className="mx-2" style={{ color: "var(--text-faint)" }}>
            ·
          </span>
          <Link href={chip.href} className="text-xs hover:underline" style={{ color: "var(--text-muted)" }}>
            {chip.pending.headline}
          </Link>
        </>
      )}
    </p>
  );
}
