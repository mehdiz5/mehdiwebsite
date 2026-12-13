---
title: What can you conclude from the score?
sample: true
label: Representation learning
---
The two classifiers tied on overall accuracy. To see where they differ, give each class equal weight.

## Compute balanced accuracy

For each class, divide the correct predictions by the number of examples of that class. Then average those fractions.

```python
def balanced_accuracy(birds_correct, planes_correct):
    return (birds_correct / 8 + planes_correct / 2) / 2

print(balanced_accuracy(8, 0))  # 0.5
print(balanced_accuracy(7, 1))  # 0.6875
```

The probe recognizes half the planes and seven eighths of the birds. It leads the constant baseline by 18.75 percentage points on balanced accuracy.

## Check how fragile the result is

Change the single correct plane prediction to an error. Balanced accuracy falls to 43.75%. With only two planes, one prediction can reverse the ranking.

## Final exercise

Repeat the comparison with more examples of each class. Include the constant classifier, the random encoder and the trained encoder. Record class counts and both accuracy measures for each system.

Finish with two sentences. State which features made the labels easiest to separate on this dataset. Then describe one question the probe leaves open, such as whether the classifier relied on an object or its background.
