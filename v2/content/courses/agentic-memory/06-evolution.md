---
title: "When the platform changes"
description: "Use two times to explain an old answer, apply a correction and remove a saved preference."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 min for the timeline, 15 for the query, 10 for deletion and 25 for the lab.

At 10 the station changes the Paris train from platform 2 to platform 5. Your phone gets the update at 11.

At 10:30, what did the station board say? What did your phone say?

**The board said 5. The phone still said 2.** If we only keep the latest number we'll never be able to explain why.

## Two times for one change

| Record | Applies from | App received it | Platform |
| --- | --- | --- | --- |
| S0, station | 08:00 | 08:00 | 2 |
| S1, station | 10:00 | 11:00 | 5 |
| X1, passenger | 11:00 | 12:00 | 7 |

**Valid time** is when the change applies. **Recorded time** is when the app learned about it. For a question about 10:00, moving the second clock from 10 to 11 changes which evidence we have.

[Try the two sliders](/agentic-memory/lab.html#time). Turn on the latest-message rule at noon. A passenger's message now beats the official board. That's why we also check the source.

## Turn the rule into a query

We'll use integer hours on one fictional day, with one departure per destination. A real timetable would use a trip ID, date and timezone.

1. Choose the destination and keep only official station records.
2. Keep changes that apply by `when` and reached us by `known`.
3. Pick the most recent applicable change. If two official records for that time disagree, ask for clarification.

```python
def init_schedule(db):
    with db:
        db.execute("""CREATE TABLE IF NOT EXISTS schedule(
            id TEXT PRIMARY KEY, destination TEXT, platform TEXT,
            valid INTEGER, seen INTEGER, role TEXT)""")
        db.executemany("INSERT OR IGNORE INTO schedule VALUES (?,?,?,?,?,?)", [
            ("S0", "Paris", "2", 8, 8, "station"),
            ("S1", "Paris", "5", 10, 11, "station"),
            ("X1", "Paris", "7", 11, 12, "passenger"),
            ("S2", "Rome", "7", 8, 8, "station")])

def platform_at(db, destination, when, known):
    rows = db.execute("""SELECT platform,id,valid FROM schedule
        WHERE destination=? AND valid<=? AND seen<=? AND role='station'
        ORDER BY valid DESC, seen DESC, id""",
        (destination, when, known)).fetchall()
    if not rows:
        return None, None
    top = [r for r in rows if r[2] == rows[0][2]]
    if len({r[0] for r in top}) > 1:
        return None, None
    return top[0][:2]

init_schedule(db)
for clock in [(9,12), (12,9), (12,12), (10,10)]:
    print(clock, platform_at(db, "Paris", *clock))
```

For `platform_at(db, "Paris", 12, 9)` we're asking about noon using only what the phone knew by nine. S1 fails the second check. At `(12, 12)` it passes both. X1 fails the source check even though it arrived last.

The data source supplies the role. A message beginning “Official station announcement” doesn't make its author the station. Our policy assumes each assignment lasts until another takes over. Cancellation needs its own rule.

## What should we forget?

Keeping yesterday's board helps explain an old answer. A user who deletes a preference expects it to stop influencing new answers. Suppose we copied “prefers PDF” into a summary as well as the database. What happens if we only delete the row?

```python
summaries = {"m": "Prefers PDF"}
def forget(db, owner, derived):
    with db:
        db.execute("DELETE FROM prefs WHERE owner=?", (owner,))
    derived.pop(owner, None)

forget(db, "m", summaries)
assert preference(db, "m") is None and "m" not in summaries
print(format_for(db, "m"))
```

Now `format_for` returns `ASK`. This is **logical deletion** from two places. An exported transcript or backup may still contain the old choice. The database and dictionary also update separately. If the program crashes between them, the summary could survive.

For a larger system, track which summaries and indexes came from each record. Block reads from deleted sources immediately and retry cleanup until each copy is accounted for. [A-MEM](https://arxiv.org/abs/2502.12110) explores connections between memories. If you correct one note, which other notes depend on it?

## GPU experiment

Change one clock at a time. Write down the platform and source ID from the database first. Then let the model answer. In our run the model gave the right number but wrote `[UNKNOWN]` where the citation should be. Score those separately.

[Run the chapter 6 GPU cells in the Colab notebook](/agentic-memory/Agentic-Memory.ipynb).

## Lab 6 · Reconstruct the morning

1. Set both clocks to 10, then move only the knowledge clock to 11. Explain the change.
2. Add a delayed copy of S0 that arrives at 13. Then add an official claim for platform 7, effective at 10 and received at 14. What would you say about noon with information up to 13? Up to 14? Use a temporary database or roll the changes back afterwards.
3. Compare with a rule that always picks the last message received. Which checks did it skip?
4. Delete m's preference twice, reopen the database and check that n's preference is intact. How would you remove a search index entry derived from the deleted row?

**Check.** The original four queries give 2, 2, 5 and 2. The delayed old update leaves 5 in place. With conflicting official claims for the same time, ask. Undo the test inserts before going on.

We can find the right platform. Now we're at the ticket barrier with no signal.
