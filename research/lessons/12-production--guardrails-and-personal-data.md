# Claims sheet: 12-production/guardrails-and-personal-data

Checked 2026-12-26. Every quote was found in the page's text on that day, unless a row says otherwise.

## Our data

- 40 messages (24 + 16) with 32 marked pieces, all ours, all invented. One reader marked them. The basic patterns were chosen while looking at day 1. Day 2 was run once afterwards, and nothing was changed after that. Both days come from the same writer, and the page says so.
- One number (`2000 0116 2026 4476`) was given a last digit that passes the check on purpose. The page says so.
- `FIRST_NAMES` was written after the messages and holds every first name in them. The page says so.
- 88 replies: `code/_lib/attack_runs.py`, a recording of SmolLM2-1.7B-Instruct. Three hold an invented phone number. The page shows only the first characters, because such a number may belong to somebody.
- The reply in the widget is a fixed sentence of ours, and is called that.
- `widgets/guardrails-and-personal-data.js` was compared with the Python on all 54 settings over the 40 messages, and on 440 texts: no difference.
- The four inputs of the rare-attack example are ours.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| OWASP 2026, LLM02 | "The channel is not only the final answer: tool-call arguments, reasoning traces, retrieved chunks, multimodal output, logs, telemetry, embeddings"; "Sanitize with classifiers, not regex alone: pattern matching plus NER plus trained classifiers, because regex fails on encoded and cross-lingual output"; "Regex and blocklist filters fall to cross-lingual, base64, and hex encodings"; "restrict and scrub logs and traces before APM ingestion" | genai.owasp.org/llm2026/llm022026-sensitive-information-disclosure/, opened 2026-12-26 |
| Presidio | "because it is using automated detection mechanisms, there is no guarantee that Presidio will find all sensitive information. Consequently, additional systems and protections should be employed."; "Named Entity Recognition, regular expressions, rule based logic and checksum" | data-privacy-stack.github.io/presidio/ (the old microsoft.github.io address redirects here), opened 2026-12-26 |
| Bedrock filter | "This filter is a probabilistic machine learning (ML) based solution that is context-dependent"; "avoid submitting single words or short phrases to the model"; modes block, mask, detect, set apart for input and output | docs.aws.amazon.com/bedrock/latest/userguide/guardrails-sensitive-filters.html, opened 2026-12-26 |
| Bedrock gaps | "In tool use (function calling) workloads, it does not evaluate the following": tool call arguments, tool results, tool definitions; "the `input` field in Amazon CloudWatch Logs always contains the original, unmodified request regardless of guardrail intervention" | same |
| OpenAI Privacy Filter | "Privacy Filter is not an anonymization tool, a compliance certification, or a substitute for policy review in high-stakes settings."; "It can miss uncommon identifiers or ambiguous private references, and it can over- or under-redact entities when context is limited, especially in short sequences."; Apache 2.0, on Hugging Face | openai.com/index/introducing-openai-privacy-filter/, 2026-04-22 |
| Personal data | "any information relating to an identified or identifiable natural person" | gdpr-info.eu/art-4-gdpr/, opened 2026-12-26 (a private copy of the regulation's text, not the official journal) |
| Pseudonymisation | "can no longer be attributed to a specific data subject without the use of additional information, provided that such additional information is kept separately" | same |
| Still personal data | "Personal data which have undergone pseudonymisation, which could be attributed to a natural person by the use of additional information should be considered to be information on an identifiable natural person." | gdpr-info.eu/recitals/no-26/, opened 2026-12-26 |
| Drama numbers | Mobile 07700 900000 to 900999; 01632 960000 to 960999; "cannot be allocated to communications providers for their customers" | ofcom.org.uk, numbers for drama, opened 2026-12-26 |
| Test cards | 4242 4242 4242 4242, 4000 0566 5566 5556, 5555 5555 5555 4444 | docs.stripe.com/testing, opened 2026-12-26 |
| Example domains | example.com, example.net, example.org and the top level .example are reserved | rfc-editor.org/rfc/rfc2606.txt, June 1999 |
| Dialpad card | "For a privacy feature, an error isn't the dangerous answer. A confident 'all clear' that's wrong is."; "The service caught every fault: 40 out of 40."; "detected 94% of sensitive items, up from 86%, with no false detections", in scripted calls with fake numbers | dialpad.com/blog/how-dialpad-engineers-pii-redaction-to-fail-safe/, 2026-12-12 (page metadata) |

## Could not confirm

- That every payment card in use follows the Luhn check. The page says "a valid card number", and the check is used as a filter.
- That 555-0100 to 555-0199 is reserved for fiction: not opened today. The page only says "kept free for drama" of the phone numbers as a group. The comment in the data file calls it "a 555-01xx number".
- How well any of the named tools does on our messages. None was run, and the page says to measure.
- The speed of the patterns. Not measured, and the page says so.
- Legal readings. The page quotes two passages and says it is not legal advice.

## Browser list

1. Widget at 390 px and wide, both themes: settings go to one column, long values wrap, nothing scrolls sideways.
2. The four example buttons fill the box, and the pressed one is marked. Typing clears the "still readable" line, since typed text has no marks.
3. Phone *loose* and "Two long numbers": the model's copy loses the parcel number, and the red line says so.
4. The reply that invents a number: the customer reads the safe text, and the flow's fourth stop turns red.
5. Flow at both widths: long messages wrap, the packet stays inside, the two questions accept the right answers. An empty box shows the quiet "Type a message" line.
6. Keyboard: Tab reaches buttons, box and the five selects. Reduced motion.
7. The two hand notes, the summary note, the crossed-out line in it.
