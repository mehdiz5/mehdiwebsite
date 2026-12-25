---
title: "Working memory and context limits"
description: "Decide what a model needs to see for its next decision and test whether it uses the information."
label: Agentic Memory / 60 min
sample: false
---

Before we start changing the model, I’d like to see the exact input it received on that last call.

There’s usually a bit of confusion here because the conversation *you* see and the conversation the *model* sees can be two very different things. You can scroll up and point to the message where you said “don’t upgrade dependencies”. The model may never have received that message on the call that produced the suggestion.

## Three different limits

The application can keep a **history** of everything that happened. The model has a **context window**, a limit on how many tokens it can process together, including the answer it’s about to generate. Somewhere in between, the application decides what information should be available for the current decision. We’ll call that the agent’s **working memory**.

The KV cache from the previous chapter can make processing a particular input cheaper. It has no idea which of your instructions you’d be most annoyed to see left out of that input.

Let’s make the limit absurdly small so we can see what goes wrong. We have room for twelve words. The most recent thing you said is probably relevant, so why don’t we just keep the last twelve?

```python
request = "Fix failing tests"
constraint = "Do not upgrade dependencies"
permission = "Suggest only"
log = [request, constraint, permission,
       "Cache already cleared", "Restart already tried",
       "The build produced a long warning", "Tests failed"]

def tail(items, budget):
    return " ".join(items).split()[-budget:] if budget > 0 else []

print(" ".join(tail(log, 12)))
```

The last few words still mention a warning. The instruction about dependencies disappeared. We’ve found one failure before the model has even run.

## Save space for the important parts

Imagine you were handing this task to a colleague halfway through debugging it. You’d probably start with what you’re trying to fix, what you’re allowed to change and what you’ve already tried. You’d be unlikely to start reading out the log file backwards until they asked you to stop.

So let’s give the goal, the constraint and the permission a guaranteed place in the input. We’ll spend whatever is left on recent messages, keeping each one intact.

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

The required messages take 3 + 4 + 2 = 9 words. “Tests failed” takes two more. One word stays unused. That's fine.

In real code, count **tokens** with the model's tokenizer after applying the chat format. Allow for the instructions and the answer too. If the total limit is 4,096 tokens, the reply needs 512, the system instructions use 300 and the question uses 84, that leaves **3,200** for history.

> History budget = context limit − reserved output − system instructions − question

If the required items alone exceed the budget, `pack` raises an error. Shorten the input or ask for clarification before you drop a constraint.

## When two short messages beat one long one

There’s still something arbitrary about working backwards through the messages. Suppose an error report from ten minutes ago is much more informative than the last thing I typed. Could we choose by usefulness instead?

Give yourself six words of space. One four-word message is worth five points. Two shorter messages cost three words each and are worth four points apiece. Pick the most useful message first and you get five points. Keep the two shorter ones and you get eight.

The points are made up. The decision is very real, especially once the agent has to choose between a long file, a few error messages and a summary of what it already tried.

Call the cost of message i in words cᵢ, its usefulness vᵢ and the total budget B. Let xᵢ be 1 if we keep it and 0 if we drop it.

> Maximize Σᵢ vᵢ xᵢ subject to Σᵢ cᵢ xᵢ ≤ B.

That's the **0/1 knapsack problem**. It assumes we can add up the values. In a conversation “it changed” might be useless without the message that says what “it” means. Keep related messages together when one depends on the other.

## Was the line missing or ignored?

First check whether the sentence survived. Then check whether the answer used it. A passing test for the first tells us very little about the second.

In [*Lost in the Middle*](https://arxiv.org/abs/2307.03172), changing the position of relevant information changed performance on several tasks. Evidence in the middle was often harder to use. Test that on your model. [MemGPT](https://arxiv.org/abs/2310.08560) explores moving material between active context and an external store. That gives the agent another decision to make. Which items should it move out?

## GPU experiment

Hide “The first failing test is test_parser_42” among unrelated log messages. Put it at the beginning, middle and end without cutting anything. Check for **test_parser_42** each time. If all three work, increase the number of distractions. Keep the question fixed.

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
2. The user now approves one package upgrade. How would you preserve the exception without losing the original limit on other changes?
3. Use `itertools.combinations` to test every subset of the three messages in the six-word example. How much work would 40 messages take?
4. Compare the software check above with `position_test()` in the GPU notebook. Which failure would you fix by changing `pack`?

**Check.** With 12 words the last-words rule only works when the constraint comes last. In the middle we need 4 words plus five later messages of 3 words each, or 19. Trying every subset takes 2ⁿ possibilities.

We’ve assumed something fairly generous so far. Somewhere in the history there was a sentence that would have helped. What if the answer is sitting in a file the model has never seen? No clever arrangement of our twelve words is going to put it there.

**Suggested pace** · 10 min to trace the problem, 15 to select context, 10 on long inputs and 25 for the lab.
