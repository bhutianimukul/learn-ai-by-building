"""Ship 1, a containerised API: the parts of an AI service that a demo leaves out.

    python a-containerised-api.py

Runs the lesson's four steps and two experiments and checks every number on the page. It needs only the Python
standard library: no Docker, no FastAPI, no network. The model is a stand-in that waits and returns one sentence.

The FastAPI service, its Dockerfile and a GitHub Actions workflow are in the folder a-containerised-api/ beside this
file. This script does not touch them.
"""
import asyncio
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from ship_desk import (CODE_FIRST, MODEL, PACKAGES_FIRST, Service, answer, ask_model, ask_model_blocking, call, digest,
                       inside_container, last_start, make_app, make_layer, outage, pull, rebuilt, set_model, stop_story)


async def standing(body):
    return 200, {"answer": ask_model_blocking(body["question"])}


async def waiting(body):
    return 200, {"answer": await ask_model(body["question"])}


async def live_waits(handler):
    """Five questions arrive, then GET /live. How long until /live is answered?"""
    app, start = make_app(handler), time.perf_counter()

    async def live():
        await call(app, "GET", "/live")
        return time.perf_counter() - start
    questions = [call(app, "POST", "/v1/answer", {"question": "hi"}) for _ in range(5)]
    return (await asyncio.gather(*questions, live()))[-1]


async def release(grace):
    service = Service()
    for seconds in (3, 8, 14):
        service.start_reply(seconds)
    return await service.stop(grace)


def main():
    print("Step 1: a status for every failure")
    app = make_app(answer)
    for name, settings, question, want in [("works", {}, "May I return it?", 200), ("empty", {}, "", 422),
                                           ("too long", {}, "x" * 2001, 422), ("slow", {"seconds": 0.5}, "hi", 504),
                                           ("fails", {"fails": True}, "hi", 502)]:
        set_model(**settings)
        status, reply = asyncio.run(call(app, "POST", "/v1/answer", {"question": question}))
        print(f"  {name:9} {status} {reply}")
        assert status == want and "acme" not in str(reply)
        assert want != 422 or MODEL["calls"] == 0

    print("Step 2: /live while five questions of 0.2 s are in progress")
    set_model(seconds=0.2)
    waits = {handler.__name__: asyncio.run(live_waits(handler)) for handler in (standing, waiting)}
    for name, seconds in waits.items():
        print(f"  {name}: answered after {seconds:.1f} s")
    assert waits["standing"] >= 1.0 and waits["waiting"] < 0.2

    print("Step 3: three replies need 3, 8 and 14 more seconds")
    for grace, want in ((10, (2, 1)), (30, (3, 0))):
        got = asyncio.run(release(grace))
        print(f"  grace {grace} s: {got[0]} finished, {got[1]} cut off")
        assert got == want
    assert stop_story(True, 10, 14) == {"finished": 2, "cut": 1, "late one": "sent elsewhere", "gone at": 10}
    assert stop_story(True, 30, 14) == {"finished": 3, "cut": 0, "late one": "sent elsewhere", "gone at": 14}
    assert stop_story(False, 10, 14) == {"finished": 2, "cut": 1, "late one": "cut", "gone at": 10}

    print("Step 4: seconds to build again")
    seconds = {(name, changed): sum(s for _, _, s in rebuilt(steps, changed))
               for name, steps in (("code first", CODE_FIRST), ("packages first", PACKAGES_FIRST))
               for changed in ("app/main.py", "requirements.txt", "README.md")}
    for (name, changed), value in seconds.items():
        print(f"  {name:15} {changed:17} {value:3}")
    assert list(seconds.values()) == [61, 61, 61, 1, 62, 0]

    print("Experiment 1: a key that was deleted")
    key = "sk-demo-4417"
    image = [make_layer(add={"main.py": "print('hello')"}), make_layer(add={".env": f"API_KEY={key}"}), make_layer(remove=[".env"])]
    print(f"  in the container: {list(inside_container(image))}, key in layer: {[key.encode() in layer for layer in image]}")
    assert list(inside_container(image)) == ["main.py"]
    assert [key.encode() in layer for layer in image] == [False, True, False]

    print("Experiment 2: /live during an outage of 120 s")
    for asks in (True, False):
        print(f"  asks the model: {asks}: {outage(asks)}")
    assert outage(True) == {"restarts": 9, "saved answers not shown": 51}
    assert outage(False) == {"restarts": 0, "saved answers not shown": 0}

    print("Go deeper")
    print("  plain def, 6 s each, the next request starts after:", {n: last_start(n, 6) for n in (30, 40, 100)})
    assert [last_start(n, 6) for n in (30, 40, 100)] == [0, 6, 12]
    monday, friday = b"image built on Monday", b"image built on Friday"
    registry, tags = {digest(monday): monday, digest(friday): friday}, {"api:1.4": digest(friday)}
    assert pull(registry, tags, "api:1.4") == friday and pull(registry, tags, digest(monday)) == monday
    print("Every number on the page is as printed there.")


if __name__ == "__main__":
    main()
