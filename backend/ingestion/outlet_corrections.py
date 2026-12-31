"""
Corrections ingestion for outlets that publish a public corrections log.

A completed search is required before Pillar 4 can be scored. Zero hits after
that search is a real observation, not a missing lookup. This module never
invents a correction that the outlet did not publish.
"""

from __future__ import annotations

import html
import logging
import re
from datetime import datetime
from typing import Optional

import httpx

from backend.ingestion.corrections_ingestion import ParsedCorrection
from backend.ingestion.http_fetch import get_with_fallback

logger = logging.getLogger(__name__)

UA = "FourthEstateIndex/0.5 (+https://fourth-estate-index.vercel.app)"
PAGE_SIZE = 50

FACTUAL_HINTS = (
    "incorrect",
    "incorrectly",
    "misstated",
    "misidentified",
    "misspelled",
    "wrong",
    "error",
    "erroneous",
)
ATTRIBUTION_HINTS = ("credit", "byline", "quoted", "attribution")
OMISSION_HINTS = ("omitted", "left out", "failed to")


def classify_correction_type(text: str) -> str:
    lowered = (text or "").lower()
    if any(hint in lowered for hint in ATTRIBUTION_HINTS):
        return "attribution"
    if any(hint in lowered for hint in OMISSION_HINTS):
        return "omission"
    if any(hint in lowered for hint in FACTUAL_HINTS):
        return "factual"
    return "clarification"


def _strip_html(html: str) -> str:
    clean = re.sub(r"<script[\s\S]*?</script>", " ", html or "", flags=re.I)
    clean = re.sub(r"<style[\s\S]*?</style>", " ", clean, flags=re.I)
    clean = re.sub(r"<[^>]+>", " ", clean)
    return re.sub(r"\s+", " ", clean).strip()


def _parse_dt(value: Optional[str]) -> Optional[datetime]:
    if not value:
        return None
    try:
        return datetime.fromisoformat(str(value).replace("Z", "+00:00")).replace(tzinfo=None)
    except ValueError:
        return None


def _days_between(published_at: Optional[datetime], corrected_at: Optional[datetime]) -> Optional[int]:
    if not published_at or not corrected_at:
        return None
    delta = (corrected_at.date() - published_at.date()).days
    return delta if delta >= 0 else None


def extract_in_article_corrections(articles: list[dict]) -> list[ParsedCorrection]:
    """Pull publisher correction notes that appear in stored article bodies."""
    found: list[ParsedCorrection] = []
    pattern = re.compile(
        r"((?:Correction|Clarification|Editor(?:'s|s)? note)\s*[:.\-]\s*.{20,500})",
        re.I,
    )
    for article in articles:
        body = article.get("body") or ""
        for match in pattern.finditer(body):
            text = re.sub(r"\s+", " ", match.group(1)).strip()
            found.append(
                ParsedCorrection(
                    correction_text=text[:1000],
                    correction_type=classify_correction_type(text),
                    corrected_at=article.get("published_at") or datetime.now(),
                    correction_url=article.get("url") or "",
                    original_headline=article.get("headline"),
                    journalist_name_mentioned=None,
                    days_to_correction=0,
                )
            )
    return found


class OutletCorrectionsIngester:
    def __init__(self, timeout: float = 30.0):
        self.client = httpx.AsyncClient(
            timeout=timeout,
            headers={"User-Agent": UA, "Accept": "application/json"},
            follow_redirects=True,
        )

    async def close(self):
        await self.client.aclose()

    async def ingest_for_journalist(
        self,
        *,
        outlet: str,
        articles: list[dict],
        author_id: Optional[int] = None,
        full_name: Optional[str] = None,
    ) -> tuple[list[ParsedCorrection], bool]:
        """Return (matched corrections, search_completed)."""
        outlet_key = (outlet or "").lower()
        try:
            if "propublica" in outlet_key:
                matched = await self._match_propublica(articles)
                searched = True
            elif "texas tribune" in outlet_key:
                matched = await self._match_texas_tribune(articles, author_id=author_id)
                searched = True
            elif outlet_key == "npr":
                matched = extract_in_article_corrections(articles)
                searched = True
            else:
                matched = extract_in_article_corrections(articles)
                searched = bool(articles)
        except Exception as e:
            logger.warning("Corrections search failed for %s: %s", outlet, e)
            return [], False

        # Body notes can supplement a log search; they never replace a failed lookup.
        if searched:
            extras = extract_in_article_corrections(articles)
            seen = {(c.correction_text, str(c.corrected_at)) for c in matched}
            for extra in extras:
                key = (extra.correction_text, str(extra.corrected_at))
                if key not in seen:
                    matched.append(extra)
                    seen.add(key)
        return matched, searched

    async def _paginate(self, url: str) -> list[dict]:
        rows: list[dict] = []
        page = 1
        while True:
            resp = await get_with_fallback(
                self.client, url, params={"per_page": PAGE_SIZE, "page": page}
            )
            if resp.status_code == 400:
                break
            resp.raise_for_status()
            batch = resp.json()
            if not batch:
                break
            rows.extend(batch)
            total_pages = int(resp.headers.get("X-WP-TotalPages") or page)
            if page >= total_pages:
                break
            page += 1
        return rows

    async def _match_propublica(self, articles: list[dict]) -> list[ParsedCorrection]:
        corrections = await self._paginate("https://www.propublica.org/wp-json/wp/v2/corrections")
        by_url = {_normalize_url(a.get("url")): a for a in articles if a.get("url")}
        matched: list[ParsedCorrection] = []
        for row in corrections:
            article = by_url.get(_normalize_url(row.get("link")))
            if not article:
                continue
            text = _strip_html((row.get("content") or {}).get("rendered") or "")
            if not text:
                continue
            corrected_at = _parse_dt(row.get("date")) or datetime.now()
            matched.append(
                ParsedCorrection(
                    correction_text=text[:1000],
                    correction_type=classify_correction_type(text),
                    corrected_at=corrected_at,
                    correction_url=row.get("guid", {}).get("rendered") or row.get("link") or "",
                    original_headline=article.get("headline"),
                    journalist_name_mentioned=None,
                    days_to_correction=_days_between(article.get("published_at"), corrected_at),
                )
            )
        return matched

    async def _match_texas_tribune(
        self,
        articles: list[dict],
        author_id: Optional[int],
    ) -> list[ParsedCorrection]:
        corrections = await self._paginate(
            "https://www.texastribune.org/wp-json/wp/v2/newspack_correction"
        )
        by_headline = {
            _normalize_headline(a.get("headline")): a for a in articles if a.get("headline")
        }
        matched: list[ParsedCorrection] = []
        for row in corrections:
            title = _strip_html((row.get("title") or {}).get("rendered") or "")
            original = re.sub(r"^Correction for\s+", "", title, flags=re.I).strip()
            article = by_headline.get(_normalize_headline(original))
            if not article:
                continue
            text = _strip_html((row.get("content") or {}).get("rendered") or "")
            if not text:
                continue
            corrected_at = _parse_dt(row.get("date")) or datetime.now()
            matched.append(
                ParsedCorrection(
                    correction_text=text[:1000],
                    correction_type=classify_correction_type(text),
                    corrected_at=corrected_at,
                    correction_url=row.get("link") or "",
                    original_headline=article.get("headline") if article else original,
                    journalist_name_mentioned=None,
                    days_to_correction=_days_between(
                        article.get("published_at") if article else None,
                        corrected_at,
                    ),
                )
            )
        return matched


def _normalize_url(url: Optional[str]) -> str:
    return (url or "").split("?")[0].rstrip("/").lower()


def _normalize_headline(headline: Optional[str]) -> str:
    text = html.unescape(_strip_html(headline or ""))
    return re.sub(r"\s+", " ", text).strip().lower()
