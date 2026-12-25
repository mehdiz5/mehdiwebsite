---
title: "Agentic Memory"
description: "From KV cache to RAG. Build and test an agent that reuses computation, updates its knowledge and learns from experience."
label: Intermediate / 8 hours
cover: /agentic-memory/cover.webp
tags: [Machine learning, Python, LLMs, AI agents, RAG]
sample: false
---

Try typing your name in the air. Now tell me which finger you used for the third letter.

Did you just type it again?

I like this question because it’s surprisingly easy to do something you’d struggle to explain. Shuffle the keyboard and you still know your name. You can even see all the letters. What changed is how much work it takes to type it.

That’s the part of memory I think we tend to overlook. We ask how much information a system can keep. I’m also interested in what it can **stop doing from scratch**.

## What we’ll build

We’ll start with a plain language model. We’ll look at what training leaves in its weights, then work out which calculations we can reuse as it generates an answer.

From there we’ll give the model access to information outside its training data. We’ll decide what belongs in the next prompt, what should survive a new session and what to do when two sources disagree.

Once a program can use the model to choose an action and check the result, we have a simple **agent**. The interesting part is what it does with that result tomorrow.

In the last experiment we’ll give two copies of the same model the same task and tools. Only one gets to use its previous attempts. We’ll measure whether that changes its first decision, how often it succeeds and what the extra work costs.

## How to take the course

Eight chapters, about an hour each including the exercises. You’ll need some Python and a little matrix multiplication. Each chapter introduces a concept from scratch. The code builds on earlier functions, so keep the same notebook open.

- **Start in your browser.** [Try the interactive experiments](/agentic-memory/lab.html). Change the cache size, search a few records or move through a delayed update.
- **Use a GPU.** [Download the notebook](/agentic-memory/Agentic-Memory.ipynb). In [Colab](https://colab.research.google.com/), choose *File → Upload notebook*, then *Runtime → Change runtime type → GPU*. Run the setup cells first. Allow extra time for the first download.
- **Use your laptop.** [Download the workshop kit](/agentic-memory/workshop.zip) and extract it. With Python 3.10 or newer, run `python -m pip install numpy` and then `python workshop.py`. It runs the small models and decision rules on CPU. Try the exercises before opening `solutions.py`.

The GPU notebook uses Qwen2.5 Instruct. It selects 7B with at least 22 GiB of free GPU memory and 1.5B otherwise. Choose `SMALL` before loading to compare the same model across machines. Save your notebook and traces before the runtime ends.

## A little reading on the side

[Hu and colleagues](https://arxiv.org/abs/2512.13564) organize agent memory around **forms**, **functions** and **dynamics**. In plain English, where does a memory live, what does it help us do and how does it change? We’ll come back to those questions once we’ve built a few examples.
