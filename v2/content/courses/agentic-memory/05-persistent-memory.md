---
title: "Remembering a preference across sessions"
description: "Save a ticket format in SQLite and check that another user can't see it."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min to choose what to save, 15 for SQLite, 10 for user isolation and 25 for the lab.

Monday, you pick PDF for your ticket. Tuesday, you pick PDF again. Wednesday, the app asks you again.

At some point the “remember my choice” checkbox starts to sound like a very good idea.

## Which requests should last?

| What you say | What the assistant should do |
| --- | --- |
| “Give me a PDF for this trip.” | Use PDF once. |
| “Please remember that I prefer PDFs.” | Save PDF for your account after confirmation. |
| “My friend usually travels with a PDF.” | Leave your preference alone. |

A station record answers a question about a train. A preference answers a question about **you**. We need to know whose choice it is, whether they asked us to save it and which request it came from.

## One row per user and setting

SQLite stores tables in a file. We'll save a row that reads like this.

| Owner | Setting | Value | Source |
| --- | --- | --- | --- |
| m | format | PDF | chat-1 |

The pair `(owner, field)` is the **primary key**. For each user, only one row can hold the current format. `ON CONFLICT` means that another approved choice updates the existing row.

```python
import sqlite3, tempfile
from pathlib import Path
scratch = tempfile.TemporaryDirectory()
db_path = Path(scratch.name) / "travel.sqlite"

def connect():
    db = sqlite3.connect(db_path)
    db.execute("""CREATE TABLE IF NOT EXISTS prefs(
        owner TEXT, field TEXT, value TEXT, source TEXT,
        PRIMARY KEY(owner, field))""")
    return db

def remember(db, owner, fmt, source, approved=False):
    if not approved or fmt not in ("PDF", "Wallet"):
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
assert not remember(db, "m", "Wallet", "chat-0")
assert remember(db, "m", "PDF", "chat-1", approved=True)
db.close()
db = connect()
print(preference(db, "m"), preference(db, "n"))
```

You should see `('PDF', 'chat-1')` for m and `None` for n. We closed and reopened the database. The new connection sees the preference even with no chat history.

The example uses a temporary directory so repeat runs start clean. Closing the database keeps the file. Cleaning up the directory or losing your Colab runtime can remove it. To test a full restart, use a folder you control and open the same file from a second Python process.

## Which choice wins today?

You usually want PDF. Today you ask for a wallet pass. What should happen on your next trip?

```python
def format_for(db, owner, override=None):
    if override is not None:
        if override not in ("PDF", "Wallet"):
            raise ValueError("Unsupported format")
        return override
    saved = preference(db, owner)
    return saved[0] if saved else "ASK"

print(format_for(db, "m", "Wallet"), format_for(db, "m"))
assert format_for(db, "n") == "ASK"
```

The output is `Wallet PDF`. The temporary choice wins once. If neither a request nor a saved preference exists, the function returns `ASK`.

Our application supplies the owner and the approval flag. A real app should get the owner from the signed-in account. SQL parameters keep values separate from query syntax. They don't verify identity.

## Form, function and change

The [survey's three questions](https://arxiv.org/html/2512.13564v1) become concrete here.

- **Form.** A readable row stores the preference.
- **Function.** The row provides a fact about the user. When we put it into the current input it also helps with the next decision.
- **Dynamics.** We create it after confirmation, read it on a later trip, update it on request and delete it when asked.

The same database can store a train update or the result of trying to open a ticket. The job the memory does depends on how we use it.

## GPU experiment

Give m a PDF preference and n a Wallet preference. Make one fresh model call per person. Look at the input before the answer. The answer could be correct even if the input accidentally contained somebody else's records.

[Run the chapter 5 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 5 · Two people, one database

1. Save Wallet for n and repeat the approved PDF write for m ten times. Use `SELECT COUNT(*) FROM prefs` to count rows. Close and reopen the connection.
2. Try an unapproved update and an unsupported format. Check that both value and source stay unchanged.
3. Build the same request for each user. Add an assertion that fails if the other person's source ID appears in the input. Compare the model's choice with `format_for`.
4. Override m's choice for one trip. Check the next trip without an override.

**Check.** You should find two rows. The last approved choice and its source belong to the same user. Filter by owner before passing anything to the model.

Overwriting the old format worked fine. Would we want to overwrite the old platform if we needed to explain what the app showed at nine?
