# Supplied for the lesson "What is documented, inferred and not public"
# (13-inside-claude-codex/what-is-documented-and-what-is-not).
#
#   1. SOURCES: what twelve public pages and papers say, each opened on 2026-12-26.
#      `says` is our reading of the page about the topic: yes, no, declines (the maker
#      says it will not tell) or silent (we searched the text and found nothing).
#      `date` is the date printed on the document. None means a living page: no date we
#      could see, and it can change without notice.
#   2. CLAIMS: ten things people say about closed models. The wording is ours.
#   3. Working versions of the functions the lesson builds.
#
# widgets/what-is-documented-and-what-is-not.js holds a copy of 1, 2 and 3. Change both.
# Standard library only.
from datetime import date, timedelta

OPENED = "2026-12-26"

SOURCES = [
    {"id": "thinking-blocks", "title": "Anthropic docs, Thinking blocks", "vendor": "Anthropic", "models": ["*"],
     "topics": ["raw-thinking"], "says": "no", "date": None,
     "quote": "A different model writes the summary, and the thinking model never receives it."},
    {"id": "glossary", "title": "Anthropic docs, Glossary", "vendor": "Anthropic", "models": ["*"],
     "topics": ["temp-0-repeats"], "says": "no", "date": None,
     "quote": "Even with temperature set to 0, the results will not be fully deterministic"},
    {"id": "openai-caching", "title": "OpenAI docs, Prompt caching", "vendor": "OpenAI", "models": ["*"],
     "topics": ["cache-holds-text"], "says": "no", "date": None,
     "quote": "The prompt cache stores key-value (KV) tensors, not the tokens themselves."},
    {"id": "fast-mode", "title": "Anthropic docs, Fast mode", "vendor": "Anthropic", "models": ["*"],
     "topics": ["fast-is-smaller"], "says": "no", "date": None,
     "quote": "Fast mode runs the same model with a faster inference configuration."},
    {"id": "privacy-center", "title": "Anthropic Privacy Center, model training", "vendor": "Anthropic", "models": ["*"],
     "topics": ["api-trains"], "says": "no", "date": "2026-08-18",
     "quote": "By default, we will not use your inputs or outputs from our commercial products"},
    {"id": "gemini-report", "title": "Google, Gemini 2.5 report", "vendor": "Google", "models": ["Gemini 2.5 Pro", "Gemini 2.5 Flash"],
     "topics": ["moe"], "says": "yes", "date": "2025-12-19",
     "quote": "The Gemini 2.5 models are sparse mixture-of-experts (MoE)"},
    {"id": "gpt4-report", "title": "OpenAI, GPT-4 Technical Report", "vendor": "OpenAI", "models": ["GPT-4"],
     "topics": ["size", "moe"], "says": "declines", "date": "2024-03-04",
     "quote": "this report contains no further details about the architecture (including model size)"},
    {"id": "opus-card", "title": "Anthropic, Opus 5.6 and Sonnet 5.6 system card", "vendor": "Anthropic",
     "models": ["Claude Opus 5.6", "Claude Sonnet 5.6"], "topics": ["size", "moe"], "says": "silent", "date": "2026-12-21",
     "quote": ""},
    {"id": "token-counting", "title": "Anthropic docs, Token counting", "vendor": "Anthropic", "models": ["Claude Opus 4.7"],
     "topics": ["more-tokens"], "says": "yes", "date": None,
     "quote": "The same input text produces approximately 30 percent more tokens than on earlier models."},
    {"id": "models-old", "title": "Anthropic docs, Models overview, Opus 4.6 and 4.7 rows", "vendor": "Anthropic", "models": ["Claude Opus 4.7"],
     "topics": ["same-price"], "says": "yes", "date": None,
     "quote": "$5 / MTok"},
    {"id": "models-new", "title": "Anthropic docs, Models overview, latest models", "vendor": "Anthropic", "models": ["Claude Opus 5.6"],
     "topics": ["output-5x"], "says": "yes", "date": None,
     "quote": "$4 / input MTok, $20 / output MTok"},
    {"id": "thinking-page", "title": "Anthropic docs, Thinking", "vendor": "Anthropic", "models": ["*"],
     "topics": ["one-at-a-time"], "says": "yes", "date": None,
     "quote": "Claude writes a response one token at a time"},
]

CLAIMS = [
    {"id": "raw-thinking", "vendor": "Anthropic", "model": "Claude Opus 5.6", "topic": "raw-thinking", "premises": [],
     "text": "The thinking text the API shows is the model's raw thinking."},
    {"id": "temp-0", "vendor": "Anthropic", "model": "any Claude", "topic": "temp-0-repeats", "premises": [],
     "text": "At temperature 0 the same request always gives the same answer."},
    {"id": "cache-text", "vendor": "OpenAI", "model": "any GPT", "topic": "cache-holds-text", "premises": [],
     "text": "The prompt cache keeps a copy of your prompt's text."},
    {"id": "fast-smaller", "vendor": "Anthropic", "model": "Claude Opus 5.6", "topic": "fast-is-smaller", "premises": [],
     "text": "Fast mode quietly gives you a smaller model."},
    {"id": "api-trains", "vendor": "Anthropic", "model": "any Claude", "topic": "api-trains", "premises": [],
     "text": "What you send through the API trains the next model by default."},
    {"id": "gemini-moe", "vendor": "Google", "model": "Gemini 2.5 Pro", "topic": "moe", "premises": [],
     "text": "Gemini 2.5 Pro is a mixture of experts."},
    {"id": "claude-moe", "vendor": "Anthropic", "model": "Claude Opus 5.6", "topic": "moe", "premises": [],
     "text": "Claude Opus 5.6 is a mixture of experts."},
    {"id": "claude-size", "vendor": "Anthropic", "model": "Claude Opus 5.6", "topic": "size", "premises": [],
     "text": "Claude Opus 5.6 has trillions of parameters."},
    {"id": "tokenizer-bill", "vendor": "Anthropic", "model": "Claude Opus 4.7", "topic": "tokenizer-bill",
     "premises": ["more-tokens", "same-price"],
     "text": "Moving from Opus 4.6 to 4.7 raised the bill for sending the same text."},
    {"id": "output-reason", "vendor": "Anthropic", "model": "Claude Opus 5.6", "topic": "output-reason",
     "premises": ["output-5x", "one-at-a-time"],
     "text": "Output costs five times input because writing goes one token at a time."},
]


def covers(source, claim):
    """Is this source about this vendor, this model and this topic?"""
    return (source["vendor"] == claim["vendor"]
            and ("*" in source["models"] or claim["model"] in source["models"])
            and claim["topic"] in source["topics"])


def finding(claim, sources):
    """(label, what the maker says). Statements beat silence, and no source at all is not a finding."""
    said = [s["says"] for s in sources if covers(s, claim)]
    if "yes" in said and "no" in said:
        return ("documented", "conflict")
    for word in ("yes", "no"):
        if word in said:
            return ("documented", word)
    return ("not public", None) if said else ("not checked", None)


def label(claim, sources):
    """finding(), plus inference: every premise must itself be documented for the same vendor and model."""
    found = finding(claim, sources)
    if found[0] == "documented" or not claim["premises"]:
        return found
    proven = [finding({**claim, "topic": p}, sources) == ("documented", "yes") for p in claim["premises"]]
    return ("inferred", None) if all(proven) else found


def known_since(source):
    """A living page proves only what it said on the day it was opened."""
    return source["date"] or OPENED


def label_on(claim, sources, day):
    """The label a careful reader could have given on that day."""
    return label(claim, [s for s in sources if known_since(s) <= day])


def recheck(source, days=30):
    """A dated document does not change. A living page is read again after `days`."""
    if source["date"]:
        return None
    return (date.fromisoformat(OPENED) + timedelta(days=days)).isoformat()


def origin(page, cites):
    """Follow 'according to' links to the page that cites nobody."""
    seen = set()
    while cites.get(page):
        if page in seen:
            return None                 # they cite each other in a circle: no origin
        seen.add(page)
        page = cites[page]
    return page
