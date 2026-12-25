"""Supplied for the lesson 8-building/when-not-to-use-an-llm: commit subjects for a
release-notes tool, with the answers a person chose.

A cell loads this file with uses="commit_notes". A script imports it. Standard library only.

The task. For every commit subject (the first line of a commit message) the tool needs:

  ticket   the ticket id written in the subject, or None            an exact value
  label    the section of the release notes it belongs in           one of four fixed labels
  note     one sentence a user of the product can read              new text

Every line in this file was written for this course. None comes from a real repository.
TRAIN and TEST were written separately, and no TEST subject is a copy of a TRAIN line:
a classifier tested on its own training lines would look better than it is.

The test was not written blind. The first 24 free-form test subjects gave the lesson's classifier
23 right, so 8 of them were swapped for harder ones. Scores on TEST show how the methods behave.
They are not a clean estimate for another repository.
"""
import re

LABELS = ["fix", "feat", "docs", "chore"]
SECTION = {"fix": "Fixes", "feat": "New", "docs": "Documentation", "chore": "Maintenance"}

# The labelling policy, which every label below follows:
#   fix    the product did something wrong and this commit makes it right
#   feat   a user can do something they could not do before
#   docs   only words for people change: readme, guides, API reference, comments
#   chore  nothing a user can see: dependencies, tests, CI, refactoring, lint
# A commit that fixes a mistake inside the docs is docs. A commit that adds tests is chore.

# ----- 200 labelled subjects with no prefix: what the classifier learns from -----------------

_FIX = """fix crash when cart is empty
fix null pointer in coupon validation
handle missing user id in session lookup
prevent double charge on payment retry
correct rounding error in tax total
fix race condition in order queue worker
stop sending duplicate confirmation emails
resolve timeout when exporting large reports
fix wrong currency symbol on invoice page
login no longer fails for emails with a plus sign
fix memory leak in image resize worker
avoid division by zero in discount calculator
correct off by one error in pagination
fix broken link in password reset email
search returned stale results after reindex
fix 500 error when address has no postcode
restore missing index on orders table
handle empty response from shipping api
fix date parsing for non english locales
cart total was wrong after removing an item
fix infinite loop in retry handler
prevent crash on malformed webhook payload
correct timezone bug in delivery estimate
fix flaky upload when file name has spaces
do not log out users on token refresh
fix incorrect stock count after refund
repair broken csv export for orders
fix regression in checkout address form
handle unicode names in shipping label
fix typo that broke the coupon regex
stop webhook from firing twice
fix deadlock in inventory sync job
correct wrong status code for expired session
session expired too early on mobile
fix overflow in order id counter
patch sql injection in search filter
fix failing payment when card has no cvv
button stayed disabled after validation error
fix missing await in refund handler
guard against null address in invoice builder
fix wrong sort order in order history
emails were sent to unsubscribed users
fix cache returning another users cart
correct price shown for out of stock items
fix crash on startup when config is missing
hotfix for broken apple pay button
fix encoding bug in exported invoices
resolve error when deleting a saved card
checkout hung when promo code was invalid
fix refund amount for partial returns"""

_FEAT = """add apple pay to checkout
add export orders as csv
support multiple shipping addresses
allow guests to check out without an account
add dark mode to settings page
introduce wishlist for signed in users
add webhook for order shipped event
support promo codes with expiry dates
new endpoint for bulk order status
add two factor login with authenticator app
let users download invoices as pdf
add search filter by price range
implement gift cards
add saved cards to payment page
support upi payments
add order tracking page
allow sellers to schedule discounts
add rate limit headers to public api
introduce saved searches with email alerts
add product reviews with photos
support split payments across two cards
add admin dashboard for refunds
enable push notifications for delivery updates
add language switcher with hindi and tamil
implement reorder button on order history
add subscription plans with monthly billing
support pickup from store
add address autocomplete at checkout
new recommendation carousel on home page
allow partial refunds from admin panel
add sso login with google
support bulk upload of products by csv
add delivery slot picker
introduce loyalty points
add api for seller payouts
users can now edit an order before it ships
add barcode scanner to warehouse app
support invoices in multiple currencies
add export of sales report to excel
implement price drop alerts
add compare view for products
allow customers to cancel from the app
add graphql endpoint for catalog
support gst number on business invoices
add one click reorder
introduce seller ratings
add voice search on mobile
enable cash on delivery for selected pincodes
add audit log for admin actions
customers can now track refunds in the app"""

_DOCS = """update readme with setup steps
document the refund api
fix typo in contributing guide
add examples to webhook docs
clarify env variables in readme
docs for the new rate limits
add architecture diagram to wiki
update changelog for 2.3
explain retry policy in api reference
add docstrings to payment module
correct broken links in docs
write onboarding guide for new engineers
update api reference for orders endpoint
add comment explaining tax rounding
document how to run tests locally
readme add badge and license section
improve wording in error message guide
add faq about failed payments to docs
document deployment steps for staging
update screenshots in user guide
add runbook for payment outages
describe webhook signature check in docs
fix grammar in readme
add code sample for bulk upload
document feature flags
update contributing guide with review rules
add troubleshooting section to readme
note breaking changes in changelog
docs explain how coupons stack
add glossary of order states
rewrite getting started tutorial
add openapi descriptions for cart endpoints
document database schema for orders
update license year
add adr for moving to event queue
clarify comment in retry handler
document on call handover steps
add migration guide for api v2
fix code sample in webhook docs
update readme with docker instructions
add diagram of checkout flow to docs
document rate limit headers
spell out refund states in api docs
add style guide for commit messages
update docs for sso setup
explain search ranking in wiki
add release checklist to docs
correct example response in api reference
docs describe gift card limits
add notes on local setup for windows"""

_CHORE = """bump stripe sdk to 14.2
upgrade node to 22
update dependencies
remove unused imports
refactor cart service into smaller modules
rename order helper functions
add eslint rule for unused vars
clean up old feature flags
speed up ci by caching node modules
move config to env files
bump lodash from 4.17.20 to 4.17.21
delete dead code in checkout
reformat with prettier
upgrade postgres driver
split test suite into parallel jobs
add unit tests for coupon validation
update dockerfile base image
migrate ci from jenkins to github actions
pin python version in ci
refactor payment client to use async
remove deprecated api client
tidy up logging in order worker
bump react to 19
add pre commit hook for lint
increase test coverage for refunds
rename variables for clarity
update gitignore
extract shared validation helpers
upgrade webpack to 5
remove legacy checkout template
simplify retry handler
add integration tests for webhooks
switch linter to ruff
bump version to 2.4.0
regenerate lockfile
clean up dockerfile layers
refactor search query builder
add type hints to invoice module
drop support for node 16
merge duplicate test fixtures
update ci to run on pull requests
move tests next to source files
replace moment with date fns
cache docker layers in ci
remove console logs
upgrade jest to 30
tidy imports in payment module
add makefile targets for lint and test
convert cart service to typescript
bump base image to debian 12"""

_BY_LABEL = {"fix": _FIX, "feat": _FEAT, "docs": _DOCS, "chore": _CHORE}

# Interleaved (fix, feat, docs, chore, fix, ...), so that TRAIN[:40] holds ten of each label.
TRAIN = [(lines[i], label)
         for i in range(50)
         for label, lines in ((k, v.split("\n")) for k, v in _BY_LABEL.items())]

# ----- 40 subjects the tool is tested on -------------------------------------------------------
# The first 16 follow the team's prefix convention. The other 24 do not.

_TEST = [
    ("fix(cart): crash when coupon is empty (PAY-1432)", "fix", "PAY-1432"),
    ("fix: wrong tax on invoices for Kerala SHOP-2210", "fix", "SHOP-2210"),
    ("fix(auth)!: reject expired tokens", "fix", None),
    ("fix: stop duplicate order emails [WEB-907]", "fix", "WEB-907"),
    ("feat(checkout): add UPI autopay (PAY-1501)", "feat", "PAY-1501"),
    ("feat: wishlist sharing by link", "feat", None),
    ("feat(api)!: orders endpoint returns cursor pagination API-77", "feat", "API-77"),
    ("feat(search): filter by brand WEB-915", "feat", "WEB-915"),
    ("docs: explain webhook retries", "docs", None),
    ("docs(readme): add local setup for Windows", "docs", None),
    ("docs: fix typo in refund guide (DOC-12)", "docs", "DOC-12"),
    ("docs(api): add examples for bulk upload", "docs", None),
    ("chore: bump stripe sdk to 15.0", "chore", None),
    ("chore(ci): cache docker layers OPS-301", "chore", "OPS-301"),
    ("chore(deps): upgrade react to 19.1", "chore", None),
    ("chore: add tests for coupon stacking PAY-1440", "chore", "PAY-1440"),

    ("Fix crash on empty wishlist (WEB-921)", "fix", "WEB-921"),
    ("docs search returned nothing for refund WEB-930", "fix", "WEB-930"),
    ("checkout no longer charges twice on retry", "fix", None),
    ("add missing null check in refund handler", "fix", None),
    ("search page was blank on Safari", "fix", None),
    ("npe in cart svc when coupon is null", "fix", None),
    ("Add gift wrapping option at checkout (SHOP-2301)", "feat", "SHOP-2301"),
    ("support net banking payments PAY-1502", "feat", "PAY-1502"),
    ("customers can now pause a subscription", "feat", None),
    ("wishlists can be shared by link", "feat", None),
    ("let users save more than one address", "feat", None),
    ("pay later for orders above 500", "feat", None),
    ("Update README with docker steps", "docs", None),
    ("document the payout api (API-81)", "docs", "API-81"),
    ("fix broken link in contributing guide", "docs", None),
    ("add faq about refunds to the docs", "docs", None),
    ("write down how we rotate api keys", "docs", None),
    ("explain how gift cards expire", "docs", None),
    ("Bump lodash to 4.17.22", "chore", None),
    ("tests for the new wishlist api", "chore", None),
    ("remove dead code from order worker", "chore", None),
    ("refactor invoice builder OPS-310", "chore", "OPS-310"),
    ("add lint rule for unused imports", "chore", None),
    ("silence noisy logs in the test run", "chore", None),
]
TEST = [{"text": t, "label": l, "ticket": k} for t, l, k in _TEST]
PREFIXED = TEST[:16]        # these follow the convention
FREEFORM = TEST[16:]        # these do not

# Subjects that fit none of the four labels well, for the experiments in Go deeper.
OUTSIDE = [
    "wip",
    "address review comments",
    "Merge branch 'main' into feature/upi",
    "rotate leaked api key",
    "make search three times faster",
    "Revert \"feat: wishlist sharing by link\"",
]


def words(text):
    """Lower-case words of a subject. Ticket ids and numbers are dropped: they say nothing about the label."""
    text = re.sub(r"\b[A-Z]{2,5}-\d+\b", " ", text)
    return re.findall(r"[a-z]+", text.lower())


# ----- keyword rules: what people write when the prefix is missing ---------------------------

KEYWORDS = {
    "fix": ["fix", "bug", "crash", "error"],
    "feat": ["add", "support", "new", "allow"],
    "docs": ["readme", "docs", "document", "typo", "guide"],
    "chore": ["bump", "upgrade", "refactor", "remove", "lint", "ci"],
}


def keyword_label(text, keywords=None):
    """The first label one of whose keywords is a word of the subject. No keyword: None."""
    seen = set(words(text))
    for label, listed in (keywords or KEYWORDS).items():
        if seen & set(listed):
            return label
    return None


# ----- the arithmetic of the small classifier --------------------------------------------------

def probabilities(model, text):
    """{label: share} for one subject, adding up to 1. `model` is what the lesson's train() returns:
    {"counts": {label: {word: n}}, "totals": {label: lines}, "vocab": set of words}.

    score(label) = log(share of training lines with this label)
                 + for each known word: log((count of the word under the label + 1)
                                            / (words under the label + size of the vocabulary))
    The + 1 keeps a word never seen under a label from making the score minus infinity.
    A word that is in no training line is skipped: it says nothing about any label.
    The scores are then turned into shares that add up to 1.
    """
    import math
    lines = sum(model["totals"].values())
    size = len(model["vocab"])
    known = [w for w in words(text) if w in model["vocab"]]
    scores = {}
    for label, seen in model["counts"].items():
        if not model["totals"].get(label):
            continue                                   # no training line has this label yet
        n = sum(seen.values())
        scores[label] = math.log(model["totals"][label] / lines) + sum(
            math.log((seen.get(w, 0) + 1) / (n + size)) for w in known)
    top = max(scores.values())
    weights = {label: math.exp(s - top) for label, s in scores.items()}
    whole = sum(weights.values())
    return {label: w / whole for label, w in weights.items()}


# ----- a table of tests for a deterministic function -------------------------------------------

def check_table(fn, cases):
    """Runs fn on every (subject, expected) row and prints one line per row. Returns the number that failed.
    An error in fn is caught and shown beside its row, so one bad row does not hide the others."""
    failed = 0
    for subject, expected in cases:
        try:
            got = fn(subject)
        except NameError:
            raise                                      # an unfilled ____ gap: let the page say so
        except AttributeError as e:
            got = f"AttributeError: {e}. A regex that finds nothing returns None, and None has no .group(). Write: m.group(1) if m else None"
        except Exception as e:                         # any other mistake: show it beside the row
            got = f"{type(e).__name__}: {e}"
        ok = got == expected
        failed += not ok
        print(("ok    " if ok else "WRONG ") + subject + ("" if ok else f"\n        expected {expected}\n        got      {got}"))
    return failed


def tally(decide, examples):
    """{"answered": n, "right": n} for a function that returns a label, or None for "no answer"."""
    got = [(decide(ex["text"]), ex["label"]) for ex in examples]
    return {"answered": sum(g is not None for g, _ in got), "right": sum(g == want for g, want in got)}


# ----- what would be sent to a language model --------------------------------------------------

LABEL_PROMPT = (
    "Label this commit subject for the release notes. Answer with one word: fix, feat, docs or chore.\n"
    "fix: the product did something wrong and this commit makes it right.\n"
    "feat: a user can do something they could not do before.\n"
    "docs: only words for people change: readme, guides, API reference, comments.\n"
    "chore: nothing a user can see: dependencies, tests, CI, refactoring, lint.\n"
    "Commit subject: ")

NOTE_PROMPT = (
    "Rewrite this commit subject as one plain sentence for the customers who read our release notes. "
    "No jargon, no ticket id, and no number that is not in the subject. Answer with the sentence only.\n"
    "Commit subject: ")


def label_in(reply_text):
    """The first of the four labels that appears as a word in a model's reply, or None."""
    for w in re.findall(r"[a-z]+", reply_text.lower()):
        if w in LABELS:
            return w
    return None


# US dollars per million tokens: claude-haiku-5-5, listed as "From $0.10 / input MTok" and
# "From $0.50 / output MTok" on Anthropic's models overview, read on 2026-12-25.
# Used only to turn estimated token counts into dollars. No hosted model is run by this file.
HOSTED_PRICE = {"input": 0.10, "output": 0.50}


def estimate_tokens(text):
    """A rough token count: characters divided by 4, rounded up. Good enough to see the size of a bill."""
    return -(-len(text) // 4)


def llm_cost(subjects, price, prompt=None, tokens_out=2):
    """Dollars for one request per subject: the prompt plus the subject in, a one-word label out.
    Token counts are this course's estimate, not a vendor's count, and leave out any thinking tokens."""
    prompt = LABEL_PROMPT if prompt is None else prompt
    dollars = 0.0
    for s in subjects:
        tokens_in = estimate_tokens(prompt + s)
        dollars += (tokens_in * price["input"] + tokens_out * price["output"]) / 1_000_000
    return dollars
