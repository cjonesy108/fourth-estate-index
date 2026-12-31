from datetime import datetime

from backend.ingestion.outlet_corrections import (
    classify_correction_type,
    extract_in_article_corrections,
)
from backend.ingestion.texastribune_ingestion import AUTHOR_ID_RE
from backend.scoring.corrections_scorer import score_corrections
from backend.scoring.pillar_scorer import build_pillar_scores


def test_tribune_author_id_from_public_page():
    html = '<link href="https://www.texastribune.org/wp-json/wp/v2/users/1038" /><body class="author-1038">'
    match = AUTHOR_ID_RE.search(html)
    assert match is not None
    assert int(match.group(1) or match.group(2)) == 1038


def test_correction_type_comes_from_published_text():
    assert classify_correction_type("This story originally misstated the vote count.") == "factual"
    assert classify_correction_type("The photo credit was incomplete.") == "attribution"


def test_in_article_correction_notes_are_extracted():
    articles = [
        {
            "headline": "Example",
            "url": "https://example.test/story",
            "published_at": datetime(2026, 1, 2),
            "body": "The city approved the plan. Correction: An earlier version of this story misstated the vote count.",
        }
    ]
    found = extract_in_article_corrections(articles)
    assert len(found) == 1
    assert "misstated the vote count" in found[0].correction_text


def test_unsearched_corrections_stay_unscored():
    scores = score_corrections([], corpus_size=20, ingested=False)
    assert scores["corrections_frequency"] is None
    pillars = build_pillar_scores(
        {
            "headline_fidelity": 0.8,
            "attribution_patterns": 0.8,
            "hedging_language": 0.8,
            "language_patterns": 0.8,
            "sentiment_differential": 0.8,
            "source_diversity": 0.8,
            "financial_conflicts": 0.9,
            "corrections_frequency": scores["corrections_frequency"],
            "corrections_severity": scores["corrections_severity"],
            "corrections_velocity": scores["corrections_velocity"],
        }
    )
    assert pillars["pillar_4_score"] is None
    assert pillars["composite_score"] is None


def test_pillar_needs_more_than_half_its_weight():
    pillars = build_pillar_scores(
        {
            "headline_fidelity": 0.9,
            "attribution_patterns": 0.9,
            "hedging_language": 0.9,
            "language_patterns": 0.9,
            "source_diversity": 0.7,
            "financial_conflicts": 0.9,
            "corrections_frequency": 0.85,
        }
    )
    # Pillar 2 has language only: 50% of weight, below the 51% publish line.
    assert pillars["pillar_2_score"] is None
    # Pillar 4 has frequency only: 50% of weight, below the 51% publish line.
    assert pillars["pillar_4_score"] is None
    assert pillars["composite_score"] is None
