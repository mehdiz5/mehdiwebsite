---
title: "Agentic Memory"
description: "Build a travel assistant that finds your train platform, handles a last-minute change and opens your ticket when you lose signal."
label: Intermediate / 8 hours
cover: /agentic-memory/cover.webp
tags: [Machine learning, Python, LLMs, AI agents, RAG]
sample: false
---

You're at the station. You ask your phone two things.

> Which platform is my train leaving from? Can you open my ticket?

Yesterday it was platform 2. The departure board now says 5. You get to the barrier, tap the ticket link and... no signal.

Let's build an assistant that checks the board, notices when the platform changes and learns to use a saved ticket when the link fails.

## What do we mean by memory?

Try typing your name. Now imagine someone shuffled the keys. You still know how to spell it. Why does it take you so much longer?

That's the bit I like about muscle memory. Practice can make the same task cheaper to do. When we build software we can measure that. Did we get a more accurate answer? Did we get the same answer faster? Did a past mistake change what we did next time?

An **agent** is a program that can choose an action, take it and check what happened. **Agentic memory** is how it keeps and uses information from earlier steps or earlier tasks. Sometimes that means looking up a fact. Sometimes it means reusing a calculation or changing a decision after a failed attempt.

## Start here

- **Just exploring?** [Try the interactive experiments](/agentic-memory/lab.html#time). The train changes platforms at 10. Your app hears about it at 11. Move the second slider and see what the app can tell you.
- **Want to run the examples on a laptop?** [Download the workshop kit](/agentic-memory/workshop.zip). With Python 3.10 or newer, run `python -m pip install numpy` and then `python workshop.py` in the extracted folder. Try the exercises before opening `solutions.py`.
- **Want to run a real language model?** [Download the notebook](/agentic-memory/Agentic-Memory.ipynb), then open [Colab](https://colab.research.google.com/) and choose *File → Upload notebook*. Select *Runtime → Change runtime type → GPU* and run the setup cells first.

## Eight hours, one trip

Allow an hour per chapter, including the exercises. Setup, downloads and breaks are extra. You'll need some Python. It helps to know how to multiply matrices. Keep the same Python session open because each chapter builds on the previous one.

| Hour | The question | What you'll build |
| --- | --- | --- |
| 1 | Why did it guess platform 2? | A tiny language model trained on past departures |
| 2 | Why calculate the same thing for every new word? | A key–value (KV) cache that saves work |
| 3 | How did it forget I have no signal? | A way to keep important instructions in a limited input |
| 4 | Can it check the board before answering? | A search that gives the model a source to cite, called retrieval-augmented generation (RAG) |
| 5 | Why do I have to pick PDF every time? | A small database for personal preferences |
| 6 | What if the platform changes? | A lookup that checks the source and time of each update |
| 7 | Will it try the same broken link tomorrow? | A rule based on previous attempts to open a ticket |
| 8 | Did any of this actually help? | A test that scores the platform, source and action separately |

We'll use one fictional train per destination, departing after noon. The station board is a set of records we can edit. The ticket opens in a simulator. You don't need a real booking or any personal data.

## Three questions about any memory

Say you check “remember my choice” when you pick PDF. **Where does that choice live?** In a database row. **What does it do?** Saves you a step next time. **How does it change?** You can switch to a wallet pass or delete the preference.

[Hu and colleagues](https://arxiv.org/abs/2512.13564) call these three questions **forms, functions and dynamics**. We'll apply them to model weights, temporary calculations, saved facts and past attempts. Each time we'll ask one more question. What gets worse if we take this part away?

## GPU setup details

The notebook runs Qwen2.5 Instruct in PyTorch. It chooses the 7B model with at least 22 GiB of free GPU memory and 1.5B otherwise. Set `profile = "SMALL"` before loading if you want the same model on different GPUs. It uses bfloat16 where supported and float16 otherwise. The first run needs internet for packages and public weights. Save the notebook and results before the runtime ends.
