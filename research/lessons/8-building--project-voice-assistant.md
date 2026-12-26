# Claims sheet: 8-building/project-voice-assistant

All pages opened on 2026-12-26 with the fetch tool, which returns quotes chosen by a small model (**extract**). No realtime API was called. No voice was recorded. No model was run except the site's rule-based stand-in in the optional cell.

| Claim | Quote | Source, date |
|---|---|---|
| Chained and speech to speech | "Use this path when each stage needs to be visible or replaceable." "Use one model to interpret audio, decide what to do, and respond in speech." | developers.openai.com/api/docs/guides/voice-agents, living |
| Measure median and p95 | "compare the median and 95th percentile across similar calls" | same. The page gave no latency number |
| Detector settings | Example with `silence_duration_ms` 500 and `prefix_padding_ms` 300. The page does not call them defaults. Semantic VAD "uses a semantic classifier to detect when the user has finished speaking" | developers.openai.com/api/docs/guides/realtime-vad, living |
| WebSocket client stops and truncates | "the client manages audio playback, and thus must stop playback and handle truncation" | developers.openai.com/api/docs/guides/realtime-conversations, living |
| WebRTC | "The server will automatically truncate unplayed audio when there's a user interruption." | same |
| Truncate event | type, item_id, content_index 0, audio_end_ms 1500 | same, JSON example |
| Audio tokens | "1 token per 100 ms of audio" (user), "1 token per 50ms of audio" (assistant) | developers.openai.com/api/docs/guides/realtime-costs, living |
| Google history | "Only the information already sent to the client is retained in the session history." "you should stop playing audio and clear queued playback here" | aistudio.google.com/docs/live-api/capabilities, living |
| Google silence | 500 to 800 ms recommended | same, paraphrase by the fetch tool |
| Recognition may use a server | "On some browsers, speech recognition uses a server-based recognition engine by default. Your audio is sent to a web service for recognition processing" ; "Limited availability" | MDN SpeechRecognition, 2026-11-16 |
| processLocally | "must be done locally"; false is the default and "the user agent can choose" | MDN processLocally, 2026-11-06 |
| available, install | results unavailable, available, downloadable, downloading | MDN Using the Web Speech API, 2026-12-22 |
| localService | local (true) or remote (false) synthesizer | MDN, 2025-05-27 |
| boundary event | fires at a word or sentence boundary, "Limited availability" | MDN, 2026-10-26 |

## Second check, 2026-12-26

The raw pages were downloaded and searched. The quotes above from OpenAI (voice agents, conversations, detector, costs), Google (history, clear the queue, 500 to 800 ms) and MDN (server engine, "Limited availability", processLocally) are on them. OpenAI's conversations page also says of the truncate event: "This removes the unplayed portion from the conversation."

## Ours

- All times (500, 200, 400, 50, 150, 350), the 1,500 ms target, the answer text, the pauses and the simulated turns. The page says so.
- The rules behind the answers in the box, and `[interrupted]`.
- "If your app had buffered audio that nobody heard, the history can hold more than was heard": inferred from Google's sentence, labelled so.
- Echo and its three ways out: general engineering knowledge, no source quoted.

## Could not confirm

- How long people wait between turns in conversation. A well-known study could not be opened, so the lesson gives no human number.
- `charIndex` of the boundary event: MDN's page for the event does not mention it. The widget treats it as 0 when missing, and then counts only finished sentences.
- Which browsers support on-device recognition today. The page checks and does not name any.
- Prices of audio tokens.

## Browser list

The microphone and the voice have not been tried in any browser.

- Without recognition, or without `processLocally`: no Talk button, the reason is shown, typing works.
- With an installed pack: Talk asks for permission, "I have finished" ends the turn, a refusal shows its message.
- With a downloadable pack: the button, and what the browser says about the download.
- Voice on: sound starts, Interrupt and Escape stop it, the kept text is right with and without `boundary` events. Leaving the page stops the sound.
- Network panel: no request during a turn.
- 390 px: the number fields, the form row, the flow `voice-turn` in all seven steps. Both themes, reduced motion.
