# Claim and link check: 8-building/is-this-worth-building

Stage 4, 2026-12-25. Every source was opened that day. Zillow, the tribunal and RAND refuse plain HTTP clients (403) and were read in the preview browser.

## Must fix

### 1. The sample Refund bot paragraph uses the wrong stopping number
Lesson, scoring guide, "One way to write it": "What could work is the bot deciding small refunds only, where a mistake costs about $10. First step, $2,000: run it on the 400 audited decisions. Fewer than 382 right, we stop."

382 is the bar for the full bot (break-even 93.1%). The paragraph proposes the narrow bot (break-even 77.3%). By the lesson's own rule (score minus two standard errors clears break-even), the narrow bar is 325 of 400, if all 400 were small refunds. The 400 are not said to be small refunds.

Suggested: "First step, $2,000: run it on the small refunds among the 400 audited decisions. If all 400 are small, fewer than 325 right, we stop." Or keep 382 and say it tests the full bot, with the narrow one as the fallback. Exam question 9 uses 382 for the full bot and is fine.

### 2. "The test tells you which world you are in" contradicts the lesson
Go deeper, "What a first milestone is worth": "The $2,000 test tells you which world you are in ... so the true figure is higher."

The lesson says 400 examples cannot tell 92% from break-even (2,268 needed). The $28,000 sum holds only for a test that is never wrong. Recomputed with a binomial sum: with the 382 bar, a bot truly at 94% (earning $7,400 a month) passes about 12% of the time, one at 95% about 38%. "The true figure is higher" therefore does not follow.

Suggested: "If the test always answered correctly, it would be worth about $30,000 − $2,000 = $28,000. A 400-example test does not: it can stop a bot that is a little above break-even. So read $28,000 as the most it could be worth on this sum, before counting the months of losses a bad launch would add."

### 3. Honeycomb: the Trigger measure did move
Card `surprise`: "They published the measure that did not move." Resource `honeycomb-shipped-ai-product`: "publishing the measures that did not move as well as the ones that did".

The post (https://www.honeycomb.io/blog/we-shipped-ai-product) reports "5.8% of teams that used Query Assistant created a Trigger" against "3.6%", then: "Although there's a jump, we've seen these figures be closer to one another depending on the window of time we measured."

Suggested card: "They published a result they did not trust. 5.8% of teams that used it created an alert, against 3.6%, but the gap was closer in other time windows, and on this, one of their strongest signals of a customer who will pay, 'we can't really say if Query Assistant helped our business along this line in particular'."
Suggested resource: "... publishing the results that were weak or unclear as well as the good ones, with the monthly running cost."

### 4. Air Canada card: the decision does say something about what happened to the chatbot
Card `surprise`: "It says nothing about how often the chatbot was wrong or what happened to it afterwards."

Paragraph 22 (https://decisions.civilresolutionbc.ca/crt/crtd/en/item/525448/index.do): an Air Canada representative "admitted the chatbot had provided 'misleading words'" and "said Air Canada had noted the issue so it could update the chatbot."

Suggested: "It says nothing about how often the chatbot was wrong. It records that the airline said it had noted the issue so it could update the chatbot, and not whether it did." Also fix exam rubric 10 ("what happened to it afterwards") and the claims sheet.

## Should fix

1. **"Every request earns / loses"** (lesson, "Break-even quality": "Above it every request earns. Below it every request loses"). Single requests are right or wrong whatever the average is. Suggested: "Above it the average request earns. Below it the average request loses, and more traffic loses more." The same in recall r1 ("Above it, every request earns") and glossary `break-even-quality` ("Below it every request loses").
2. **Air Canada card, "He found".** The decision names the member but states no pronoun. Suggested: "The member found ... and ordered".
3. **Air Canada card, quote marks around words nobody said:** "and “the chatbot said it, not us” was rejected". Suggested: "and the argument that the chatbot was to blame was rejected".
4. **Honeycomb, "see and change" / "plain English" / "sees the query before trusting it".** The cited post says "natural language" and that the assistant will "create and run a query for you". It does not say the user sees the query first. The launch post (https://www.honeycomb.io/blog/introducing-query-assistant, opened today) supports "plain English" and "tweak it with the Query Builder UI, run it again". Suggested: add that post as a second source; change "a wrong answer here was cheap, because the user sees the query before trusting it" to "... because the user gets an ordinary query they can inspect, change and rerun". Lesson, "a query the user could see and fix", is then supported.
5. **Lesson, adoption bullet:** "39% of free-tier teams that ran queries". The post says "of active teams who ran manual queries". Suggested: "39% of active free-tier teams that ran manual queries".
6. **Zillow, "not a language model"** (card `problem` and lesson "It was not a language model"). The release does not say what produced the forecasts, as the card itself notes. Suggested: "This was price forecasting. The release does not say what system made the forecasts." Lesson: "Its job was to forecast prices, not to write text, and the arithmetic is the same."
7. **Zillow, two statements stronger than the release.** "paid with the company's own money": the release mentions financing for the home purchases. Say "at the company's own risk" (also in `turn` and resource `adds`). Lesson, "a house bought for more than it could be sold for": the release says "higher prices than the company's current estimates of future selling prices". Say "for more than the company then expected to sell it for".
8. **"a bad draft costs seconds, not a customer"** (sample paragraph; glossary `human-in-the-loop` "not the company a customer"). The lesson's own numbers let 1.5 wrong drafts in 100 reach a customer. Suggested: "An agent still reads every reply and stops nearly all bad drafts before a customer sees them." (the 95% is itself a guess).
9. **"The model you call will be retired by its vendor one day."** Not true of a model you host yourself, and unsourced here. Suggested: "A hosted model you call can be retired by its vendor (see Choosing a model for dated examples)."
10. **No source:** "The thing most often overstated" (table, value of a right answer). Suggested: "Easy to overstate". Also "A 2024 RAND report is often cited for 'more than 80 percent'" and resource "Its often-quoted": no citing article was opened. Suggested: "A 2024 RAND report contains the words 'more than 80 percent'"; resource "Its “more than 80 percent” is borrowed...".
11. **Contract checker: which assumption the first milestone tests.** Step 3 says it rests on volume, and the idea section says to test that assumption first. "Build, buy, or a prompt" says its milestone tries a plain prompt because "the cost of building is the assumption to attack". Suggested: "Its first milestone covers two things: whether there are enough contracts (the assumption it rests on) and whether a plain prompt is good enough (which would cut the build cost)."
12. **Heading "one that started small".** Honeycomb "released Query Assistant to all customers as an experimental feature". Suggested: "one that started as an experiment".
13. **Zillow title in the front matter** is shortened differently from the page: "Zillow Group Reports Third-Quarter 2021 Financial Results & Shares Plan to Wind Down Zillow Offers Operations".
14. **Resources `huyen-ai-engineering-toc` and `anthropic-develop-tests`** list only `8-building/choosing-a-model` in `lessons`; add this lesson. The Huyen `adds` line mentions chapter 4 only; the front matter cites chapters 1 and 4.

## Could not open

Nothing. All six front-matter and resource links opened.

## Checked and found correct

- **Huyen:** author, title, publisher and year (repository README), chapters 1 and 4 headings. The lesson attributes nothing to the book.
- **Anthropic** (read as `.md`): the quoted sentence, specific / measurable / achievable / relevant, "Safe outputs" bad beside "Less than 0.1% of outputs out of 10,000 trials ...", page title.
- **RAND:** title, three authors, 13 August 2024, both quotations, footnote c (Kahn), 65 interviews, first cause, the scope exclusion.
- **Zillow:** date, every quotation, $304 million, $240 to $265 million, 25%, revenue $1,172,693 thousand against $185,904 thousand. The cause given is the chief executive's own words, and the card attributes it so.
- **Honeycomb:** author, "Updated: October 2, 2023", 82 / 75 / 39%, 26.5% against 4.5%, $30, "a few hundred dollars per month", about a month, GPT-3.5-turbo and text-embedding-ada-002, the other quotations. The card states that the comparisons are correlations and that no earnings figure is given.
- **Air Canada:** citation, date, the chatbot's words, both tribunal quotations, $812.02 = 650.88 + 36.14 + 125, no currency named, nothing on the kind of chatbot. The card limits it to one small-claims decision in one province and says the airline offered no contrary evidence.
- **Sums recomputed** (Python on `code/_lib/worth.py`): ledger figures, break-evens, examples needed (5, 2,268, 4, 366, 3,048, 188, 14, 133,745), sensitivity rows, 85 / 27 / 100% of draws, +$22,920, 77.3%, +$20,520, 382 of 400, 31.25 months, 39% adoption, 2.0 months, the recall, exam and catch-up sums.
- **Invented numbers** are labelled as invented (lesson opening, "In real models", ranges, targeted checking, summary note, `worth.py`).
- **Statistics:** standard error, two standard errors, expected value and sensitivity analysis are stated correctly, with limits. No source page is cited for the standard error rule.
- **Neighbour lessons:** no contradiction found with `choosing-a-model`, `first-api-call` or the draft `when-not-to-use-an-llm` (searched by topic, not read line by line).
