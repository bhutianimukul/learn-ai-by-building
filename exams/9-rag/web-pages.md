# Exam: Getting data in 3: web pages

Lessons the learner may read: `lessons/9-rag/web-pages.md` and the catch-up cards `content/catchups/python-comprehensions.md` and `content/catchups/python-classes-dunder.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 8.

## Questions

1. **The settings question.** Users ask your help search "How do I change my settings?" and get ten pages about parcels. Every result shows the same sentence about cookies. (a) What went wrong, and at which step? (b) Why did a rule with word count and link density not stop it? (c) Which other sign would?
2. **Four blocks.** The rule keeps blocks with at least 8 words and at most half of them in links. Decide for each: (a) a paragraph of the article, 30 words, 3 in links; (b) a link to another article, 11 words, 11 in links; (c) "Large door 5 euros a day"; (d) a 17-word newsletter line without links. (e) Which of the four decisions are mistakes, and of which kind?
3. **Two numbers.** A cleaner keeps 200 words of a page. 120 of them are content. The page has 160 content words. (a) Precision? (b) Recall? (c) A teammate keeps everything and reports recall 100%. What do you ask?
4. **The price list.** Your cleaner was tuned on articles. The assistant cannot answer any question about prices. (a) Why? (b) What did the lesson's table show about changing the minimum length? (c) What would you try instead?
5. **The drafts.** A site's robots.txt says `Allow: /docs/`, then `Disallow: /docs/internal/`. Your crawler, in Python 3.14.2 with `urllib.robotparser`, fetches `/docs/internal/plan`. (a) What does RFC 9309 say? (b) Why did your crawler fetch it? (c) After an upgrade to 3.14.5 it stops. Why? (d) How would you have found this earlier?
6. **No answer.** You ask for robots.txt. Site A returns 404, site B returns 503. (a) What may you fetch from each? (b) What goes wrong if a program treats both the same way, as "no rules"?
7. **A thousand twins.** 1,000 pages of one site have the same 15 words in your index. (a) What is the likely cause? (b) Why did the rule keep that text? (c) Name three ways to the real text, cheapest first.
8. **The white text.** A teammate removes elements with `hidden` and `display:none` and says: "Now the pages are safe to give to the model." Answer with two reasons from the lesson.
9. **The trap.** How many percent better will your assistant's answers get if you replace your cleaner with trafilatura? Answer, or say precisely what the lesson allows you to say.
10. **Repeated and needed.** You drop every block that stands on two or more pages. (a) Which real content can this remove? (b) When does it find nothing? (c) Which boilerplate does it miss? (d) How do you check it with little work?
11. **Named bot.** A robots.txt has a group for `*` with ten Disallow lines, and a group for `BrindleBot` with one. (a) Which rules bind BrindleBot? (b) Is robots.txt a way to keep a page secret? (c) What does Google name for keeping a page out of its results?
12. **Follow one page.** Trace the returns page from robots.txt to the cleaned text. Give the order of the steps, the number of blocks and words, what the rule drops wrongly and keeps wrongly, and what you store besides the text.

## Rubric

1. (a) Boilerplate was indexed. The page cleaner kept the cookie notice on every page. (b) It is written in full sentences without links, so it looks like content. (c) It repeats on many pages of the site.
2. (a) Keep. (b) Drop: all links. (c) Drop: 6 words. (d) Keep. (e) (c) is lost content, a recall mistake. (d) is kept junk, a precision mistake.
3. (a) 120 / 200 = 60%. (b) 120 / 160 = 75%. (c) What the precision is. Keeping everything always gives recall 100%; in the lesson about half of that was junk.
4. (a) Prices are short lines, and the rule drops short blocks. (b) No setting repairs it: up to 6 words all 8 facts survive but precision stays under 60%; from 8 words facts are lost. (c) Drop what repeats across the site, and mostly-link blocks; or a rule per site; and count facts on list pages.
5. (a) The longest matching rule decides, so do not fetch. (b) That version takes the first line that matches, which is the Allow. (c) RFC 9309 support, with the longest match, arrives in 3.14.5. (d) A test with this small file.
6. (a) A: anything, there are no rules. B: nothing, assume complete disallow. (b) It crawls a site that is in trouble, and perhaps paths that are forbidden.
7. (a) The pages are built by JavaScript; the program fetched only the notice. (b) It has 15 words and no links. (c) The data itself (an API or JSON in a script), a feed or sitemap, a real browser that loads the page.
8. Two of: text can be hidden in ways the check does not see (white on white, a separate style file); visible text can also hold instructions; all web text stays untrusted, so the defences must not depend on finding the sentence.
9. Not taught. The lesson gives the maintainers' own numbers for text extraction on 990 documents (precision 0.906, recall 0.946 for the standard setting). It says nothing about answers. Test it on 20 of your own pages with facts that must survive.
10. (a) Content that repeats: a safety warning on each product page, a phone number. (b) With only one page of the site. (c) Boilerplate that changes a little, such as a visitor count. (d) Read the list of removed texts, one short list per site.
11. (a) Only its own group, with one line. The groups are not added. (b) No, it is a request and no access control. Use a login. (c) `noindex` or a password.
12. Check robots.txt (`/help/...` is allowed), fetch, parse into 16 blocks with 150 words, 74 of them content. The rule keeps 5 blocks. Wrongly dropped: the heading (6 words). Wrongly kept: the cookie notice and the newsletter line. Score it: 64% precision, 92% recall, 2 of 2 facts. Store the raw HTML, address, time of fetching, title, headings, dates, canonical address. The number for the path itself may differ, since the lesson does not name this page's address.
