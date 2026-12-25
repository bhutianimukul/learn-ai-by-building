# Supplied: a token counter for the lessons "Subagents" and "Memory" (10-agents).
#
# o200k_base is the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. It first cuts a
# text into chunks with a pattern, about one per word, and no token ever crosses a chunk. So a
# table with the count of every chunk gives the exact count of every text made of them.
#
# The table below was made on 2026-12-26 with js-tiktoken 1.0.21. For every text of the two
# lessons the sum of its chunks was equal to a count of the whole text. A chunk that is not in
# the table is estimated as characters / 4 and noted in GUESSED. The pattern is the ASCII part
# of the original one. Standard library only.
import json
import re

CHUNKS = json.loads(r'''
{
 "words": "API Also Ask BILL Check Customers December Do ERROR Finding Flag GB Give HTTP INFO It Its List Please Quote Read Reply Report Saved Start The This View Write You a after agent an and another answer any anything applies archive are arrived asking assistant at back be before below by call calls check checked code context conversation could create currency customer cut database days delegate did disk do done each earlier emails empty ended every everything example exceeded exists expired export failed fewer file files first flag for from get give graphs have helper here how if in incident index input invoice is it its job jobs key last learned ledger line list log longer looks matched may me memory message minutes name need night nightly no not note notes nothing now of ok old oldest on once one only operations or out outside owns path payroll people per person put queued quota ran read refund refunds releases remember removed replaces reply report reported repository restart restarted returns reviewed rows rule rules run saved search sees server service session sessions short show so spelling started starts status step stock stops stuck support swapped task tax ten text than that the them these this ticket tickets timeout to tone twice up use vendors view was we what when where which who whole why with without words write writes written wrong x yet you your A Bank British Dates Friday January Night Numbers One Since above alert answers archives ask bank because belongs between books broke called calls change channel comma copy day decides else enough entry exceptions filled fix form goes graphs greetings has letters like login mail main matched minute money month more never off office owner owns page percent phone platform printer query question queue ranges read reason released row runs says second services settings shared sign slow something stopped takes team then third thousand three time times two user vault wants web weeks were work about",
 "one": ["You", ".", "{\"", "name", "\":", " \"", "read", "_log", "\",", "description", "Return", ",", ".\",", "input", "_schema", " {\"", "type", "object", "properties", "job", "string", "The", "required", " [\"", "Check", ":", "-export", "-sync", "-index", "-match", "-report", " ", "invoice", "\"}}", "-", "T", "Z", "\n", "=", "Finding", "ledger", "search", "currency", "customer", "refund", "tax", "archive", "stock", "All", ".\n", " {", "jobs", "}.", "delegate", "Give", "task", "Read", "the", "I", "memory", "Files", "command", "enum", "view", "create", "path", "A", " /", "\"},", "about", "One", "text", "_file", "_ticket", "key", "restart", "_job", "Restart", "\n\n", "From", "List", "What", "?", "export", "/config", ".py", "EXPORT", "_TIMEOUT", " =", "Sum", "Invoices", "Note", "Something", "Your", ".md", " (", "):", "/vendors", "/database", "/calendar", "/team", " \"/", "how", "Put", "Saved", "saved", "/export", "timeout", "rules", "Payroll", ".\n\n", "This", "Not", "Two", "Use", "Nothing", "Finance", ".\n\n\n", "login", ")"],
 "two": [" job's", "\"}},", "\"]}}", "-rates", "-digest", "-cleanup", "-forecast", "=invoice", "=ok", "payroll", "=ledger", "=search", "=currency", "=customer", "=refund", " Flagged", "=tax", "=archive", "=stock", ".\"}}", " outlive", "\"]},", "memories", "_MINUTES", "BILL", "/reviews", "/incident", "/language", "/reports", "-timeout", "/payroll", " Stopped", "/bank"],
 "three": ["=payroll", " payslips", "/dashboards"]
}
''')

TOKENS_OF = {" " + word: 1 for word in CHUNKS["words"].split()}
for _n, _name in enumerate(("one", "two", "three"), 1):
    TOKENS_OF.update(dict.fromkeys(CHUNKS[_name], _n))

CHUNK = re.compile(r"[^\r\nA-Za-z0-9]?[A-Z]*[a-z]+(?:'(?i:s|t|re|ve|m|ll|d))?|[^\r\nA-Za-z0-9]?[A-Z]+[a-z]*(?:'(?i:s|t|re|ve|m|ll|d))?"
                   r"|[0-9]{1,3}| ?[^\sA-Za-z0-9]+[\r\n/]*|\s*[\r\n]+|\s+(?!\S)|\s+")
GUESSED = set()      # chunks that were not in the table


def count_tokens(text):
    """Tokens in a text by o200k_base, looked up chunk by chunk. Unknown chunks: characters / 4."""
    total = 0
    for chunk in CHUNK.findall(text):
        if chunk.isdigit():                      # one to three digits are always one token
            total += 1
        elif chunk in TOKENS_OF:
            total += TOKENS_OF[chunk]
        else:
            GUESSED.add(chunk)
            total += -(-len(chunk) // 4)
    return total
