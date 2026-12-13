---
title: Cosine similarity
description: Compare the direction of two vectors and handle the zero-vector case in Python.
sample: true
label: Mathematics
tags: [Vectors]
---
Cosine similarity measures the alignment of two nonzero vectors. Divide their dot product by the product of their lengths.

Two vectors pointing in the same direction score **1** even if one is much longer. Perpendicular vectors score **0**, and opposite directions score **−1**.

A zero vector has no direction, so its cosine similarity is undefined.

## A worked example

Take the vectors `(3, 4)` and `(1, 0)`. Their dot product is 3 and their lengths are 5 and 1. The similarity is therefore 3 ÷ 5, or **0.6**.

```python
from math import hypot, isclose

def cosine(a, b):
    scale = hypot(*a) * hypot(*b)
    if scale == 0:
        raise ValueError("A vector has zero length")
    dot = sum(x * y for x, y in zip(a, b, strict=True))
    return dot / scale

assert isclose(cosine((3, 4), (1, 0)), 0.6)
```

## Check your intuition

Replace `(3, 4)` with `(6, 8)`. What happens to the numerator and the denominator? Both double, so the score stays the same.
