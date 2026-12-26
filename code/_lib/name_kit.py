# The name generator of module 2's project: a tokenizer for names, a network over its tokens, a writer and a report.
# It stands on names_lab.py (names, dice), tokenizer.py (count_pairs, merge) and name_net.py (the network).
# In a cell, load all four in this order: uses="names_lab,tokenizer,name_net,name_kit".
# widgets/project-name-generator.js holds a copy of everything here. Plain Python, no packages.
import json
import math
from pathlib import Path

try:                                       # in a terminal; on the page the other files have already run
    from name_net import forward, softmax, train
    from names_lab import HELD, TRAIN, dice, mixed
    from tokenizer import count_pairs, merge
except ImportError:
    pass

END = 0                                     # the byte 0 never occurs in a name. It marks the start and the end


def learn_merges(names, how_many):
    """BPE as in the tokenizer lesson, but each name is its own list, so no pair crosses from one name to the next."""
    lists, merges = [list(name.encode()) for name in names], {}
    for step in range(how_many):
        counts = {}
        for ids in lists:
            for pair, n in count_pairs(ids).items():
                counts[pair] = counts.get(pair, 0) + n
        pair = max(counts, key=counts.get)  # a tie: the pair met first
        merges[pair] = 256 + step
        lists = [merge(ids, pair, 256 + step) for ids in lists]
    return merges


def make_tok(names, how_many):
    """The merges, and the text of every token in use. A token's id is its place in `pieces`."""
    merges = learn_merges(names, how_many)
    text = {b: chr(b) for b in sorted(set("".join(names).encode()))}
    for (a, b), new in merges.items():
        text[new] = text[a] + text[b]
    return {"merges": merges, "pieces": ["."] + list(text.values()), "row": {old: i for i, old in enumerate(text, 1)}}


def to_ids(name, tok):
    ids = list(name.encode())
    for pair, new in tok["merges"].items():
        ids = merge(ids, pair, new)
    return [tok["row"][i] for i in ids]


def to_text(ids, tok):
    return "".join(tok["pieces"][i] for i in ids)


def token_examples(names, tok, back=3):
    out = []
    for name in names:
        ids = [END] * back + to_ids(name, tok) + [END]
        out += [(ids[i - back:i], ids[i]) for i in range(back, len(ids))]
    return out


def token_net(size, back=3, dim=3, hidden=16, seed=1):
    """new_net of the MLP lesson, for any number of tokens. With 20 tokens it is the same network."""
    roll = dice(seed)
    small = lambda size: (roll() * 2 - 1) * size
    joined = back * dim
    return {
        "E": [[small(1) for _ in range(dim)] for _ in range(size)],
        "H": [[small(1 / math.sqrt(joined)) for _ in range(joined)] + [0.0] for _ in range(hidden)],
        "O": [[small(0.1) for _ in range(hidden)] + [0.0] for _ in range(size)],
        "bend": True,
    }


def trained(how_many=5, seed=1):
    """The network of the project after one pass over the 800 names, and its tokenizer."""
    tok = make_tok(TRAIN, how_many)
    return train(token_net(len(tok["pieces"]), seed=seed), token_examples(TRAIN, tok)), tok


def surprise(net, tok, names):
    """The total of -log(p) over all tokens of these names, end marks included, and the number of tokens."""
    data = token_examples(names, tok)
    return sum(-math.log(forward(net, context)[2][answer]) for context, answer in data), len(data)


def letters(names):
    return sum(len(name) + 1 for name in names)             # one end mark for each name


def warmer(probs, temperature):
    """Below 1 the likely tokens get more, above 1 the unlikely ones do."""
    if temperature == 1:
        return probs
    return softmax([math.log(p) / temperature for p in probs])


def pick_id(probs, r):
    edge = 0
    for i, p in enumerate(probs):
        edge += p
        if r < edge:
            return i
    return probs.index(max(probs))


def write(net, tok, roll, temperature=1, limit=20):
    """One new name, token by token."""
    before, out = [END] * 3, []
    while len(out) < limit:
        token = pick_id(warmer(forward(net, before)[2], temperature), roll())
        if token == END:
            break
        out.append(token)
        before = before[1:] + [token]
    return to_text(out, tok)


def save_folder(folder, net, tok, probe):
    """Three files. The probe is a name with the surprise it has today: anybody who opens the folder can check it."""
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    merges = [[a, b, new] for (a, b), new in tok["merges"].items()]        # JSON has no tuples as keys
    old_ids = list(tok["row"])
    (folder / "tokenizer.json").write_text(json.dumps({"merges": merges, "pieces": tok["pieces"], "old_ids": old_ids}))
    (folder / "model.json").write_text(json.dumps(net))
    (folder / "probe.json").write_text(json.dumps({"name": probe, "surprise": surprise(net, tok, [probe])[0]}))


def read_folder(folder):
    """The network, the tokenizer and the probe, as they lie there. Nothing is checked."""
    raw, net, probe = (json.loads((Path(folder) / f"{name}.json").read_text()) for name in ("tokenizer", "model", "probe"))
    tok = {"merges": {(a, b): new for a, b, new in raw["merges"]}, "pieces": raw["pieces"],
           "row": {old: i for i, old in enumerate(raw["old_ids"], 1)}}
    return net, tok, probe


def report(made, known):
    """What a list of written names is worth. `known`: the names the model was trained on."""
    known = set(known)
    n = len(made)
    return {
        "follow the rule": sum(not mixed(name) and name != "" for name in made) / n,
        "copied": sum(name in known for name in made) / n,
        "different": len(set(made)) / n,
        "usable": len({name for name in made if name and not mixed(name) and name not in known}) / n,
    }
