---
title: "Memory evolution and forgetting"
description: "Handle corrections that arrive late and trace a deleted fact through the copies we made."
label: Agentic Memory / 60 min
sample: false
---

There’s a small problem with the word *current*. Current according to whom?

Suppose a team switches from npm to pnpm at ten in the morning. At half past ten someone asks the assistant which tool to use. It checks its index and confidently replies npm.

At eleven the index refreshes.

If you open the repository after lunch and try to work out why the assistant got it wrong, you’ll see the correct configuration sitting right there, timestamped ten o’clock. You might spend a very long afternoon debugging a retrieval system that did exactly what you asked it to do.

## Two times for one update

We need to answer two questions that sound almost identical. Which tool was the project using at 10:30? And which tool could the assistant have known about at 10:30?

We’ll reuse Web from chapter 4. This time we have both versions of its configuration and a comment from someone recommending a third tool. In the code we’ll use whole hours on the same day.

| Source | Applies from | We heard about it | Tool |
| --- | --- | --- | --- |
| S0, maintainer | 08:00 | 08:00 | npm |
| S1, maintainer | 10:00 | 11:00 | pnpm |
| X1, comment | 11:00 | 12:00 | yarn |

**Valid time** tells us when a fact applies. **Recorded time** tells us when we could have known it. Replaying an old decision with everything we know today can give an agent a very impressive ability to see the future.

[Move the two sliders](/agentic-memory/lab.html#time). At noon, turn on the rule that accepts the latest message. We just let a comment overrule the project’s maintainers.

## From policy to SQL

Pick the project. Keep official changes that had taken effect by `when` and reached us by `known`. Pick the newest applicable change. If official records for the same effective time disagree, ask for clarification.

The example needs an open SQLite connection called `db`. To try just this query in a fresh Python session, use `import sqlite3` and `db = sqlite3.connect(":memory:")`.

```python
def init_config(db):
    with db:
        db.execute("""CREATE TABLE IF NOT EXISTS config(
            id TEXT PRIMARY KEY, project TEXT, manager TEXT,
            valid INTEGER, seen INTEGER, role TEXT)""")
        db.executemany("INSERT OR IGNORE INTO config VALUES (?,?,?,?,?,?)", [
            ("S0", "Web", "npm", 8, 8, "maintainer"),
            ("S1", "Web", "pnpm", 10, 11, "maintainer"),
            ("X1", "Web", "yarn", 11, 12, "comment"),
            ("S2", "API", "yarn", 8, 8, "maintainer")])

def manager_at(db, project, when, known):
    rows = db.execute("""SELECT manager,id,valid FROM config
        WHERE project=? AND valid<=? AND seen<=? AND role='maintainer'
        ORDER BY valid DESC, seen DESC, id""",
        (project, when, known)).fetchall()
    if not rows:
        return None, None
    top = [r for r in rows if r[2] == rows[0][2]]
    if len({r[0] for r in top}) > 1:
        return None, None
    return top[0][:2]

init_config(db)
for clock in [(9,12), (12,9), (12,12), (10,10)]:
    print(clock, manager_at(db, "Web", *clock))
```

For `manager_at(db, "Web", 12, 9)` we’re asking about noon using only what we knew at nine. S1 fails the second check. At `(12, 12)` both checks pass. X1 fails the source check.

The application supplies each record’s role. A comment claiming to come from a maintainer is still a comment. For a real repository we’d also identify the branch and revision we’re building.

We’ve gone from deliberately overwriting a record to deliberately keeping old versions. That solves the problem of reconstructing a decision. It also makes a different request quite a bit more interesting. What should happen when somebody asks us to forget something?

## Where else did we copy it?

Delete a user’s framework preference and open a fresh chat. The first thing the assistant says is “since you prefer PyTorch...” Where would you look?

We stored the preference twice. Once in the database and once in a summary. Use the preference helpers from chapter 5 for this part.

```python
summaries = {"m": "Prefers PyTorch"}
def forget(db, owner, derived):
    with db:
        db.execute("DELETE FROM prefs WHERE owner=?", (owner,))
    derived.pop(owner, None)

forget(db, "m", summaries)
assert preference(db, "m") is None and "m" not in summaries
print(framework_for(db, "m"))
```

We’ve demonstrated **logical deletion** from those two places. An exported transcript or backup can still contain the old choice. If the process crashes between the two operations, the summary could survive too.

In a larger system, track which summaries and indexes came from which record. Block reads from deleted sources and retry cleanup until we can account for each copy. [A-MEM](https://arxiv.org/abs/2502.12110) studies how new notes can affect older linked ones. The more connections we create, the more important it becomes to follow the effects of a correction.

## GPU experiment

Use the query to select a record. Ask the model to return the tool and the source ID. In our noon test it returned `pnpm [UNKNOWN]` even with the source in front of it. Score the lookup and the model’s use of it separately.

[Run the chapter 6 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 6 · Reconstruct an old answer

1. Set both clocks to 10, then move only the knowledge clock to 11. What changed?
2. Add a copy of S0 that arrives at 13. Then add a contradictory official claim for yarn effective at 10 and received at 14. Ask about noon at 13 and 14. Use a temporary database or roll the changes back afterwards.
3. Compare with “last message wins”. Which checks did it skip?
4. Delete m’s preference twice and verify that n’s choice survives. How would you invalidate a search index entry that came from the old row?

**Check.** The original four queries give npm, npm, pnpm and npm. A delayed copy of the earlier config leaves pnpm in place. An official conflict for the same time should trigger a question. Undo the test inserts before moving on.

Up to this point, somebody could have told us the right answer. A maintainer could confirm which tool the project uses. I could confirm which framework I prefer. What about the things an agent can only discover by trying something?

**Suggested pace** · 10 min for the timeline, 15 for the query, 10 for deletion and 25 for the lab.
