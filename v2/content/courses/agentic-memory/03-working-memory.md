---
title: "Working memory under a limit"
description: "Keep the information needed for the next decision when the conversation gets too long."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min to trace the problem, 15 to select context, 10 on long inputs and 25 for the lab.

> “Find my Paris ticket. I have no signal at the station. Just show it to me.”

Your assistant checks the booking, looks up the station and reads a long list of nearby cafés. Then it gives you a link that needs internet.

Before changing the model, print exactly what it received. Is the sentence about having no signal still there?

## What the model actually sees

The **history** contains everything that happened. **Working memory** is the part we need right now. The **context window** is the limit on how much the model can take in and generate in one call.

Try the simplest rule first. Keep only the last 12 words.

```python
request = "Find Paris ticket"
constraint = "No signal at station"
permission = "View only"
log = [request, constraint, permission,
       "Booking email received", "Coffee near entrance",
       "The station has spectacular green wallpaper", "File saved"]

def tail(items, budget):
    return " ".join(items).split()[-budget:] if budget > 0 else []

print(" ".join(tail(log, 12)))
```

You kept the wallpaper. You lost the ticket request, the signal problem and the instruction to only view the ticket. We've found a bug before the model has even run.

## Save space for the important parts

Keep the goal, the constraint and the permission first. Then work backwards through recent messages and add whole ones while they fit.

```python
def pack(required, optional, budget):
    used = sum(len(x.split()) for x in required)
    if used > budget:
        raise ValueError("Required context exceeds the budget")
    chosen = list(required)
    for text in optional:
        n = len(text.split())
        if text not in chosen and used + n <= budget:
            chosen.append(text)
            used += n
    return chosen

must = [request, constraint, permission]
print(pack(must, reversed(log[3:]), 12))
```

The required messages take 3 + 4 + 2 = 9 words. “File saved” takes two more. One word stays unused. That's fine.

In real code, count **tokens** with the model's tokenizer after applying the chat format. Allow for the instructions and the answer too. If the total limit is 4,096 tokens, the reply needs 512, the system instructions use 300 and the question uses 84, that leaves **3,200** for history.

> History budget = context limit − reserved output − system instructions − question

If the required items alone exceed the budget, `pack` raises an error. Shorten the input or ask for clarification before you drop a constraint.

## When two short messages beat one long one

With six words of space, you can keep one four-word message worth five points. Or you can keep two three-word messages worth four each. Picking the single most useful message earns five points. Taking both short ones earns eight.

Call the cost of message i in words cᵢ, its usefulness vᵢ and the total budget B. Let xᵢ be 1 if we keep it and 0 if we drop it.

> Maximize Σᵢ vᵢ xᵢ subject to Σᵢ cᵢ xᵢ ≤ B.

That's the **0/1 knapsack problem**. It assumes we can add up the values. In a conversation “it changed” might be useless without the message that says what “it” means. Keep related messages together when one depends on the other.

## Was the line missing or ignored?

First check whether the sentence survived. Then check whether the answer used it. A passing test for the first tells us very little about the second.

In [*Lost in the Middle*](https://arxiv.org/abs/2307.03172), changing the position of relevant information changed performance on several tasks. Evidence in the middle was often harder to use. Test that on your model. [MemGPT](https://arxiv.org/abs/2310.08560) explores moving material between active context and an external store. That gives the agent another decision to make. Which items should it move out?

## GPU experiment

Hide “My Paris ticket is saved as file P42” among unrelated seat assignments. Put it at the beginning, middle and end without cutting anything. Check for **P42** each time. If all three work, increase the number of distractions. Keep the question fixed.

[Run the chapter 3 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 3 · Find the point where the sentence disappears

```python
def positions():
    extras = [f"Observation {i} recorded" for i in range(10)]
    for i in [0, 5, 10]:
        items = extras.copy()
        items.insert(i, constraint)
        yield i, items

for i, items in positions():
    recent = " ".join(tail(items, 12))
    protected = pack([constraint], reversed(items), 12)
    print(i, constraint in recent, constraint in protected)
```

1. Try limits of 8, 12 and 35 words. Record whether the constraint survived in each version. How many words does the middle case need?
2. Now the phone reconnects. What goes wrong if we keep both “no signal” and “online” forever? Sketch a single current status with a time and source.
3. Use `itertools.combinations` to test every subset of the three messages in the six-word example. How much work would 40 messages take?
4. Compare the software check above with `position_test()` in the GPU notebook. Which failure would you fix by changing `pack`?

**Check.** With 12 words the last-words rule only works when the constraint comes last. In the middle we need 4 words plus five later messages of 3 words each, or 19. Trying every subset takes 2ⁿ possibilities.

Our assistant can now keep a fact it received. It still hasn't seen today's departure board. Where does that information come from?
