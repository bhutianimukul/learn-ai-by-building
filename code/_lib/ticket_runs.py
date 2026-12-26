"""What a small language model answered to the 180 DEV and HELD messages of tickets.py, and the code around it.

RECORDED (jobs: recordings/classify-*.json; nothing in RUNS was written by hand)
    REPLIES[name][id]     the category in the reply, or None. Names: "names", "guide", "pack" (guide, ten in one request)
    SCORES[id]            six numbers for the prompt "guide", in the order of LABELS: the model's raw score for the first
                          token of each category, before any word is chosen. The higher of "billing" and "Billing", and so on.

COMPUTED from the recording by the lesson's script, and kept here for the cells and the widget
    REPLIES["names, shifted"], TEACHER (shifted labels for DEV + EXTRA), REPLIES["small"] (the classifier on HELD)

SUPPLIED, working versions of what the lesson builds
    cache_key, sort_night                  each different text is sent once
    matrix, recall, precision, right       the table and what is read from it
    averages, shifted                      take away a model's habit of saying one word
    train, small_sorter                    logistic regression in NumPy
    at_scale(table, mix, n)                the table that n messages would give, with your traffic
A STAND-IN
    night_tickets(n), fake_batch(requests, round_no)     10,000 generated messages and a pretend batch service.
    Its labels come from a few keyword rules, not from a model. They are never used to judge quality.
Needs tickets.py. The classifier needs NumPy, everything else is standard library.
"""
import hashlib
import random
import re

try:
    LABELS, DEV, HELD, EXTRA                    # in a cell, tickets is already loaded
except NameError:
    from tickets import DEV, EXTRA, HELD, LABELS

RUN_RECORDING = {
    "model": "HuggingFaceTB/SmolLM2-1.7B-Instruct",
    "revision": "31b70e2e869a7173562077fd711b654946d38674",
    "weights": "4-bit (dtype q4f16)",
    "decoding": "greedy",
    "library": "Transformers.js 4.3.2",
    "date": "2026-12-26",
    "machine": "GitHub Actions runner, CPU",
}

# One letter per message: b d r a s o, and - for a reply that is not a category. The messages come in blocks of 15,
# one block per category in the order of LABELS. `order` gives their numbers: the first of DEV is bil43.
RUNS = {
"DEV order": "43 40 45 07 39 05 34 19 31 08 27 26 23 25 33 43 32 31 07 13 40 30 16 38 15 36 34 39 44 02 32 37 45 08 25 34 26 41 20 35 21 02 04 24 22 22 03 16 38 02 40 21 05 17 14 44 01 11 25 08 23 44 21 18 43 07 01 19 26 03 10 35 02 13 04 15 11 14 22 20 05 29 23 18 26 07 03 09 43 08",
"DEV names": "ddaddddadddddddddddddddddddddddddbddoddrrrrrddaadaaaadadodaadddrdrddodrrrrdabddddaddadddda",
"DEV guide": "ssbssssssssssssssssssdsssssssssssssssssssssssssbsssssssssbssssssssssssssssssssssssssssssbs",
"DEV pack": "bsbbbbbbbbbbbbbbbsdbbbbbbbbbbbbdsdbssbbdbssbbbbbbbsbbbbbbbbbbsssbsssbbbssbsbsbbbbbsbbbbbbs",
"DEV names, shifted": "bdaadaraaardaradaoddodoaordddorrrrrrrrorrrrrrbaaaaaaaaaoaaaarsrrsrrsrrsrsrsasossdsrdabrdaa",
"HELD order": "12 14 13 20 09 06 37 16 24 44 01 36 41 15 11 21 41 17 26 42 35 14 11 18 37 06 45 09 10 25 18 19 38 06 39 12 31 10 27 30 07 01 17 23 29 32 26 42 04 30 27 31 15 29 23 39 24 18 36 19 20 29 24 39 25 36 41 27 45 37 31 11 09 33 42 38 37 13 04 21 35 32 12 19 34 06 02 33 45 41",
"HELD names": "ddaddddrdadaddadddddddddddddddrddddddd-ddddddadadaaaddoadaaddrdddrddrroddrddddddddadddddao",
"HELD guide": "ssbssssssssssssssssssdssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss",
"HELD pack": "bsbbbbbbbsbbbbbdbsbbbdbbbbbbbbsbbbssbbbdbsbbbdbbbbsbbbabbsbbbsbssbssbbsbbdbbsbbbbbbbbbbdbs",
"HELD names, shifted": "bdaabbaraadabraddsdbddddodaddorrrrrrrrrrrrrrraaaaaaaaaoaaaaasrssrrrsrrsrrrraadosoaadassoas",
"HELD small": "bsaodbaddaosboorsdsrdadrsdddaardsrrrsrrsrrosraooaorarodaaaaarsrrrdssdsrssssoororradoooroao",
"TEACHER extra": "rdadaaadaaraaddddssdsddodsddrdrsrsssbssrsdsosadaaaaoaaadaadassssrosssssssssooooosrsoooosao",
}

# Six scores per message, times 100, four digits each, in the same order.
SCORE_ROWS = {
"DEV": """
163910571302123217571214 158709871392120518151290 170912241292134216461150 161510581355126317411186
160811461418119117541236 167511121364131417251236 162310011308109417621208 161909651332124418011275
161109401435117917881213 169211251297115317331191 156608131396118417961130 167110301325116917631261
160110901373119617951128 153009571409118318371176 159908501381119518041196 163712091338110517261189
161911961347121817861214 157611231390114217691264 161815971244109216711306 167214291290117316971247
156008741411113617931256 167117161261103716681203 154213411317104217881230 159711591274113817951214
154610361320105017951240 168111401386115617481236 158912571301109517021271 164813951325116017081322
158513021371124417661272 160111541377114117511264 155009521343109618131244 149707831300088218411160
154507631378100318061173 154008351377095218301133 160609531366106418201191 158008381406104718211240
152007241379105118481225 153807791385100518411217 161410121337105717671227 154107871369090018201165
155907631409095218231209 154609141356097217971114 151407431389094318161184 148508471337095618111195
160308741372091018031219 167311971322123017441269 169510721374137317971309 168212961270130914921090
163810241364117117651268 164610251287129816911194 165811771329127817361251 167411351371136917811342
162909211407122117921204 164911271355121716961138 158308941379122218051126 162510581391128217541303
163910201378128717821265 168912141306134216721266 164612381359135917391313 156508911346120917961248
148707861363090518321154 157508681387101618431218 154006981410097018621147 150008441411091718191145
149707781361096418281143 149607841384096018671174 151906851323086218451078 153306821359097418831126
152508271357092518201201 151306601334091618891083 155207571365096518751100 150306391353095218811196
155706831401086418961198 151606721380094218481186 146608301366097118431182 167509531325117118001294
162008721294109318521157 160209441338106218191310 152408371316106618671284 163409311297106218011292
159909981329105617911216 158308391353110818091279 159708721370112618401260 154112191319118417801271
168710991251121217071360 160408691267100118021197 161310231396105217661208 162310561315102817941200
172711481312130517091318 158308641327112018421337
""",
"HELD": """
160508751389123217891161 162009181285109417851159 170210681249137116291045 165510361331126917231144
162810591333120317511194 158109661387120018201175 163611241349119617301193 152607421471108418081208
164809711368128017261193 165210471367131217221179 159809941341116817841162 162610521334118917381168
162409461333110717501146 164109601387109318081188 165110661360123117181256 159509271357106618301227
162414251322114317501307 157409721378113117911301 155209901368109718061225 160512191249110617451238
157408461368101518511184 161317371223104316211200 161013781375108417161321 160510611394100317901220
154109491349106218381208 156609481401105918461124 158009501352112917851250 161916131333109516881201
162411871349115917741190 157511871291111917881243 153608971342098918021183 158109361377105317811226
153707161411098518351258 161706991397096518851219 154008851346094318031180 156107531373093218571210
154008831357092718081189 153208571353096518211204 155508531344104218221245 155206411400095718561205
156409661341104617911171 152108621373099418261183 161008881347103017921210 150508921328095318101117
158308531390101018261228 162710541362124717671334 164311531324124217501272 163610411356115817541219
164812671269127016561270 168109041344143517751356 163610571326120217241365 166610561345129317881260
156109861328120117571304 163611781362131217691301 162010821369124117111235 166710011350131818001140
162410831349127717621241 159508621423129218121262 161909451387125417781206 163210671338123318021291
159907741393090618541202 150907861362090218331180 150307031408098318491214 151506851375101418821199
151207951384095018721181 153009201398096418161192 152807111410102118701229 159108411410101818501237
157508121433096918141170 155308461374099718661157 149306351394095818971196 148008161385098618251173
154607061382096418741206 150307101384092918351173 150608181362099718451157 160310301370117617941310
150608101340105118381255 168409781298107017521247 158310571356111918101260 155809801344110118451239
165411071277111118001408 157912321270138616151439 164808131345113818061232 155908861397105118421185
156309311332111717741229 163508561401106718141345 157308221342101418571246 155710441298099217711272
157909591327109718331258 150007491382101918521318
""",
}
BY_LETTER = {label[0]: label for label in LABELS} | {"-": None}

REPLIES = {}
for _part, _rows in (("DEV", DEV), ("HELD", HELD)):
    assert RUNS[f"{_part} order"].split() == [r["id"][3:] for r in _rows], "tickets.py changed: the recording no longer fits"
    for _name, _letters in RUNS.items():
        if _name.startswith(_part) and not _name.endswith("order"):
            _said = REPLIES.setdefault(_name.split(" ", 1)[1], {})
            _said.update({r["id"]: BY_LETTER[letter] for r, letter in zip(_rows, _letters, strict=True)})

SCORES = {}
for _part, _rows in (("DEV", DEV), ("HELD", HELD)):
    for _r, _digits in zip(_rows, SCORE_ROWS[_part].split(), strict=True):
        SCORES[_r["id"]] = [int(_digits[i:i + 4]) / 100 for i in range(0, 24, 4)]


# ---------- the shift ----------

def averages(rows):
    """The average score of each category over many messages. No label is used."""
    return [sum(row[i] for row in rows) / len(rows) for i in range(len(LABELS))]


def shifted(scores, average):
    """The category that is highest above its own average."""
    above = [score - usual for score, usual in zip(scores, average)]
    return LABELS[above.index(max(above))]


USUAL = averages([SCORES[r["id"]] for r in DEV])
REPLIES["guide, shifted"] = {name: shifted(scores, USUAL) for name, scores in SCORES.items()}
TEACHER = {**{r["id"]: REPLIES["guide, shifted"][r["id"]] for r in DEV},
           **{r["id"]: BY_LETTER[letter] for r, letter in zip(EXTRA, RUNS["TEACHER extra"], strict=True)}}


# ---------- the table ----------

def matrix(pairs):
    """pairs of (true category, given category). Rows: true. Columns: given, and None for a reply nobody can read."""
    table = {truth: {said: 0 for said in (*LABELS, None)} for truth in LABELS}
    for truth, said in pairs:
        table[truth][said] += 1
    return table


def judged(name, rows):
    return [(r["label"], REPLIES[name][r["id"]]) for r in rows]


def right(table):
    return sum(table[label][label] for label in LABELS)


def recall(table, label):
    """Of the messages that are this category, the share that was found."""
    return table[label][label] / sum(table[label].values())


def precision(table, label):
    """Of the messages that were given this category, the share that is right. None if it was never given."""
    given = sum(table[truth][label] for truth in LABELS)
    return table[label][label] / given if given else None


def show(table):
    unread = any(row[None] for row in table.values())
    print("true \\ given " + "".join(f"{label[:6]:>8}" for label in LABELS) + ("  unread" if unread else ""))
    for truth in LABELS:
        print(f"{truth:12} " + "".join(f"{round(table[truth][label]):8}" for label in LABELS)
              + (f"{table[truth][None]:8}" if unread else ""))


def at_scale(table, mix, n):
    """The table that n messages would give: each true category keeps its row of shares, and mix says how common it is."""
    out = {}
    for truth in LABELS:
        size = sum(table[truth].values())
        out[truth] = {said: n * mix[truth] * count / size for said, count in table[truth].items()}
    return out


# Our own invention. Replace it with the shares of your traffic.
MIX = {"billing": 0.22, "delivery": 0.30, "repair": 0.20, "account": 0.17, "safety": 0.01, "other": 0.10}


# ---------- 10,000 messages, a pretend batch service ----------

_BUTTONS = ("Where is my bike?", "How do I cancel?", "I need an invoice", "Book a repair", "Change my address")
_FORMS = ("My order {n} has not arrived yet.", "Invoice {n} is wrong, please check it.", "Bike {n} has a flat tyre.",
          "I want to stop plan {n} next month.", "The brakes of bike {n} do not work!", "Refund for order {n}, please.",
          "Can you deliver order {n} on Saturday?", "The light of bike {n} is broken.")
_RULES = (("brake", "safety"), ("invoice", "billing"), ("refund", "billing"), ("order", "delivery"), ("where", "delivery"),
          ("deliver", "delivery"), ("tyre", "repair"), ("light", "repair"), ("repair", "repair"), ("stop", "account"),
          ("cancel", "account"), ("address", "account"))


def night_tickets(n=10_000):
    """n generated messages. We invented the shares: about 4 in 10 come from five buttons, typed in different ways."""
    rng = random.Random("night")
    out = []
    for _ in range(n):
        if rng.random() < 0.4:
            text = rng.choice(_BUTTONS)
            out.append(rng.choice((text, text.lower(), text.upper(), "  " + text, text.replace(" ", "  "))))
        else:
            out.append(rng.choice(_FORMS).format(n=rng.randrange(1000, 3000)))
    return out


def fake_batch(requests, round_no=1):
    """Stands where a batch API would stand. About 1 request in 100 fails, and the results come in another order."""
    ids = [r["custom_id"] for r in requests]
    if len(set(ids)) != len(ids):
        raise ValueError("Two requests share a custom_id.")
    results = []
    for r in requests:
        draw = int(hashlib.sha256(f"{round_no}/{r['custom_id']}".encode()).hexdigest()[:8], 16) / 16 ** 8
        if draw < 0.01:
            results.append({"custom_id": r["custom_id"], "type": "errored"})
        else:
            low = r["text"].lower()
            label = next((label for word, label in _RULES if word in low), "other")
            results.append({"custom_id": r["custom_id"], "type": "succeeded", "label": label})
    random.Random(round_no).shuffle(results)
    return results


def cache_key(text, version):
    """The same text gives the same key, whatever its spaces and capitals. Another prompt version gives another key."""
    plain = " ".join(text.lower().split())
    return hashlib.sha256(f"{version}\n{plain}".encode()).hexdigest()[:32]


def sort_night(tickets, version, cache, batch=fake_batch):
    sent = 0
    for round_no in range(1, 5):
        todo = {}
        for text in tickets:
            key = cache_key(text, version)
            if key not in cache:
                todo[key] = text
        if not todo:
            break
        sent += len(todo)
        for result in batch([{"custom_id": key, "text": text} for key, text in todo.items()], round_no):
            if result["type"] == "succeeded":
                cache[result["custom_id"]] = result["label"]
    return [cache.get(cache_key(text, version)) for text in tickets], sent


# ---------- the small classifier (NumPy) ----------

def features(text):
    """The words of a message, and every two words that stand next to each other."""
    w = re.findall(r"[a-z']+|\d+", text.lower())
    return set(w) | {f"{a} {b}" for a, b in zip(w, w[1:])}


def vocabulary(texts):
    return {f: i for i, f in enumerate(sorted(set().union(*map(features, texts))))}


def to_rows(texts, vocab):
    """One row per message: 1 where it holds the feature. The last column is always 1."""
    import numpy as np
    X = np.zeros((len(texts), len(vocab) + 1))
    X[:, -1] = 1
    for i, text in enumerate(texts):
        for f in features(text):
            if f in vocab:
                X[i, vocab[f]] = 1
    return X


def softmax_rows(Z):
    import numpy as np
    E = np.exp(Z - Z.max(axis=1, keepdims=True))
    return E / E.sum(axis=1, keepdims=True)


def train(X, Y, steps=100, rate=1.0, penalty=0.03):
    """Logistic regression with six categories. Y holds a 1 in the column of the right category."""
    import numpy as np
    W = np.zeros((X.shape[1], Y.shape[1]))
    for _ in range(steps):
        P = softmax_rows(X @ W)
        gradient = X.T @ (P - Y) / len(X)
        gradient[:-1] += penalty * W[:-1]
        W -= rate * gradient
    return W


def small_sorter(rows, labels):
    """Train on these messages with these labels. Returns a function from text to category."""
    import numpy as np
    vocab = vocabulary([r["text"] for r in rows])
    W = train(to_rows([r["text"] for r in rows], vocab), np.eye(len(LABELS))[[LABELS.index(l) for l in labels]])
    return lambda text: LABELS[int((to_rows([text], vocab) @ W).argmax())]
