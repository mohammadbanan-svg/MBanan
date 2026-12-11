# Academy public link report (pilot)

This is a manual, read-only report. It does not publish to the website, send
notifications, or update catalog records. Use the official Lychee release,
currently tested with **0.24.2**; validate the archive against the adjacent
release SHA-256 file before running.

From the repository root:

```sh
out="$(mktemp -d)"
python3 qa/links/academy-link-report.py > "$out/academy-urls.txt"
# To include the public resources catalog, add --resources to the Python command.
lychee --method head --max-redirects 0 --exclude-all-private --scheme https \
  --max-retries 0 --timeout 7 --max-concurrency 18 --host-concurrency 6 \
  --no-progress --format json --output "$out/academy-report.json" \
  "$out/academy-urls.txt"
```

The Python step is offline. It only emits explicit public HTTPS URL fields
from the checked-in catalog data, with a host allowlist and additional
checks for Telegram and download landing-page URLs. It skips Drive,
NotebookLM, Telegram private/invite paths, direct media-storage hosts and
unexpected query strings. To expand scope, review hosts and URL patterns
before editing the allowlist. Do not supply cookies, app tokens, private URLs,
or an auth header. Run in an approved public-network environment.

The Lychee step performs only HEAD to the initial URL; it neither follows
redirects nor tests access to a Drive folder or content within an attachment.
A 2xx is a reachable landing page, not proof the underlying Telegram post,
video or file can be viewed. Redirects, 403/405, rate limiting, timeouts,
and network errors require review rather than automatic deletion. Check
candidate 404/410 links manually from an allowed network before changing a
catalog entry. Nonzero exit from the manual check is expected when anything
requires review and does not change application state.
