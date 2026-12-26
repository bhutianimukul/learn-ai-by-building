# Claims sheet: 9-rag/web-pages

Written 2026-12-26. All pages were downloaded on that day and the quotes were read in the page text.

## Our own numbers

All computed by `code/9-rag/web-pages.py`, which asserts them, on four pages we wrote. The content blocks and the 9 facts were marked by hand by the author. Three pages by one author with one template: the numbers show how the signs behave, not how good a method is. Run on Python 3.14.3.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| Longest match, Allow in a tie | "The most specific match found MUST be used. The most specific match is the match that has the most octets."; "If an "allow" rule and a "disallow" rule are equivalent, then the "allow" rule SHOULD be used." | https://www.rfc-editor.org/rfc/rfc9309.txt, 2.2.2 |
| Not access control | "These rules are not a form of access authorization." | same, 1 |
| Own group, else `*` | "If no matching group exists, crawlers MUST obey the group with a user-agent line with the "*" value, if present." | same, 2.2.1 |
| 4xx and 5xx | "the crawler MAY access any resources on the server"; "the crawler MUST assume complete disallow" | same, 2.3.1.3 and 2.3.1.4 |
| 24 hours | "Crawlers SHOULD NOT use the cached version for more than 24 hours, unless the robots.txt file is unreachable." | same, 2.4 |
| Python support for the RFC | "gh-138907: Support RFC 9309 in urllib.robotparser." | https://docs.python.org/3/whatsnew/changelog.html. The version was read from the source: `Lib/urllib/robotparser.py` at tag v3.14.4 returns the first match, at tag v3.14.5 it keeps the best match. |
| The page's Python is 3.14.2 | `"python": "3.14.2"` | https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json |
| Trafilatura version, licence, date | 2.4.0, Apache-2.0, 2026-11-23 | https://pypi.org/pypi/trafilatura/json |
| Its own rules, then a comparison | "its own rule-based extractor first, then a comparison with readability and jusText" | https://trafilatura.readthedocs.io/en/latest/usage-python.html |
| Benchmark | "Results (2026-10-02)", "990 documents, 2951 text & 2966 boilerplate segments"; html_text 0.531/0.988, goose3 0.936/0.713, readability-lxml 0.892/0.817, trafilatura 2.3.0 (standard) 0.906/0.946 | https://trafilatura.readthedocs.io/en/latest/evaluation.html |
| JavaScript pages | "Trafilatura works on raw HTML. If a page uses JavaScript to render its content, render it first with a browser automation library" | https://trafilatura.readthedocs.io/en/latest/troubleshooting.html |
| OpenAI's bots | "Because these actions are initiated by a user, robots.txt rules may not apply." (ChatGPT-User) | https://developers.openai.com/api/docs/bots |
| Anthropic's bots | "Disabling Claude-User on your site prevents our system from retrieving your content in response to a user query"; "we support the non-standard Crawl-delay extension to robots.txt" | https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler |
| Google: blocked is not hidden | "Don't use a robots.txt file as a means to hide your web pages"; can "still be indexed if linked to from other sites" | https://developers.google.com/search/docs/crawling-indexing/robots/intro |

## Could not confirm, or our own judgement

- Trafilatura, a browser and any crawler were not run. The lesson says so.
- "A model reads the page: it may reword" and the trade-off table are our judgement, marked as such for the model row.
- That lost content is harder to notice than kept junk is our reasoning, not a measurement.

## Browser list

1. `<web-lab>`: Returns with the rule marks the cookie notice, the newsletter line and the heading with ✗. Prices with the rule: 1 of 4 facts. At 6 words or fewer all 4 are back. Status: 0 of 1 for every setting.
2. The sliders are inactive unless "the rule" is chosen, and work with the arrow keys.
3. 390 px: the block list keeps its two columns, the chips of the flow stand 4 in a row, no sideways scroll.
4. The cell b2-cell prints Python 3.14.2, and urllib says True, then False.
5. The cell s1-blocks: its check is not cut off (it avoids a literal closing script tag).
