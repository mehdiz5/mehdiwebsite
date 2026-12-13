---
title: What does a linear probe measure?
sample: true
label: Representation learning
---
## One model, two stages

Imagine training a model on thousands of photographs without ever telling it which ones show birds. What would it take to recognize a bird with the features it has already learned?

Freeze the model. Use its output for each image as the input to a new linear classifier, this time with labeled examples. Evaluate that classifier on a separate set of images.

## Try it

Compare a randomly initialized encoder and a trained encoder. Keep the classifier, the image split and the training budget fixed. Which differences in accuracy can you attribute to the representation?
