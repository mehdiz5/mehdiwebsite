---
title: "Learning from experience"
description: "Turn observed results into a reusable procedure and test when it should stay out of the way."
label: Agentic Memory / 60 min
sample: false
---

Imagine spending fifteen minutes explaining to a colleague how to run a project’s tests. The next day they come back with the same problem, so you ask if they remember what happened yesterday.

They do, actually. In considerable detail. They can recite the entire conversation, including the bit where you told them how to fix it.

Then they go off and make exactly the same mistake.

This is the distinction I wanted to get to when we started with the two keyboards. Being able to recall a previous experience and being able to *use* it are two different abilities. How would we catch the difference in code?

I’d look at the first action the agent takes **before** it gets the error a second time.

## What happened and what we inferred

Imagine the network drops. The remote test service fails. We try the same checks locally and they pass.

- An **episode** records what we tried, under which conditions and what happened.
- A **reflection** is an interpretation. Maybe the connection caused the failure.
- A **skill** is something we can do next time. When offline, use a verified local setup if one is available.

Here’s why I’m being picky about the distinction. A connection timeout is an observation. “The network was down” is one possible explanation. “Always run the tests locally” is a very ambitious conclusion to draw from a single timeout.

If we store only the conclusion, the next agent inherits all our confidence and none of the evidence it might need to disagree with us.

## Give the agent feedback it can’t award itself

In this simulator `remote` requires a connection. `local` needs a working local setup. `ask` stops and requests help. Nothing here executes a generated command.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Episode:
    run: str
    network: str
    action: str
    passed: bool

def simulate_tests(network, action, local_ready):
    if action == "local":
        return local_ready
    return action == "remote" and network == "online"

history = []
for run, network, action, local_ready in [
    ("A", "offline", "remote", True),
    ("A", "offline", "local", True),
    ("B", "offline", "local", True),
    ("C", "online", "remote", False)]:
    history.append(Episode(run, network, action,
                           simulate_tests(network, action, local_ready)))
```

A is one run with two attempts. B is a different run. C checks that the remote route still works online. `simulate_tests` represents an external check. In a real runner I’d inspect the exit status and whether the expected tests actually ran. A model can type “all tests passed” very quickly.

## Learn one small rule

One successful recovery suggests a possible shortcut. I’d want to see it work again before I allowed it to change what the agent tries first. Running the same command twice during the same outage would be fairly weak evidence, so we’ll count distinct runs.

Here’s a deliberately conservative first attempt. After a failed remote attempt, require successful local attempts on two distinct offline runs. Stop using the shortcut if a local attempt fails offline. The number two is a design choice. We’re going to try to break it in the exercise.

```python
def learn(episodes):
    successes = {e.run for e in episodes if e.network == "offline"
                 and e.action == "local" and e.passed}
    failed_link = any(e.network == "offline" and e.action == "remote"
                      and not e.passed for e in episodes)
    regression = any(e.network == "offline" and e.action == "local"
                     and not e.passed for e in episodes)
    if failed_link and len(successes) >= 2 and not regression:
        return {"offline": "local"}
    return {}

def choose(network, local_ready, skill):
    if network == "unknown":
        return "ask"
    action = skill.get(network, "remote")
    return "ask" if action == "local" and not local_ready else action

skill = learn(history)
print(learn(history[:2]), skill)
print(choose("offline", True, {}), choose("offline", True, skill))
```

With A alone, `learn` returns `{}`. Add B and it returns `{"offline": "local"}`. If we’re offline but the setup is missing, the active rule asks for help.

We chose the candidate rule and threshold. The history determines whether the agent activates the rule. That’s a narrow form of learning from experience. Two runs would be weak evidence for a general rule, especially if the local suite covers fewer tests.

## Can a model suggest a better rule?

We supplied the candidate rule ourselves. Could we let a language model propose one from the history instead?

[Reflexion](https://arxiv.org/abs/2303.11366) explores using written feedback from previous attempts to guide later decisions. [Voyager](https://arxiv.org/abs/2305.16291) takes a different approach and keeps executable skills. In either case, an agent can carry something forward without updating its model weights.

The difficult part is deciding how far the lesson travels. Suppose the local test suite on another project skips every test that needs a database. A green check on your laptop now means something quite different from a green check on the server. [AFTER](https://arxiv.org/abs/2606.23127) studies how procedures transfer when tasks or models change. Let’s see if our own proposed rule even survives a change of setup.

## GPU experiment

Read the model’s proposal. In our run it considered the connection and the action but omitted the check for a working local setup. Look for a case where following its advice would fail. Keep proposed rules out of the decision path until you’ve tested them.

[Run the chapter 7 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 7 · Try to break the rule

1. Repeat the first successful local attempt ten times. How many distinct runs did you observe?
2. Predict the decision offline with and without a local setup, online with no local setup and with an unknown connection. Compare the learned rule with always trying remote and always trying local.
3. Add a failed local run D. Is a missing dependency evidence against local execution itself? Add `local_ready` to `Episode` and adjust the rule.
4. Store the episodes in SQLite. Close the file and rebuild the skill in a new session. Import the same history twice and check for duplicate attempts.

**Check.** The guarded choices are local, ask, remote and ask. A correct request for help can still leave a job unfinished.

Suppose I keep the procedure but delete the history. The agent can still do the job. It just can’t explain how it learned. Does it remember?

**Suggested pace** · 10 min to inspect a failure, 15 for the history, 10 for the rule and 25 for the lab.
