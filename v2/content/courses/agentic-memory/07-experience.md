---
title: "How many times do we have to break the demo?"
description: "Turn observed outcomes into a narrow reusable skill and test when it should stay out of the way."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 on an incident, 15 to record experience, 10 to derive a policy and 25 for transfer tests.

The venue has no internet. The room is right, the slides are right and the hosted notebook is sitting there with a very small spinning circle.

Now imagine the assistant gives me a beautiful explanation of why it failed. Next week, in a different building with the same constraint, it opens the link again.

Did it learn anything?

## What would count as improvement?

I'd like the second attempt to be different **before** someone points out the mistake. More specifically, I want the assistant to take a tested local copy when the room is offline and leave a working online setup alone when that's what the task requires. We can observe both behaviors without asking a model to describe its own intelligence.

An episode records what we observed, which action we tried and what actually happened. A reflection is an interpretation of that episode. A skill is a reusable way to act under specified conditions. Those can all be plain text. Their functions differ.

## Give the agent feedback it can't award itself

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Episode:
    run: str
    network: str
    action: str
    passed: bool

def rehearsal(network, action, has_copy):
    if action == "local":
        return has_copy
    return action == "hosted" and network == "online"

history = []
for run, network, action, copy in [
    ("A", "offline", "hosted", True),
    ("A", "offline", "local", True),
    ("B", "offline", "local", True),
    ("C", "online", "hosted", False)]:
    history.append(Episode(run, network, action,
                           rehearsal(network, action, copy)))
```

Our verifier is a simulator. A real rehearsal might disable networking, run a notebook in a clean environment and compare a generated output with a known result. “I successfully ran the notebook” in the model's answer tells us remarkably little about whether a notebook ran.

## Distill one small skill

```python
def learn(episodes):
    successes = {e.run for e in episodes if e.network == "offline"
                 and e.action == "local" and e.passed}
    failed_link = any(e.network == "offline" and e.action == "hosted"
                      and not e.passed for e in episodes)
    regression = any(e.network == "offline" and e.action == "local"
                     and not e.passed for e in episodes)
    if failed_link and len(successes) >= 2 and not regression:
        return {"offline": "local"}
    return {}

def choose(network, has_copy, skill):
    if network == "unknown":
        return "ask"
    action = skill.get(network, "hosted")
    return "ask" if action == "local" and not has_copy else action

skill = learn(history)
print(learn(history[:2]), skill)
print(choose("offline", True, {}), choose("offline", True, skill))
```

We wrote the candidate rule and the promotion criterion ourselves. The episodes decide whether the rule becomes active. Two successful runs are a teaching choice, a very weak guarantee in the real world. Duplicating one successful log line won't pass this test. One later failure disables the rule until we investigate. That's intentionally conservative.

The absence of a downloaded file matters. If we trained on offline venues that all had local copies, we'd have no evidence about the missing-copy case. There we explicitly ask for help. That's a design decision too.

## A research detour

[Reflexion](https://arxiv.org/abs/2303.11366) explores using verbal feedback from previous attempts in later trials without updating the underlying model's weights. [Voyager](https://arxiv.org/abs/2305.16291) builds up a library of executable skills in a game environment. Compare the question “What did I learn last time?” with “Which tested procedure can I call right now?”

In the GPU notebook we'll ask the model to suggest a lesson, then **keep that suggestion out of the action path** until we've tested it. If the suggestion is “always work offline”, the online-only case is about to be very useful.







## GPU experiment

Read the proposed reflection before reviewing the policy. Write one example where following the generated reflection literally would be a mistake. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 7 · Find a counterexample

1. Duplicate the first local success ten times. Check that the skill still doesn't activate without a second run ID.
2. Test an offline room with a copy, an offline room without one, a working online venue and a venue whose connectivity is unknown. Write down the expected action first. Compare an empty skill library, unconditional local playback and the rule we learned.
3. Append a failed local run D. Verify that the skill disappears. Is a missing file evidence against local playback itself? Extend the episode with `has_copy` and adjust the promotion rule.
4. Persist the episodes in SQLite. Close and reopen the connection, rebuild the skill and repeat the four decisions. Keep the run identity so repeated imports don't manufacture extra evidence.

**Check.** The guarded policy chooses local, ask, hosted and ask. Review the distinction between a safe abstention and a successfully completed demo. If the metric counts both as success, an agent can get quite far by doing very little.

I like this question more than the usual “did the model learn?” one. If the weights never changed and the system now handles a new venue better, where exactly does the acquired skill live?
