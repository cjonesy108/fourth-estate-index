"""
Score journalists from stored full text.

Usage:
    PYTHONPATH=. python3 scripts/run_open_text_cohort.py
    PYTHONPATH=. python3 scripts/run_open_text_cohort.py --outlet npr
    PYTHONPATH=. python3 scripts/run_open_text_cohort.py --outlet propublica justin-elliott
    PYTHONPATH=. python3 scripts/run_open_text_cohort.py --all-stored
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

from backend.analysis.attribution_analysis import AttributionAnalyzer
from backend.analysis.headline_fidelity import HeadlineFidelityAnalyzer
from backend.analysis.hedging_language import HedgingLanguageAnalyzer
from backend.analysis.language_patterns import LanguagePatternsAnalyzer
from backend.analysis.sentiment_analysis import SentimentDifferentialAnalyzer
from backend.analysis.source_diversity import SourceDiversityAnalyzer
from backend.database.db import (
    get_article_id_map,
    get_articles_for_analysis,
    get_conn,
    save_analysis_result,
    save_citations,
    save_corrections,
    save_fec_records,
    save_journalist,
    save_pillar_scores,
    save_publication,
)
from backend.ingestion.fec_ingestion import FECIngester
from backend.ingestion.outlet_corrections import OutletCorrectionsIngester
from backend.ingestion.texastribune_ingestion import TexasTribuneIngester
from backend.scoring.corrections_scorer import score_corrections
from backend.scoring.fec_scorer import score_financial_conflicts
from backend.scoring.pillar_scorer import build_pillar_scores

ROOT = Path(__file__).resolve().parents[1]
METHODOLOGY = os.environ.get("METHODOLOGY_VERSION", "1.1-partial")

OUTLET_EMPLOYERS = {
    "propublica": ["propublica"],
    "the texas tribune": ["texas tribune", "texastribune"],
    "npr": ["npr", "national public radio"],
    "the guardian": ["guardian", "guardian news", "guardian media"],
    "new york post": ["new york post", "nypost", "ny post"],
    "washington examiner": ["washington examiner"],
}

PUBLICATIONS = {
    "ProPublica": {"name": "ProPublica", "domain": "propublica.org", "api_source": "propublica"},
    "The Texas Tribune": {
        "name": "The Texas Tribune",
        "domain": "texastribune.org",
        "api_source": "texastribune",
    },
    "NPR": {"name": "NPR", "domain": "npr.org", "api_source": "npr"},
    "The Guardian": {"name": "The Guardian", "domain": "theguardian.com", "api_source": "guardian"},
    "New York Post": {"name": "New York Post", "domain": "nypost.com", "api_source": "nypost"},
    "Washington Examiner": {
        "name": "Washington Examiner",
        "domain": "washingtonexaminer.com",
        "api_source": "washingtonexaminer",
    },
}

DIRECTORY_OUTLETS = {
    "propublica": "ProPublica",
    "texastribune": "The Texas Tribune",
    "npr": "NPR",
    "guardian": "The Guardian",
    "nypost": "New York Post",
    "washingtonexaminer": "Washington Examiner",
}


def load_directory_people() -> list[dict]:
    directory = json.loads((ROOT / "frontend/data/directory.json").read_text())
    extra = json.loads((ROOT / "frontend/data/directory-additions.json").read_text())
    people = list(directory.get("journalists", []))
    seen = {j["slug"] for j in people}
    for journalist in extra.get("journalists", []):
        if journalist["slug"] not in seen:
            people.append(journalist)
            seen.add(journalist["slug"])
    outlets = {o["slug"]: o for o in directory.get("outlets", [])}
    for outlet in extra.get("outlets", []):
        outlets[outlet["slug"]] = outlet
    for journalist in people:
        outlet = outlets.get(journalist.get("primary_outlet"), {})
        journalist["outlet_name"] = outlet.get("name") or journalist.get("primary_outlet")
    return people


async def _run_analyzer(conn, journalist_id, article_id_map, analyzer, corpus, key):
    print(f"  Running {key} ({len(corpus)} articles)...")
    analysis = analyzer.run(corpus)
    score = analysis.dimensions.get(key)
    analysis_id = await save_analysis_result(conn, journalist_id, analysis)
    if analysis.citations:
        await save_citations(conn, analysis_id, analysis.citations, article_id_map)
    print(f"  {key}: {score}")
    return score


async def _load_articles(conn, journalist_id: str) -> list[dict]:
    rows = await conn.fetch(
        """
        SELECT headline, subheadline, body, url, guardian_id, published_at
        FROM articles
        WHERE journalist_id = $1
        ORDER BY published_at DESC
        """,
        journalist_id,
    )
    return [dict(r) for r in rows]


async def run_journalist(conn, journalist: dict, publication_ids: dict[str, str]):
    name = journalist["full_name"]
    slug = journalist["slug"]
    outlet_name = journalist.get("outlet_name") or journalist.get("primary_outlet")
    print(f"\n{'─' * 60}")
    print(f"  {name} ({outlet_name})")
    print(f"{'─' * 60}")

    journalist_id = await save_journalist(
        conn, full_name=name, slug=slug, primary_outlet=outlet_name
    )
    publication_id = publication_ids.get(outlet_name)
    article_id_map = await get_article_id_map(conn, journalist_id)
    stored_articles = await _load_articles(conn, journalist_id)
    corpus_size = len(article_id_map)
    print(f"  Total corpus: {corpus_size} articles")

    if corpus_size < 10:
        print("  Corpus too small — listed only, no score")
        await conn.execute(
            "UPDATE journalists SET data_status = $1, updated_at = NOW() WHERE id = $2",
            "collecting",
            journalist_id,
        )
        return

    corpus = await get_articles_for_analysis(conn, journalist_id, limit=50)
    if not corpus:
        print("  No full-text articles — skipping analysis")
        await conn.execute(
            "UPDATE journalists SET data_status = $1, updated_at = NOW() WHERE id = $2",
            "collecting",
            journalist_id,
        )
        return

    dimension_results = {}
    dimension_results["headline_fidelity"] = await _run_analyzer(
        conn, journalist_id, article_id_map, HeadlineFidelityAnalyzer(), corpus, "headline_fidelity"
    )
    dimension_results["attribution_patterns"] = await _run_analyzer(
        conn, journalist_id, article_id_map, AttributionAnalyzer(), corpus[:25], "attribution_patterns"
    )
    dimension_results["hedging_language"] = await _run_analyzer(
        conn, journalist_id, article_id_map, HedgingLanguageAnalyzer(), corpus[:25], "hedging_language"
    )
    dimension_results["language_patterns"] = await _run_analyzer(
        conn, journalist_id, article_id_map, LanguagePatternsAnalyzer(), corpus[:30], "language_patterns"
    )
    dimension_results["sentiment_differential"] = await _run_analyzer(
        conn,
        journalist_id,
        article_id_map,
        SentimentDifferentialAnalyzer(),
        corpus[:30],
        "sentiment_differential",
    )
    dimension_results["source_diversity"] = await _run_analyzer(
        conn, journalist_id, article_id_map, SourceDiversityAnalyzer(), corpus[:15], "source_diversity"
    )

    fec_looked_up = False
    employer_terms = OUTLET_EMPLOYERS.get((outlet_name or "").lower())
    try:
        fec = FECIngester()
        fec_result = await fec.ingest(full_name=name, employer_terms=employer_terms)
        await fec.close()
        fec_looked_up = bool(fec_result.search_ok)
        if not fec_looked_up:
            print("  FEC lookup failed — financial conflicts stay unscored")
        elif fec_result.records_auto_ingested:
            n = await save_fec_records(conn, journalist_id, fec_result.records_auto_ingested)
            print(f"  FEC saved {n} of {len(fec_result.records_auto_ingested)} auto records")
        else:
            print("  FEC lookup complete — no auto-ingest hits")
    except Exception as e:
        print(f"  FEC lookup failed: {e}")

    stored_fec = await conn.fetch(
        "SELECT amount FROM fec_records WHERE journalist_id = $1", journalist_id
    )
    if stored_fec:
        fec_looked_up = True
    fec_scores = score_financial_conflicts([dict(r) for r in stored_fec], looked_up=fec_looked_up)
    dimension_results["financial_conflicts"] = fec_scores["financial_conflicts"]
    print(
        f"  financial_conflicts={fec_scores['financial_conflicts']} "
        f"count={fec_scores['contribution_count']} looked_up={fec_looked_up}"
    )

    author_id = None
    if outlet_name == "The Texas Tribune":
        try:
            async with TexasTribuneIngester() as tribune:
                author_id = await tribune.resolve_user_id(journalist.get("author_slug") or slug)
        except Exception as e:
            print(f"  Tribune author id lookup failed: {e}")

    corrections_ingester = OutletCorrectionsIngester()
    try:
        matched, searched = await corrections_ingester.ingest_for_journalist(
            outlet=outlet_name or "",
            articles=stored_articles,
            author_id=author_id,
            full_name=name,
        )
    finally:
        await corrections_ingester.close()

    if searched and matched and publication_id:
        saved = await save_corrections(
            conn, journalist_id, publication_id, matched, article_id_map
        )
        print(f"  Corrections saved {saved} of {len(matched)} matched")
    elif searched:
        print("  Corrections search complete — none matched")
    else:
        print("  Corrections search did not complete")

    stored_corrections = await conn.fetch(
        "SELECT correction_type, days_to_correction FROM corrections WHERE journalist_id = $1",
        journalist_id,
    )
    ingested = searched or len(stored_corrections) > 0
    correction_scores = score_corrections(
        [dict(r) for r in stored_corrections],
        corpus_size=corpus_size,
        ingested=ingested,
    )
    dimension_results["corrections_frequency"] = correction_scores["corrections_frequency"]
    dimension_results["corrections_severity"] = correction_scores["corrections_severity"]
    dimension_results["corrections_velocity"] = correction_scores.get("corrections_velocity")
    print(
        f"  Corrections ingested={ingested} count={correction_scores.get('corrections_count')} "
        f"freq={correction_scores['corrections_frequency']} "
        f"sev={correction_scores['corrections_severity']} "
        f"vel={correction_scores.get('corrections_velocity')}"
    )

    scores = build_pillar_scores(dimension_results)
    await save_pillar_scores(
        conn, journalist_id, scores, corpus_size=corpus_size, methodology_version=METHODOLOGY
    )
    if scores.get("composite_score") is not None:
        status = "scored"
    elif corpus_size >= 10:
        status = "insufficient"
    else:
        status = "collecting"
    await conn.execute(
        "UPDATE journalists SET data_status = $1, updated_at = NOW() WHERE id = $2",
        status,
        journalist_id,
    )
    print(
        f"  P1: {scores['pillar_1_score']}  P2: {scores['pillar_2_score']}  "
        f"P3: {scores['pillar_3_score']}  P4: {scores['pillar_4_score']}  "
        f"Composite: {scores['composite_score']}  rubric={scores.get('rubric_status')}"
    )


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("slug", nargs="?", default=None)
    parser.add_argument("--outlet", choices=sorted(DIRECTORY_OUTLETS), default=None)
    parser.add_argument("--all-stored", action="store_true")
    parser.add_argument(
        "--skip-complete",
        action="store_true",
        help="Skip journalists who already have a composite from today",
    )
    args = parser.parse_args()

    people = load_directory_people()
    if args.outlet:
        outlet_name = DIRECTORY_OUTLETS[args.outlet]
        people = [j for j in people if j.get("outlet_name") == outlet_name]
    elif not args.all_stored:
        people = [
            j
            for j in people
            if j.get("outlet_name") in {"ProPublica", "The Texas Tribune", "NPR"}
        ]
    if args.slug:
        people = [j for j in people if j["slug"] == args.slug]
    if not people:
        print("No journalists matched the requested filter")
        raise SystemExit(1)

    print("Fourth Estate Index — stored-corpus scoring")
    print(f"Journalists: {len(people)}")

    conn = await get_conn()
    try:
        publication_ids = {}
        for spec in PUBLICATIONS.values():
            publication_ids[spec["name"]] = await save_publication(conn, **spec)
        failures = 0
        for journalist in people:
            if args.skip_complete:
                row = await conn.fetchrow(
                    """
                    SELECT j.data_status, ps.composite_score, ps.scored_at
                    FROM journalists j
                    LEFT JOIN LATERAL (
                        SELECT composite_score, scored_at
                        FROM pillar_scores
                        WHERE journalist_id = j.id
                        ORDER BY scored_at DESC
                        LIMIT 1
                    ) ps ON true
                    WHERE j.slug = $1
                    """,
                    journalist["slug"],
                )
                if (
                    row
                    and row["composite_score"] is not None
                    and row["scored_at"]
                    and row["scored_at"].date() == datetime.now().date()
                ):
                    print(f"  Skipping {journalist['slug']} — composite already published today")
                    continue
            try:
                await run_journalist(conn, journalist, publication_ids)
            except Exception as e:
                failures += 1
                print(f"  Failed: {e}")
                import traceback

                traceback.print_exc()
                if "spending limit" in str(e) or "used all available credits" in str(e):
                    print("  Stopping — xAI credits are exhausted")
                    break
        print("\nPipeline complete.\n")
        if failures:
            raise SystemExit(1)
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
