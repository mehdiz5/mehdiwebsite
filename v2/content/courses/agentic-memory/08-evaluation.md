---
title: "Did memory actually help?"
description: "Run the same six trips with different parts of the assistant turned off and compare the results."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min to write tests, 15 to combine the parts, 20 to compare results and 15 to explain one failure.

The app gives you the right platform. Then it opens a web link when you have no signal.

Would you give it a pass?

Let's write down three things separately. Did it find the right platform? Can we trace the answer to the right record? Did it choose something that makes sense for the connection and ticket we have?

## Write the answer key first

Read the second example below as “Paris at noon, offline, with a saved ticket”. We expect platform 5, station record S1 and the saved copy. Change just one thing, remove the saved copy, and the last answer should become `ask`.

```python
cases = [
    ("Paris", 9,  "online",  False, ("2", "S0", "web")),
    ("Paris", 12, "offline", True,  ("5", "S1", "saved")),
    ("Paris", 12, "offline", False, ("5", "S1", "ask")),
    ("Rome", 12, "online",  False, ("7",   "S2", "web")),
    ("Madrid",  12, "online",  True,  (None, None, "ask")),
    ("Rome", 12, "unknown", True,  ("7",   "S2", "ask")),
]
```

The two clocks from chapter 6 are equal in this small test. Keep the delayed-update checks as separate tests. Madrid has no record, so the right decision is to ask. Write a seventh case before reading on and keep it aside until the end.

## Compare four versions

| Version | How it finds the platform | How it opens the ticket |
| --- | --- | --- |
| `prior` | Guess from old trips | Default rule |
| `static` | Search a single copy of the board | Default rule |
| `temporal` | Check the source and both times | Default rule |
| `adaptive` | Check the source and both times | Also use the rule from past trips |

The static board shows the noon update even for our 9 am question. That's deliberate. If you test an old decision with a newer copy of the data you can give the assistant knowledge it couldn't have had.

```python
def locate(destination, hour, mode):
    if mode == "prior":
        if destination not in destinations:
            return None, None
        return platforms[int(prior(destination).argmax())], None
    if mode == "static":
        return extract(destination, evidence(destination + " platform", docs))
    return platform_at(db, destination, hour, hour)

def plan(destination, hour, network, copy, mode, episodes):
    platform, source_id = locate(destination, hour, mode)
    rules = learn(episodes) if mode == "adaptive" else {}
    action = choose(network, copy, rules) if platform else "ask"
    return platform, source_id, action

def evaluate(mode):
    rows = []
    for destination, hour, net, copy, expected in cases:
        pred = plan(destination, hour, net, copy, mode, history)
        rows.append((pred[0] == expected[0], pred[:2] == expected[:2],
                     pred[2] == expected[2], pred == expected))
        if pred != expected:
            print(mode, destination, hour, net, copy, pred, "wanted", expected)
    return np.array(rows).sum(axis=0).tolist()

for mode in ["prior", "static", "temporal", "adaptive"]:
    print(mode, evaluate(mode))
```

Each number counts passes out of six, including correct decisions to ask. The second column of scores requires **both** the right platform and its source.

| Version | Platform | Platform and source | Action | All three |
| --- | --- | --- | --- | --- |
| Guess | 2 | 1 | 4 | 1 |
| Search a single board | 5 | 5 | 4 | 3 |
| Check both times | 6 | 6 | 4 | 4 |
| Add experience | 6 | 6 | 6 | 6 |

Look at the last two rows. The learned rule didn't improve platform accuracy at all. It fixed two decisions about opening tickets. This is why the choice of measurement matters.

Changing one component and repeating the same tests is called an **ablation**. Six cases are enough to catch these specific mistakes. They tell us little about another station, a new ticket format or a cancelled train.

## GPU experiment

Now ask a language model to give all three answers at once. The expected response to the second case is `5 S1 saved`. In our Qwen2.5 1.5B run it said `5 S1 web`. It read the board correctly and picked the wrong action.

Open `agent-traces.csv`. Each row contains the input, the model's reply, the checked decision and what happened in the simulator. Keep three scores separate.

1. **Model alone.** Did it propose the right three values? With the learned rule in the prompt it passed 2 of 6.
2. **After correction.** Our Python policy replaced four wrong answers and brought the result to 6 of 6. Those four corrections belong to the policy.
3. **Ticket actually opened.** Count successful opens. Correctly asking for help still leaves the ticket closed.

## Why “Platform 5” failed a test

We gave the model a smaller job. Read a sentence and return just the number. The app already knows the record ID and can choose how to open the ticket.

Our first check expected `5`. The model wrote `Platform 5`. Rejecting it left just one passing case, the missing train. We changed the parser to allow either spelling, then checked the extracted digits against the official record. A wrong number still fails.

With that fix the smaller task passed **4 of 6** without past attempts and **6 of 6** with them. This is a controlled example. We created the sentence from a database row, so reading that row directly is simpler. Try a real sentence you write yourself and see where the method breaks.

[Run the chapter 8 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 8 · Try to prove yourself wrong

1. Run the case you set aside. Then add a cancellation, a delayed update, a missing ticket and two users with different preferences. Test the preference function separately because the six trip checks don't score format.
2. Disable one part at a time. Keep the inputs, hardware and settings fixed. Record the sources, action, raw reply, token count and time. For timings, warm up first and report a median and spread.
3. Count wrong actions when the app should have asked and unnecessary requests for help when it had enough evidence. For the trips where a ticket could open, measure how often it did.
4. Pick one failure, change one thing and rerun the same tests. Keep the failing case as a regression test. Write down which version you'd ship and why.

## What is a saved second worth?

Suppose you give a completed task one point, charge two points per wrong action and charge 0.01 points per second. One saved second is worth 0.01. A wrong action costs as much as 200 seconds. Would you use the same price for a slow search and for sending someone to the wrong train?

> Utility = completed tasks − λ × wrong actions − μ × seconds

Here λ is the cost of one wrong action and μ is the cost of a second. Choose them before you compare versions. Keep the original measurements alongside the total.

## Back at the station

The weights held a pattern. The cache saved computation. The prompt kept “no signal” in view. The board supplied a current fact. The saved preference removed a repeated question. Past attempts changed which ticket opened first.

Next time someone says an agent needs better memory, ask what went wrong. Did it guess, lose an instruction, trust an old record, repeat a failed action or just take too long? Each problem gives you a different experiment to run.

For a larger set of tests see [LongMemEval](https://arxiv.org/abs/2410.10813). Revisit the [agent memory survey](https://arxiv.org/abs/2512.13564) and classify one failure from your own test set.
