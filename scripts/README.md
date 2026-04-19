# scripts/

One-off operational scripts. Not deployed.

## `listup_prospects.py`

Seed a B2B cold-outreach prospect list using Tavily.

```bash
# from repo root, with TAVILY_API_KEY in .env
pip install -r backend/requirements.txt   # if not already
python scripts/listup_prospects.py --count 50 --out prospects.csv

# or with custom ICP queries
python scripts/listup_prospects.py --count 30 \
    --queries "Series A B2B SaaS Head of Sales LinkedIn" \
              "B2B SaaS founder Korea LinkedIn"
```

Output columns: `name, title, company, linkedin_url, source_url, source_query`.

This is a **seed list, not a verified list**. Workflow:

1. Run script → CSV
2. Open in spreadsheet, delete rows where title/company are blank or wrong
3. For survivors, get email via Hunter.io / Clearbit / manual
4. Paste each LinkedIn URL into the product, generate the email
5. Send from Gmail with Mailtrack enabled
6. Track replies in a separate spreadsheet (open / reply / positive reply)
7. Aggregate after 7 days → that number becomes your PH/landing headline
