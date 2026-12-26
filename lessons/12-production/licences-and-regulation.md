---
id: 12-production/licences-and-regulation
title: Protect 4: model and data licences; rules in India, the EU and the US
build: A compliance checklist for a help chat. It reads the licence of every part, finds the rules that reach the app, and says what is done, what is open and how many days are left for the rest.
minutes: 18
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["open-weights"]
widget: licences-and-regulation
sources:
  - EU AI Act, Regulation (EU) 2024/1689 | https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng | opened 2026-12-26
  - Digital Omnibus on AI, Regulation (EU) 2026/1744 | https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng | 2026-07-24
  - European Commission, Guidelines on the transparency obligations of Article 50 | https://digital-strategy.ec.europa.eu/en/library/guidelines-transparency-obligations-providers-and-deployers-ai-systems | 2026-07-20
  - GDPR, Regulation (EU) 2016/679 | https://eur-lex.europa.eu/eli/reg/2016/679/oj | opened 2026-12-26
  - India, Digital Personal Data Protection Act, 2023 | https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf | opened 2026-12-26
  - India, Digital Personal Data Protection Rules, 2025 | https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf | 2025-11-14
  - India, AI Governance Guidelines | https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf | 2025-11-05
  - Colorado, SB26-189 | https://leg.colorado.gov/bills/sb26-189 | opened 2026-12-26
  - Colorado, SB26-189, signed act | https://leg.colorado.gov/bill_files/116489/download | 2026-05-14
  - X.AI v. Weiser, joint motion to stay enforcement | https://storage.courtlistener.com/recap/gov.uscourts.cod.253513/gov.uscourts.cod.253513.22.0.pdf | 2026-04-24
  - X.AI v. Weiser, order granting the stay (copy) | https://docs.reclaimthenet.org/xai-v-weiser-minute-order-stay-april-2026.pdf | 2026-04-27
  - FTC Act, 15 U.S.C. 45 | https://www.law.cornell.edu/uscode/text/15/45 | opened 2026-12-26
  - NIST, AI Risk Management Framework | https://www.nist.gov/itl/ai-risk-management-framework | opened 2026-12-26
  - Apache License 2.0 | https://www.apache.org/licenses/LICENSE-2.0.txt | opened 2026-12-26
  - Llama 4 Community License | https://raw.githubusercontent.com/meta-llama/llama-models/main/models/llama4/LICENSE | opened 2026-12-26
  - CC BY-NC 4.0, legal code | https://creativecommons.org/licenses/by-nc/4.0/legalcode.txt | opened 2026-12-26
---

A shop in Bengaluru puts a help chat on its website. It answers questions about orders. It sees names and order numbers. Customers write from India, from Germany and from Colorado. It works, and somebody asks: "Are we allowed to do this?"

Two kinds of text answer that. A **licence** says what the owner of a model or a data set lets you do with it. A **law** says what you owe the people who use your app. An engineer cannot replace a lawyer. An engineer can bring the lawyer a short, correct list. You build that list.

**This is not legal advice.** We read the texts named here on 26 December 2026 and shortened them to one line each. That loses exceptions. We picked the rules that a chat like this meets first. Copyright, consumer, tax and employment law are missing, and so are most countries.

### What runs on this page

- **The shop is invented.** So are its two fine-tuned models.
- **The licences, laws and dates are real.** They sit in a small table, and each row names its source.
- **The code filters the table.** It understands no law, and no model is asked.

## Predict

The shop has no office, no server and no employee in Europe. Some customers live in Germany.

<predict-q id="p-reach" kind="choice">

Must its chat tell the German customers that they are talking to an AI system?

- No, EU law ends at the EU's border
- Only once it opens an office there
- <span data-correct>Yes, since August 2026</span>

<div slot="reveal">

**Yes.** The EU's AI Act names providers "irrespective of whether those providers are established or located within the Union or in a third country". The duty to tell people applies since 2 August 2026. It falls away only where the AI is obvious.

So "where is our company?" is the wrong first question. Ask where the users are.

</div>
</predict-q>

## Play

1. Start as it is. How many duties are due today?
2. Take the **EU** away from the users. What remains, and why does India stay when you remove India too?
3. Put everything back. Change the purpose to **sort job applications**. Nobody touched the model. What is new?
4. Keep that and move the day forward.
5. Choose the model that was trained on **alpaca**. Which part stops you?

<rule-lab id="lab"></rule-lab>

The player asks four questions about your app.

<flow-player flow="four-questions" input-from="#lab" title="Four questions to a checklist"></flow-player>

## The idea

<figure class="hand-note">
<svg viewBox="0 0 460 208" role="img" aria-label="Four questions. One, whose parts are inside: model, data, the data's data. Two, where are the users, and where are we. Three, what does it decide, and about whom. Four, from which day, and what is the proof. The third is marked.">
  <text x="14" y="32" font-size="20">1  whose parts are inside?</text>
  <text x="44" y="54" font-size="16" class="soft">the model, its data, and that data's source</text>
  <text x="14" y="86" font-size="20">2  where are the users? where are we?</text>
  <text x="14" y="122" font-size="20">3  what does it decide about people?</text>
  <path class="ink hl" d="M12 130 Q170 137 334 129"/>
  <text x="44" y="150" font-size="16" class="soft">the same model, another purpose, another law</text>
  <text x="14" y="184" font-size="20">4  from which day, and what is the proof?</text>
</svg>
</figure>

**1. Whose parts are inside?** Downloading is not owning. Every model and every data set comes with terms, and they fall into four groups:

| Group | Example | What to look for |
|---|---|---|
| Open source licence | Apache 2.0 | Keep the licence text and the notices when you pass it on |
| [[Share-alike|share-alike]] | CC BY-SA | Your changed version carries the same licence |
| Non-commercial | CC BY-NC | Not for "commercial advantage or monetary compensation" |
| The maker's own licence | Llama 4, Kimi K2 | A limit on users or revenue, a name you must show, a list of banned uses |

"[[Open weights|open-weights]]" says that you can download the model. It does not say which group it is in.

If you call a hosted model there is no model licence to read. The vendor's terms take its place.

**2. Where?** Laws reach you in two ways: through the people you serve, and through the place where you work. India's data law covers data processed in India, *and* processing abroad when you offer goods or services to people in India. The Act also has an exemption, in section 17(1)(d), for data of people outside India that someone in India processes under a contract with someone outside India. Most duties then drop, though security and responsibility stay. Whether a sale to a German customer counts is a question for a lawyer, and our table ignores the exemption.

**3. What does it decide?** The EU's AI Act does not judge a model by its size. It judges the *use*. Answering a question about a parcel brings a few light duties. Sorting job applications is on its list of [[high-risk|high-risk-ai]] uses, and brings heavy ones.

<predict-q id="p-model" kind="choice">

The shop swaps its large model for a tiny one with a tenth of the parameters. The chat still answers questions about orders. What happens to the list of duties?

- It gets shorter
- <span data-correct>Nothing</span>
- It gets longer

<div slot="reveal">

**Nothing.** The chat still talks to people, still writes text and still sees names. The makers of large general models have duties of their own, but those are theirs. The licence is different: a new model is a new licence to read.

</div>
</predict-q>

**4. From which day, with what proof?** Laws start in stages. A list without dates makes you panic about 2027 and miss August 2026. And "we do that" is not proof. A screenshot, a signed contract and a link are.

One more pair of words. In the AI Act the [[provider|ai-provider]] develops an AI system, or has it developed, and offers it or puts it to use under its own name. The [[deployer|ai-deployer]] uses one under its authority. If you build a chat on a rented model and put your shop's name on it, then you are the provider *of the chat*. The model's maker is not.

## Code along

### Step 1: read one licence

`LICENCES` holds the terms as small facts. `use` is what you plan. Fill in the two tests that can stop you.

<py-cell id="s1-licence" title="Step 1 · from terms to a verdict" uses="rule_desk">
<script type="text/x-python" data-part="starter">
def read_licence(licence, use):
    terms, found = LICENCES[licence], []
    if ____:                                               # you sell, and the terms forbid it
        found.append("stop: not for commercial use")
    limit = terms.get("ask_above", float("inf"))           # no limit written: infinity
    if ____:                                               # more users than the limit
        found.append("ask: get a licence from the owner first")
    if terms.get("no_rival"):
        found.append("ask: do the terms allow training with this output?")
    if "do" in terms:
        found.append("do: " + terms["do"])
    return found

for name in LICENCES:
    print(f"{name:<26}", read_licence(name, APP))
</script>
<script type="text/x-python" data-part="solution">
def read_licence(licence, use):
    terms, found = LICENCES[licence], []
    if use["sells"] and not terms["sell"]:                 # you sell, and the terms forbid it
        found.append("stop: not for commercial use")
    limit = terms.get("ask_above", float("inf"))           # no limit written: infinity
    if use["monthly_users"] > limit:                       # more users than the limit
        found.append("ask: get a licence from the owner first")
    if terms.get("no_rival"):
        found.append("ask: do the terms allow training with this output?")
    if "do" in terms:
        found.append("do: " + terms["do"])
    return found

for name in LICENCES:
    print(f"{name:<26}", read_licence(name, APP))
</script>
<script type="text/x-python" data-part="check">
_shop, _hobby = APP, {**APP, "sells": False}
_stop = lambda name, use: any(x.startswith("stop") for x in read_licence(name, use))
_ask = lambda n: any("get a licence" in x for x in read_licence("Llama 4", {**APP, "monthly_users": n}))
assert _stop("CC-BY-NC-4.0", _shop), "The shop sells things, and CC-BY-NC-4.0 has sell = False. That must give a 'stop'. Test use['sells'] and not terms['sell']."
assert not _stop("CC-BY-NC-4.0", _hobby), "Someone who sells nothing may use CC-BY-NC-4.0. Your test must look at use['sells'] too, not only at the terms."
assert not _stop("Apache-2.0", _shop), "Apache-2.0 allows selling. Only stop when terms['sell'] is False."
assert not _ask(40_000), "40,000 users are far below the limit of 700 million. Ask only when use['monthly_users'] > limit."
assert _ask(700_000_001), "More than 700 million monthly users: the Llama 4 licence says that you must request one."
assert not _ask(700_000_000), "The licence says 'greater than 700 million'. Exactly 700 million is not greater. Use >."
</script>
<div data-hint>The first test needs both sides: <code>use["sells"]</code> and <code>terms["sell"]</code>.</div>
<div data-hint>"Greater than 700 million" is <code>use["monthly_users"] &gt; limit</code>.</div>
</py-cell>

The real Llama 4 limit counts users in the month before *that model's release*, not today's. This is what "one line each" loses. Read the paragraph before you rely on the line.

### Step 2: look inside the parts

The shop's team made two versions of a small model. Both start from gpt-oss-120b, under Apache 2.0. One was trained further on the data set dolly, the other on alpaca. Walk down to every source.

<py-cell id="s2-parts" title="Step 2 · everything it was made from" uses="rule_desk" needs="s1-licence">
<script type="text/x-python" data-part="starter">
def all_parts(item):
    parts = [item]
    for source in item.get("made_from", []):
        parts += ____                      # the source, and everything it was made from
    return parts

def problems(item, use):
    return [(part["name"], line) for part in all_parts(item)
            for line in read_licence(part["licence"], use) if not line.startswith("do")]

for model in (TUNED_CLEAN, TUNED_MIXED):
    print(model["name"], "says", model["licence"])
    print("   inside:  ", [p["name"] for p in all_parts(model)])
    print("   problems:", problems(model, APP))
</script>
<script type="text/x-python" data-part="solution">
def all_parts(item):
    parts = [item]
    for source in item.get("made_from", []):
        parts += all_parts(source)         # the source, and everything it was made from
    return parts

def problems(item, use):
    return [(part["name"], line) for part in all_parts(item)
            for line in read_licence(part["licence"], use) if not line.startswith("do")]

for model in (TUNED_CLEAN, TUNED_MIXED):
    print(model["name"], "says", model["licence"])
    print("   inside:  ", [p["name"] for p in all_parts(model)])
    print("   problems:", problems(model, APP))
</script>
<script type="text/x-python" data-part="check">
_n = [p["name"] for p in all_parts(TUNED_MIXED)]
assert "alpaca" in _n, "alpaca is missing. Add every source in made_from."
assert "text-davinci-003 answers" in _n, f"You found {_n}. alpaca was itself made from something: the answers of a vendor's model. Call all_parts(source), so that each source brings its own sources."
assert len(_n) == 4, f"Four parts, each once. You found {len(_n)}: {_n}."
assert problems(TUNED_CLEAN, APP) == [], "The clean model has nothing to stop or ask. Did step 1 pass its check?"
assert len(problems(TUNED_MIXED, APP)) == 2, "Two findings: alpaca may not be used commercially, and it holds a vendor's output."
</script>
<div data-hint>A source is an item too. The function that opens an item is the one you are writing.</div>
<div data-hint><code>all_parts(source)</code> returns a list with the source and everything below it.</div>
</py-cell>

Both models carry the label Apache-2.0. The label tells you what the last person in the chain wrote. **It cannot give away rights that this person did not have.**

### Step 3: which rules reach the app?

Each row of `RULES` has a place in `where` and a condition in `needs`. `true_of(app, need)` tests the condition. The app says where its users are, `users_in`, and where the company works, `company_in`.

<py-cell id="s3-reach" title="Step 3 · where, and what it does" uses="rule_desk">
<script type="text/x-python" data-part="starter">
def duties(app):
    places = ____                          # a set: where the users are, and where the company works
    return [rule for rule in RULES
            if rule["where"] in places and ____]           # and the condition is true of this app

for rule in duties(APP):
    print(f"{rule['where']:<9} {rule['since']}  {rule['what']}")
</script>
<script type="text/x-python" data-part="solution">
def duties(app):
    places = app["users_in"] | {app["company_in"]}         # a set: where the users are, and where the company works
    return [rule for rule in RULES
            if rule["where"] in places and true_of(app, rule["needs"])]     # and the condition is true of this app

for rule in duties(APP):
    print(f"{rule['where']:<9} {rule['since']}  {rule['what']}")
</script>
<script type="text/x-python" data-part="check">
_ids = lambda **change: {r["id"] for r in duties({**APP, **change})}
assert "eu-tell" in _ids(), "The EU rules are missing. The company is in India, but some users are in the EU: use app['users_in']."
assert "eu-high" not in _ids(), "A chat about orders is not high-risk. Add the condition: true_of(app, rule['needs'])."
assert "in-notice" in _ids(users_in={"EU"}), "With users only in the EU, the company still processes their data in India, and India's law covers that. Join both: app['users_in'] | {app['company_in']}."
assert not any(i.startswith("gdpr") for i in _ids(personal_data=False)), "Without personal data the GDPR rows drop out. Use true_of with rule['needs']."
assert len(_ids()) == 10, f"This app should meet 10 rows. You found {len(_ids())}."
</script>
<div data-hint>Two sets are joined with <code>|</code>. One place becomes a set with braces: <code>{app["company_in"]}</code>.</div>
<div data-hint>The condition is <code>true_of(app, rule["needs"])</code>.</div>
</py-cell>

Ten rows, and none of them asks which model you use. `company_in` is a shortcut here: the Indian law asks where the data is *processed*.

### Step 4: the checklist

Now the build. Each duty gets a status: `done` if there is proof, `OPEN` if it has started, otherwise the days that are left.

<py-cell id="s4-list" title="Step 4 · done, open, or days left" uses="rule_desk" needs="s3-reach">
<script type="text/x-python" data-part="starter">
def checklist(app, day, proof):
    rows = []
    for rule in duties(app):
        if rule["id"] in proof:
            status = "done"
        elif ____:                         # it applies on this day
            status = "OPEN"
        else:
            status = f"in {____} days"     # a date minus a date has .days
        rows.append((status, rule))
    return rows

proof = {"eu-tell": "first-message.png", "gdpr-notice": "/privacy", "gdpr-contract": "signed 2026-11-02"}
show(checklist(APP, TODAY, proof))
</script>
<script type="text/x-python" data-part="solution">
def checklist(app, day, proof):
    rows = []
    for rule in duties(app):
        if rule["id"] in proof:
            status = "done"
        elif rule["since"] <= day:         # it applies on this day
            status = "OPEN"
        else:
            status = f"in {(rule['since'] - day).days} days"     # a date minus a date has .days
        rows.append((status, rule))
    return rows

proof = {"eu-tell": "first-message.png", "gdpr-notice": "/privacy", "gdpr-contract": "signed 2026-11-02"}
show(checklist(APP, TODAY, proof))
</script>
<script type="text/x-python" data-part="check">
_s = lambda day, proof={}: {r["id"]: status for status, r in checklist(APP, day, proof)}
assert _s(TODAY)["eu-tell"] == "OPEN", "Without proof, a duty that began in August 2026 is OPEN. Compare rule['since'] <= day."
assert _s(TODAY)["in-notice"] == "in 138 days", f"From 26 December 2026 to 13 May 2027 there are 138 days. You show '{_s(TODAY)['in-notice']}'. Take (rule['since'] - day).days."
assert _s(date(2027, 5, 13))["in-notice"] == "OPEN", "On the first day itself the duty applies. Use <=, not <."
assert _s(TODAY, {"eu-tell": "x"})["eu-tell"] == "done", "With proof the status is 'done'. Keep the first test."
</script>
<div data-hint>Dates compare like numbers: <code>rule["since"] &lt;= day</code>.</div>
<div data-hint><code>(rule["since"] - day).days</code> is a whole number. The brackets matter.</div>
</py-cell>

Three done, four open, three with 138 days left. That fits on one page, and every line has a source a lawyer can check. The four open lines need no lawyer to begin: marking, a training note, a plan for a breach, and an honest sales page.

## Break it

<break-it id="b1">

**Experiment 1: one new feature.** The chat works well. The team points the same assistant at the shop's inbox for job applications, to rank them. Applicants live in India, the EU and Colorado. Today is 26 December 2026.

<predict-q id="b1-p" kind="number" answer="6">

The new purpose brings new duties. In how many days does the first of them start?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · the same model, another purpose" uses="rule_desk">
<script type="text/x-python" data-part="starter">
hiring = {**APP, "purpose": "sort job applications"}
before = {rule["id"] for rule in duties(APP)}

for status, rule in checklist(hiring, TODAY, {}):
    if rule["id"] not in before:
        print(status, "·", rule["where"], "·", rule["what"], "·", rule["source"])
</script>
</py-cell>

<div slot="why">

**Six.** Colorado's law starts on 1 January 2027. It covers systems that materially influence a decision about work, loans, housing, insurance and a few more. It asks for a notice, an explanation within 30 days of a bad outcome, and, on request, a review by a person as far as that is commercially reasonable. A federal court has put enforcement on hold for now (see the dated box below). Plan for the date anyway: a hold can end.

The EU's rules for high-risk systems follow on 2 December 2027, 341 days away. The AI Act's list names systems "to analyse and filter job applications, and to evaluate candidates". There are exceptions for narrow helper tasks, but not for a system that builds profiles of people. And the GDPR, in force since 2018, already limits decisions "based solely on automated processing" that affect someone seriously.

The model did not change, and neither did the licence. **The purpose is the setting with the largest effect,** and it is often changed in a planning meeting with no engineer in the room.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: change nothing.** The help chat passes its review. All seven duties that apply today have proof. Nobody deploys anything until 1 June 2027.

<predict-q id="b2-p" kind="number" answer="3">

How many lines are OPEN on 1 June 2027?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · only the date moves" uses="rule_desk">
<script type="text/x-python" data-part="starter">
proof = {rule["id"]: "filed" for status, rule in checklist(APP, TODAY, {}) if status == "OPEN"}

for day in (TODAY, date(2027, 6, 1)):
    rows = checklist(APP, day, proof)
    print(day, "open:", [rule["id"] for status, rule in rows if status == "OPEN"])
</script>
</py-cell>

<div slot="why">

**Three.** India's rules on the notice, on security and on breaches start in May 2027. Your tests stay green, because no code changed. The world did.

A review done once is a photograph. Run the checklist on a schedule, like a certificate that expires, and let it warn you 90 days early. The table goes stale too: in July 2026 an amendment moved the EU's high-risk date by more than a year. So each row needs the day on which someone last read the source.

</div>
</break-it>

## In real models

What we expect to last:

- **The use decides, not the model.**
- **Reach follows the users**, and also the place where you work.
- **A chain is as free as its strictest part.**
- **Proof is a file with a date**, not a memory.

<right-now checked="2026-12-26">

| Day | What starts | Where |
|---|---|---|
| since 25 May 2018 | GDPR: notice, contract with processors, breach report within 72 hours | EU |
| since 2 February 2025 | Banned uses, and support for the AI literacy of staff | EU |
| since 2 August 2026 | Tell people that it is an AI. Mark generated content | EU |
| 1 January 2027 | Automated systems in important decisions about people (enforcement on hold) | Colorado |
| 13 May 2027 | Notice, consent, security, breach reports, rights | India |
| 2 December 2027 | High-risk uses in the AI Act's Annex III | EU |

**The EU** changed its own dates. The "Digital Omnibus on AI" of July 2026 moved the high-risk rules from August 2026 to December 2027. Older guides are wrong. Systems already on sale before August 2026 had until 2 December 2026 for the marking. A breach of the transparency or high-risk duties can cost up to 15 million euros or 3% of yearly worldwide turnover, whichever is higher. For small companies it is whichever is lower.

**India** has a data law and no separate AI law. The government's guidelines of November 2025 say that "at this stage, a separate law to regulate AI is not needed given the current assessment of risks". They are voluntary. The data law is not: weak security can cost up to 250 crore rupees (2.5 billion). The rules appeared in the gazette of 13 November 2025, and were signed on the 14th. Their main part starts "eighteen months after the date of publication". **13 May 2027 is our own count** from the gazette date. The rules do not print that day.

**The US:** we found no general federal AI law. An executive order of December 2025 wants a "minimally burdensome national standard" and tells the government to challenge state laws. An order like this does not by itself cancel a state law. The old federal law against "unfair or deceptive acts or practices" covers what you say about your AI.

**Colorado is on hold in court.** In X.AI v. Weiser, an order of 27 April 2026 bars the Attorney General from enforcing the act, or a law that replaces it, for conduct up to 14 days after the court rules on xAI's request for an injunction. We found no such ruling on 26 December 2026. Our Colorado line first came from the legislature's summary. We then compared it with the signed act of 14 May 2026. We have not read the Attorney General's rules under it.

**Licences:** gpt-oss-120b is Apache 2.0. Llama 4 asks for "Built with Llama" on your product, and its use policy withholds the rights to its multimodal models from companies based in the EU. Kimi K2 wants its name shown above 100 million monthly users or 20 million dollars of monthly revenue.

Sources: [AI Act](https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng) · [Omnibus](https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng) · [DPDP Rules](https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf) · [Indian guidelines](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025115685601.pdf) · [SB26-189](https://leg.colorado.gov/bills/sb26-189) · [executive order](https://www.whitehouse.gov/presidential-actions/2025/12/eliminating-state-law-obstruction-of-national-artificial-intelligence-policy/) · [Llama 4](https://raw.githubusercontent.com/meta-llama/llama-models/main/models/llama4/LICENSE)

</right-now>

### A real chain

The alpaca in your code is a real, much copied data set. Its page says CC BY-NC 4.0, and also what it is made of: "52,000 instructions and demonstrations generated by OpenAI's `text-davinci-003` engine". So two texts matter, the licence and the vendor's terms. OpenAI's present agreement forbids, with some exceptions, using output "to develop artificial intelligence models that compete with OpenAI's products and services". Anthropic's commercial terms forbid using the service "to train competing AI models".

Is your small help model a competitor? The code cannot know, so it says "ask". <claim-tag kind="documented"></claim-tag>

**What to do with this as an engineer**

- Write down the source and the licence of each part on the day you download it. A year later nobody remembers.
- Tell people that it is an AI, in the first message, everywhere. It is one sentence, and simpler than checking who sits in the EU.
- Send less. Data that never reaches the model needs no notice, no contract and no breach report. [Guardrails and personal data](#/l/12-production/guardrails-and-personal-data) shows how.
- Put the purpose into the ticket: "ranks job applications", not "adds AI to the inbox".

## Go deeper

### Two rules, one log

How long may you keep the chats? The rules pull in two directions:

- India's rule 8(3) asks you to keep the data and the logs of the processing for **at least** one year. It starts with the others in May 2027.
- The AI Act asks those who use a high-risk system to keep its logs for **at least** six months.
- The GDPR names no number. You may keep personal data no longer than your purpose needs. The number you wrote into your own notice becomes your **at most**.

Write the function that finds the window, or finds that there is none.

<py-cell id="d1-window" title="Go deeper · how long to keep the logs">
<script type="text/x-python" data-part="starter">
def window(demands):
    """demands: (who, 'at least' or 'at most', days). Returns (shortest, longest), or None if they clash."""
    shortest = ____                        # the strictest 'at least'. 0 if there is none
    longest = ____                         # the strictest 'at most'. infinity if there is none
    return (shortest, longest) if ____ else None

india = ("India, rule 8(3)", "at least", 365)
high_risk = ("AI Act, Art. 26(6)", "at least", 183)
notice_30 = ("our privacy notice", "at most", 30)
notice_400 = ("our privacy notice", "at most", 400)

print("high-risk use, notice says 400 days:", window([high_risk, notice_400]))
print("India too:                          ", window([india, high_risk, notice_400]))
print("the notice says 30 days:            ", window([india, notice_30]))
</script>
<script type="text/x-python" data-part="solution">
def window(demands):
    """demands: (who, 'at least' or 'at most', days). Returns (shortest, longest), or None if they clash."""
    shortest = max([days for _, kind, days in demands if kind == "at least"], default=0)
    longest = min([days for _, kind, days in demands if kind == "at most"], default=float("inf"))
    return (shortest, longest) if shortest <= longest else None

india = ("India, rule 8(3)", "at least", 365)
high_risk = ("AI Act, Art. 26(6)", "at least", 183)
notice_30 = ("our privacy notice", "at most", 30)
notice_400 = ("our privacy notice", "at most", 400)

print("high-risk use, notice says 400 days:", window([high_risk, notice_400]))
print("India too:                          ", window([india, high_risk, notice_400]))
print("the notice says 30 days:            ", window([india, notice_30]))
</script>
<script type="text/x-python" data-part="check">
_a, _b = lambda d: ("x", "at least", d), lambda d: ("y", "at most", d)
assert window([_a(183), _a(365), _b(400)]) == (365, 400), f"Two rules say at least 183 and at least 365. Only 365 keeps both, so take the max. You returned {window([_a(183), _a(365), _b(400)])}."
assert window([_a(10), _b(400), _b(90)]) == (10, 90), f"Two rules say at most 400 and at most 90. Only 90 keeps both, so take the min. You returned {window([_a(10), _b(400), _b(90)])}."
assert window([_a(365), _b(30)]) is None, "Keep at least 365 days and at most 30: impossible. Return None."
assert window([_a(365), _b(365)]) == (365, 365), "Exactly 365 days keeps both. Use <=."
assert window([]) == (0, float("inf")), "Without demands anything goes: give max and min a default."
</script>
<div data-hint>For a lower limit the strictest is the largest: <code>max([...], default=0)</code>.</div>
<div data-hint>For an upper limit it is the smallest: <code>min([...], default=float("inf"))</code>. A window exists when <code>shortest &lt;= longest</code>.</div>
</py-cell>

The last case is `None`: no setting of your log store keeps both promises. The ways out are not code. Change what the notice promises. Log less, so that less must be kept. Or process the data of EU customers outside India. Which of these holds is a question for a lawyer, because the GDPR accepts a "legal obligation" as a reason only when it comes from EU law or a member state's law. You found the clash before an auditor did, and that was the engineer's part.

### A gate for changes

Experiment 1 went wrong in a meeting. Put a check where every change passes. Compare the app before and after. A new duty that already applies and has no proof **blocks**. A new duty with a later date goes into the **plan**.

<py-cell id="d2-gate" title="Go deeper · what does this change bring?" uses="rule_desk" needs="s3-reach">
<script type="text/x-python" data-part="starter">
def gate(before, after, day, proof):
    known = {rule["id"] for rule in duties(before)}
    new = [rule for rule in duties(after) if ____]                 # reached by this change, and no proof yet
    block = [rule["id"] for rule in new if ____]                   # applies already
    plan = [rule["id"] for rule in new if rule["id"] not in block]
    return block, plan

hiring = {**APP, "purpose": "sort job applications"}
print("today:      ", gate(APP, hiring, TODAY, {}))
print("in 6 days:  ", gate(APP, hiring, date(2027, 1, 1), {}))

home = {**APP, "users_in": {"India"}}
print("open to EU: ", gate(home, {**home, "users_in": {"India", "EU"}}, TODAY, {"gdpr-notice": "/privacy"}))
</script>
<script type="text/x-python" data-part="solution">
def gate(before, after, day, proof):
    known = {rule["id"] for rule in duties(before)}
    new = [rule for rule in duties(after) if rule["id"] not in known and rule["id"] not in proof]
    block = [rule["id"] for rule in new if rule["since"] <= day]   # applies already
    plan = [rule["id"] for rule in new if rule["id"] not in block]
    return block, plan

hiring = {**APP, "purpose": "sort job applications"}
print("today:      ", gate(APP, hiring, TODAY, {}))
print("in 6 days:  ", gate(APP, hiring, date(2027, 1, 1), {}))

home = {**APP, "users_in": {"India"}}
print("open to EU: ", gate(home, {**home, "users_in": {"India", "EU"}}, TODAY, {"gdpr-notice": "/privacy"}))
</script>
<script type="text/x-python" data-part="check">
_h = {**APP, "purpose": "sort job applications"}
assert gate(APP, APP, TODAY, {}) == ([], []), "Nothing changed, so nothing is new. Leave out the rules in `known`, even when they are open: the checklist reports those."
assert gate(APP, _h, TODAY, {}) == ([], ["eu-high", "co-notice"]), f"Today both new duties are in the future: nothing blocks, two are planned. You returned {gate(APP, _h, TODAY, {})}."
assert gate(APP, _h, date(2027, 1, 1), {}) == (["co-notice"], ["eu-high"]), "On 1 January 2027 Colorado's law applies, so it blocks. Use rule['since'] <= day."
assert gate(APP, _h, date(2027, 1, 1), {"co-notice": "x"}) == ([], ["eu-high"]), "With proof the duty no longer blocks. Leave out the ids in proof."
</script>
<div data-hint>Two conditions for new: not in <code>known</code>, and not in <code>proof</code>.</div>
<div data-hint>It blocks when it applies already: <code>rule["since"] &lt;= day</code>.</div>
</py-cell>

Opening the shop to the EU blocks on five duties at once: tell people, mark the text, support the staff's AI literacy, sign a processor contract, and be ready to report a breach (`eu-tell`, `eu-mark`, `eu-staff`, `gdpr-contract`, `gdpr-breach`). The plan is empty. This is the change that teams forget most easily, because in the code it is one more country in a list.

To make this work in a team, keep the description of the app in a file next to the code: where its users are, where the company works, its purpose, and whether it talks to people, writes text, uses personal data and sells. A pull request that changes the purpose then shows it in the diff, and the gate runs in [CI](#/l/12-production/cicd-canary-and-rollback).

### Provider or deployer?

| You … | Role in the AI Act | What follows for a chat |
|---|---|---|
| build a chat on a rented model, under your name | Provider of the chat, and you use it too | Tell people. Mark the text. You may rely on the marking of the model's maker, but you stay responsible |
| use a finished tool from another company | Deployer | Follow its instructions. Fewer duties, unless the use is high-risk |
| point a general tool at job applications | You can become the provider of a high-risk system (Art. 25) | The heavy list lands on you, not on the tool's maker |
| publish a large model of your own | Provider of a general-purpose model | Documentation, a copyright policy, a public summary of the training data. An openly licensed model without systemic risk owes less documentation |

The data laws have their own pair. The one who decides why and how is the controller (in India, the data fiduciary). The one who works for them is the [[processor|data-processor]]. Your model vendor is usually your processor, and both laws want a contract with it. Read there how long it keeps the chats, where, and whether it trains on them. In India you answer for your processor's mistakes: the Act says the fiduciary is responsible for processing done on its behalf.

### Does the marking duty reach a chat?

Article 50(2) asks providers to mark generated content, *including text*, in a form that software can detect. The Commission's guidelines, published in July 2026 and dated 5 November 2026 in their final text, count out short outputs such as single words and labels, source code, and content that only machines read. A normal answer from a chat is in. Text is hard to mark, and copying can remove the mark. A small shop will use what its vendor provides and write down which method that is. Ask the vendor in writing.

The same guidelines name "helpdesks" among the chatbots that must tell people, and suggest a label: "You are interacting with an AI system".

### Open questions

- **May you train on copyrighted text?** A licence like CC BY-NC only matters where permission is needed, and laws have exceptions. The EU has one for text and data mining from which owners can opt out. Other countries draw the line elsewhere. We did not review court cases, so this page gives no answer.
- **Is a model a "changed version" of its training data?** If it is, share-alike would pass to the model. The licences do not say it in so many words. The version of `read_licence` in the supplied file prints a reminder and does not decide.
- **Who owns the output?** Anthropic's commercial terms say that the customer "owns its Outputs". Whether a copyright exists in such a text at all is another matter, and depends on the country.

### A frame for the rest

NIST, a US standards institute, publishes the AI Risk Management Framework. It is voluntary, and useful as a table of contents. It has four functions:

- **Govern:** who is responsible, and who may say no.
- **Map:** what the system does, for whom, and what can go wrong. Your purpose and places.
- **Measure:** the tests, such as [fairness across groups](#/l/12-production/bias-and-fairness).
- **Manage:** what you do about it, and when you look again. Your checklist and its dates.

On 9 December 2026 NIST published a draft of version 2.0, under a new name. Comments are open until 8 February 2027.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| One strict standard for all users | One product, one test | Some users get notices that their law does not ask for |
| Different behaviour per country | Less friction where the law is light | You must know where a user is, and test each version |
| Apache-type models only | The licence question becomes short | Fewer models to choose from |
| A vendor's hosted model | No model licence, the vendor carries its own duties | Your users' data leaves your house, so you need a contract |
| Logging less | Less to protect, delete and report | Harder [debugging](#/l/12-production/traces) |

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| "The model card says Apache, so it is fine" | The label covers the last step only | Open the pages of the base model and of every data set |
| The checklist is green and out of date | Dates, or the law itself, moved | Store the day each source was last read. Run it weekly |
| "We are not in the EU" | Reach was judged by the office | List the countries of your users from last month |
| The notice says 30 days, the backups say 90 | Someone wrote the notice without asking operations | Search every copy: logs, traces, backups, the vendor |
| A test set full of real chats | Copied from production, never deleted | Look into the folder behind [the feedback loop](#/l/12-production/the-feedback-loop) |
| A language model wrote the checklist | It cites repealed laws or old dates | Open every source, and compare the paragraph |

### Harder exercises

1. Add your own country to `RULES`, with three rows. For each, copy the sentence of the law next to your line. What did your line lose?
2. Give every row a `read_on` date, and let the checklist warn when it is older than 90 days.
3. Take a model you use. Follow `made_from` as far as the public pages go. Where does the trail end?
4. Add children as users. Section 9 of India's Act asks for verifiable consent of a parent. What would your sign-up page have to change?

### Interview questions

**A colleague wants to use an open-weights model in our product. What do you check?**
The licence text itself, not the badge: commercial use, limits on users or revenue, names to show, banned uses. Then what it was trained and fine-tuned on, as far as that is known. Then I write down source, version, licence and date.

**We are a small company in India. Why should we care about the EU AI Act?**
Because it reaches providers in third countries whose systems are used in the Union. A chat with EU customers must say that it is an AI, since August 2026.

**What makes an AI system high-risk in the EU?**
Mostly its use. Annex III lists areas such as hiring, credit, education and insurance. The size of the model does not matter. The rules for that list start on 2 December 2027.

**How do you keep compliance from going stale?**
As a list in the repository with source, date and proof, a scheduled run that warns before a date, and a gate on changes of purpose, place and data.

**Where does the engineer's part end?**
I can say what the system does, which data goes where, and which rules look relevant. Whether an exception applies, and which risk to accept, is for a lawyer and for the business.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A model page says "Apache 2.0". Why is that not the end of the check?

<div slot="answer">

The label covers what the last person added. The base model and every data set have terms of their own, and so do the sources of the data. A chain is as free as its strictest part.

</div>
</recall-q>
<recall-q id="r2">

Which four questions turn an app into a checklist?

<div slot="answer">

Whose parts are inside? Where are the users, and where do we work? What does it decide about people? From which day does each duty apply, and what is the proof?

</div>
</recall-q>
<recall-q id="r3">

Your help chat starts to rank job applications. The model stays the same. What changes?

<div slot="answer">

The purpose, and with it the law. Colorado's rules apply from 1 January 2027, and the EU's high-risk rules from 2 December 2027. The licence and the model are the same.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="eu-ai-act,eu-art50-guidelines,gdpr-text,india-dpdp-act,india-dpdp-rules,india-ai-guidelines,colorado-sb26-189,nist-ai-rmf,llama4-licence,cc-by-nc-4"></res-list>
