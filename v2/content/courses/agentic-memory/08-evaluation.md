---
title: "Designing and evaluating an agent"
description: "Test retrieval, time and experience separately, then measure what the language model contributes."
label: Agentic Memory / 60 min
sample: false
---

It’s very easy to give an agent a memory system, watch it solve a problem and conclude that the memory helped.

There is, of course, the slightly awkward possibility that it would have solved the problem anyway.

Back in chapter 1 we asked whether two agents with identical weights could behave differently because of what happened to them yesterday. We can finally make that question precise. We’ll give both agents the same request, the same tools and the same current information. We’ll let one use the procedure it picked up from previous attempts. Then we’ll look at the first action each one takes.

## What would count as getting it right?

We’re going to bring together three decisions we’ve already studied separately. Search has to find a project record. Our update policy has to decide whether that record actually applies. And the procedure we learned in chapter 7 has to decide how to run the tests.

For each case we’ll keep three parts of the decision visible.

- A **manager** such as pnpm.
- The **source** that supports the choice.
- An **action**. Try the remote runner, use the local setup or ask for help.

The second case below means “Web at noon, offline, local setup ready”. The right response is `pnpm S1 local`. Remove the local setup and we want it to ask instead. Mobile has no config at all.

```python
cases = [
    ("Web", 9,  "online",  False, ("npm", "S0", "remote")),
    ("Web", 12, "offline", True,  ("pnpm", "S1", "local")),
    ("Web", 12, "offline", False, ("pnpm", "S1", "ask")),
    ("API", 12, "online",  False, ("yarn",   "S2", "remote")),
    ("Mobile",  12, "online",  True,  (None, None, "ask")),
    ("API", 12, "unknown", True,  ("yarn",   "S2", "ask")),
]
```

Use a fresh notebook run for these checks. The code uses `docs` and `extract` from chapter 4, the SQLite config from chapter 6 and `history` from chapter 7. All six tasks are fictional. Write a seventh one yourself and keep it aside until the end.

## What changes when we remove one component?

The first version guesses from historical defaults. The second searches a single snapshot. The third checks the source and both clocks. The fourth adds the learned rule. Only the last two have the same lookup. Comparing them isolates the effect of experience.

```python
def locate(project, hour, mode):
    if mode == "prior":
        return {"Web": "npm", "API": "pnpm"}.get(project), None
    if mode == "static":
        return extract(project, evidence(project + " manager", docs))
    return manager_at(db, project, hour, hour)

def plan(project, hour, network, local_ready, mode, episodes):
    manager, source_id = locate(project, hour, mode)
    rules = learn(episodes) if mode == "adaptive" else {}
    action = choose(network, local_ready, rules) if manager else "ask"
    return manager, source_id, action

def evaluate(mode):
    rows = []
    for project, hour, net, local_ready, expected in cases:
        pred = plan(project, hour, net, local_ready, mode, history)
        rows.append((pred[0] == expected[0], pred[:2] == expected[:2],
                     pred[2] == expected[2], pred == expected))
        if pred != expected:
            print(mode, project, hour, net, local_ready, pred, "wanted", expected)
    return np.array(rows).sum(axis=0).tolist()

for mode in ["prior", "static", "temporal", "adaptive"]:
    print(mode, evaluate(mode))
```

The numbers count correct decisions out of six, including appropriate requests for help.

| Python policy | Manager | Manager and source | Action | All three |
| --- | --- | --- | --- | --- |
| Historical guess | 2 | 1 | 4 | 1 |
| Search one snapshot | 5 | 5 | 4 | 3 |
| Check source and time | 6 | 6 | 4 | 4 |
| Also use past outcomes | 6 | 6 | 6 | 6 |

The static snapshot knows about the switch to pnpm even at nine in the morning. That’s a deliberate mistake. Testing an old decision with a newer file can leak the future.

Look at the last two rows. The experience changed two actions. It didn’t improve factual accuracy at all. Disabling a component and rerunning the same test is an **ablation**. It tells us which component mattered for the cases we chose.

If we’d scored only the package manager, we’d be looking at two perfect scores and concluding that experience did absolutely nothing. The measurement you choose quietly decides which improvements you’re capable of seeing.

## GPU experiment

Now the fun part. The Python policy got all six right. I gave Qwen2.5 1.5B Instruct the records and the learned rule and asked for the same three fields.

**Zero out of six.**

Here’s a row from `example-traces.csv` in the workshop kit.

| What the model saw or did | Manager | Source | Action |
| --- | --- | --- | --- |
| Formatting example | bun | A7 | remote |
| Correct response for Web | pnpm | S1 | local |
| Actual response | pnpm | A7 | local |

Where did A7 come from? I put it in the prompt to show the model how to format an answer. It used that example ID in all six replies in the adaptive run. If we’d only measured which tool it chose, we’d have missed this.

The notebook records the raw reply before the Python policy intervenes. The policy fixed all six. That corrected score belongs to the combined system. Check `exact`, `accepted`, `after_guard` and `completed_after_fallback` in your CSV. A good decision to ask for help still leaves the tests unfinished.

## Give the model a smaller job

Our app already knows which record it selected. Why am I asking a language model to give me the ID I just gave it?

This time let the model extract the manager from a sentence. Check that answer against the source. The application attaches the ID and chooses an action. The records are structured, so a plain lookup is still the simplest baseline.

With exactly the same model and no previous attempts this system passed **four of six**. With the history it passed **six of six**. In the final replay the first two runs tried remote, failed and recovered locally. The next run went straight to local.

That’s evidence about this particular system on six hand-written tests. The extra experience went into a rule outside the model. No training happened during the replay.

[Run the chapter 8 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 8 · Try to prove yourself wrong

1. Run the case you held out. Add a retired project, a stale config and a machine missing a local dependency. Test personal preferences separately because our three fields don’t cover them.
2. Disable one part at a time. Keep the model, hardware, prompts and generation settings fixed except for the information you deliberately remove. Record the first action, source IDs, final result, latency and input tokens.
3. Count unnecessary requests for help separately from actions taken without enough evidence. Measure the fraction of jobs that actually ran. Warm up the GPU and report a median and spread for repeated timing trials.
4. Fix one failure and rerun the original tests. Keep a regression test even if the error disappears. Write five sentences explaining which version you’d ship and what you still don’t know.

## How much is a saved second worth?

Suppose you give a completed task one point, charge two points per wrong action and charge 0.01 points per second. One bad action now costs as much as 200 seconds of waiting. Would you choose the same numbers for autocomplete and for a production deployment?

> Utility = completed tasks − λ × wrong actions − μ × seconds

Choose λ and μ before you compare systems. Keep the original measurements alongside the total. For a broader evaluation see [LongMemEval](https://arxiv.org/abs/2410.10813), particularly its tests of updates and knowing when to abstain.

## So, are they the same agent?

I started by asking how we could build a system that benefits from having existed yesterday.

Think about what we ended up measuring. We timed a calculation whose answer was supposed to stay exactly the same. We checked whether a system could change its answer when a fact changed. And then we watched two agents with the same facts make different decisions because only one could use what happened to it yesterday.

On the first keyboard, I took away the labels and left you with the benefit of years of practice. On the second I gave you every letter back and took away a good part of that benefit.

I can do something fairly similar to our agent. I can hand you the exact model, down to the last weight, and leave out everything it learned about working with you.

Would you still call it the same agent?

I’m happy to leave that one open. At least now we know what to measure before we answer.

**Suggested pace** · 10 min to write tests, 15 to combine the parts, 20 to compare results and 15 to explain one failure.
