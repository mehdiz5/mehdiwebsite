---
title: "Persistent memory and personal preferences"
description: "Store an approved preference in SQLite, retrieve it in a fresh session and keep different users’ data separate."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min to choose what to save, 15 for SQLite, 10 for user isolation and 25 for the lab.

How many times do I have to tell this thing I use PyTorch?

Actually, let me check what I told it last time. There’s a difference between “use PyTorch for this example” and “remember that I prefer PyTorch”. And both are different from “my colleague usually uses PyTorch”.

## Deciding what to save

For a one-off request, keep the choice in the current task. For an explicit preference, ask the user to confirm saving it. For the comment about a colleague, leave the user’s own settings alone.

This is **memory formation**. Before we choose a database we’ve already made a decision about what deserves to become a memory.

## What survives a restart?

SQLite stores tables in a file. Here’s one row we want to keep.

| Owner | Setting | Value | Source |
| --- | --- | --- | --- |
| m | framework | PyTorch | chat-1 |

The pair `(owner, field)` is the **primary key**. That gives each person one current choice per setting. `ON CONFLICT` means that the next approved write updates the existing row.

```python
import sqlite3, tempfile
from pathlib import Path
scratch = tempfile.TemporaryDirectory()
db_path = Path(scratch.name) / "settings.sqlite"

def connect():
    db = sqlite3.connect(db_path)
    db.execute("""CREATE TABLE IF NOT EXISTS prefs(
        owner TEXT, field TEXT, value TEXT, source TEXT,
        PRIMARY KEY(owner, field))""")
    return db

def remember(db, owner, framework, source, approved=False):
    if not approved or framework not in ("PyTorch", "JAX"):
        return False
    with db:
        db.execute("""INSERT INTO prefs VALUES (?, 'framework', ?, ?)
            ON CONFLICT(owner,field) DO UPDATE SET
            value=excluded.value, source=excluded.source""",
            (owner, framework, source))
    return True

def preference(db, owner):
    return db.execute(
        "SELECT value,source FROM prefs WHERE owner=? AND field='framework'",
        (owner,)).fetchone()

db = connect()
assert not remember(db, "m", "JAX", "chat-0")
assert remember(db, "m", "PyTorch", "chat-1", approved=True)
db.close()
db = connect()
print(preference(db, "m"), preference(db, "n"))
```

You should see `('PyTorch', 'chat-1')` for m and `None` for n. A new connection can read the preference even with no previous messages.

The example uses a temporary directory to keep repeat runs separate. Closing a connection leaves the file intact. Cleaning up the directory or losing the Colab runtime can remove it. To test a full restart, use your own folder and open the same file from another Python process.

## What happens when I try JAX?

Today I’m debugging somebody else’s JAX code. What should the assistant use tomorrow if I haven’t changed my preference?

```python
def framework_for(db, owner, override=None):
    if override is not None:
        if override not in ("PyTorch", "JAX"):
            raise ValueError("Unsupported format")
        return override
    saved = preference(db, owner)
    return saved[0] if saved else "ASK"

print(framework_for(db, "m", "JAX"), framework_for(db, "m"))
assert framework_for(db, "n") == "ASK"
```

The output is `JAX PyTorch`. An explicit request wins for the current task. The default stays put. If we have neither, the function returns `ASK`.

We supply the owner and approval separately from the message. A real app should use the signed-in account. A parameterized query protects values from being read as SQL. It doesn’t verify who made the request.

## How the survey describes this

- **Form.** A readable row. [Hu et al.](https://arxiv.org/html/2512.13564v1) group this kind of record under token-level memory.
- **Function.** The preference is a fact about the user. Once we include it in the next prompt, it also helps with the current task.
- **Dynamics.** We form the memory after confirmation, retrieve it when useful and revise it when the user asks.

You could store a failed test run in the same database. Asking which database we picked tells you very little about what the memory does.

## GPU experiment

Run two fresh calls. Ask the same question for two people. Print the input before grading the answer. The model could give m the right library even if we accidentally showed it n’s preference too.

[Run the chapter 5 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 5 · Two people, one database

1. Save JAX for n. Repeat the approved PyTorch write for m ten times. Count rows with `SELECT COUNT(*) FROM prefs`. Close and reopen the connection.
2. Try an unsupported value and an unapproved update. Verify the source ID as well as the value.
3. Build the same request for both users. Fail the test if the other person’s source ID appears anywhere in the input. Compare the output with `framework_for`.
4. Override m’s choice for one task. Check the next request without the override.

**Check.** Two rows. The last approved choice and source belong to the same person. Filter records by owner before any text reaches the model. Keep the toy data fictional.
