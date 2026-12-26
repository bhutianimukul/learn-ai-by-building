"""The three prompts of the lesson 9-rag/query-rewriting, and how a reply becomes search queries.

    ask_multi(question)    asks for 3 other wordings of the question        (multi-query)
    ask_hyde(question)     asks for a made-up passage that answers it       (HyDE, hypothetical document embeddings)
    ask_split(question)    asks for its parts, one per line                 (decomposition)
    read_lines(reply, 3)   the first 3 usable lines of a reply

FIRST_PROMPTS have worked examples about a public library, so that nothing of our handbook is given away. We wrote them
and read_lines on 2026-12-26, before the model had answered any of them. PROMPTS are the final ones, written after reading
the replies to the practice questions, and before any held-out question was sent. Standard library only.
"""
import re

ABOUT = "You help people search the staff handbook of a company that runs parcel lockers. "


def _chat(task, examples, question):
    messages = [{"role": "system", "content": ABOUT + task}]
    for asked, reply in examples:
        messages += [{"role": "user", "content": asked}, {"role": "assistant", "content": reply}]
    return messages + [{"role": "user", "content": question}]


def ask_multi(question):
    return _chat(
        "Write the user's question in 3 other ways. Keep the meaning, and use words that the handbook could use. "
        "Write one question per line and nothing else.",
        [("Can I keep a book longer?",
          "How do I renew a loan?\nHow do I extend the return date of a book?\nWhat is the longest loan period?")],
        question)


def ask_hyde(question):
    return _chat(
        "Write a short passage of the handbook that answers the user's question. Write two or three sentences "
        "and nothing else. If you do not know the facts, make them up.",
        [("Can I keep a book longer?",
          "Loans. A member can renew a loan once, by 14 days, from the account page. "
          "A book that another member has reserved cannot be renewed.")],
        question)


def ask_split(question):
    return _chat(
        "If the user asks for more than one thing, write one short question for each thing, one per line. "
        "If the user asks for one thing, repeat the question. Write nothing else.",
        [("Can I keep a book longer, and what does a new card cost?",
          "Can I keep a book longer?\nWhat does a new card cost?"),
         ("Can I keep a book longer?", "Can I keep a book longer?")],
        question)


FIRST_PROMPTS = {"multi": ask_multi, "hyde": ask_hyde, "split": ask_split}


# The final prompts. On the practice questions the worked example of the first ones leaked into the replies: a question about
# SMS came back as "How do I return a book using SMS?". So these two have no example. ask_split stayed as it was.

def ask_multi_final(question):
    return _chat("", [], "Write 3 other ways to ask the question below. Keep its meaning. Copy every code, name and number "
                 f"exactly. Write one question per line and nothing else.\n\nQuestion: {question}")


def ask_hyde_final(question):
    return _chat("", [], "Write a passage of the staff handbook that answers the question below. Write two or three sentences "
                 f"and nothing else.\n\nQuestion: {question}\n\nPassage:")


PROMPTS = {"multi": ask_multi_final, "hyde": ask_hyde_final, "split": ask_split}
LINE = re.compile(r'^\s*(?:(?:[-*•]|\d+[.)])\s+)?["“]?(.*?)["”]?\s*$')      # tools/record.mjs embeds these same lines


def clean(line):
    """Without a bullet, a number or quotes around it."""
    return LINE.match(line).group(1)


def read_lines(reply, most):
    """The first `most` different lines. A line that ends with a colon announces something, so it is dropped."""
    lines = [clean(line) for line in reply.split("\n")]
    return list(dict.fromkeys(line for line in lines if line and not line.endswith(":")))[:most]
