# Playtest sheet

Written 5 Nov 2026. Three people, about 20 minutes each. One question decides what we build next: **do they race again without being asked?** If 2 of the 3 do, the game has a hook and the server and leaderboard (R4 in `docs/focus.md`) are worth building. If not, fix whatever they tripped over first, because a leaderboard won't make anyone want a second race.

## Before

- **Who:** three people who might plausibly enjoy a racing, tinkering or strategy game, and who have not seen CrashLab. Not people who will be polite for 20 minutes.
- **Device:** their own. Make sure at least one uses a phone. Training took about 2 minutes on one phone, so note how long it takes on theirs.
- **Clean start:** a private window, so no saved car or setup is waiting. Link: https://adhdrsh.github.io/crashlab/
- **Setup:** sit beside them, or share their screen on a call. Record it if they agree. Nothing is sent to us from the game: each player's car and results live only in their own browser, until they press "Copy playtest notes" and paste it into the form.

## What to say (and nothing more)

> "This is a game I'm building. You make a car's brain, train it, then race it. I'm testing the game, not you. Please say out loud what you're thinking. I won't be able to help, so just do what you'd do on your own. Here's the link."

Don't explain rays, training, the tabs, the medals or what to do next. If they ask a question, say "What would you try?"

If they are stuck for a full minute, ask "What are you trying to do?" Still stuck: give the smallest nudge you can and write **helped** in the notes.

At 20 minutes, stop. Don't suggest another race.

## What to watch

Note the minute for each, and quote what they say.

| | What to look for | T1 | T2 | T3 |
|---|---|---|---|---|
| **1. Garage** | Do they understand it without help? Which controls do they touch? What do they say rays are? Minutes until they press Start training. | | | |
| **2. Training** | Do they sit through it? Do they watch the replays, look away, switch tabs, or ask "is it done?" How long did it take on their device? | | | |
| **3. First race** | Do they find the Race tab alone? What medal? Do they read the advice under the result? | | | |
| **4. Second go** | **Do they change something, or race again, before you say anything?** What did they change, and how long after the first race? Do they find "Keep training"? | | | |
| **5. In their words** | Ask only at the end (below). | | | |

**Counts as racing again:** they go back to the Garage or Practice, or press "Race again", without being prompted. If you had to ask "want another go?", it does not count.

## Ask at the end

1. "In your own words, what is this game about?"
2. "What was the most confusing part?"
3. "Would you play it again tomorrow? What would make you?"

## What is new since this sheet was first written

Watch for these too, and write down whether they find them alone:

- **Two Grand Prix.** A second, wet one with its own medals. Do they notice the selector above the race? Do they try it?
- **Road (Garage).** Dry or wet practice. Do they touch it, and do they link it to the wet Grand Prix?
- **Challenge links.** "Copy challenge link" under Your car. Do they send it to anyone, or try a link someone sends them?

## After each session

Have the tester press **Copy playtest notes** (Practice tab, under Your car) and paste it into the feedback form. Create the form once with `docs/playtest-form.gs` (the steps are at the top of that file). The notes hold their device, minutes to the first race, training time, every race and medal, and whether they raced again, so you don't need to ask for those.

Still send me what the form can't hold: your observer notes from this sheet, and a screenshot of their Garage setup and race result if you took them. I'll go through it with you and say what to fix first.

Don't count a tester who never reached a first race as a "no" on racing again. Write down where they got stuck. That is its own finding.

## Round 1 (5 Nov 2026)

Six form responses arrived, none observed. Five testers never raced and one raced once, so the question above was not answered and R4 stays on hold. Every notes sheet was copied within about a minute of a training ending: after training the game did not point at the Race tab, and the form asked for the notes without mentioning racing.

Changed for round 2: a bar at the bottom of the screen takes a player to the Race tab when a training ends; "Race your car" now sits at the top of the Race panel; the form asks testers to race before pasting; and "Copy playtest notes" says so if there has been no race yet. The form already created in Google needs its description and the first question's help text edited by hand to match `docs/playtest-form.gs`.

For round 2, run at least two sessions in person, as described above. A form cannot show why someone stopped.
