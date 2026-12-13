---
title: Which baseline makes the comparison fair?
sample: true
label: Representation learning
---
A probe gets eight of ten images right. Before calling that a good result, count how many examples belong to each class.

## Start with a constant prediction

Suppose eight images show birds and two show planes. A classifier that always predicts “bird” also gets eight right. It can reach the same score without seeing a single pixel.

```python
truth = ["bird"] * 8 + ["plane"] * 2
baseline = ["bird"] * len(truth)

def accuracy(labels, guesses):
    pairs = zip(labels, guesses, strict=True)
    return sum(a == b for a, b in pairs) / len(labels)

print(accuracy(truth, baseline))  # 0.8
```

Choose the constant class using the training set. Looking at the test labels to pick a baseline would leak information from the evaluation.

## Compare encoders

Train a second probe on features from a randomly initialized copy of the same architecture. Hold the training images, validation procedure and classifier family fixed. Select each probe’s regularization on validation data, then score both on the same held-out images.

## Try it

A trained encoder gets seven birds and one plane right. The constant classifier gets eight birds right. Both score 80%. Which system would you trust to spot a plane? Write down the fraction correct for each class before continuing.
