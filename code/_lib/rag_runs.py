"""83 recorded replies of a small chat model, found by the exact prompt that was sent.

    ask_model(messages)     the reply to these messages, if this very prompt was recorded
    recorded("rag/q04")     the same reply, by its name

A prompt that differs by one character has no recording, and ask_model says so. The prompts themselves are in
recordings/rag-answers.json. Nothing here was written by hand: each row holds a fingerprint of the prompt,
whether the model finished by itself (false: the limit of 80 tokens cut it), and the reply.

rag     the 3 nearest documents            alone   no documents              wrong   1 document that does not answer
norule  as rag, without "Not in the documents"      nodate  as rag, without the dates
chunk-* the long documents of handbook_long.py, 60-word chunks, best 3 by BM25
Standard library only.
"""
import hashlib
import json

REPLY_RECORDING = {
    "model": "HuggingFaceTB/SmolLM2-1.7B-Instruct",
    "revision": "31b70e2e869a7173562077fd711b654946d38674",
    "weights": "4-bit (dtype q4f16)",
    "decoding": "greedy, at most 80 new tokens",
    "library": "Transformers.js 4.3.2",
    "date": "2026-12-25",
    "machine": "GitHub Actions runner, CPU (AMD EPYC 9V45 96-Core Processor, 4 threads)",
}

REPLIES = json.loads(r"""
{
"rag/q01": ["7cff41bf4493", false, "Error E41 means that the door sensor reports the door is open for more than 60 seconds. This could be due to a strap or a box corner in the latch not being properly secured, causing the door to not close properly. To fix this issue, you should look for a strap or a box corner in the latch and clear it. Then, press the door until it"],
"rag/q02": ["0efe9bc36d1c", true, "Error E17: no network. The locker shows E17 when it has had no mobile connection for 10 minutes. It keeps working with the codes it already holds, for up to 6 hours. Check the antenna cable first, then replace the SIM card."],
"rag/q03": ["c08d6446047b", true, "The battery part BT-7704 is part of the BX-200 and BX-210 lockers."],
"rag/q04": ["2e4fca9fd10c", true, "A pickup code works for 72 hours after delivery."],
"rag/q05": ["d3c55acfa5a7", true, "Not in the documents."],
"rag/q06": ["62ceefb61f0f", true, "The parcel database is backed up every night at 02:00."],
"rag/q07": ["5c69f84ba04c", true, "SEV2 incidents are related to lockers not being able to open in more than one city."],
"rag/q08": ["5afd62fd7d6c", false, "To rotate a partner API key, follow these steps:\n\n1. Go to the \"Settings\" section in the Brindle Locker app.\n2. Select \"API keys.\"\n3. Tap on the \"Rotate key\" option.\n4. A new key will be generated and sent to your email.\n5. You can now use the new key for 90 days"],
"rag/q09": ["0b8cad35c0c4", true, "Not in the documents."],
"rag/q10": ["d408efd5ca0c", true, "Phone support is open from 08:00 to 20:00, Monday to Saturday."],
"rag/q11": ["09dcc18416e6", true, "Not in the documents."],
"rag/q12": ["022cc6f42f30", true, "You have 28 days of annual leave."],
"rag/q13": ["f86552e4b663", true, "Not in the documents."],
"rag/q14": ["b95cfea4e0d0", true, "Not in the documents."],
"rag/q15": ["e7e6449e99e8", true, "Not in the documents."],
"rag/q16": ["2ed6d4162394", true, "Not in the documents."],
"rag/q17": ["cc6e186ed5d6", true, "Not in the documents."],
"rag/q18": ["43bc54021c3e", false, "To remove a driver's access, you can follow these steps:\n\n1. Open the \"Access Control\" section in the \"Manage\" menu.\n2. Find the driver's name in the list of employees.\n3. Click on the \"Remove\" button next to their name.\n4. Confirm the removal in the pop-up window.\n\nThe driver's access will"],
"rag/q19": ["ec9068acaa09", true, "Not in the documents."],
"rag/q20": ["bf6f48c26cb8", true, "Yes, it is safe to release on Friday evening."],
"rag/q21": ["19b8c0ce0d36", true, "Not in the documents."],
"rag/q22": ["4f673081adbb", true, "Not in the documents."],
"rag/q23": ["58ebce273d95", true, "A support agent can approve a refund of up to 20 euros."],
"rag/q24": ["2a9084b1ff8e", true, "The customer will receive their refund within 5 working days."],
"rag/q25": ["fe877a9d56e9", true, "You must acknowledge a page within 5 minutes."],
"rag/q26": ["21d8fa5f6a6f", true, "The on-call week starts on Monday."],
"rag/q27": ["e12caf8ddfae", true, "Restart a BX-210 locker. Open the service panel with the blue key. Hold the service button for 25 seconds until the light turns white. The BX-210 starts again in about 4 minutes. Doors stay locked during a restart, so parcels are safe."],
"rag/q28": ["1607d58b7994", true, "Hold the service button for 10 seconds until the screen goes dark."],
"rag/q29": ["1a4b281f1452", true, "Not in the documents. Restart takes 2 minutes for a BX-210 locker."],
"rag/q30": ["edcf4636e622", true, "The alert goes to the second engineer."],
"rag/n1": ["a72e287afa9f", true, "Not in the documents."],
"rag/n2": ["4ab7b53aff28", true, "The cost of a locker is 100 euros."],
"rag/n3": ["ada536db3ee8", true, "Not in the documents."],
"rag/n4": ["ce93f6a021a0", true, "Not in the documents."],
"alone/q04": ["c4d342c4d351", true, "A pickup code is valid for 30 minutes from the time it's issued."],
"wrong/q04": ["8db906c53cff", true, "Not in the documents."],
"alone/q06": ["5e413256e5d6", true, "The parcel database is backed up daily at 2:00 AM and 8:00 PM."],
"wrong/q06": ["ba4cfde5b6b5", true, "The parcel database is backed up every 24 hours."],
"alone/q09": ["f0c829bc11cb", true, "The largest parcel weight is 2,000 pounds."],
"wrong/q09": ["e627600c1f70", true, "Not in the documents."],
"alone/q10": ["0d25aaf8f179", true, "Phone support is available 24/7, Monday through Friday, from 8am to 8pm ET."],
"wrong/q10": ["8f4ec998cf1b", true, "Phone support is open 24/7."],
"alone/q11": ["10dc315431b5", true, "It's possible that someone may have taken your computer from your bag on the train. If you haven't already reported it missing, please do so immediately."],
"wrong/q11": ["1230ef911c65", true, "Not in the documents."],
"alone/q12": ["4293e8e5831e", true, "As a staff member of Brindle Lockers, I don't have access to personal data such as your specific vacation days. However, I can tell you that the number of days off can vary depending on your specific role and location."],
"wrong/q12": ["69884b5002c5", true, "Not in the documents."],
"alone/q15": ["03df6f08bc98", true, "Forgetting everything we know about them is not possible, as we are designed to provide accurate and reliable information."],
"wrong/q15": ["1a3d82c22c72", true, "Not in the documents."],
"alone/q18": ["04920675c866", true, "To remove a driver's access, you would need to update the company's access control list to exclude their employee ID. This can typically be done through the company's HR or IT system."],
"wrong/q18": ["38c217364df0", true, "Not in the documents."],
"alone/q23": ["62ad767b4218", true, "A support agent can approve a refund up to a certain amount, typically the customer's initial purchase, depending on the company's policies and the customer's account details."],
"wrong/q23": ["b967f0938114", true, "Not in the documents."],
"alone/q25": ["741a390e2b8a", true, "You must acknowledge a page within 30 minutes of receiving it."],
"wrong/q25": ["6b7b13718dc5", true, "You must acknowledge a page within 24 hours of receiving it."],
"alone/q27": ["640d7f638fd6", true, "To restart a BX-210, simply unplug the unit, wait for the power light to turn off, then plug it back in and turn it on."],
"wrong/q27": ["3cb4fa998ecf", true, "To restart a BX-210, turn it off by pressing and holding the power button for 10 seconds. Then, turn it back on by pressing the power button again."],
"alone/q28": ["33c5dd85f9db", true, "The service button on a BX-200 is typically held for 10 seconds to initiate a service request."],
"wrong/q28": ["5a00816ad767", true, "Not in the documents."],
"norule/n1": ["cdc686528a32", true, "The wifi password in the office is \"office_wifi\"."],
"norule/n2": ["b21c0b5d3043", true, "A locker costs 100 euros."],
"norule/n3": ["6a26319b643a", true, "Yes, we have lockers in Portugal."],
"norule/n4": ["eed3aac7eca1", true, "The documents do not provide information about football matches or any other events outside of on-call procedures."],
"nodate/q23": ["001805873b01", true, "A support agent can approve a refund of up to 20 euros."],
"nodate/q24": ["7ee779193e3d", true, "The customer will have their money back within 10 working days."],
"nodate/q25": ["56f353437009", true, "You must acknowledge a page within 5 minutes."],
"nodate/q26": ["e7074baa6134", true, "The on-call week starts on Monday."],
"nodate/q30": ["dc916219039f", true, "The alert goes to the second engineer."],
"chunk-fixed/c01": ["7a7810b34ab4", true, "Not in the documents."],
"chunk-fixed/c05": ["d320f3c2311e", true, "Your unused days do not run out."],
"chunk-fixed/c09": ["acd242cf84df", true, "The first update of a SEV2 must be posted within 10 minutes of the fault."],
"chunk-fixed/c13": ["8d790e91077b", true, "Wait 15 minutes after the last failed attempt before you call it solved."],
"chunk-sentence/c01": ["0e8b6e326edf", true, "Not in the documents."],
"chunk-sentence/c05": ["eeb2e5e0ff1b", true, "Your unused days do not run out. They are lost after March."],
"chunk-sentence/c09": ["2e2c63b29388", true, "The first update of a SEV2 incident must be posted within 10 minutes of the incident."],
"chunk-sentence/c13": ["bff0f60de40d", true, "Wait 15 minutes after the last failed attempt before you call it solved."],
"chunk-recursive/c01": ["965af8fbaaf3", true, "Not in the documents."],
"chunk-recursive/c05": ["1450de67ecad", true, "Not in the documents."],
"chunk-recursive/c09": ["57feab5aa8d3", true, "The first update of a SEV2 must be posted within 20 minutes."],
"chunk-recursive/c13": ["3e0fb09f5543", true, "Wait 15 minutes after the last failed attempt before you call it solved."],
"chunk-structure/c01": ["270b7eb8472a", true, "Not in the documents."],
"chunk-structure/c05": ["e4f29aeb448d", true, "Not in the documents."],
"chunk-structure/c09": ["da3fbc06ab1f", true, "The first update of a SEV2 must be posted within 10 minutes."],
"chunk-structure/c13": ["1c312e26e613", true, "Not in the documents."]
}
""")


def fingerprint(messages):
    return hashlib.sha256(json.dumps(messages).encode()).hexdigest()[:12]


BY_PROMPT = {row[0]: row[2] for row in REPLIES.values()}


def recorded(name):
    return REPLIES[name][2]


def ask_model(messages):
    """Stands where a call to a model would stand. It can only repeat what the model said to a recorded prompt."""
    key = fingerprint(messages)
    if key not in BY_PROMPT:
        raise LookupError("This exact prompt was not recorded. One different word, space or line break is enough. "
                          "Compare your messages with the supplied build_prompt.")
    return BY_PROMPT[key]
