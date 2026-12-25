---
title: "What a language model remembers"
description: "Explore patterns in model weights, temporary representations and what two models can have in common."
label: Agentic Memory / 60 min
sample: false
---

There’s something slightly odd about the phrase *adding memory to a language model*.

Open a completely fresh chat and ask the model to explain a Python decorator. Chances are you’ll get a reasonable explanation. You haven’t told it anything about Python. Where did that information come from?

Now ask it to explain the decorator you wrote this morning. Unless you’ve given it access to your files, you’re going to have to paste the code.

In both cases you’re asking about Python. The interesting difference is **when the information became available to the model**. To see why that matters, let’s build something small enough that we can point to exactly where its past went.

## How much of the past do we need to keep?

Imagine writing autocomplete for a terminal. You type `git ` and stop. What should we suggest?

Suppose the last four commands were `git status`, `git status`, `git diff` and `git status`. If all we care about is predicting which word follows `git`, the order of those four commands is irrelevant. We can throw it away and keep three counts.

| Next word | status | diff | log |
| --- | --- | --- | --- |
| Times it followed git | 3 | 1 | 0 |

There’s a decision hiding in that last zero. I’ve never typed `git log` in these four examples. Am I prepared to say I never will?

Let’s give each option one extra vote. Now we have 4, 2 and 1. Divide by 7 and we have a probability for each completion. Each word in this little vocabulary plays the role of a **token**, the unit of text our model predicts next.

```python
import numpy as np

commands = ["git"]
options = ["status", "diff", "log"]
counts = np.array([[3, 1, 0]])
W = np.log(counts + 1.0)

def softmax(x):
    z = np.exp(x - x.max(axis=-1, keepdims=True))
    return z / z.sum(axis=-1, keepdims=True)

def prior(command):
    return softmax(W[commands.index(command)])

print(dict(zip(options, prior("git").round(3).tolist())))
```

The model gives `status` a probability of 4/7, about 57%. That’s the best guess. If I want to see my unstaged changes, I want `diff`. You could have my entire shell history and still need to ask what I’m trying to do.

## Why go through logs and exponentials just to divide by seven?

If you looked at the code and wondered why we took a logarithm only to exponentiate it again, fair enough. We could have divided the counts by their sum.

What we’ve built is a **bigram model**. It uses one token to predict the next. Giving every option that extra vote is called **add-one smoothing**.

> P(next word given git) = (observed count + 1) / (total observations + number of choices)

I’ve written it the long way because a neural network doesn’t hand us a nice row of counts. It produces scores. They can be negative, they can be very large, and they certainly don’t have to add up to one. How do we turn those into probabilities?

Follow the three operations in the code. We’ll need the first two again when we get to attention.

1. `W` contains scores called **logits**. Ours are log 4, log 2 and log 1.
2. **Softmax** exponentiates those scores and divides by their sum. We get 4/7, 2/7 and 1/7. Subtracting the maximum first keeps the numbers small without changing the ratios.
3. To measure how wrong we were, take **−log of the probability given to the actual next token**. That’s about 0.56 for `status` and 1.95 for `log`. Confident mistakes cost more.

A Transformer reads many tokens, computes a vector at each position and turns the last vector into one score per possible next token. Training adjusts the model’s parameters to lower the average loss. Our tiny model gets its scores straight from the counts.

Here’s what we bought ourselves by throwing the history away. We can make exactly the same prediction from `W` as we could from those four commands. Here’s what it cost us. Ask me which command I ran *last* and the counts have no way of telling me. Several different histories would have produced exactly the same row.

That’s our first example of memory being useful for one question and completely inadequate for another.

## Weights, context and activations

Delete the counts after fitting `W`. The prediction survives. The parameters now carry information about the past. This is **parametric memory**.

Paste a file into the chat. The model can use it right away because those tokens are in its **context**. Take the file out and start a fresh call with no tools or saved history. The weights haven’t learned your file just because the model read it once.

Now consider “a tree branch” and “a Git branch”. The same token can end up with different lists of numbers inside the model depending on the words around it. Those temporary values are **activations**. We call the information they encode a **latent representation**. An agent that wants to reuse those values later has to preserve them somehow.

## Do two models have to agree on the numbers?

If we’re going to say that a model represents something internally, it would be nice to have some way of comparing what two models learned. The obvious thing to try is comparing the numbers directly. There’s a rather annoying problem with that.

Imagine three arrows drawn on a piece of paper. Two of them, representing a violin and a cello, point in almost the same direction. The third, representing a bicycle, points off to the side.

Now rotate the paper 90 degrees. Every coordinate has changed. Has anything about the relationship between the instruments changed?

The columns of `rotation` below let us do the same thing to our three vectors. Before running it, predict which output should change, the coordinates or the pairwise similarities.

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

Each row of `A` is an arrow in that order. `geometry` scales each arrow to length one, then compares every pair. The result is a table of **cosine similarities**. A score of 1 means two arrows point the same way. A score of 0 means they're at right angles. The first row is approximately `[1, 0.97, 0]` in both tables.

We now have a way of asking whether two representations agree without requiring them to use the same coordinates. That’s an interesting question even if all we did was rotate a piece of paper. It gets considerably more interesting when the two systems never saw the same kind of input.

## Do larger models eventually know the same things?

Here’s the part I find interesting. Give a vision model a bunch of photographs and a language model the corresponding captions. Pick an image and find the images closest to it. Then do the same with its caption. How many of the neighbours match?

In [*The Platonic Representation Hypothesis*](https://proceedings.mlr.press/v235/huh24a.html), Huh and colleagues found more agreement among larger models in their comparisons. They propose that scale and more diverse data and tasks might push learning systems toward a shared statistical picture of reality.

I’d happily spend the afternoon on the word “reality”. For now, imagine that one photo shows a serial number on a violin. The caption never mentions it. The two systems could agree beautifully about which instruments are alike. Would you trust both to read out the serial number?

## Two meanings of alignment

**Representational alignment** describes agreement about relationships between examples. **Behavioral alignment** concerns how a model responds to people and instructions.

[Zhou and colleagues’ LIMA experiment](https://arxiv.org/abs/2305.11206) fine-tuned a 65B parameter model on 1,000 carefully chosen examples. It followed a wide range of instructions, including new ones. Their *superficial alignment hypothesis* suggests that pretraining supplies much of the knowledge and tuning can teach a model how to express it.

That’s a different claim from the Platonic hypothesis. Neither result establishes that models know the same facts or that alignment alone accounts for capability differences.

Let’s turn the question around. If getting similar representations doesn’t guarantee the same behavior, what happens if we go all the way and give two agents **exactly the same weights**?

We’ll come back to that in chapter 8. For now we can isolate one of the variables. We’ll change what a model gets to read and leave every one of its parameters alone.

## GPU experiment

Ask which port a development server uses. First give no config, then `dev_port=3000`, then `dev_port=8080`, then no config again. In our run the answers went from unknown to 3000 to 8080 and back to unknown. Each request started fresh.

Then compare violin, cello and bicycle inside one model. The code averages the token vectors at three depths, skipping padding. Compare the first row at each depth. This illustrates the measurement. Replicating the paper would require independent models and many examples.

[Run the chapter 1 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 1 · Change one thing

1. Multiply the original counts by 100 before adding one to each count. Does the most likely completion change?
2. If we actually typed `diff`, calculate the loss before and after duplicating our history.
3. Replace the rotation with `np.diag([1., 4.])`. Which instrument moves closer to the bicycle? Draw the arrows.
4. Run the port test with two different instructions and one fixed config. Did the underlying fact change or just the way the answer came out?

**Check.** The chance of `diff` falls from 2/7 to 101/403. Its loss rises from about 1.25 to 1.38. The stretch tilts the cello toward the bicycle. A change in output format alone gives you little evidence about a change in knowledge.

[How a Transformer processes a sequence, section 3](https://arxiv.org/abs/1706.03762)

We’ve spent most of this chapter asking what makes a prediction change. For the next one, I want to take advantage of something that *doesn’t* change. When the model writes one more token, most of the text it just read is still sitting there.

**Suggested pace** · 10 min for the example, 15 for the model, 15 for vectors and 20 for the lab.
