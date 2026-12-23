---
title: "Agentic Memory"
description: "From KV cache to RAG. Build a conference assistant that handles a last-minute room change and learns from a failed demo."
label: Intermediate / 8 hours
cover: /agentic-memory/cover.webp
tags: [Machine learning, Python, LLMs, AI agents, RAG]
sample: false
---

Try typing your name on an imaginary keyboard. Now tell me which finger you used for the third letter.

I quite like how the second question can take longer than the first. You can get very good at doing something without getting particularly good at explaining how you do it. And if our definition of memory is “being able to tell me something you remember”, we've already missed a pretty interesting part of the story.

So let's build something. We have a speaker, a conference in three days and a demo that needs an internet connection. What could possibly go wrong?

## How we'll spend the eight hours

This is a workshop. Give each chapter an hour **including the experiments**. Breaks are extra. Start with the plain model, keep the same notebook open and add one capability at a time. By the end we'll be able to remove individual pieces and measure what they bought us.

| # | Question | What you'll leave with |
| --- | --- | --- |
| 1 | What did the model already know? | A trained next-token baseline and a representation experiment |
| 2 | Which computations did we just repeat? | A tested attention cache and a memory budget |
| 3 | Can we still see the one line that mattered? | A context builder with a hard limit |
| 4 | Where's the evidence? | A retriever with citations and a reason to abstain |
| 5 | What survives a restart? | A scoped SQLite store |
| 6 | Which room was correct yesterday? | Time-aware updates and a deletion test |
| 7 | Will the demo fail the same way twice? | A skill distilled from verified outcomes |
| 8 | Was memory worth it? | An agent, a replay suite and a case against your own design |

## Before you start

You'll want some Python, matrix multiplication and a rough idea of what a language model does. If you've forgotten softmax we'll work through it. All schedules, people in the examples and test outcomes are fictional.

**Start with the [Colab GPU notebook](/agentic-memory/Agentic-Memory.ipynb)**. Save the file, then go to [Colab](https://colab.research.google.com/), choose *File > Upload notebook* and select it. Choose *Runtime > Change runtime type > GPU* and run the setup cells before the workshop. Model downloads and runtime setup are outside the eight hours. Save a copy before your session ends.

We'll run Qwen2.5 Instruct in PyTorch. The notebook selects 7B with at least 22 GiB of free VRAM, otherwise 1.5B. Use the small profile to compare GPUs with the same weights. It picks bfloat16 where supported and float16 otherwise. We'll read actual KV tensors, measure synchronized latency, run dense retrieval on the GPU and inspect a generated plan against a simulator. Hardware availability varies. The first run needs internet for packages and public weights.

[Download the workshop kit](/agentic-memory/workshop.zip) for the full notebook, solutions and the lighter Python track. The small NumPy examples expose the math and the deterministic tests isolate the agent's decisions. To run just those offline after installing NumPy, use `python workshop.py` with Python 3.10 or later. The web examples share state, so run them in chapter order.

[Open the interactive experiments](/agentic-memory/lab.html) to try the cache, retrieval and timeline without any setup.

## A little reading on the side

I borrowed three questions from [Hu et al., *Memory in the Age of AI Agents*](https://arxiv.org/abs/2512.13564). What form does the memory take? What job does it do? And how does it change? Keep those in the back of your head. We'll come back to them once we've actually had to make a few decisions.

## Watch the talk

[20-minute version](/agentic-memory/talk-20.html) or [39-minute version](/agentic-memory/talk.html). Use the arrow keys to step through the animations and F for fullscreen. The citations at the bottom of each slide open the papers.

If you’re here for the research, try asking one question per paper. What can we evict before we know the next query? [KVzip](https://arxiv.org/abs/2505.23416) tests one answer. When is a lookup worth it? [Self-RAG](https://arxiv.org/abs/2310.11511) lets the model decide. Which older notes should a correction affect? [A-MEM](https://arxiv.org/abs/2502.12110) explores links between them. And if we change the task, will the skill we learned still help? That’s what [AFTER](https://arxiv.org/abs/2606.23127) tests.
