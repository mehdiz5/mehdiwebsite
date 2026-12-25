---
title: "The KV cache and computational efficiency"
description: "Reuse previous calculations during generation and measure the time and GPU memory involved."
label: Agentic Memory / 60 min
sample: false
---

Let’s forget about memory for a second and look at how a language model generates text.

You give it a prompt of 1,000 tokens. It reads the prompt, predicts the next token and appends it to the sequence. We now have 1,001 tokens.

In the most straightforward implementation of **autoregressive generation**, we feed all 1,001 tokens back through the model to get the next prediction. Then 1,002. Then 1,003.

Now think about what that implies. We’ve just spent a considerable amount of time processing a thousand tokens. How much of the computation we’re about to do is actually new?

It’s tempting to say *one token’s worth*. But in chapter 1 we made a fairly big deal out of the fact that a word’s representation depends on its context. We’ve just changed the context. Why should any of those old representations still be valid?

To answer that, we need to look at which tokens are allowed to influence which other tokens. And that brings us to attention.

## How attention works

Think of searching for a function by name, then reading its implementation. What you matched against and what you took away are different.

- The **query** describes what you're looking for.
- A **key** is what you compare the query with.
- A **value** is the information you take from a match.

In a model, these are vectors. A token can take a little information from several places. Suppose two matches get weights ¼ and ¾ and have values 8 and 20. The result is ¼ × 8 + ¾ × 20 = **17**. That's the basic operation of **attention**.

Where did I get those percentages? I made them up. Let’s work backwards and see what the model would have to compute to produce them.

## From that average to the equation

Write each token's vector as one row of X. With T tokens and d numbers per token, X has shape T × d. One attention head uses three learned matrices to produce queries, keys and values.

> Q = XWq, K = XWk, V = XWv
>
> Attention(Q, K, V) = softmax(QKᵀ / √dₖ + M) V

Read it from the inside out. Each query gets a match score against every key. Divide by the square root of the key width dₖ to keep long vectors from making the scores too large. Add the mask M. Softmax converts the allowed scores into weights that sum to one. Finally multiply by V to get the weighted average.

Take two scaled scores, 0 and log 3. Exponentiating gives 1 and 3. Dividing by their sum gives ¼ and ¾. There are our percentages.

Now append a third token with a value of a million. If we let that new position participate in the average, even a tiny weight could change our earlier result considerably.

Here’s the useful property of **causal attention**. During training we want the model to predict the next token. If it could look ahead at the answer, we’d have given it a rather convenient way of getting the loss down. So we use a mask M. It adds zero to the scores of allowed positions and negative infinity to future ones. After softmax, a future position has weight zero.

That million contributes exactly nothing to the earlier output. It’s still 17. A restriction we needed for prediction has just given us an opportunity to save work during generation.

## First run the whole calculation

Use the `softmax` function from chapter 1. The random numbers let us check the math without loading a model. Predict whether the first four results will change when we add a fifth token.

```python
rng = np.random.default_rng(17)
d = 16
X = rng.normal(size=(128, d))
Wq, Wk, Wv = rng.normal(size=(3, d, d)) / np.sqrt(d)

def full(x):
    q, k, v = x @ Wq, x @ Wk, x @ Wv
    scores = q @ k.T / np.sqrt(d)
    future = np.triu(np.ones(scores.shape, dtype=bool), k=1)
    return softmax(np.where(future, -np.inf, scores)) @ v

assert np.allclose(full(X[:4]), full(X[:5])[:4])
print(full(X[:4])[-1, :4])
```

The assertion passes. The earlier tokens still see the same inputs. Stack another causal layer on top and the old rows it receives are unchanged too. This argument assumes the same weights, positions and earlier tokens, with randomness such as dropout switched off.

Suppose we’d changed the *first* token instead. Every later position could have used it. The argument falls apart. It’s the unchanged prefix that matters, not simply the number of words the two requests have in common.

## Now keep the keys and values

The **key–value cache**, or KV cache, saves the results we can reuse. During **prefill**, the model reads the prompt once and keeps the keys and values at each layer. During **decode**, each new token supplies a new query, key and value. We add its key and value to the cache and compare its query with every key so far. We can discard earlier queries because they've already produced their outputs.

```python
def step(row, cache):
    k, v = cache
    k = np.vstack((k, row @ Wk))
    v = np.vstack((v, row @ Wv))
    scores = (row @ Wq) @ k.T / np.sqrt(d)
    return softmax(scores) @ v, (k, v)

def replay(x, cached=True):
    cache = (np.empty((0, d)), np.empty((0, d)))
    out = []
    for i, row in enumerate(x):
        if cached:
            y, cache = step(row, cache)
        else:
            y = full(x[:i+1])[-1]
        out.append(y)
    return np.stack(out)

slow, fast = replay(X, False), replay(X)
print("Maximum error", np.max(np.abs(slow - fast)))
np.testing.assert_allclose(fast, slow, rtol=1e-6, atol=1e-8)
```

If the maximum error is close to zero, both versions give the same answer within numerical precision. `step` sees only the past and the current row. With a block of new tokens you'd need a mask inside that block. Also, `vstack` copies data on every step. Try preallocating space in the exercise.

## How much work and how much memory?

For 100 positions, a full square of attention scores has 10,000 entries. The last row needs only 100. For t positions that's t² versus t scores per head. Over T one-token steps, repeatedly building the full square costs order T³, compared with T² for cached attention. This counts score calculations. Actual runtime also depends on moving data and running the other layers.

The trade is memory. Count both keys and values for every sequence B, layer L, position T and key–value head Hₖᵥ. Each head has D numbers taking s bytes each.

> bytes = 2 × B × L × T × Hₖᵥ × D × s

```python
def gib(t, heads=8, batch=1, layers=32, width=128, size=2):
    return 2 * batch * layers * t * heads * width * size / 2**30

print(gib(8192), gib(8192, heads=32), gib(8192, batch=4))
```

The results are **1, 4 and 4 GiB**. The first 2 in the formula counts keys and values. The default `size=2` means two bytes per number. The formula leaves out padding, weights and temporary allocations.

[Grouped-query attention](https://arxiv.org/abs/2305.13245) lets several query heads share a key–value head. That's why you count KV heads in the formula. [KVzip](https://arxiv.org/abs/2505.23416) asks a harder question. Can we discard some of the stored information before we know what the next query will be? If we do, we'll need to check answer quality as well as speed.

## GPU experiment

Time the first read and the following tokens separately. Give both versions exactly the same continuation. Warm up the GPU, alternate which version runs first and wait for GPU work to finish before reading the timer.

Here are median milliseconds per new token from our RTX 3060 Laptop GPU with Qwen2.5 1.5B Instruct in bfloat16. We ran five trials per version with the same 16 continuation tokens. These are synthetic inputs for timing.

| Input tokens | Recompute | Reuse cache | Recompute time / cached time |
| --- | --- | --- | --- |
| 128 | 42.08 ms | 34.10 ms | 1.23× |
| 512 | 98.96 ms | 36.51 ms | 2.71× |
| 2,048 | 403.11 ms | 33.60 ms | 12.00× |

At 2,048 tokens we went from 403 ms to about 34 ms per new token. Reading the prompt initially took **longer** with caching, about 637 ms versus 382 ms without it. That 12× ratio describes the following steps. You’d get a very different number for time to first token.

Check `K.shape` too. In our 1.5B example it's `(1, 2, 256, 128)`. At 28 layers and two bytes per element, keys and values together use 7 MiB. The GPU also holds the model, so its total allocation will be larger.

[Run the chapter 2 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 2 · Break the cache

Predict what happens if you double the prefix length. Try the [interactive cache](/agentic-memory/lab.html#cache), then run this smaller test on your CPU.

```python
from timeit import repeat
for length in [16, 64, 128]:
    for use_cache in (False, True):
        times = repeat(lambda: replay(X[:length], use_cache),
                       number=2, repeat=5)
        print(length, use_cache, round(500 * np.median(times), 3), "ms")
```

1. Plot the two timings against length. Why might a short input give a disappointing speedup?
2. Build a cache, then change the first input row to zeros. Compare the old final result with a fresh run. If you edit position 4, which positions can you still reuse?
3. Allocate two arrays of shape `(len(X), d)` once. Write into slot i and read `[:i+1]`. Repeat the equality and timing checks.
4. With 6 GiB for KV alone, how many 8,192-token requests fit using the defaults above?

**Check.** Keep the prefix before the earliest edit and recompute from there. Six requests fit before overhead. [More on caching in Transformers](https://huggingface.co/docs/transformers/cache_explanation).

We’ve just spent an hour trying to get the model to produce exactly the same answer, faster. I’d call that a perfectly good use of memory.

Now suppose the user said “don’t upgrade anything” at the beginning of a debugging session and the assistant proposes an upgrade an hour later. We could compute that suggestion in a millisecond and it would still be a pretty terrible suggestion. Which part of the system should we look at next?

**Suggested pace** · 15 min for attention, 15 for caching, 10 for memory use and 20 for the lab.
