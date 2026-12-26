# Exam: Ship 1: a containerised API

Lessons the learner may read: `lessons/12-production/a-containerised-api.md`, and the catch-up cards `content/catchups/api-request.md` and `content/catchups/api-key-safety.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 7.

## Questions

1. **Statuses.** Give the status, and say who should act: (a) a question of 5,000 characters, when the limit is 2,000; (b) the vendor answers "overloaded"; (c) the model has not answered after your time limit. For (a), what did the request cost at the vendor?
2. **The idle server.** An `async def` service gets slow with five users. The processor is idle. `/live` sometimes answers after 40 seconds and the platform then restarts the container. One reply takes about 8 seconds. Name the cause, explain the 40 seconds, and give two fixes.
3. **By hand.** A plain `def` endpoint holds a thread for 5 seconds. 90 requests arrive together. With the default number of threads, when does request number 91 get one? What does that mean for a `/live` that is also a plain `def`?
4. **Which door?** For each, what do `/live` and `/ready` answer? (a) SIGTERM has arrived, two replies are still being written. (b) The model vendor is down. (c) The process is stuck and can answer nothing.
5. **The thorough check.** A colleague lets `/live` ask the model "say hi", "so that we notice outages". What happened in the lesson's simulation of this, in numbers? Why did it hurt users who did not need the model? What do you do instead to notice outages?
6. **Closing time.** Replies in progress need 4, 12 and 28 more seconds. The container is stopped with `docker stop` and no options. (a) Which finish? (b) Your model timeout is 25 seconds from the start of a request and the server keeps accepting for 5 seconds after SIGTERM. Which times would you set, and where?
7. **The deleted file.** A Dockerfile copies `.env`, uses it, and removes it in the next step. The security team says "it is not in the running container, so all is fine". Answer, with what the lesson found in each layer. What do you do now, in order?
8. **Slow builds.** A Dockerfile has: base image, `COPY . .`, install packages (60 s). Someone corrects a typo in the README. What runs again and why? Rewrite the order, and say what a changed line of code then costs in the lesson's assumption.
9. **Ten seconds, every time.** Stopping your container always takes exactly 10 seconds, even when no user is connected. What do you look at, and why does it explain the 10 seconds?
10. **Yesterday's image.** You deploy `api:latest`. Today's release is bad and you want yesterday's image back. What is the problem, and what would have avoided it? What is the disadvantage of doing the same to the base image?
11. **The trap.** How many seconds did the lesson's GitHub Actions workflow take to build the image and pass its tests?
12. **Cumulative trace.** Follow one release of this service, from a push to the old container being gone, while a user is reading a long reply from the old one. Name what is built, how it is tested without a key, how settings and keys arrive, how the new container gets traffic, and each step of the old one's end.

## Rubric

1. (a) 422, the caller. (b) 502, try again later. (c) 504, try again later. (a) cost nothing, because the check comes before the call. All three numbers needed.
2. A blocking (ordinary, non-async) model client inside `async def`: one thread, and it stands still. Five requests of 8 seconds ahead of the check make 40. Fixes: the vendor's async client with `await`, or a plain `def` endpoint, which FastAPI runs on a thread. Wrong if the answer is "more servers" alone.
3. 90 // 40 = 2 full rounds, so after 10 seconds. A plain `def` `/live` waits in the same line, so a healthy container can look dead. Make `/live` `async def`.
4. (a) live yes, ready no (503). (b) both yes. (c) live gives no answer, which counts as no, so the container is restarted; ready does not answer either. (a) and (b) needed.
5. An outage of 120 seconds gave 9 restarts, and 51 of 120 requests for saved answers failed; with the plain check, none. All containers failed the check at the same moments and restarted together, so nothing was left to show saved answers. Instead: an alert on the vendor's errors, and a fallback. Right needs 51 (or "about 50") and the reason.
6. (a) 4 finishes, 12 and 28 are cut: the default is 10 seconds. (b) More than 5 + 25 = 30 in total: for example server grace period 30, lame duck 5, and the platform above 35, such as `docker stop -t 40`. Right needs: both places, and the platform's time larger than the server's sum.
7. Wrong. Layers are not changed afterwards. Layer 2 holds the key; layer 3 only holds a marker that hides the file; everybody who can pull the image has all of them. Now: replace (revoke) the key first; then build without it, and pass the key at run time, or as a secret mount if the build needs it. Deleting the image alone is wrong.
8. `COPY . .` reads the README, so it runs again, and the installation after it too: about 61 seconds. Order: package list, install, then only the app folder. Code then costs 1 second, and the README is not in the image at all.
9. The `CMD` line in shell form (without square brackets). A shell is started first and the signal does not reach the server, so it never leaves by itself and is killed when the 10 seconds are over. Fix: the exec form.
10. `latest` is a tag, and it now points to today's bytes. Deploy by digest, or by a tag used once, such as the commit. Pinning the base image by digest opts out of automated security fixes, so let a bot propose updates.
11. The lesson does not say. It states that the workflow and the image have not been built or run. Its build times are assumptions. Wrong if a number is given.
12. Right, in this order or close: the push builds an image (package list, install, code); it is started with a pretend model, asked a good and a bad question, and stopped in the middle of a reply; the same image goes to production, with keys and the model's name given at the start, and a missing setting stops it; new containers answer `/ready` and get traffic; the old one gets SIGTERM, says not ready, takes nothing new, finishes the user's reply within the grace period, and exits, or is killed at the end of it. Whether the answers are good is checked by evals and the canary, not here.
