"""Build a 50-person prospect list for cold outreach.

Uses Tavily to find LinkedIn profiles of SDR managers, Heads of Sales, and
B2B SaaS founders at companies that match a target ICP. Output: CSV with
name, title, company, LinkedIn URL, source URL.

Usage
-----
    # Set TAVILY_API_KEY in env or .env (the project already loads it).
    cd /Users/dyk/Desktop/project/career
    python scripts/listup_prospects.py --count 50 --out prospects.csv

    # Customize ICP queries:
    python scripts/listup_prospects.py --count 30 \\
        --queries "Series A B2B SaaS Head of Sales LinkedIn" \\
                  "B2B SaaS founder Korea LinkedIn"

This is a *seed* list — manually verify each row before sending. Tavily returns
public web results; LinkedIn enrichment (real email, phone) is your job
downstream (Hunter.io, Clearbit, or manual).
"""

from __future__ import annotations

import argparse
import asyncio
import csv
import os
import re
import sys
from dataclasses import dataclass, asdict
from pathlib import Path

import httpx
from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(REPO_ROOT / ".env")

TAVILY_URL = "https://api.tavily.com/search"

DEFAULT_QUERIES = [
    "B2B SaaS SDR manager site:linkedin.com/in",
    "Head of Sales B2B SaaS Series B site:linkedin.com/in",
    "VP of Sales B2B SaaS startup site:linkedin.com/in",
    "Founder B2B SaaS YC site:linkedin.com/in",
    "Account Executive cold outreach SaaS site:linkedin.com/in",
    "Director of Demand Generation B2B SaaS site:linkedin.com/in",
]

LINKEDIN_PROFILE_RE = re.compile(
    r"https?://(?:[a-z]{2,3}\.)?linkedin\.com/in/[A-Za-z0-9\-_%]+/?",
    re.IGNORECASE,
)


@dataclass
class Prospect:
    name: str
    title: str
    company: str
    linkedin_url: str
    source_url: str
    source_query: str


def parse_linkedin_title(title: str) -> tuple[str, str, str]:
    """LinkedIn page titles look like 'Jane Doe - Head of Sales - Acme | LinkedIn'."""
    cleaned = re.sub(r"\s*\|\s*LinkedIn.*$", "", title).strip()
    parts = [p.strip() for p in cleaned.split(" - ") if p.strip()]
    if len(parts) >= 3:
        return parts[0], parts[1], " - ".join(parts[2:])
    if len(parts) == 2:
        return parts[0], parts[1], ""
    return cleaned, "", ""


def extract_linkedin_url(url: str) -> str | None:
    match = LINKEDIN_PROFILE_RE.search(url or "")
    return match.group(0).rstrip("/") if match else None


async def tavily_search(client: httpx.AsyncClient, key: str, query: str, n: int) -> list[dict]:
    resp = await client.post(
        TAVILY_URL,
        json={
            "api_key": key,
            "query": query,
            "max_results": n,
            "search_depth": "basic",
        },
        timeout=30,
    )
    if resp.status_code == 401:
        raise RuntimeError("Tavily 401 — check TAVILY_API_KEY")
    if resp.status_code == 429:
        raise RuntimeError("Tavily 429 — rate-limited (free tier 1k/mo)")
    resp.raise_for_status()
    return resp.json().get("results", [])


async def gather(queries: list[str], per_query: int, target: int) -> list[Prospect]:
    key = os.environ.get("TAVILY_API_KEY", "")
    if not key:
        raise SystemExit("TAVILY_API_KEY not set. Add it to .env or env vars.")

    out: list[Prospect] = []
    seen_urls: set[str] = set()

    async with httpx.AsyncClient() as client:
        for query in queries:
            if len(out) >= target:
                break
            print(f"[search] {query}", file=sys.stderr)
            try:
                results = await tavily_search(client, key, query, per_query)
            except Exception as exc:
                print(f"  ! {exc}", file=sys.stderr)
                continue

            for r in results:
                if len(out) >= target:
                    break
                url = extract_linkedin_url(r.get("url", ""))
                if not url or url in seen_urls:
                    continue
                seen_urls.add(url)
                name, title, company = parse_linkedin_title(r.get("title", ""))
                if not name:
                    continue
                out.append(
                    Prospect(
                        name=name,
                        title=title,
                        company=company,
                        linkedin_url=url,
                        source_url=r.get("url", ""),
                        source_query=query,
                    )
                )
                print(f"  + {name} — {title} @ {company}", file=sys.stderr)

    return out


def write_csv(prospects: list[Prospect], path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fields = ["name", "title", "company", "linkedin_url", "source_url", "source_query"]
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        for p in prospects:
            writer.writerow(asdict(p))


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed a B2B prospect list via Tavily.")
    parser.add_argument("--count", type=int, default=50, help="Target prospect count")
    parser.add_argument("--per-query", type=int, default=10, help="Tavily results per query")
    parser.add_argument("--out", type=Path, default=REPO_ROOT / "prospects.csv")
    parser.add_argument(
        "--queries",
        nargs="+",
        default=DEFAULT_QUERIES,
        help="One or more search queries (override the ICP defaults)",
    )
    args = parser.parse_args()

    prospects = asyncio.run(gather(args.queries, args.per_query, args.count))
    write_csv(prospects, args.out)
    print(f"\nWrote {len(prospects)} prospects → {args.out}", file=sys.stderr)
    print(
        "Next: open the CSV, manually verify each row, then feed LinkedIn URLs "
        "into the product one by one (or build a batch endpoint).",
        file=sys.stderr,
    )


if __name__ == "__main__":
    main()
