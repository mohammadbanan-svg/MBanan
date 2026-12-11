#!/usr/bin/env python3
"""Emit allowlisted public URLs from published catalog JSON for read-only checks."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
FIELDS = {"channel", "registrationPage", "source", "url"}
HOSTS = {"apps.autodesk.com", "cadmapper.com", "civilbahonarshiraz.ir",
         "github.com", "jasazeh.ir", "localsend.org", "my.uupload.ir",
         "nezamfanni.ir", "sabzsaze.com", "t.me", "thesetosa.com",
         "www.aparat.com", "www.csiamerica.com"}

def candidates(value):
    if isinstance(value, dict):
        for key, child in value.items():
            if key in FIELDS and isinstance(child, str):
                yield child
            elif isinstance(child, (dict, list)):
                yield from candidates(child)
    elif isinstance(value, list):
        for child in value:
            yield from candidates(child)

def permitted(raw):
    try:
        p = urlsplit(raw)
        if p.scheme != "https" or p.netloc not in HOSTS or p.fragment:
            return False
        if p.hostname == "t.me":
            return not p.query and bool(re.fullmatch(r"/[A-Za-z][A-Za-z0-9_]{3,31}(?:/[0-9]+)?/?", p.path))
        if p.hostname == "my.uupload.ir":
            return not p.query and bool(re.fullmatch(r"/dl/[A-Za-z0-9]+/?", p.path))
        # Only known non-secret query fields on an official product landing page.
        return not p.query or (p.hostname == "apps.autodesk.com" and bool(
            re.fullmatch(r"id=[0-9]+&appLang=en&os=Win64", p.query)))
    except ValueError:
        return False

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--resources", action="store_true", help="also include resource-catalog.json")
    args = parser.parse_args()
    files = ["academy-data.json", "events-data.json"]
    if args.resources:
        files.append("resource-catalog.json")
    raw = set()
    for path in files:
        raw.update(candidates(json.loads((ROOT / path).read_text(encoding="utf-8"))))
    public = sorted(x for x in raw if x and permitted(x))
    print(*public, sep="\n")
    print(f"{len(public)} public URLs; {len(raw) - len(public)} skipped fields (no requests).",
          file=sys.stderr)
    print(dict(sorted(Counter(urlsplit(x).hostname for x in public).items())), file=sys.stderr)

if __name__ == "__main__":
    main()
