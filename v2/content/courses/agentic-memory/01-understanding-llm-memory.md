---
title: "Understanding Memory Inside LLMs"
description: "Train a small next-token model, inspect its hidden representations and find the limit of what its weights can tell you."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 for a thought experiment, 15 to train a baseline, 15 on representations and 20 for the lab.

So where's my talk?

Let's say you ask a language model and it answers *Cedar, first floor*. You go there and, sure enough, there's a room called Cedar. Does the model remember where the talk is?

I left out a small detail. The organizers haven't assigned the rooms yet.

## What counts as remembering?

I'd start with a much easier experiment. Type your name. Now imagine doing the same thing on a keyboard where someone shuffled the keys last night. You still know your name, you know how to spell it and you can see every single letter. What's changed is how much work it takes.

That's the bit I want to keep from muscle memory. Practice can change the cost of doing something. We'll see an exact engineering example of saved computation in the next chapter. The biology is a separate question and the analogy stops well before we start multiplying matrices.

For now let's give ourselves two ways to be impressed by a machine. Can it do a task more accurately given access to the past? Can it do the same task with less work? We'll have to measure those separately.

## A model with a remarkably short education

A language model assigns probabilities to possible next tokens. A token might be a word, a piece of a word or punctuation. For this experiment each event name and each room gets exactly one token. We'll train on old schedules. Read the rows as counts, so we've seen Memory in Cedar three times and in Birch once.

```python
import numpy as np

events = ["Memory", "Vision", "Robotics"]
rooms = ["Cedar", "Birch", "Oak"]
counts = np.array([[3, 1, 0], [0, 3, 1], [1, 0, 3]])
W = np.log(counts + 1.0)

def softmax(x):
    z = np.exp(x - x.max(axis=-1, keepdims=True))
    return z / z.sum(axis=-1, keepdims=True)

def prior(event):
    return softmax(W[events.index(event)])

print(dict(zip(rooms, prior("Memory").round(3).tolist())))
```

We fitted a smoothed bigram model. It's a very small language model, small enough that you can read its entire education in one line. You'll get **0.571, 0.286 and 0.143**. Adding one to every count gives every room a chance. Taking logs lets us work in scores, or *logits*. Exponentiating them and dividing by their sum gives us probabilities again. Subtracting the maximum protects against overflow and cancels in the ratio.

> P(room j | event i) = (countᵢⱼ + 1) / (sum of counts for i + 3)

In a Transformer the scores depend on a much richer history. At position t a network computes a hidden vector hₜ from the prefix, then projects it into one score per possible next token. A common training objective is the average of −log P(actual next token | prefix). Giving the correct token a tiny probability hurts quite a bit. Calculate that loss for Cedar, then for Oak. You should get about 0.56 and 1.95 in natural log units.

## Parametric and non-parametric memory

Delete the original counts from a copy of this experiment. The prediction survives because the information is now in W, the **parameters**. Today's schedule lives somewhere else. We can read it when a question arrives and leave W alone. That's the basic appeal of **non-parametric memory**. We can change a record without having to fit the model again.

There's a third thing worth inspecting. While a model is processing text, it produces temporary numerical representations. Think about *bank* in “the river bank” and “the bank declined my card”. Even if both uses start from the same token embedding, attention can bring very different context into that vector. Those activations are **latent**. They don't automatically become a diary the agent can open tomorrow.

The survey calls readable notes and structured records **token-level memory**. Our SQLite rows later on will be examples. A vector used to look up one of those rows is an index. The row still contains the information we'll hand to the model.

## A small philosophical inconvenience

Suppose two models agree that a violin is closer to a cello than to a bicycle. Do they represent a violin in the same way?

Let's make the question annoying. I'll take a representation and rotate the whole thing by 90 degrees.

```python
A = np.array([[1., 0.], [.8, .2], [0., 1.]])
B = A @ np.array([[0., -1.], [1., 0.]])
def geometry(x):
    u = x / np.linalg.norm(x, axis=1, keepdims=True)
    return u @ u.T

print(A, B, geometry(A).round(2), sep="\n")
assert not np.allclose(A, B)
assert np.allclose(geometry(A), geometry(B))
```

Same relationships. Different coordinates. If you tried to copy a vector straight from one model into the other you'd have a problem, even in this ridiculously friendly example.

In [*The Platonic Representation Hypothesis*](https://proceedings.mlr.press/v235/huh24a.html), Huh and colleagues found that larger vision and language models in their comparisons increasingly agreed about which examples were close. Their much bigger conjecture is that different learning systems may converge towards a shared statistical picture of reality. I'm quite happy to spend an afternoon on what “reality” means here. For now, the experiment establishes agreement about relationships under rotation. It says nothing about two independently trained models having identical thoughts.







## GPU experiment

Run the same question with a blank history, then with each schedule and finally in a fresh call. The notebook also compares masked mean representations at three depths. Pooling and tokenization can change the result. This is a within-model probe, not a replication of Huh et al. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 1 · Make a confident mistake

1. In a fresh cell create a copy of the counts. Multiply only the historical Memory row by 100, smooth again and recompute its probabilities. Write down the most likely room.
2. The organizer has just assigned **Birch** for today. Compare the loss on Birch before and after duplicating history. Would more old schedules have helped?
3. Replace the rotation with `np.diag([1., 4.])`. Which instrument is now closest to the bicycle by cosine similarity? Explain the change by drawing the vectors.
4. Sketch a test that distinguishes an assistant reading a calendar from one replaying a memorized answer. Keep the wording fixed and change exactly one record.

**Check your reasoning.** Cedar stays on top. Birch drops from 2/7 to 101/403. The cello tilts toward the bicycle. If your calendar test changes both the question and the fact, you won't know which change caused the answer to move.

The GPU lab starts with a deliberately blank chat. Ask where the fictional event is, supply a schedule and then start another blank chat. Record the exact prompts. A correct first guess is still a guess.

## What happens when we generate a sentence?

Our little model predicts one room. An actual decoder might generate “Your talk is in Birch”. Each time it generates a token, it appends that token to the input and predicts the next one. If we run the whole network on that growing input every single time, how much of the work did we already do?

That's a rather expensive way of finding out what comes after “in”.

See [Vaswani et al., section 3](https://arxiv.org/abs/1706.03762) for attention and [Hu et al., sections 2 and 3](https://arxiv.org/html/2512.13564v1) for the distinctions between model state and agent memory.
