---
title: "How a KV cache saves work"
description: "Generate an answer one token at a time, check that caching preserves it and measure the cost in GPU memory."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 15 min for attention, 15 for caching, 10 for memory use and 20 for the lab.

Your phone is writing “The train leaves from platform 5”. Imagine it started from “The” and repeated every calculation each time it added a word.

When it gets to “platform”, the beginning hasn't changed. Can we keep some earlier work and use it again?

Yes. That's the idea behind a **key–value cache**, or KV cache. It saves intermediate calculations while the model writes. If the station switches platforms, a faster calculation on the same old input will still give you yesterday's answer.

## What exactly can we reuse?

Imagine scanning a departure board. You're looking for Paris. You match a destination in one column and read the platform in another.

- The **query** describes what you're looking for.
- A **key** is what you compare the query with.
- A **value** is the information you take from a match.

In a model, these are vectors. A token can take a little information from several places. Suppose two matches get weights ¼ and ¾ and have values 8 and 20. The result is ¼ × 8 + ¾ × 20 = **17**. That's the basic operation of **attention**.

## From that average to the equation

Write each token's vector as one row of X. With T tokens and d numbers per token, X has shape T × d. One attention head uses three learned matrices to produce queries, keys and values.

> Q = XWq, K = XWk, V = XWv
>
> Attention(Q, K, V) = softmax(QKᵀ / √dₖ + M) V

Read it from the inside out. Each query gets a match score against every key. Divide by the square root of the key width dₖ to keep long vectors from making the scores too large. Add the mask M. Softmax converts the allowed scores into weights that sum to one. Finally multiply by V to get the weighted average.

For the example above, scores 0 and log 3 give weights ¼ and ¾. What if we append a future value of a million? An earlier token can't see the future. The **causal mask** adds negative infinity to future scores and zero elsewhere. The future weight becomes zero, so the earlier output stays 17.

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

## Now keep the keys and values

During **prefill**, the model reads the prompt once and keeps the keys and values at each layer. During **decode**, each new token supplies a new query, key and value. We add its key and value to the cache and compare its query with every key so far. We can discard earlier queries because they've already produced their outputs.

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
| 128 | 43.39 ms | 46.52 ms | 0.93× |
| 512 | 104.95 ms | 34.45 ms | 3.05× |
| 2,048 | 420.43 ms | 38.64 ms | 10.88× |

The short input was slightly slower with caching in this run. The trial times overlapped. At 2,048 tokens the cached version saved work on each new token but spent 682 ms on the initial read versus 403 ms without caching. Quoting a 10.88× speedup for a single first answer would be misleading.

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

We've saved time. Next we'll see what happens when the most important sentence in the conversation disappears.
