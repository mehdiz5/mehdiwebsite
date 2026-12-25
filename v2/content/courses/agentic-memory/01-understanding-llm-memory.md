---
title: "What a language model already knows"
description: "Predict a train platform from past trips, then check how the prediction changes when you supply today's departure board."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min for the example, 15 for the model, 15 for vectors and 20 for the lab.

The last four times you took the train to Paris it left from platforms 2, 2, 5 and 2. If I asked you to guess today's platform, what would you say?

I'd guess 2 too. Now look up at the board. It says **5**.

The guess used a real pattern. The mistake was treating it as proof. Let's build a tiny model so we can see exactly where the guess comes from.

## Turn four trips into a prediction

A language model predicts the next **token**, a piece of text like a word, part of a word or punctuation. We'll simplify the task. Give our model a destination and let it predict just one more token, the platform number.

Each row in the code stands for a destination. The columns are platforms 2, 5 and 7, in that order. The first row is `[3, 1, 0]`. If we used those counts directly, platform 7 would have zero chance. Let's give each platform one extra vote.

| Platform | Past trips to Paris | After adding one | Chance |
| --- | --- | --- | --- |
| 2 | 3 | 4 | 4/7 ≈ 57% |
| 5 | 1 | 2 | 2/7 ≈ 29% |
| 7 | 0 | 1 | 1/7 ≈ 14% |

```python
import numpy as np

destinations = ["Paris", "Rome", "Berlin"]
platforms = ["2", "5", "7"]
counts = np.array([[3, 1, 0], [0, 3, 1], [1, 0, 3]])
W = np.log(counts + 1.0)

def softmax(x):
    z = np.exp(x - x.max(axis=-1, keepdims=True))
    return z / z.sum(axis=-1, keepdims=True)

def prior(destination):
    return softmax(W[destinations.index(destination)])

print(dict(zip(platforms, prior("Paris").round(3).tolist())))
```

`prior("Paris")` returns those three probabilities. Here *prior* means the guess we can make before seeing today's board.

## What's happening in the math?

The name for predicting one token from the previous one is a **bigram model**. Adding a vote to each choice is called **add-one smoothing**.

> P(platform j given destination i) = (trips from j to i + 1) / (total trips to i + number of platforms)

Why take logs just to undo them? We could divide counts directly here. Using scores first lets us see how a larger model turns its output into probabilities.

1. `W` stores a score for each choice. These scores are called **logits**. Ours are log 4, log 2 and log 1 for Paris.
2. **Softmax** takes the exponential of each score, then divides by their sum. That's how we get 4/7, 2/7 and 1/7. Subtracting the largest score first keeps the numbers small and gives the same ratios.
3. To score the prediction, take **−log of the probability assigned to the actual platform**. Lower is better. If the answer is 2 the loss is about 0.56. If it's 7 the loss is about 1.95. The model pays more for being confidently wrong.

A Transformer uses the text so far to compute a list of numbers, a **hidden vector**. It turns that vector into a score for each possible next token. Training adjusts its weights to reduce the average loss across examples. Our tiny model fits its scores directly from counts.

## Where is the information?

| Try this | What remains | Technical name |
| --- | --- | --- |
| Delete the original counts after computing `W`. | The model can still predict 2. The pattern is in its fitted numbers. | Parametric memory |
| Read “train platform” and “software platform”. | The surrounding words change how the model represents “platform” while reading. | Latent state |
| Correct the departure board. | A later lookup sees 5 without retraining the model. | External, non-parametric memory |

A temporary activation can disappear after a call. An agent has to deliberately keep it to reuse it later. The [agent memory survey](https://arxiv.org/html/2512.13564v1) groups readable records like our departures under **token-level memory**. A numerical index can help find a record. The record itself is what we'll show the user.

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

That's one way into [*The Platonic Representation Hypothesis*](https://proceedings.mlr.press/v235/huh24a.html). Huh and colleagues found that larger vision and language models in their comparisons tended to agree more about which examples were close. They ask whether different systems might converge on a shared picture of reality. Our rotation only proves that the same relationships can have different coordinates. The rest is an excellent way to lose an afternoon.

## GPU experiment

Ask the same question four times, first with no board, then with platform 2, then 5, then no board again. Each call starts fresh. Look for a change that follows the board. Our small model returned `UNKNOWN`, `Platform 2`, `Platform 5`, then `UNKNOWN`. Changing the input changed the answer. The fresh call had no access to the earlier boards.

The second part compares violin, cello and bicycle inside one model. It averages the token vectors at three depths, skipping padding. Compare the two off-diagonal scores in the first row. This tests one model and one way of averaging.

[Run the chapter 1 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 1 · Can more history make the guess worse?

1. Copy the counts, multiply only the first row by 100, then add one to each count and recompute. Which platform wins?
2. Today the answer is 5. Calculate its loss before and after duplicating the past.
3. Replace the rotation with `np.diag([1., 4.])`. Which instrument moves closer to the bicycle? Draw the arrows.
4. Design a test that distinguishes reading the schedule from repeating an old answer. Keep the question fixed.

**Check.** Platform 2 still wins. The chance of 5 falls from 2/7 to 101/403, so its loss rises from about 1.25 to 1.38. Stretching the second coordinate tilts the cello toward the bicycle. To test the schedule, change just the displayed platform and repeat the question.

Our toy model predicts one number. A real model might write “The train leaves from platform 5” one token at a time. By the time it reaches “from”, how many times has it processed “The”?

[How a Transformer processes a sequence, section 3](https://arxiv.org/abs/1706.03762)
