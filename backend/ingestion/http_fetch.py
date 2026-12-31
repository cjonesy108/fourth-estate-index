"""HTTP GET with a urllib fallback when a site challenges httpx."""

from __future__ import annotations

import asyncio
import gzip
import json
from typing import Any, Optional
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import httpx


class FetchResponse:
    def __init__(self, status_code: int, body: bytes, headers: dict[str, str]):
        self.status_code = status_code
        self._body = body
        self.headers = headers

    @property
    def text(self) -> str:
        body = self._body
        encoding = ""
        for key, value in self.headers.items():
            if key.lower() == "content-encoding":
                encoding = (value or "").lower()
                break
        if encoding == "gzip" or body[:2] == b"\x1f\x8b":
            body = gzip.decompress(body)
        return body.decode("utf-8", errors="replace")

    def json(self) -> Any:
        return json.loads(self.text)

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")


def _urllib_get(url: str, headers: dict[str, str], timeout: float) -> FetchResponse:
    req = Request(url, headers=headers)
    try:
        with urlopen(req, timeout=timeout) as resp:
            return FetchResponse(resp.status, resp.read(), dict(resp.headers.items()))
    except Exception as e:
        status = getattr(e, "code", None)
        if status:
            body = e.read() if hasattr(e, "read") else b""
            hdrs = dict(getattr(e, "headers", {}) or {})
            return FetchResponse(int(status), body, hdrs)
        raise


def _challenged(status_code: int, text: str) -> bool:
    return status_code in (403, 429, 503) or "Checking your browser" in (text or "")


async def get_with_fallback(
    client: httpx.AsyncClient,
    url: str,
    *,
    params: Optional[dict] = None,
    headers: Optional[dict] = None,
    timeout: float = 30.0,
) -> FetchResponse | httpx.Response:
    full_url = url
    if params:
        full_url = f"{url}?{urlencode(params, doseq=True)}"
    merged = dict(client.headers)
    if headers:
        merged.update(headers)
    merged.setdefault("Accept-Encoding", "identity")
    try:
        resp = await client.get(url, params=params, headers=headers)
        if not _challenged(resp.status_code, resp.text):
            return resp
    except Exception:
        resp = None
    return await asyncio.to_thread(_urllib_get, full_url, {k: str(v) for k, v in merged.items()}, timeout)
