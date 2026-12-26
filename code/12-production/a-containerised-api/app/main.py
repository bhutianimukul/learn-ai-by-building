"""The service of the lesson "Ship 1: a containerised API", with FastAPI.

Written from the FastAPI, Uvicorn and Anthropic docs on 2026-12-26. It has not been run yet: see README.md.
"""
import asyncio
import os

from anthropic import APIError, APITimeoutError, AsyncAnthropic
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

MODEL_ID = os.environ["MODEL_ID"]                      # no default: a missing setting stops the start, not a request
FAKE = os.environ.get("FAKE_MODEL") == "yes"           # for the smoke test. No key, no bill
# A missing key must stop the start too: the client alone would not complain until the first question
client = None if FAKE else AsyncAnthropic(api_key=os.environ["ANTHROPIC_API_KEY"], timeout=25, max_retries=0)

app = FastAPI()


class Question(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


async def ask_model(question):
    if FAKE:
        await asyncio.sleep(3)
        return "A fixed sentence from the pretend model."
    request = client.messages.create(
        model=MODEL_ID, max_tokens=1024, messages=[{"role": "user", "content": question}])
    reply = await asyncio.wait_for(request, 25)        # the whole call. timeout= above limits each wait for data
    return "".join(block.text for block in reply.content if block.type == "text")


@app.get("/live")
async def live():
    return {}                                          # this process can answer. Nothing else is asked


@app.get("/ready")
async def ready():
    # Missing: it should fail once SIGTERM has arrived (Uvicorn's docs, Lame duck). This one always says yes
    return {}                                          # add: the database answers. Never: the model answers


@app.post("/v1/answer")
async def answer(body: Question):                      # FastAPI answers 422 by itself when the body does not fit
    try:
        text = await ask_model(body.question)
    except (APITimeoutError, TimeoutError):            # APITimeoutError is a kind of APIError, so this comes first
        raise HTTPException(504, "The model took too long. Try again.")
    except APIError:                                   # its text goes to our log, never to the user
        raise HTTPException(502, "The model could not answer. Try again.")
    return {"answer": text, "model": MODEL_ID}
