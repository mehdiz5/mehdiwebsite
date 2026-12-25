---
title: "What a language model remembers"
description: "Explore patterns in model weights, temporary representations and what two models can have in common."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min for the example, 15 for the model, 15 for vectors and 20 for the lab.

How can a language model explain a Python decorator the first time you open a chat? And why do you have to paste the decorator you wrote this morning before it can explain yours?

The first answer draws on patterns learned during training. The second needs information only you have. It’s worth separating those before we start adding memory to anything.

## A prediction small enough to inspect

Open a terminal and type `git `. What comes next?

My last four commands started with `git status`, `git status`, `git diff` and `git status`. Let’s build a tiny autocomplete from those four examples. We’ll allow three possible completions, `status`, `diff` and `log`.

A language model predicts the next **token**, a piece of text. For now each command word counts as one token. The row `[3, 1, 0]` tells us how often each option followed `git`. Give each option one extra vote so an unseen command still has a chance. Now the counts are 4, 2 and 1.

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

## How that turns into a language model

A **bigram** model uses the previous token to predict the next one. Adding one vote per option is **add-one smoothing**.

> P(next word given git) = (observed count + 1) / (total observations + number of choices)

We could just divide counts here. The slightly roundabout code introduces three things we’ll see again in a Transformer.

1. `W` contains scores called **logits**. Ours are log 4, log 2 and log 1.
2. **Softmax** exponentiates those scores and divides by their sum. We get 4/7, 2/7 and 1/7. Subtracting the maximum first keeps the numbers small without changing the ratios.
3. To measure how wrong we were, take **−log of the probability given to the actual next token**. That’s about 0.56 for `status` and 1.95 for `log`. Confident mistakes cost more.

A Transformer reads many tokens, computes a vector at each position and turns the last vector into one score per possible next token. Training adjusts the model’s parameters to lower the average loss. Our tiny model gets its scores straight from the counts.

## Weights, context and activations

Delete the counts after fitting `W`. The prediction survives. The parameters now carry information about the past. This is **parametric memory**.

Paste a file into the chat. The model can use it right away because those tokens are in its **context**. Take the file out and start a fresh call with no tools or saved history. The weights haven’t learned your file just because the model read it once.

Now consider “a tree branch” and “a Git branch”. The same token can end up with different lists of numbers inside the model depending on the words around it. Those temporary values are **activations**. We call the information they encode a **latent representation**. An agent that wants to reuse those values later has to preserve them somehow.

## Do two models have to agree on the numbers?

A violin is more like a cello than a bicycle. Suppose two models agree about that. Do they have to represent a violin with the same numbers?

Draw three arrows from the origin, one each for violin, cello and bicycle. Rotate the paper 90 degrees. The coordinates change. The angles between arrows stay the same.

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

This distinction matters if you change the model used for search. Agreement about neighbours alone doesn't make two sets of coordinates interchangeable. Rebuild your search index with the new model or test a way to align them first.

## Do larger models eventually know the same things?

Here’s the part I find interesting. Give a vision model a bunch of photographs and a language model the corresponding captions. Pick an image and find the images closest to it. Then do the same with its caption. How many of the neighbours match?

In [*The Platonic Representation Hypothesis*](https://proceedings.mlr.press/v235/huh24a.html), Huh and colleagues found more agreement among larger models in their comparisons. They propose that scale and more diverse data and tasks might push learning systems toward a shared statistical picture of reality.

I’d happily spend the afternoon on the word “reality”. For now, imagine that one photo shows a serial number on a violin. The caption never mentions it. The two systems could agree beautifully about which instruments are alike. Would you trust both to read out the serial number?

## Two meanings of alignment

**Representational alignment** describes agreement about relationships between examples. **Behavioral alignment** concerns how a model responds to people and instructions.

[Zhou and colleagues’ LIMA experiment](https://arxiv.org/abs/2305.11206) fine-tuned a 65B parameter model on 1,000 carefully chosen examples. It followed a wide range of instructions, including new ones. Their *superficial alignment hypothesis* suggests that pretraining supplies much of the knowledge and tuning can teach a model how to express it.

That’s a different claim from the Platonic hypothesis. Neither result establishes that models know the same facts or that alignment alone accounts for capability differences.

So let’s make our own question testable. **If two agents have identical weights but different experiences, are they still the same agent?** We’ll leave the philosophy open and measure a smaller thing in chapter 8. Do they choose different actions?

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
