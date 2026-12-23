---
title: "The one line we lost"
description: "Build working memory under a hard budget and distinguish missing evidence from evidence the model fails to use."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 to trace a failure, 15 to build a context policy, 10 on long-context research and 25 for an experiment.

> “Please prepare the Memory demo. The venue has no internet. Don't send anything yet.”

The assistant checks the calendar. Then the projector. Then it reads a very enthusiastic 47-page description of the venue. You ask it what you'll need on stage and it gives you a link to a hosted notebook.

Where exactly did we lose the plot?

## What an agent sees

Think of an agent as a loop. It observes something, chooses an action, gets a result and decides what to do next. The model may only see a selection of that history on each call. I find it helpful to print the **exact input** before blaming the model.

A log is useful for debugging. Working memory is the information we need to make the next decision. For our speaker that includes the goal, the connectivity constraint and whether we have permission to send the plan. The wallpaper in the foyer has had a very good run. It can go.

```python
request = "Prepare Memory demo"
constraint = "No internet at venue"
permission = "Draft only"
log = [request, constraint, permission,
       "Projector test passed", "Coffee near reception",
       "The foyer has spectacular green wallpaper", "Slides ready"]

def tail(items, budget):
    return " ".join(items).split()[-budget:] if budget > 0 else []

print(" ".join(tail(log, 12)))
```

Our unit here is a whitespace-separated word. In deployment you'd count tokens with the actual tokenizer **after** applying the chat template. A ten-word message can cost more than ten tokens, especially when the message is source code.

## Reserve space before filling it

Say the context limit is C and we'll reserve O for output, S for system instructions and Q for the question. That leaves C − O − S − Q for everything else. If this is negative, we need a shorter request or a different limit. Quietly dropping a constraint to make arithmetic work is a bad fix.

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

We spend nine words on required state. The last observation fits, leaving one word unused. This is deliberate. Keeping half a sentence like “do not” and dropping the verb would be an interesting compression algorithm to defend.

## Which optional messages are worth their cost?

Suppose you can keep six words. A message costs four and has value five. Two others cost three each and have value four each. Greedily taking the most valuable message gets you five. Taking both short ones gets you eight.

> Maximize Σᵢ vᵢ xᵢ subject to Σᵢ cᵢ xᵢ ≤ B, with each xᵢ either 0 or 1.

That's the 0/1 knapsack problem if costs and values add. In language the assumptions are shaky. “It moved” is almost useless until we retrieve what *it* refers to. Group related records, keep their source IDs and only summarize the low-risk parts. Make the summary traceable to the original in case it silently drops a negation.

## What if we just make the window bigger?

In [*Lost in the Middle*](https://arxiv.org/abs/2307.03172), Liu and colleagues moved relevant material around inside the input. On the models and tasks they studied, the position could make quite a difference. In several settings the middle was particularly unhelpful. That's an experiment to repeat on your model, especially if it's newer than theirs.

There are two distinct experiments here. Was the line present after packing? If it was, did the model use it? The first is a software test. The second needs a model and an outcome. Please don't publish the first as evidence for the second.

[MemGPT](https://arxiv.org/abs/2310.08560) takes the operating system analogy seriously and explores moving information between a limited active context and external storage. Now someone has to decide what to evict. Congratulations, we've given our language model a job in systems engineering.







## GPU experiment

Move the file ID through a fixed distractor list. Measure actual input tokens after chat formatting, then vary the number of distractors. Keep the correct file and the question fixed. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 3 · Hide the constraint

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

1. Reproduce the experiment for budgets 8, 12 and 35. Record constraint survival, total words and whether you split a message. Explain the threshold for the middle case.
2. Change the request to “The venue now has internet”. What breaks if you pin both messages forever? Draft a representation that keeps one current value and a link to its evidence.
3. Implement an exhaustive selector with `itertools.combinations` for the three messages above. Compare its choice with `pack`. Try ten messages, then estimate the work for 40.
4. In the GPU lab, call `position_test()` with the **untruncated** histories. Record the three answers verbatim. If you get perfect results, how would you make the trial harder without changing the question?

**Check.** With 12 words the tail keeps the constraint only at the end. The middle case needs 19 words. Enumerating subsets has 2ⁿ possibilities. An explicit decision record can protect the current constraint, but someone has to update it. We'll get to that.

Right now the new room isn't anywhere in our log. There's no clever way to summarize a message we never got.
