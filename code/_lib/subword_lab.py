# Three small tokenizer trainers on one word list, and slices of two real vocabularies.
# Used by "WordPiece, Unigram, normalisation and pre-tokenization". The widget holds a copy of the trainers.
# All three start from letters, not bytes, so that the pieces can be read.
import math
import unicodedata

WORDS = {"hug": 10, "pug": 5, "pun": 12, "bun": 4, "hugs": 5}      # the word list of the Hugging Face course


def count_words(text):
    words = {}
    for w in text.split():
        words[w] = words.get(w, 0) + 1
    return words


def tally(split, words):
    """How often each piece, and each pair of neighbours, occurs."""
    singles, pairs = {}, {}
    for word, n in words.items():
        parts = split[word]
        for p in parts:
            singles[p] = singles.get(p, 0) + n
        for pair in zip(parts, parts[1:]):
            pairs[pair] = pairs.get(pair, 0) + n
    return singles, pairs


def glue(parts, pair):
    """Replace a pair by one piece, everywhere. The mark ## of the right half is dropped."""
    right = pair[1][2:] if pair[1].startswith("##") else pair[1]
    out, i = [], 0
    while i < len(parts):
        if tuple(parts[i:i + 2]) == pair:
            out.append(pair[0] + right)
            i += 2
        else:
            out.append(parts[i])
            i += 1
    return out


def grow(words, size, split, score):
    """BPE and WordPiece are this loop. Only the score differs."""
    vocab = list(dict.fromkeys(p for w in words for p in split[w]))
    merges = []
    while len(vocab) < size:
        singles, pairs = tally(split, words)
        if not pairs:
            break
        best = max(pairs, key=lambda p: score(pairs[p], singles[p[0]], singles[p[1]]))    # a tie: the pair met first
        for w in words:
            split[w] = glue(split[w], best)
        merges.append(best)
        new = glue(list(best), best)[0]
        if new not in vocab:
            vocab.append(new)
    return vocab, merges


def train_bpe(words, size):
    return grow(words, size, {w: list(w) for w in words}, lambda pair, left, right: pair)


def train_wordpiece(words, size):
    marked = {w: [w[0]] + ["##" + c for c in w[1:]] for w in words}
    return grow(words, size, marked, lambda pair, left, right: pair / (left * right))


def encode_bpe(word, merges):
    parts = list(word)
    for pair in merges:
        parts = glue(parts, pair)
    return parts


def encode_wordpiece(word, vocab):
    pieces, start = [], 0
    while start < len(word):
        for end in range(len(word), start, -1):
            piece = ("##" if start else "") + word[start:end]
            if piece in vocab:
                break
        else:
            return ["[UNK]"]
        pieces.append(piece)
        start = end
    return pieces


def best_split(word, logp, longest=16):
    """The split with the highest total score. A character that no piece covers costs 10 more than the worst piece."""
    floor = min(logp.values()) - 10
    best = [(0.0, 0)]
    for end in range(1, len(word) + 1):
        top = None
        for start in range(max(0, end - longest), end):
            score = logp.get(word[start:end], floor if end - start == 1 else None)
            if score is not None and (top is None or best[start][0] + score > top[0] + 1e-9):
                top = (best[start][0] + score, start)          # a tie: the longest last piece
        best.append(top)
    pieces, end = [], len(word)
    while end:
        start = best[end][1]
        pieces.append(word[start:end])
        end = start
    return pieces[::-1], best[-1][0]


def scores_of(counts):
    total = sum(counts.values())
    return {p: math.log(n / total) for p, n in counts.items()}


def loss_of(words, logp):
    """How surprising the word list is under these pieces: lower is better."""
    return -sum(n * best_split(w, logp)[1] for w, n in words.items())


def seed_pieces(words, longest=8):
    counts = {}
    for w, n in words.items():
        for i in range(len(w)):
            for j in range(i + 1, min(len(w), i + longest) + 1):
                counts[w[i:j]] = counts.get(w[i:j], 0) + n
    return counts


def removal_costs(words, counts):
    """For every piece longer than one letter: how much the loss rises if it goes."""
    logp = scores_of(counts)
    now = {w: best_split(w, logp) for w in words}
    costs = {}
    for piece in counts:
        if len(piece) == 1:
            continue                                            # single letters stay, so every word can be spelled
        rest = {p: s for p, s in logp.items() if p != piece}
        costs[piece] = sum(n * (now[w][1] - best_split(w, rest)[1]) for w, n in words.items() if piece in now[w][0])
    return costs


def train_unigram(words, size, share=0.2):
    """Start with every substring, drop the least useful pieces, repeat. Scores are plain substring counts (no EM)."""
    counts = seed_pieces(words)
    while len(counts) > size:
        costs = removal_costs(words, counts)
        if not costs:
            break
        order = sorted(costs, key=lambda p: (round(costs[p], 6), counts[p], p))
        for piece in order[:min(max(1, int(len(counts) * share)), len(counts) - size)]:
            del counts[piece]
    return scores_of(counts)


def bert_clean(text):
    """The normaliser of the uncased BERT models, without its control-character and Chinese rules."""
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


# Slices of two published vocabularies: every piece that can occur in the words named here.
# For these words a slice gives the same answer as the whole file. Taken on 2026-12-26.

# all-MiniLM-L6-v2 (the uncased BERT vocabulary, 30,522 pieces). Words: unhelpful unhappiness resume 25 नमसत
MINILM = set("""u un ##n ##nh ##h ##he ##hel ##e ##el ##l ##lp ##p ##pf ##f ##fu ##ful ##u ##ul ##ha ##a ##ap ##app
##pp ##pi ##pin ##pine ##i ##in ##ine ##ines ##iness ##ne ##nes ##ness ##es ##ess ##s ##ss r re res resume ##su ##sum
##sume ##um ##ume ##m ##me 2 25 ##5 न ##म ##स ##त""".split())

# t5-small (32,000 pieces with a score, plus 100 markers). Scores rounded to 3 decimals. ▁ marks a space.
# Words: ▁unhelpful ▁unhappiness ▁hugs ▁résumé
T5 = {"▁": -2.012, "▁un": -6.925, "u": -6.933, "un": -7.925, "n": -5.738, "h": -7.254, "he": -7.105, "help": -12.151,
      "e": -4.675, "l": -6.139, "p": -7.224, "f": -7.11, "ful": -9.737, "ul": -7.076, "ha": -9.529, "hap": -11.638,
      "a": -4.097, "app": -10.541, "pp": -9.896, "pin": -10.565, "i": -5.47, "in": -6.934, "ine": -9.074,
      "ines": -10.888, "iness": -11.186, "nes": -9.852, "ness": -9.12, "s": -3.903, "▁hug": -12.393, "hugs": -13.466,
      "g": -7.408, "▁ré": -9.802, "r": -6.377, "ré": -10.283, "rés": -11.65, "é": -7.647, "és": -9.423,
      "sum": -10.803, "um": -8.701, "m": -6.375, "mé": -11.013}
