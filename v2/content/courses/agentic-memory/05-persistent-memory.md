---
title: "What survives a restart?"
description: "Write selected facts to SQLite, isolate users and compare a stored preference with a retrieved document."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 on write decisions, 15 for storage, 10 on isolation and 25 for restart and failure tests.

Monday, I tell the assistant I prefer PDF slides. Tuesday, it asks again. I send the same message. Wednesday, it asks again.

At some point I'm going to open a text file and write “Mehdi likes PDFs” myself. And actually that's a decent first implementation.

## The write decision

Consider these messages.

> “For this particular venue send a PDF.”
>
> “I usually present from a PDF. Please remember that.”
>
> “The organizer says someone called Mehdi likes PDFs.”

I would act on the first for this task, offer to save the second as a personal default and treat the third as someone else's claim. A general preference needs a scope and a deliberate write. Otherwise the PDF you reluctantly made in 2018 is going to follow you around forever.

In our toy app the caller supplies an authenticated user ID separately from free text. The save control passes a Boolean flag. The language model doesn't get to choose either. All identities and consent events here are simulated.

## One row per preference

```python
import sqlite3, tempfile
from pathlib import Path
scratch = tempfile.TemporaryDirectory()
db_path = Path(scratch.name) / "conference.sqlite"

def connect():
    db = sqlite3.connect(db_path)
    db.execute("""CREATE TABLE IF NOT EXISTS prefs(
        owner TEXT, field TEXT, value TEXT, source TEXT,
        PRIMARY KEY(owner, field))""")
    return db

def remember(db, owner, fmt, source, approved=False):
    if not approved or fmt not in ("PDF", "HTML"):
        return False
    with db:
        db.execute("""INSERT INTO prefs VALUES (?, 'format', ?, ?)
            ON CONFLICT(owner,field) DO UPDATE SET
            value=excluded.value, source=excluded.source""",
            (owner, fmt, source))
    return True

def preference(db, owner):
    return db.execute(
        "SELECT value,source FROM prefs WHERE owner=? AND field='format'",
        (owner,)).fetchone()

db = connect()
assert not remember(db, "m", "HTML", "chat-0")
assert remember(db, "m", "PDF", "chat-1", approved=True)
db.close()
db = connect()
print(preference(db, "m"), preference(db, "n"))
```

We closed the connection and reopened the file. No previous message appears in the prompt. The key is the pair (owner, field), which means two people can have different defaults. A second approved write updates that row. This policy deliberately discards the old preference. We will make a different decision about public schedules in a minute.

A temporary directory keeps repeat runs isolated. The file survives closing a connection, but the scratch directory disappears on cleanup and Colab storage can vanish when the runtime goes away. To test a process restart, point `db_path` at a new directory you control, run the write once and open the same file in a fresh Python process. Don't put real personal data in a shared notebook.

## From storage to behavior

```python
def format_for(db, owner, override=None):
    if override is not None:
        if override not in ("PDF", "HTML"):
            raise ValueError("Unsupported format")
        return override
    saved = preference(db, owner)
    return saved[0] if saved else "ASK"

print(format_for(db, "m", "HTML"), format_for(db, "m"))
assert format_for(db, "n") == "ASK"
```

The explicit request wins for this task. It doesn't silently rewrite tomorrow's default. Notice how the preference has now affected a decision. A stored fact we never read has a storage cost and exactly zero user benefit.

## A slightly different way to read the survey

The [forms, functions and dynamics framework](https://arxiv.org/html/2512.13564v1) becomes useful here because a single row answers three different questions.

| Question | The PDF preference |
| --- | --- |
| What represents it? | A readable structured record, a token-level form |
| What does it do? | Factual memory about a speaker |
| What happens to it? | We form it on confirmation, revise it on correction and retrieve it on a new task |

When we copy that preference into today's prompt it also participates in working memory. If we record how we recovered from a broken demo, the same storage engine can hold experiential memory. You can't tell the function of a memory by asking which database it's in.







## GPU experiment

Run two fresh generations. Check both the prompt and the answer. An apparently correct format can hide a leak in the supplied records. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 5 · Give the assistant two users

1. Save HTML for user n and repeat the PDF write for m ten times. Check the row count with `SELECT COUNT(*) FROM prefs`. Then close and reopen the connection.
2. Try to save a format from an unapproved message and from an unsupported value. Verify that neither changed the row or its provenance.
3. Construct two prompts for the same task. Log only the selected format and its own source for each owner. Add an assertion that fails if the other person's marker appears. Run the GPU model in two fresh calls and compare its choices with `format_for`.
4. Add a task override. Confirm that the next request without an override goes back to the saved default. Decide what you would do when no default exists.

**Check.** There should be two rows. The provenance belongs to the last approved write for each owner. The application should filter before anything reaches a prompt or a shared retrieval cache. A SQL parameter protects a value from being parsed as SQL. It doesn't decide who the caller is.

Forgetting a preference is easy when there's only one copy. Soon we'll have a summary, a vector index and a very inconvenient question about how many copies “delete” means.
