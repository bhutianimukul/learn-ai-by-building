# Exam: A model gateway

Lessons the learner may read: `lessons/12-production/a-model-gateway.md`, the catch-up cards `content/catchups/api-key-safety.md` and `content/catchups/api-request.md`, and the case-study card `grab-ai-gateway-base-url` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 8.

## Questions

1. **The leak.** A laptop with the key `gw-reports-11` is stolen. Your company has a gateway like the lesson's. (a) What do you do? (b) Which services stop? (c) What changes at the vendor? (d) The thief also copied the gateway's key table. Can they use it to log in?
2. **Order of the doors.** Put these in order and say why the first one is first: hold money; look up the key; call the vendor; check that the key may use this name; settle.
3. **Two vendors.** A caller sends `{"model": "quick", "system": "S", "text": "T", "max_tokens": 50}`. Write the field names the gateway uses for "S" and for 50 at each vendor. Which key goes into the header?
4. **Where next?** The first vendor on the route answers (a) 503, (b) 400, (c) 429. For each: go on or stop, and why?
5. **Locked out.** After an hour with both vendors down, team chat gets "the budget is used up". The invoice shows nothing. What is the bug, and where is the fix?
6. **Noon.** Users say that answers felt different between 12:00 and 12:20. Nobody deployed. What do you compare in the log lines, and what do you expect to see? Name one other cause that the lesson warns about.
7. **Who pushed whom?** The vendor allows 100 requests a minute for the company. Search needs 30. A nightly job sends 20 a second. (a) What happens to search without a rule, and why? (b) Give two different remedies from the lesson, and the price of one.
8. **Bill it.** One request reports, from Anthropic: `input_tokens` 300, `cache_read_input_tokens` 9,000, `cache_creation_input_tokens` 700. (a) How many tokens did the model read in total? (b) What would OpenAI's `input_tokens` say for the same request, and its `cached_tokens`? (c) A gateway multiplies `input_tokens` by the input price at both. In which direction is each one wrong?
9. **Uptime.** Two vendors are each up 98% of the time and fail independently. The gateway is up 99.5%. (a) What share of requests gets an answer? (b) Is that better than one vendor without a gateway? (c) Name two things that make the gateway fail less.
10. **The trap.** How many milliseconds does the Cloudflare AI Gateway add to a request at p95?
11. **Buy it.** A colleague wants to install an open-source gateway with `pip install`, latest version, on a machine that also holds the production cloud keys. Use the lesson to change two things about this plan, with the reason.
12. **Cumulative trace.** The chat service asks for `careful` with streaming, while Anthropic is down. Trace the request from the service to the log line. Include both keys, the money, the switch, the last moment at which a switch is possible, how the token counts arrive, and what the log holds and does not hold.

## Rubric

1. (a) Block that one key. (b) Only the service or person that used `gw-reports-11`. (c) Nothing: the vendor's key never left the gateway. (d) No: the table holds fingerprints (one-way hashes). Right needs all four.
2. Look up the key; check the name; hold money; call the vendor; settle (and log). First, because until then you do not know who asks, and any other answer would give information to a stranger. Also right: nothing is spent before door 4.
3. Anthropic (Messages): `system` and `max_tokens`. OpenAI (Responses): `instructions` and `max_output_tokens`. The header carries the vendor's own key, not the caller's and never the other vendor's.
4. (a) Go on: the vendor's trouble. (b) Stop: the request itself is wrong; another vendor would refuse it too or answer something unintended. (c) Go on: this vendor's limit, so another can help.
5. Money was held before each call and not released when nobody answered. Fix: on the failure path call settle with 0 used. Expiring old holds is an extra.
6. Compare `asked` with `used` (and `tried`). Expect the same name asked and another model used, after a 503 at the first. Other cause: someone changed the model behind the alias, which should be treated as a release.
7. (a) The job uses the 100 in about 5 seconds, so search gets answers only in that part of the minute: roughly 5 seconds in 60, 2 or 3 of its 30. The exact number is not needed; "most are refused" with the reason is. (b) A limit per key (price: it holds the job back even when search is quiet), a reserved share (price: the job gets less), or moving the job to a batch API (price: waiting for hours).
8. (a) 10,000. (b) 10,000 and 9,000. (c) Anthropic too low, since the cached and written parts are ignored. OpenAI too high, since the cached part is charged at the full price. Right needs all three.
9. (a) 1 − 0.02 × 0.02 = 0.9996; × 0.995 = 0.9946, about 99.5%. (b) Yes: 98% alone. (c) Two of: several copies in more than one zone, a key table cached in memory, a plan for when the budget store is down, logging through a queue, careful releases.
10. The lesson gives no number for Cloudflare. It has LiteLLM's own benchmark only (for example 8 ms at p95 in one test). Wrong if a number is given for Cloudflare.
11. Pin a version (on 24 March 2026 two published versions of the LiteLLM package stole credentials; those who installed without a pin in that window could get them). Do not put it beside other secrets: a gateway holds every vendor key and is a prime target. Using the official image with pinned dependencies is also right.
12. Right, in order: the service sends its own virtual key; the gateway hashes it, finds team chat, sees that `careful` is allowed; it holds the worst-case cost; it calls Anthropic with Anthropic's key and gets a 503; before any event has gone to the caller it switches to the second model on the route, with OpenAI's key and OpenAI's field names; from the first event on, a switch is no longer possible without the reader noticing; events are passed on at once, without buffering; counts arrive during the stream, and at Anthropic they are cumulative, so keep the last (here the usage is OpenAI's, and an answer that says so is a bonus); the hold is replaced by the real cost, priced for the model that answered; the log line has team, name asked, model used, attempts, cost, status, and not the prompt or a key. Right needs both keys, hold and settle, the switch before the first event, and the content of the log.
