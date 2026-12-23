---
title: "Did memory actually help?"
description: "Replay the same tasks across four systems, inspect the failures and test an LLM against a deterministic baseline."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 to freeze the test cases, 15 to assemble the assistant, 20 to run ablations and 15 to defend your results.

Say I show you a demo where the assistant opens the right notebook in the right room and even remembers I like PDFs.

You should be a little suspicious. I wrote the assistant, I wrote the test and I picked the demo.

So let's give you the part I'd normally control. You'll write an additional test before you change the code.

## Freeze the questions

A case contains the event, the clock time, the network status, whether we have a verified local copy, and the expected room, source and action. We'll use the same value for both clocks here. Keep the asymmetric clock tests from chapter six as separate unit tests.

```python
cases = [
    ("Memory", 9,  "online",  False, ("Cedar", "S0", "hosted")),
    ("Memory", 12, "offline", True,  ("Birch", "S1", "local")),
    ("Memory", 12, "offline", False, ("Birch", "S1", "ask")),
    ("Vision", 12, "online",  False, ("Oak",   "S2", "hosted")),
    ("Audio",  12, "online",  True,  (None, None, "ask")),
    ("Vision", 12, "unknown", True,  ("Oak",   "S2", "ask")),
]
```

Hours and IDs are part of the answer. If the assistant gives you the right room based on an ineligible document, we want to know. The static retrieval baseline has a fixed snapshot of the website. It has an unfair peek at the new room at 9. That's a defect we're deliberately trying to catch. Never use a future snapshot in a historical production evaluation.

## Assemble the loop

```python
def locate(event, hour, mode):
    if mode == "prior":
        if event not in events:
            return None, None
        return rooms[int(prior(event).argmax())], None
    if mode == "static":
        return extract(event, evidence(event + " room", docs))
    return room_at(db, event, hour, hour)

def plan(event, hour, network, copy, mode, episodes):
    room, source_id = locate(event, hour, mode)
    rules = learn(episodes) if mode == "adaptive" else {}
    action = choose(network, copy, rules) if room else "ask"
    return room, source_id, action

def evaluate(mode):
    rows = []
    for event, hour, net, copy, expected in cases:
        pred = plan(event, hour, net, copy, mode, history)
        rows.append((pred[0] == expected[0], pred[:2] == expected[:2],
                     pred[2] == expected[2], pred == expected))
        if pred != expected:
            print(mode, event, hour, net, copy, pred, "wanted", expected)
    return np.array(rows).sum(axis=0).tolist()

for mode in ["prior", "static", "temporal", "adaptive"]:
    print(mode, evaluate(mode))
```

Here's the answer key for the unmodified six cases. The columns count passes out of six, including correct abstentions.

| System | Room | Room and source | Action | All three |
| --- | --- | --- | --- | --- |
| Historical prior | 2 | 1 | 4 | 1 |
| Static retrieval | 5 | 5 | 4 | 3 |
| Time-aware retrieval | 6 | 6 | 4 | 4 |
| Plus the learned rule | 6 | 6 | 6 | 6 |

Look at the first and last columns. A lucky guess and an evidence-backed answer can point to the same door. You need a separate metric to notice the difference. And that last row means we passed six scenarios we designed ourselves. It says very little about which commercial assistant you should buy.

## Put a language model back in

The GPU notebook runs each case in three modes. First it retrieves from the static website. Then it filters the schedule at the requested time and gives the model the eligible source, the saved preference and the learned rule. The generator has to return a room, citation and action. A parser records malformed outputs as failures. A second score tolerates commas, so we can tell a formatting mistake from a bad decision. We compare the raw proposal with the fully equipped policy, fall back on disagreement and count each intervention. The corrected score measures the combined system. Using it to grade the generator would give the generator credit for our own code. We also test actions against the simulator and keep a trace of what the model actually saw.

Try giving the model *only* the eligible record. Then give it four more, including the stale one. The room can change without a single change to the model's weights. Keep the prompts when you report the result.






## One run that went quite badly

On a laptop RTX 3060 with Qwen2.5 1.5B Instruct, the adaptive prompt got **zero out of six** under the strict output contract. For the first case we wanted `Cedar S0 hosted` and got `Cedar, S0, hosted`. Fair enough. Let the parser ignore commas and two cases pass. Now look at the offline venue. It still wants to open a hosted notebook.

So let's give the model a smaller job. Read one official sentence and return the room. The controller already knows which record it retrieved, so it can attach that ID itself. It checks the answer against the record and uses the tested rule to pick an action. With no episodes that system passed four cases. With the four rehearsal observations it passed six, including the two offline cases.

We're generating a sentence from a database row and asking a language model to extract what we just put there. Yes, that's as silly as it sounds. Keep the database lookup as the baseline. The point of this test is to separate extracting a fact from deciding what to do with it. In your own trial replace our template with a real paragraph you wrote and see where the result stops holding.


## GPU experiment

Inspect agent-traces.csv. The raw prediction, the policy check and a successful simulated demo are three distinct measurements. The static run uses MiniLM, so compare temporal versus adaptive to isolate the rule. To isolate time filtering, also run static and temporal with the same candidate ranking. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 8 · Make your own benchmark

1. Add at least four new cases **before** editing the policy. Include a cancellation, a missing file, two people with different defaults and a delayed correction. Keep separate development and final examples. Test a new event name so lookup by memorized label can't save you.
2. Replay your cases with one component disabled at a time. Keep generation settings, hardware and inputs fixed. Log retrieved IDs, chosen action, exact output, latency and token counts. For latency report a median and a spread over repeated runs after warm-up.
3. Among cases that should ask, count inappropriate actions. Among answerable cases, count unnecessary abstentions. Separately measure the fraction of requested demos that actually pass rehearsal. If there are no eligible cases for a metric, report it as undefined.
4. Pick one error and change **one** mechanism. Rerun your frozen set and keep a regression example even if the error disappears. Submit the test data, the code diff, your results table and five sentences explaining what you would ship.

A possible cost model is **utility = completed tasks − λ × wrong actions − μ × seconds**. Choose units and weights *before* looking at results. If a wrong action is very costly, asking can be rational. If the action is harmless and reversible, you may choose differently. A single score won't tell the next engineer which assumption you made.

## Back to the keyboard

The model kept a pattern in its weights. The cache kept intermediate work. A short prompt kept us focused on the current job. The calendar let us revise a fact. And two rehearsals changed what happened in a different room.

If I erase the incident logs but leave the tested procedure in place, the assistant can still do the job. It just can't tell me how it learned to do it.

So, does it remember?

I'll leave that one with you.

For a much broader test suite see [LongMemEval](https://arxiv.org/abs/2410.10813). Compare its update, reasoning and abstention tasks with the six hand-written checks here. Then revisit [Hu et al.](https://arxiv.org/abs/2512.13564) and classify the piece of your agent that failed.
