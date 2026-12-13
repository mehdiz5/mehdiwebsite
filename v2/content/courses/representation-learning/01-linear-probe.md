---
title: What does a linear probe measure?
sample: true
label: Representation learning
---
## One model, two stages

Imagine training a model on thousands of photographs without ever telling it which ones show birds. What would it take to recognize a bird with the features it has already learned?

Freeze the model. Use its output for each image as the input to a new linear classifier, this time with labeled examples. Evaluate that classifier on a separate set of images.

## Fitting the classifier

Suppose each row of `train_features` holds a frozen image embedding. Fit the classifier on the training rows and evaluate it on held-out images.

```python
from sklearn.linear_model import LogisticRegression

probe = LogisticRegression(max_iter=1000)
probe.fit(train_features, train_labels)
accuracy = probe.score(test_features, test_labels)
```

> A high score tells you the classes are easy to separate with a linear boundary. It does not tell you which features the classifier used.

## Try it

Compare a randomly initialized encoder and a trained encoder. Keep the classifier, the image split and the training budget fixed. Which differences in accuracy can you attribute to the representation?
