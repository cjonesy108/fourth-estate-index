import leadershipFile from "@/data/editorial-leadership.json";
import fecFile from "@/data/editorial-fec.json";
import { FECRecord, JournalistProfile } from "./types";
import { outletName } from "./directory";

export type EditorialRoleKind =
  | "publisher"
  | "senior_editor"
  | "opinion_editor"
  | "editorial_board";

export type EditorialGroup = "masthead" | "opinion" | "editorial_board";

export interface EditorialSource {
  url: string;
  label: string;
  accessed?: string;
}

export interface EditorialPerson {
  slug: string;
  full_name: string;
  aliases: string[];
  role: string;
  role_kind: EditorialRoleKind;
  group: EditorialGroup;
  verification: string;
  scoring_status: "collecting" | "insufficient" | "scored";
  author_url?: string | null;
  ownership_slug?: string | null;
  sources: EditorialSource[];
  notes?: string;
}

export interface EditorialAside {
  full_name: string;
  reason: string;
  sources: EditorialSource[];
}

export interface EditorialOutlet {
  outlet_slug: string;
  masthead_url: string;
  editorial_board_url: string;
  company_people_url: string;
  collection_note: string;
  people: EditorialPerson[];
  unconfirmed: EditorialAside[];
  not_current: EditorialAside[];
}

export interface EditorialFecRecord {
  person: string;
  contributor_name: string;
  employer: string | null;
  occupation: string | null;
  recipient: string;
  recipient_type: string;
  party: "D" | "R" | "other";
  amount: number;
  date: string;
  cycle: number | null;
  memo_code: string | null;
  fec_record_id: string;
  source_url: string;
  match_confidence: string;
  match_note: string;
}

interface LeadershipFile {
  version: string;
  as_of: string;
  note: string;
  fec_rule: string;
  outlets: Record<string, EditorialOutlet>;
}

interface FecFile {
  as_of: string;
  api: string;
  date_range: { start: string; end: string };
  rule: string;
  caveats: string[];
  roster_summary: {
    people_searched: number;
    people_with_employer_match: number;
    giver_counts: { D: number; R: number; mixed: number; other: number; none: number };
  };
  editor_occupation_summary: {
    rule: string;
    giver_counts: { D: number; R: number; mixed: number; other: number };
    people_count: number;
    amount_d?: number;
    amount_r?: number;
    row_count?: number;
    first_gift?: string;
    last_gift?: string;
  };
  records: EditorialFecRecord[];
  editor_occupation_people: {
    contributor_name: string;
    occupation: string | null;
    giver_party: string;
    row_count: number;
    amount: number;
  }[];
  editor_occupation_records?: {
    contributor_name: string;
    employer: string | null;
    occupation: string | null;
    recipient: string;
    party: string;
    amount: number;
    date: string;
    fec_record_id: string;
    source_url: string;
  }[];
}

const leadership = leadershipFile as LeadershipFile;
const fec = fecFile as FecFile;

const peopleBySlug = new Map<string, { outlet: EditorialOutlet; person: EditorialPerson }>();
for (const outlet of Object.values(leadership.outlets)) {
  for (const person of outlet.people) {
    peopleBySlug.set(person.slug, { outlet, person });
  }
}

export function editorialMeta() {
  return {
    version: leadership.version,
    as_of: leadership.as_of,
    note: leadership.note,
    fec_rule: leadership.fec_rule,
  };
}

export function editorialForOutlet(outletSlug: string): EditorialOutlet | null {
  return leadership.outlets[outletSlug] ?? null;
}

export function listEditorialPeople(): EditorialPerson[] {
  return Object.values(leadership.outlets).flatMap((o) => o.people);
}

export function getEditorialPerson(slug: string): EditorialPerson | undefined {
  return peopleBySlug.get(slug)?.person;
}

export function editorialOutletSlugForPerson(slug: string): string | undefined {
  return peopleBySlug.get(slug)?.outlet.outlet_slug;
}

export function fecMeta() {
  return {
    as_of: fec.as_of,
    api: fec.api,
    date_range: fec.date_range,
    rule: fec.rule,
    caveats: fec.caveats,
    roster_summary: fec.roster_summary,
    editor_occupation_summary: fec.editor_occupation_summary,
  };
}

export function fecRecordsForPerson(slug: string): EditorialFecRecord[] {
  return fec.records
    .filter((row) => row.person === slug)
    .sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount);
}

export function countedFecRecordsForPerson(slug: string): EditorialFecRecord[] {
  return fecRecordsForPerson(slug).filter((row) => row.memo_code !== "X");
}

export function editorOccupationPeople() {
  return fec.editor_occupation_people;
}

export function editorOccupationRecords() {
  return fec.editor_occupation_records ?? [];
}

export function giverPartyForPerson(slug: string): "D" | "R" | "mixed" | "other" | "none" {
  const rows = countedFecRecordsForPerson(slug);
  if (!rows.length) return "none";
  const parties = new Set(rows.map((r) => r.party).filter((p) => p === "D" || p === "R"));
  if (parties.size === 0) return "other";
  if (parties.size === 2) return "mixed";
  return parties.has("D") ? "D" : "R";
}

export function editorialProfile(slug: string): JournalistProfile | null {
  const found = peopleBySlug.get(slug);
  if (!found) return null;
  const { person, outlet } = found;
  const fec_records: FECRecord[] = countedFecRecordsForPerson(slug).map((row) => ({
    id: row.fec_record_id,
    contributor_name: row.contributor_name,
    recipient_name: row.recipient,
    recipient_type: row.recipient_type,
    amount: row.amount,
    contribution_date: row.date,
    fec_record_id: row.fec_record_id,
  }));
  return {
    id: `ed:${person.slug}`,
    full_name: person.full_name,
    slug: person.slug,
    primary_outlet: outletName(outlet.outlet_slug),
    beat: person.role,
    data_status: person.scoring_status === "scored" ? "scored" : "collecting",
    composite_score: null,
    pillar_1_score: null,
    pillar_2_score: null,
    pillar_3_score: null,
    pillar_4_score: null,
    scored_at: null,
    bio: person.notes ?? null,
    pillar_scores: null,
    fec_records,
    corrections: [],
    appeals: [],
    corpus_size: null,
    corpus_start: null,
    corpus_end: null,
    methodology_version: null,
  };
}

export const GROUP_LABEL: Record<EditorialGroup, string> = {
  masthead: "Masthead",
  opinion: "Opinion editors",
  editorial_board: "Editorial board",
};

export const PARTY_LABEL: Record<string, string> = {
  D: "Democrat",
  R: "Republican",
  mixed: "Both parties",
  other: "Other / uncoded",
  none: "No employer-matched gift",
};
