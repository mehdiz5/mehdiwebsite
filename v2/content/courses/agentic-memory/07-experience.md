---
title: "Learning from a failed ticket link"
description: "Use the result of earlier attempts to change what the assistant does next time."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min to inspect a failure, 15 for the history, 10 for the rule and 25 for the lab.

You're at the barrier. No signal. The app opens a web link, waits a few seconds and tells you you're offline.

You open the PDF saved on your phone. It works.

Tomorrow, same station, same signal. What would convince you the assistant learned something?

I'd like it to open the saved ticket **on the first try**. It can skip the apology too.

## What counts as experience?

| What we keep | Example | Technical name |
| --- | --- | --- |
| What happened | The link failed offline. The saved ticket opened. | Episode |
| An explanation | Maybe the web link needs a connection. | Reflection |
| A procedure we can reuse | When offline, open a verified copy if available. | Skill |

One successful attempt might be luck. And the file you saved yesterday may be for the wrong train. In our examples `has_copy=True` means the app has already checked that this is a usable copy for the current trip.

## Check what actually happened

We'll simulate three actions. `web` needs a connection. `saved` needs a verified copy. `ask` requests help and leaves the ticket unopened.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Episode:
    run: str
    network: str
    action: str
    passed: bool

def open_ticket(network, action, has_copy):
    if action == "saved":
        return has_copy
    return action == "web" and network == "online"

history = []
for run, network, action, copy in [
    ("A", "offline", "web", True),
    ("A", "offline", "saved", True),
    ("B", "offline", "saved", True),
    ("C", "online", "web", False)]:
    history.append(Episode(run, network, action,
                           open_ticket(network, action, copy)))
```

A is one trip with two attempts. B is a different trip. C is a case where the link still works. `open_ticket` checks the result in our toy world. A real app would need evidence that the right ticket actually opened. A model saying “done” isn't enough.

## Decide when to use the rule

Let's try a conservative policy. Turn on the offline shortcut after one failed web attempt and successful saved tickets on two distinct offline trips. If a saved ticket ever fails offline, stop using the shortcut until we investigate.

```python
def learn(episodes):
    successes = {e.run for e in episodes if e.network == "offline"
                 and e.action == "saved" and e.passed}
    failed_link = any(e.network == "offline" and e.action == "web"
                      and not e.passed for e in episodes)
    regression = any(e.network == "offline" and e.action == "saved"
                     and not e.passed for e in episodes)
    if failed_link and len(successes) >= 2 and not regression:
        return {"offline": "saved"}
    return {}

def choose(network, has_copy, skill):
    if network == "unknown":
        return "ask"
    action = skill.get(network, "web")
    return "ask" if action == "saved" and not has_copy else action

skill = learn(history)
print(learn(history[:2]), skill)
print(choose("offline", True, {}), choose("offline", True, skill))
```

With only A the result is `{}`. With B added, the result becomes `{"offline": "saved"}`. The next offline attempt changes from `web` to `saved`. If there's no copy, the active rule asks for help. An unknown connection also leads to `ask`.

We wrote the candidate rule and picked two trips as a teaching threshold. The evidence controls whether the rule is active. This is a narrow form of **learning from experience**. The model's weights haven't changed. Two trips would be weak evidence for deploying a real system.

## Can the model suggest the rule?

[Reflexion](https://arxiv.org/abs/2303.11366) uses feedback from earlier attempts in later trials. [Voyager](https://arxiv.org/abs/2305.16291) stores executable skills that can be reused. An explanation can inspire a procedure. The procedure still needs a test.

## GPU experiment

Ask the model for one rule after it reads the log. Our small model suggested avoiding the saved ticket offline, even though that's exactly when it worked. Try following the suggestion on paper before you let it influence any decision.

[Run the chapter 7 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 7 · Would this work on a different trip?

1. Duplicate the first saved success ten times. Should that count as ten trips? Check the set of run IDs in `learn`.
2. Write an expected action for each situation. Offline with a verified copy, offline without one, online without one and unknown connection with a copy. Compare the learned rule with always using the web and always using the saved file.
3. Append a failed saved attempt D. Should a missing file count against the idea of using saved tickets? Extend `Episode` with `has_copy` and revise the test.
4. Store the episodes in SQLite. Close the database, reopen it and rebuild the rule. Import the same history twice and check the number of unique attempts.

**Check.** The guarded choices are saved, ask, web and ask. Asking can be the right decision even when the passenger still can't get through the barrier. We'll measure those separately.

If I keep the rule but delete the history, the assistant can still do the job. It just can't tell me how it learned. Does it remember?
