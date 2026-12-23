---
title: "The talk moved. It used to be in Cedar."
description: "Handle corrections, delayed messages and deletion with an auditable time-aware memory policy."
label: Agentic Memory / 60 min
sample: false
---

**60 min** · 10 to reconstruct a timeline, 15 for SQL, 10 to forget a fact and 25 to test the policy.

A person who remembers that the talk used to be in Cedar is absolutely right. A person who sends the audience there at noon has a problem.

Try asking the following questions out loud. Where's the talk? Where was it supposed to be this morning? What did we *think* the room would be at noon when we checked at nine?

I find it mildly offensive that all three require a different amount of engineering.

## Two clocks

All times below are integer hours on the same fictional conference day. A real calendar needs dates, a timezone and event IDs that distinguish recurring sessions.

| Source | Effective from | We received it | Claim |
| --- | --- | --- | --- |
| S0, organizer | 8 | 8 | Cedar |
| S1, organizer | 10 | 11 | Birch |
| X1, attendee | 11 | 12 | Oak |

At 10 the schedule changed. Our assistant didn't learn that until 11. **Valid time** says when the fact applies. **Recorded time** says when we could have known it. If you're evaluating yesterday's answers using today's database, you might accidentally give your agent a very impressive ability to see the future.

## Keep the evidence

```python
def init_schedule(db):
    with db:
        db.execute("""CREATE TABLE IF NOT EXISTS schedule(
            id TEXT PRIMARY KEY, event TEXT, room TEXT,
            valid INTEGER, seen INTEGER, role TEXT)""")
        db.executemany("INSERT OR IGNORE INTO schedule VALUES (?,?,?,?,?,?)", [
            ("S0", "Memory", "Cedar", 8, 8, "organizer"),
            ("S1", "Memory", "Birch", 10, 11, "organizer"),
            ("X1", "Memory", "Oak", 11, 12, "attendee"),
            ("S2", "Vision", "Oak", 8, 8, "organizer")])

def room_at(db, event, when, known):
    rows = db.execute("""SELECT room,id,valid FROM schedule
        WHERE event=? AND valid<=? AND seen<=? AND role='organizer'
        ORDER BY valid DESC, seen DESC, id""",
        (event, when, known)).fetchall()
    if not rows:
        return None, None
    top = [r for r in rows if r[2] == rows[0][2]]
    if len({r[0] for r in top}) > 1:
        return None, None
    return top[0][:2]

init_schedule(db)
for clock in [(9,12), (12,9), (12,12), (10,10)]:
    print(clock, room_at(db, "Memory", *clock))
```

We start by asking whether a record is eligible. Only then do we rank it. The source role comes from the ingest path in this scenario. Never promote a message just because a sentence begins with “I am the organizer”.

Our policy assumes an assignment remains valid until another one starts. A tie between conflicting official assignments at the same effective time requires clarification. A later arrival alone can't break that tie. Explicit cancellation would need a separate event type. You should be able to explain every one of these choices to the person who missed the talk.

## Why storing everything isn't neutral

Keeping S0 lets us answer a historical question. Keeping an unwanted personal preference after a deletion request serves a different purpose. For this workshop we delete the preference and any derived entry we know about.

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

This demonstrates **logical deletion** from two places. It doesn't erase a backup, a transcript you exported, or an old prompt still in memory. Nor are the SQL and dictionary changes atomic together. In a larger system keep a list of derived artifacts keyed by source, make stale records unreadable immediately and track cleanup retries until all copies in scope have acknowledged deletion.







## GPU experiment

Hold the generation settings fixed. Change one clock at a time and compare the source ID with the temporal lookup. [Open the Colab notebook](/agentic-memory/Agentic-Memory.ipynb) and run the GPU cells for this chapter.

## Lab 6 · Try to send me to the wrong room

1. In the [timeline experiment](/agentic-memory/lab.html#time), set both clocks to 10. Move just the knowledge clock to 11. Explain why the answer changes even though you never changed the event time.
2. Insert a delayed copy of the old assignment, effective at 8 and received at 13. Then insert a contradictory organizer record effective at 10 and received at 14. Use a temporary database or a savepoint. What should a query for noon return at 13 and 14?
3. Implement a naive “latest message wins” rule. Count how many of the four queries above it gets wrong. Make explicit whether your baseline filters the two clocks.
4. Re-run deletion twice, reopen the database and verify m has no saved preference. Add another speaker and check that their preference survives. Explain how you'd invalidate a vector index built from the old row.

**Check.** The four outputs above are Cedar, Cedar, Birch and Cedar. With the delayed duplicate the result stays Birch. With the contradictory official record the assistant should ask. Roll back your adversarial rows before continuing.

In the survey's terms we've just implemented part of [memory evolution](https://arxiv.org/html/2512.13564v1). A useful distinction in [LongMemEval](https://arxiv.org/abs/2410.10813) is between answering an update correctly and knowing when you can't answer. We'll score both.
