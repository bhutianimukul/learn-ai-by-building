# Supplied for the lesson "Licences and regulation" (12-production/licences-and-regulation).
#
# A SMALL, INCOMPLETE table of licence terms and legal duties, for one kind of app: a help chat. We read the texts on
# 26 December 2026 and wrote each entry as one short line. It is a teaching aid, not legal advice, and not a list of
# everything that applies to you. The code only filters this table. It understands no law.
#
# Where each entry comes from is in its last field. Standard library only.
from datetime import date

TODAY = date(2026, 12, 26)

# ---------- licences: what the text asks for ----------
#   sell          may the thing be used "for commercial advantage"?
#   ask_above     more monthly users than this on the model's release date: ask the owner for a licence first
#   show_above    more monthly users than this: show the name of the model in your product
#   share_alike   if you pass on a changed version, it must carry the same licence
#   no_rival      you may not use it to build a competing model
LICENCES = {
    "Apache-2.0": {"sell": True, "do": "keep the licence text and notices when you pass it on"},
    "CC-BY-SA-3.0": {"sell": True, "share_alike": True, "do": "name the authors"},
    "CC-BY-NC-4.0": {"sell": False},
    "Llama 4": {"sell": True, "ask_above": 700_000_000, "do": "show “Built with Llama”"},
    "Kimi K2": {"sell": True, "show_above": 100_000_000, "do": "keep the copyright notice"},
    "output of a vendor's model": {"sell": True, "no_rival": True},
}

# Real things and the licence on their own page. "made_from" is what went into them.
GPT_OSS = {"name": "gpt-oss-120b", "licence": "Apache-2.0"}
LLAMA_4 = {"name": "Llama 4", "licence": "Llama 4"}
DOLLY = {"name": "databricks-dolly-15k", "licence": "CC-BY-SA-3.0"}
ALPACA = {"name": "alpaca", "licence": "CC-BY-NC-4.0",
          "made_from": [{"name": "text-davinci-003 answers", "licence": "output of a vendor's model"}]}
# Two invented fine-tuned models: open weights, trained further on a public data set.
TUNED_CLEAN = {"name": "our-help-model-a", "licence": "Apache-2.0", "made_from": [GPT_OSS, DOLLY]}
TUNED_MIXED = {"name": "our-help-model-b", "licence": "Apache-2.0", "made_from": [GPT_OSS, ALPACA]}

# ---------- the app of the lesson ----------
# A customer in Colorado is in the US too: federal law and state law both reach the app.
APP = {"company_in": "India", "users_in": {"India", "EU", "US", "Colorado"},
       "purpose": "answer questions about orders", "talks_to_people": True, "makes_text": True,
       "personal_data": True, "sells": True, "monthly_users": 40_000}

# Three purposes that Annex III of the AI Act lists as high-risk. Colorado's law covers decisions about work, loans and
# education too, but it draws its lines differently. We treat the two as one list, which is a simplification.
SENSITIVE = {"sort job applications", "decide who gets a loan", "grade students"}


# ---------- duties ----------
def _rule(id, where, since, needs, what, proof, source):
    return {"id": id, "where": where, "since": since, "needs": needs, "what": what, "proof": proof, "source": source}


RULES = [
    _rule("eu-tell", "EU", date(2026, 8, 2), "talks_to_people", "Tell people that they are talking to an AI system",
          "screenshot of the first message", "AI Act, Art. 50(1)"),
    _rule("eu-mark", "EU", date(2026, 8, 2), "makes_text", "Mark generated text so that software can detect it",
          "the vendor's marking, or why the duty does not apply", "AI Act, Art. 50(2)"),
    _rule("eu-staff", "EU", date(2025, 2, 2), None, "Support the AI literacy of the staff who run it",
          "a short training note", "AI Act, Art. 4"),
    _rule("eu-high", "EU", date(2027, 12, 2), "sensitive", "Everything for high-risk systems: tests, logs, human oversight",
          "a conformity file", "AI Act, Art. 6(2), Annex III"),
    _rule("gdpr-notice", "EU", date(2018, 5, 25), "personal_data", "Say what you collect, why, how long, and who receives it",
          "link to the privacy notice", "GDPR, Art. 13"),
    _rule("gdpr-contract", "EU", date(2018, 5, 25), "personal_data", "A contract with everyone who processes the data for you",
          "signed contract with the model vendor", "GDPR, Art. 28"),
    _rule("gdpr-breach", "EU", date(2018, 5, 25), "personal_data", "Report a breach within 72 hours, where feasible",
          "a runbook with a name in it", "GDPR, Art. 33"),
    _rule("in-notice", "India", date(2027, 5, 13), "personal_data", "A notice of its own, with an itemised list of the data",
          "text of the notice", "DPDP Rules, rule 3"),
    _rule("in-safe", "India", date(2027, 5, 13), "personal_data", "Reasonable security, and a contract with processors",
          "access list and the contract", "DPDP Act, s. 8, and rule 6"),
    _rule("in-breach", "India", date(2027, 5, 13), "personal_data", "Tell every affected person, and the Board within 72 hours",
          "a runbook with a name in it", "DPDP Rules, rule 7"),
    _rule("co-notice", "Colorado", date(2027, 1, 1), "sensitive", "Notice, a reason after a bad outcome, and review by a person",
          "text of the notice and the review path", "SB26-189"),
    _rule("us-honest", "US", date(1938, 3, 21), None, "No deceptive claims about what it does or where the data goes",
          "the sales page, checked against the system", "FTC Act, 15 U.S.C. 45"),
]


def true_of(app, need):
    """Is the condition of a rule true of this app?"""
    if need is None:
        return True
    if need == "sensitive":
        return app["purpose"] in SENSITIVE
    return app[need]


# ---------- working versions of what the lesson builds ----------

def read_licence(licence, use):
    """What the terms mean for this use: a list of lines that start with 'stop', 'ask' or 'do'."""
    terms, found = LICENCES[licence], []
    if use["sells"] and not terms["sell"]:
        found.append("stop: not for commercial use")
    if use["monthly_users"] > terms.get("ask_above", float("inf")):
        found.append("ask: get a licence from the owner first")
    if use["monthly_users"] > terms.get("show_above", float("inf")):
        found.append("do: show the model's name in the product")
    if terms.get("no_rival"):
        found.append("ask: do the terms allow training with this output?")
    if terms.get("share_alike"):
        found.append("do: if you publish a changed version, use the same licence")
    if "do" in terms:
        found.append("do: " + terms["do"])
    return found


def all_parts(item):
    """The item and everything it was made from, at every depth."""
    parts = [item]
    for source in item.get("made_from", []):
        parts += all_parts(source)
    return parts


def duties(app):
    """The rules that reach this app, whatever their date: where its users are, and where the company works."""
    places = app["users_in"] | {app["company_in"]}
    return [r for r in RULES if r["where"] in places and true_of(app, r["needs"])]


def checklist(app, day, proof):
    """Each duty with a status: done, OPEN, or the days that are left."""
    rows = []
    for rule in duties(app):
        if rule["id"] in proof:
            status = "done"
        elif rule["since"] <= day:
            status = "OPEN"
        else:
            status = f"in {(rule['since'] - day).days} days"
        rows.append((status, rule))
    return rows


def show(rows):
    """Print a checklist."""
    for status, rule in rows:
        print(f"{status:<12} {rule['where']:<9} {rule['what']}\n{'':<23}{rule['source']}. Proof: {rule['proof']}")
