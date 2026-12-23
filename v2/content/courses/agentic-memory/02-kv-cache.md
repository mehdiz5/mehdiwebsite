---
title: "Why are we computing this again?"
description: "Implement causal attention twice, check the outputs and calculate what a KV cache costs."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 15 for attention, 15 to implement caching, 10 for the memory calculation and 20 for a failure test and benchmark.

Okay so we've generated “Your talk is in” and now we want the next token. Let's pretend each word is a token. When we processed *talk*, did we know that *in* was going to show up?

No. And this very boring observation saves us quite a bit of money.

## How attention moves information

Give each token a row of numbers. We'll use X with shape T × d for T positions of width d. In one attention head, three learned projections give us queries Q, keys K and values V. A query asks what would be useful here. A key is what a position offers for matching. A value is what we actually mix into the answer. You can match a library catalogue entry and take home a book. The two can contain very different things.

> Q = XWq,   K = XWk,   V = XWv
>
> Attention(Q, K, V) = softmax(QKᵀ / √dₖ + M) V

Row i of QKᵀ contains one dot product per key. If independent components have mean zero and variance one, the variance of their dot product grows like dₖ. Dividing by its square root keeps the scale manageable. M is zero at allowed positions and negative infinity to the right of the diagonal. Softmax runs **across each row**, turning future weights into zeros.

Try two allowed scores, 0 and log 3. The probabilities are ¼ and ¾. Give the two values 8 and 20. Your output is 17. Now append a future value of a million. If the mask works, you still get 17 at the old position.

## First, the wasteful version

We're isolating one head with random weights. It won't produce English. It will make exactly the same caching decision as the head we'd use inside a much larger causal decoder. We supply fixed rows so the position of an old token never shifts.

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

Look at that assertion for a second. Append a row and every old output stays the same. The mask is the reason. Now stack another causal layer on top. It receives the same old outputs so its old keys and values stay unchanged too. You can repeat the argument all the way up a standard decoder in evaluation mode with fixed positions and weights.

## KV caching

During **prefill** we process the prompt and keep its keys and values at each layer. During **decode** we project just the new row, append its K and V and score its query against the whole available prefix. An old query has already done its job. A new token still needs the old keys and values.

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

Why no mask in `step`? The future rows aren't in the cache yet. If you append a whole block in parallel you have to handle visibility *within* the block again. Also, `vstack` copies arrays. It's wonderfully convenient for teaching and a questionable career choice for a serving engine.

## The bill

For one dense decoding step with t positions and fixed head width, recalculating the full score matrix takes order t² dot products. A single new query needs t. Over T successive one-token steps that's order T³ versus T² for attention scores. We haven't made long prompts free. Prefill still has dense quadratic attention work and the new query has to read the growing cache.

Suppose our cache has B sequences, L layers, T tokens, Hₖᵥ key/value heads, width D per head and s bytes per element. With equal key and value widths and no padding or allocator overhead,

> bytes = 2 × B × L × T × Hₖᵥ × D × s

```python
def gib(t, heads=8, batch=1, layers=32, width=128, size=2):
    return 2 * batch * layers * t * heads * width * size / 2**30

print(gib(8192), gib(8192, heads=32), gib(8192, batch=4))
```

That's 1, 4 and 4 GiB. The leading 2 counts K and V. The final 2 is bytes per element. Mixing those up is an impressively easy way to get the right answer for the wrong reason.

[Grouped-query attention](https://arxiv.org/abs/2305.13245) lets several query heads share a key/value head. You can see why that's attractive. Sharing heads changes the architecture. Simply deleting three quarters of an existing cache doesn't give you a trained GQA model.






## A real run on a laptop GPU

Here's one example with Qwen2.5 1.5B Instruct in bfloat16 on an RTX 3060 Laptop GPU. Each row uses the same 16 continuation tokens on both paths. We warmed up and alternated five trials per mode. These are median milliseconds per decode step, excluding prefill. You'll probably get different numbers. Keep your own.

| Prefix tokens | Full pass | Cached | Full / cached |
| --- | --- | --- | --- |
| 128 | 41.68 ms | 34.03 ms | 1.22× |
| 512 | 106.53 ms | 34.08 ms | 3.13× |
| 2,048 | 424.48 ms | 32.65 ms | 13.00× |

In an earlier run the shortest prompt actually went the other way. Small inputs leave a lot of room for launch and scheduling overhead. At 2,048 tokens the cached path also spent about 669 ms on prefill versus 404 ms for the full path in this run. If all you need is the very first prediction, quoting a 13× speedup would be quite misleading.

For the actual model, K at 256 positions has shape (1, 2, 256, 128). There are 28 layers. Two tensors per layer at two bytes per element give 7,340,032 bytes, or 7 MiB. Compare that logical payload with the allocator peak, which includes weights and temporary tensors. The example uses different dimensions from the 32-layer calculation above.


## GPU experiment

Inspect one key tensor, then predict the byte count from the actual configuration. Compare cached and full logits in reduced precision. Record mean and maximum error, top token agreement and cosine similarity. Warm up both paths. Feed identical continuations, alternate trial order and synchronize CUDA on each side of the timer. Report prefill separately from median milliseconds per decode step and its quartiles. The synthetic IDs control length. They tell you nothing about language quality. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 2 · Break the cache

Open the [cache experiment](/agentic-memory/lab.html#cache) and predict what doubling the prefix will do. Then run the following on your own machine.

```python
from timeit import repeat
for length in [16, 64, 128]:
    for use_cache in (False, True):
        times = repeat(lambda: replay(X[:length], use_cache),
                       number=2, repeat=5)
        print(length, use_cache, round(500 * np.median(times), 3), "ms")
```

1. Plot the two columns against length. Explain why the small case might disappoint you. Count projections and score entries separately from elapsed time.
2. Replace the first row with zeros *after* building a cache on the original prefix. Compare a stale last prediction with a clean run. Where must you restart if you edit position 4 in a multilayer decoder?
3. Preallocate two arrays of shape `(len(X), d)`. Write into slot i and attend to `[:i+1]`. Rerun the equality check and timing. Keep the fastest correct version.
4. Budget 6 GiB for KV alone with the defaults above. How many 8,192-token requests fit before overhead?

**Check.** Recompute from the earliest changed position, keeping only the matching prefix. Six requests fit in the idealized budget. A serving system must also check model identity, positions and cache isolation.

The schedule could change right now and we'd still get the exact same output, a little sooner. That's why ordinary KV caching alone won't teach our assistant about a room change.

[Hugging Face's cache explanation](https://huggingface.co/docs/transformers/cache_explanation) is worth reading alongside the implementation.
