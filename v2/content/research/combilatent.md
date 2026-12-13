---
title: "CombiLatent: Neural Combinatorial Optimization via Latent Space Search under Sinkhorn Divergence Regularization"
label: ICML Workshop · 2026
priority: 5
authors: Younes Boukacem, Hodhaifa Benouaklil, Yassine Ait Said, Houssem Talbi, Mehdi Zakaria Adjal, Faissal Izermine
paper: https://openreview.net/forum?id=wBkHnFSDcD
tags: [DEMO, Combinatorial optimization, Scheduling, Transformers]
---
## DEMO at ICML 2026

In a flow shop, every job visits the same machines in the same order. Which sequence of jobs minimizes the time it takes to finish them all?

CombiLatent learns to estimate completion time from candidate schedules. It then searches for better schedules in a continuous space. A penalty based on Sinkhorn divergence keeps the search close to valid job orderings. A final matching step converts the result back into a permutation.

[Paper on OpenReview](https://openreview.net/forum?id=wBkHnFSDcD) · [Code and checkpoints](https://huggingface.co/albidar-solutions/combilatent)
