# Experiments

Each result here was measured by a script in `scripts/`. Runs are small, so treat the numbers as a direction, not proof.

## 4 Nov 2026: does the build matter more than training luck?

`scripts/luckVsBuild.ts`. 4 builds × 3 training seeds, each trained on the full 30M-step budget, then raced on 20 tracks no build practised on. Run on the old set of 12 look-alike practice tracks.

| Build | Unseen tracks finished (of 20), seeds 1/2/3 | Mean |
|---|---|---|
| Default (5 rays, 120°) | 17, 6, 16 | 13.0 |
| Wide vision (9 rays, 180°, range 280) | 12, 10, 8 | 10.0 |
| Six practice tracks | 13, 18, 17 | 16.0 |
| Fast car + crash penalty | 4, 17, 18 | 13.0 |

- **Luck beat the build.** The spread between seeds of the same build (typical sd 3.8 tracks) was bigger than the spread between builds (sd 2.1).
- The driving-style sliders did not hurt: fast and cautious averaged the same as the default.
- More practice tracks looked best, but n = 3.

## 4 Nov 2026: where does the luck come from?

`scripts/luckDiagnose.ts`, default build, on the new set of 8 distinct practice tracks. For each training seed, the 20 finalists the car is picked from were raced on the same 20 unseen tracks.

- **Within one training run, the finalists finished anywhere from 2 to 20 of 20.** Every run produced excellent cars. The luck was in which one got picked, because practice scores barely predict new tracks.
- Judging on more block layouts of the same tracks helped little.
- **Judging the finalists on mirrored and backwards versions of the practice tracks** picked better cars:

| Seed | Practice tracks only | With mirrored and backwards versions | Best finalist |
|---|---|---|---|
| 1 | 16 | 16 | 19 |
| 2 | 16 | 18 | 20 |
| 3 | 14 | 19 | 20 |
| 4 | 16 | 18 | 20 |
| Total (of 80) | 62 | **71** | 79 |

Training now picks the car this way (`src/training.ts`). The same 4 seeds chose and tested the method, so it should be checked again on new seeds.

## 5 Nov 2026: does the car stop improving before the budget runs out?

`scripts/budgetCurve.ts`, default build, three new seeds (11, 12, 13). At every 10% of the 30M-step budget, the car the app would pick if training ended there was raced on the same 20 unseen tracks as above. The practice-best car (the top of the population by practice score, with no extra judging) was raced too.

| Budget used | Generation (mean) | Picked car, seeds 11/12/13 | Picked mean | Practice-best mean |
|---|---|---|---|---|
| 10% | 27 | 18, 8, 19 | 15.0 | 11.3 |
| 20% | 41 | 18, 20, 18 | 18.7 | 13.3 |
| 30% | 50 | 20, 20, 16 | 18.7 | 15.3 |
| 40% | 59 | 15, 20, 16 | 17.0 | 14.0 |
| 50% | 68 | 20, 20, 20 | 20.0 | 16.0 |
| 60% | 75 | 20, 20, 20 | 20.0 | 20.0 |
| 70% | 83 | 20, 20, 20 | 20.0 | 18.7 |
| 80% | 90 | 20, 20, 20 | 20.0 | 18.3 |
| 90% | 97 | 20, 20, 19 | 19.7 | 17.7 |
| 100% | 104 | 20, 20, 20 | 20.0 | 19.7 |

- **The picked car reached 20 of 20 at 50% of the budget in every seed and stayed there**, apart from one 19 at 90%. The last half of the budget bought no extra finishes on these tracks.
- **This test was too easy to settle the budget.** It counts finished tracks on plain unseen tracks and is capped at 20. The Grand Prix check below used the real race-day scoring and told a different story.
- Early on the picks were shaky (8 of 20 at 10% for one seed, and a dip at 40%), so a much smaller budget would bring the training luck back.
- **The pick helped on fresh seeds.** The picked car matched or beat the practice-best car at every checkpoint, and by a wide margin before 50%. This is not the same comparison as the earlier test, but it points the same way.
- Three seeds only. Treat this as a direction.

## 5 Nov 2026: does a smaller budget cost Grand Prix medals?

`scripts/budgetMedals.ts`, default build, the same seeds (11, 12, 13). At 40%, 50%, 60%, 80% and 100% of the budget, the car the app would pick was raced on the 8 Grand Prix tracks with the real race-day scoring from `src/race.ts` (tracks finished, then total time; gold was all 8 in under 200 s at the time, see the calibration below).

| Budget used | Seed 11 | Seed 12 | Seed 13 | Gold |
|---|---|---|---|---|
| 40% | 8/8, 163 s, gold | 7/8, bronze | 8/8, 175 s, gold | 2 of 3 |
| 50% | 6/8, bronze | 5/8, none | 7/8, bronze | 0 of 3 |
| 60% | 7/8, bronze | 5/8, none | 7/8, bronze | 0 of 3 |
| 80% | 8/8, 148 s, gold | 8/8, 154 s, gold | 8/8, 150 s, gold | 3 of 3 |
| 100% | 8/8, 148 s, gold | 8/8, 149 s, gold | 8/8, 150 s, gold | 3 of 3 |

- **At 50% and 60% of the budget no seed finished all 8 tracks, and none won gold**, although the same cars finished 20 of 20 plain unseen tracks in the test above. The Grand Prix tracks (hairpins, block fields and a wild one) are harder, and the cars are not reliable on them until later.
- **80% matched 100% on every seed**: all gold, within a few seconds of each other.
- **40% did better than 50% and 60%** (2 gold), which does not fit a smooth curve. With three seeds, treat it as luck, and as a sign that a single run at a given budget can fool you.
- **Verdict: do not cut the budget to 60%.** 80% looks safe but saves only about a fifth of the training time (roughly 20 seconds), and it rests on three seeds, so the budget stays at 30M steps for now.
- Picking a car at each checkpoint uses the run's own track randomness, so the 100% row differs slightly from an unchecked run. The effect is small and the same at every budget.

## 5 Nov 2026: is the gold time fair across builds?

`scripts/medalCalibration.ts`. 16 trainings with the app's exact flow (the full 30M budget, then the final pick), each car raced on the 8 Grand Prix tracks. Builds: default (seeds 21 to 24), and on seeds 21 to 23 each: wide vision (9 rays, 180°), six practice tracks, fast car with a crash penalty, and a careful style (crash penalty and smoothness).

| Build | Result per seed | Gold at 200 s |
|---|---|---|
| Default | 148 s, 148 s, 147 s, 151 s | 4 of 4 |
| Wide vision | 143 s, 7/8, 156 s | 2 of 3 |
| Six practice tracks | 7/8, 2/8, 154 s | 1 of 3 |
| Fast car | 7/8, 6/8, 6/8 | 0 of 3 |
| Careful style | 149 s, 149 s, 7/8 | 2 of 3 |

- **9 of 16 cars finished all 8 tracks, and every one of them took 143 to 156 s.** At the 200 s line all 9 won gold and none won silver, so gold currently just means "finish all 8".
- **Finishing times barely differ between cars.** They drive near top speed, so total time follows track length. The cars built for speed (the fast car) crashed instead: none of its 3 finished all 8.
- **Share of all cars that would win gold:** 0% at 140 s or less, 38% at 150 s, 56% at 160 s and above.
- **A 150 s line** would give 38% gold, 19% silver, 38% bronze and 6% no medal. But with a 13 s spread it would split cars that are within noise of each other (the default runs at 147, 148 and 148 s would win gold, the one at 151 s silver).
- The 4 Nov line (200 s, from times of 183 to 312 s) predates the mirrored-track pick and was out of date.
- **Decision (5 Nov 2026): `GOLD_TIME` is now 149 s**, set before any playtest. On these 16 cars it gives 4 gold, 5 silver, 6 bronze and 1 with no medal. The line at 150 s would give 6 gold, and at 148 s only 2. The default build's four times were 146.9, 148.2, 148.3 and 150.6 s, so three of them win gold and one gets silver. Revisit after the playtest, once real players have raced.
- More practice tracks and wider vision are not safe upgrades (but see the next section): six tracks finished all 8 on 1 of 3 seeds and wide vision on 2 of 3, against 4 of 4 for the default. Three seeds is a small sample.

## 5 Nov 2026: does carrying on from a trained car help?

`scripts/keepTraining.ts`, default build, seeds 21 to 24. Each car A is trained normally. Training then carries on from A with 30% of the budget (`KEEP_TRAINING_SHARE`), once on the same four tracks and once on six (adding two). The final pick includes A itself. All cars were raced on the Grand Prix.

| Seed | Car A | Carried on, same 4 tracks | Carried on, 6 tracks | Six-track car from scratch |
|---|---|---|---|---|
| 21 | 8/8, 148.2 s | **7/8** | 8/8, 148.6 s | 7/8 |
| 22 | 8/8, 148.3 s | 8/8, 147.4 s | 8/8, 147.3 s | 2/8 |
| 23 | 8/8, 146.9 s | 8/8, 146.9 s | 8/8, 146.3 s | 8/8, 154.0 s |
| 24 | 8/8, 150.6 s | 8/8, 148.3 s | 8/8, 148.8 s | not run |

- **Adding tracks by carrying on never lost a track.** It beat car A on 3 of 4 seeds, by 0.6 to 1.8 s, and was 0.4 s slower on the fourth. On seed 24 it turned a silver (150.6 s) into a gold at the 149 s line.
- **Starting a six-track car from scratch was much worse** (7/8, 2/8, then 8/8 in 154 s), and it takes the whole budget. Carrying on took about 9 to 16 generations.
- **Carrying on over the same four tracks is riskier.** It beat car A on 2 of 4, tied on 1 (A was picked again), and lost a track on 1. The final pick only sees practice tracks and their mirrored versions, so it can choose a car that is worse on the Grand Prix.
- Four seeds, default build only. Treat it as a direction.

Built from this: the **Keep training** button (30% of the budget, needs the same number of rays) and **Switch to previous car**, because every run remembers the car it replaced and a worse result can be undone.

## 5 Nov 2026: is wet weather a real decision?

`scripts/wetPilot.ts` and `scripts/wetCheck.ts`. A wet road multiplies the car's grip speed by 0.75 (`WET_GRIP` in `src/track.ts`), so the tyres lose turning power at lower speeds. Dry roads are unchanged: the benchmark fingerprints are identical.

**Pilot (one car trained dry, seed 21, raced on the Grand Prix at different grip):** 8/8 at grip ×1 (148.2 s), 6/8 at ×0.9, 3/8 at ×0.8 and ×0.75, 2/8 at ×0.7, 1/8 at ×0.6, 0/8 at ×0.5. The failures are tight bends and block fields.

**Main test (default build, seeds 21 to 23, full budget):** the car was trained practising on dry roads, on wet roads, and on both (two tracks per generation, so fewer generations), then raced on a dry and on a wet Grand Prix.

| Practised on | Generations | Dry Grand Prix | Wet Grand Prix (finished) |
|---|---|---|---|
| Dry | 94 | 8/8 on all 3, at 147 to 148 s | 3, 2, 5 (mean 3.3) |
| Wet | 102 | 8/8 on all 3, at 161 to 166 s | 6, 7, 8 (mean 7.0) |
| Both | 68 | 5, 8, 7 (mean 6.7) | 3, 5, 5 (mean 4.3) |

- **Wet practice more than doubles the wet result** (7.0 against 3.3 tracks finished) and a wet-trained car still finishes every dry track, only 13 to 19 s slower. So the road you practise on is a real decision.
- **"Both" is worse than either choice on both roads.** Two tracks per generation leaves only about 68 generations, so it is dropped as an option.
- Three seeds, default build only.

**Wet gold line (9 cars practised on wet roads, seeds 21 to 29, on the wet Grand Prix):** only 2 finished all 8 (183.7 s and 188.2 s), 4 got bronze (6 or 7 tracks), and 3 got nothing (5, 1 and 1 tracks; two of those were bad training runs). The wet Grand Prix is much harder than the dry one. `WET_GOLD_TIME` is 190 s: any line from 188 s up makes gold mean "finish all 8", and there are too few finishers to split them. Revisit after the playtest.

## 5 Nov 2026: can a network learn nitro?

`scripts/nitroCheck.ts`, default build with nitro (`perks: { nitro: true }`, off by default and not offered in the garage). The brain gets one more input (charge left) and one more output (boost). A lap has 240 steps of boost (4 s), which doubles acceleration and lifts top speed by 35%. Above the car's grip speed, turning weakens as it speeds up, so boosting in a bend is dangerous with no extra rule. Dry Grand Prix, seeds 21 to 23. The same seeds without nitro finished 8/8 in 148.2, 148.3 and 146.9 s. Cars without nitro are bit-identical to before (benchmark fingerprints unchanged).

| Seed | Generations | Grand Prix | Boost charge used per lap | Boost on straights (straights are 64% of the road) |
|---|---|---|---|---|
| 21 | 109 | 8/8, 148.0 s | 0% | none used |
| 22 | 113 | **7/8** | 92% | 77% |
| 23 | 123 | 8/8, 148.1 s | 0% | none used |

- **Two of three brains never touched the boost button**, so they drove like the no-nitro cars. Evolution did not find it in about 110 generations.
- **The one brain that did use it** spent 92% of the charge, 77% of it on straights (a little better than the 64% a random choice would give), but crashed on one track and finished 7/8.
- **Verdict: not worth building as it stands.** The brain does not reliably learn to use it in the fixed budget, and when it does the result is not clearly faster. Things to try if it is revisited: start the boost output slightly positive so cars discover it, reward finishing time more, or give nitro cars a bigger budget. Three seeds, default build only.

## 5 Nov 2026: does scoring cars on several threads change the cars, and how much faster is it?

`src/scorePool.ts`, `src/scoreWorker.ts` and `scripts/scorerCheck.ts`. A car is scored on its own, so each generation's 100 cars are shared out between this thread and up to 3 helper workers (the device's cores minus one, at most 4 threads), then put back in order and sorted as before. The threads were checked in the browser on an 8-core laptop, training the same seed with the thread count set by hand and comparing a fingerprint of the picked car and every generation's scores.

| Run | 1 thread | More threads | Same cars? |
|---|---|---|---|
| Default build, 4 practice tracks, 6M steps (dev build) | 16.1 s | 6.4 s (4 threads) | yes, identical fingerprint |
| 9 rays, 180°, wet road, 6 practice tracks, 3M steps | 12.1 s | 5.7 s (3 threads) | yes |
| Default build, 6M steps (production build) | 14.9 s | 5.4 s (4 threads) | yes, same fingerprint as the dev build |

- **Same cars, 2.1 to 2.8 times faster.** A whole run through the app (30M steps, 4 threads, replays on, production build) took 22.7 s to the end of training, against about 75 s on one thread.
- **One thread is untouched:** `scripts/bench.ts` gives the same fingerprints as before (`7d5eb8664a03` for default, `9c724097a6dd` for wide), and `scripts/scorerCheck.ts` shows the Scorer path matching the plain one.
- **If a helper fails**, the scorer falls back to one thread with the same result (tested with helpers given a broken build). A helper that does not answer for 30 s is dropped the same way.
- **Not measured:** phones. They report more cores than they have fast ones, and the page's own drawing competes for them, so the gain there may be smaller. One earlier full run through the app took about 70 s and did not repeat in three later runs; I could not tell why, so treat single timings as rough.

## 6 Nov 2026: par times for the track board

`scripts/boardCalibration.ts`, with the times in `src/board.ts`. Nine cars were each trained once with the app's exact flow (full budget, then the final pick) and then drove one lap of each of the 12 practice tracks on a dry road and on a wet one: default build on seeds 31 to 34, wide vision (9 rays, 180°), fast and cautious (all speed, crash penalty 0.8), six practice tracks, and the default build practised on wet roads on seeds 31 and 32.

- **Lap times barely differ between cars.** On the six easy tracks the median lap and the fastest are within 1 to 2% (Home Circuit: 14.9 to 15.7 s over seven cars), because every car drives near top speed. Only the twisty tracks (Hairpin Valley, Chicanes, Harbour Streets, Flowing Esses) spread out, from 18.7 to 28 s.
- **Many cars cannot finish some tracks.** Trained on four tracks, the default build finished 12, 12, 7 and 10 of the 12 dry tracks, so a first car often has a few "did not finish" laps. The twisty tracks are the ones that fail.
- **The gold rule:** 0.5% under the median lap of the seven dry-trained cars, one time per track (`PAR`). Silver is within 5% of the median (`SILVER_SLACK` 1.055 times gold), and bronze is finishing. On these cars that gives gold 25%, silver 57%, bronze 7% and no finish 11% of laps. Default builds mostly get silver, with a gold or two. The wide-vision car got gold on 11 of 12 tracks, the fast and cautious car mixed silver and bronze.
- **A cleaner rule was tried and dropped:** "within 1.5% of the best lap seen" made the wide-vision car gold everywhere by definition, because it set the bests.
- **Wet:** a wet lap took 10% longer than the same car's dry lap (median over 14 laps, range 7% to 51%), so `WET_FACTOR` is 1.1. The two wet-trained cars were slower than that on easy tracks (up to 23% over the dry gold time) and finished fewer of the twisty tracks than hoped, so they mostly get bronze and silver on a wet road.
- **Limits:** seven dry-trained cars and two wet ones, one seed each for most builds, so gold times may sit a little high or low. Gold on an easy track is a margin of about half a percent over a typical car, a few hundredths of a second, which a retrain can move either way. Star unlocks assume a first car earns 16 to 28 stars (12 silver laps is 24).
- Adding the four new practice tracks left the benchmark fingerprint (Grand Prix result included) unchanged, because the Grand Prix is built from the first eight practice styles only.

## 6 Nov 2026: car parts

`scripts/partsCheck.ts`. The default build was trained on seeds 1 to 3 with the full budget, once with no parts and once with each part on its own, practising on a dry road (and, for wet tyres and grip sense, on a wet road too), then raced on both Grand Prix. Three seeds is few, so read these as directions, not measurements. Average tracks finished out of 8:

| Build | Dry Grand Prix | Wet Grand Prix |
|---|---|---|
| No parts, dry practice | 7.7 (all 8 in 2 of 3, ~149 s) | 3.0 |
| Long-range eyes | 7.3 (one 193 s, one 6/8) | 3.3 |
| Bigger brain | 7.7 (~150 s) | 3.0 |
| Grip sense, no cost | 8.0 (all 3, ~149 s) | 7.0 |
| Grip sense, 3% slower | 6.0 (8/8 twice, one 2/8) | 4.3 |
| No parts, wet practice | 8.0 (152 to 159 s) | 7.3 (one 182 s) |
| Wet tyres, wet practice | 7.7 (~154 s) | 7.7 (148 to 150 s) |
| Grip sense 3% slower, wet practice | 8.0 (153 to 166 s) | 7.0 |

- **Grip sense without a cost beat no parts everywhere** (better in the wet, never worse in the dry), which breaks the rule that a part is a trade-off. With top speed 3% lower (`GRIP_TOP_SPEED`) it helps a dry-practised car in the wet a little and costs it in the dry.
- **Wet tyres are much faster in the wet** (about 30 s over the eight tracks) and slower in the dry, as intended. They will likely be on most wet-board cars, which is fine because they unlock by racing the wet Grand Prix once.
- **Long-range eyes and the bigger brain showed no gain** in three seeds. They are trade-offs on paper; whether either helps any build needs more seeds or players.
- With no parts every number is unchanged: `scripts/bench.ts` still prints `9dc17bb5c6df`.

## 7 Nov 2026: skill tree, wave 1

`scripts/nodeCheck.ts`. The default build was trained on seeds 1 to 3 with the full budget, once with no nodes and once with each node on its own, then raced on four Grand Prix: the dry and wet ones, and one fixed set of weekly tracks (`weeklyGp(3000, 424242)`) raced at night and with ice patches. The night and ice cars practised in that condition, with and without the node that answers it. Average tracks finished out of 8 (and the dry time where all three seeds finished):

| Build | Dry | Wet | Night | Ice |
|---|---|---|---|---|
| No nodes | 7.7 | 3.0 | 3.0 | 2.0 |
| Ray range 1 | 8.0 (149 s) | 3.0 | 2.3 | 0.0 |
| Focused rays | 7.0 | 5.0 | 3.0 | 0.3 |
| Launch control | 6.0 | 3.0 | 4.0 | 1.3 |
| Quick steering, 1 point, 3% slower | 8.0 (141 s) | 5.0 | 6.0 | 0.7 |
| Downforce wing, 5% slower | 8.0 (144 s) | 3.7 | 5.0 | 1.0 |
| No nodes, wet practice | 8.0 (157 s) | 7.3 | 6.3 | 0.7 |
| Intermediate tyres, wet practice | 4.0 | 3.3 | 4.0 | 1.3 |
| No nodes, night practice | 5.7 | 2.3 | 6.3 | 2.0 |
| Headlights, night practice | 7.7 | 4.3 | 8.0 (149 s, all 3) | 2.3 |
| No nodes, ice practice | 4.0 | 3.0 | 4.7 | 3.7 |
| Ice studs, ice practice | 5.7 | 2.7 | 5.3 | 6.3 (all 8 in 2 of 3) |

- **Quick steering was better almost everywhere** (8 to 10 s faster on the dry Grand Prix in every seed, and better at night and in the wet). It now costs 2 points and 7% grip (`QUICK_GRIP`) as well as 3% top speed.
- **The wing was faster on dry roads in every seed** at 5% top speed; it now costs 7%.
- **Ray range never helped**, like long-range eyes before it. Longer rays were divided by their longer range, so every distance read smaller and the car lost detail near walls. Ray range now keeps the ordinary scale (`rayScale`), so a near wall reads exactly as without it and the extra reach reads above 1. Long-range eyes from before the tree keep the old scale, so old cars race exactly as they did.
- **Intermediate tyres were worse than no tyres** with wet practice, so they were cut rather than shipped as a dead point. Wet tyres unlock by racing the wet Grand Prix once again.
- **Headlights and ice studs work as meant:** with night practice and headlights every seed finished all 8 at night, and studs with ice practice finished all 8 on ice in 2 of 3 seeds. Cars that did not prepare do badly in both conditions, which is the point of announcing a week's conditions in advance.
- Focused rays and launch control are real trade-offs (better on some roads, worse on others).

**Re-test after the changes** (same seeds and Grand Prix):

| Build | Dry | Wet | Night | Ice |
|---|---|---|---|---|
| Quick steering, 2 points, 7% less grip, 3% slower | 7.7 (148, 146 s) | 4.3 | 4.7 | 2.3 |
| Downforce wing, 7% slower | 8.0 (146 s) | 2.7 | 5.0 | 1.0 |
| Ray range +40, ordinary scale | 7.7 | 2.3 | 1.7 | 1.3 |
| Ray range +120, ordinary scale | 8.0 (150 s) | 5.0 | 3.0 | 0.7 |

- Quick steering no longer beats a car without it outright; the wing is faster dry and at night, slower wet and on ice. Both are trade-offs now.
- **One level of ray range (+40) bought nothing** in either round, so levels were a point that buys a worse car. Ray range became one node, Long rays: 2 points, +120 (320, like the old long-range eyes), 3% slower, keeping the ordinary scale. At that length it helped in the wet (5.0 against 3.0) and hurt on ice.

## 8 Nov 2026: chassis (frames)

A frame changes a car's top speed, grip, acceleration, steering and sight by fixed factors (`CHASSIS` in setup.ts), as a
side-grade unlocked with stars. `scripts/chassisCheck.ts` trained the default build in each frame on seeds 1 to 3 and raced
each car on three sets of dry tracks (Grand Prix 1 and two fixed weekly sets), so 9 races a frame. Classic, Sprinter and
Tourer are from the first round; the rest from the second, after a retune. "Clean" means all 8 finished.

| Frame | Factors | Tracks finished (of 8) | Clean races (of 9) | Mean time, clean races | Result |
|---|---|---|---|---|---|
| Classic | none | 7.78 | 7 | 149.6 s | baseline |
| Sprinter | accel 1.35, top 0.93, grip 0.93 | 8.00 | 9 | 157.9 s | shipped: reliable, rarely gold |
| Tourer | grip 1.14, top 0.92, accel 0.95, turn 0.95 | 7.56 | 6 | 148.3 s | shipped: fast, crashes more |
| Drifter | accel 1.2, turn 1.2, grip 0.88 | 7.56 | 6 | 148.1 s | shipped |
| Dancer, first try | turn 1.25, grip 0.92, top 0.98 | 8.00 | 9 | 147.5 s | too strong |
| Dancer | turn 1.15, grip 0.9, top 0.98 | 7.78 | 7 | 153.4 s | shipped, a little weak |
| Scout, first try | sight 1.3, grip 1.04, turn 1.05, top 0.98 | 8.00 | 9 | 145.1 s | too strong |
| Scout | sight 1.2, grip 1.04, turn 1.05, top 0.96 | 7.78 | 7 | 147.8 s | shipped, a little quick |
| Brawler | top 0.88, grip 1.1, accel 1.15 | 8.00 | 9 | 150.9 s | left out: never crashed and only 1 s slower |
| Cruiser | top 1.06, grip 1.06, accel 0.8, turn 0.9 | 7.89 | 8 | 162.0 s | left out: 12 s slower |
| Dragster, first try | top 1.08, accel 0.85, grip 0.97 | 7.78 | 8 | 156.5 s | too weak |
| Dragster | top 1.08, accel 0.92, grip 0.97 | 7.44 | 5 | 159.7 s | left out: worse on both |
| Hawk | sight 1.5, top 0.94, grip 0.97 | 6.22 | 6 | 154.3 s | left out: one training collapsed (2 to 4 of 8), the others slow |

- Noise is large. The Dancer retune moved it from 9 clean races to 7. With 3 trainings a frame, gaps under about one track
  or 5 s may be luck. Only dry roads, the default setup and no skill-tree nodes were tested.
- Extra top speed seems worth little on these tracks: Dragster lost twice. Seeing further helped Scout a little but was not
  worth Hawk's costs.

## 8 Nov 2026: intermediate tyres, second try

Re-added at wet grip ×1.2 and dry top speed ×0.97, then tested with `scripts/nodeCheck.ts` (wet practice, seeds 1 to 3):

| Build | Dry | Wet | Night | Ice |
|---|---|---|---|---|
| No nodes, wet practice | 8.0 (157 s) | 7.3 | 6.3 | 0.7 |
| Intermediate tyres, wet practice | 4.0 | 3.3 | 4.3 | 1.3 |

Almost the same as on 7 Nov: seed 1 was level, seeds 2 and 3 collapsed everywhere (1 or 2 of 8). They are no longer offered in the
skill tree; `inters` stays a valid node so cars that fitted it still load and race.

## 8 Nov 2026: combinations, Rally tyres and Bumper

`scripts/nodeCheck.ts`, seeds 1 to 3, each car raced on the dry, wet, night and ice Grand Prix (tracks finished of 8,
then the number of clean races and their mean time). All cars practised on dry roads except "wet-rally".

| Build | Dry | Wet | Night | Ice |
|---|---|---|---|---|
| No nodes | 7.7 (2 clean, 149 s) | 3.0 | 3.0 | 2.0 |
| Grip stack: Tourer, wing, steady | 6.7 (1 clean, 149 s) | 0.3 | 5.0 | 0.0 |
| Steering stack: Drifter, quick, featherweight | 8.0 (3 clean, 144 s) | 4.3 | 5.3 | 2.0 |
| Carbon brakes | 6.0 (2 clean, 149 s) | 2.7 | 3.3 | 0.7 |
| Steady steering | 7.0 (2 clean, 147 s) | 2.0 | 4.0 | 1.7 |
| Rally tyres | 7.3 (2 clean, 138 s) | 4.3 | 5.7 | 3.7 |
| Bumper | 8.0 (3 clean, 151 s) | 3.3 | 5.0 | 0.7 |
| Rally tyres, wet practice | 8.0 (3 clean, 142 s) | 6.3 | 6.0 | 7.3 (2 clean) |
| No nodes, wet practice (tyre test above) | 8.0 (157 s) | 7.3 | 6.3 | 0.7 |

- **The steering stack beat no nodes on every road** (or tied on ice): stacking Quick steering and the Featherweight
  chassis on the Drifter frame is too strong. The grip stack is not; it lost on dry, wet and ice.
- **Rally tyres are too strong:** 11 s faster on dry clean races and better wet, at night and on ice. With wet practice they
  finished 7.3 of 8 on ice, more than Ice studs ever did, so they also take over the studs' job.
- **Bumper does what it says:** every dry race clean, 2 s slower than no nodes. On the board, finishing counts first, so it
  is a little strong on dry roads; it gave no help on ice.
- Carbon brakes looked weak (one seed collapsed) and Steady steering a fair trade.

## 8 Nov 2026: retest after the fixes, and four new nodes

Same method (`scripts/nodeCheck.ts`, seeds 1 to 3). Fixes: Quick steering and the Featherweight chassis made exclusive; Rally
tyres 2 points, grip ×0.85, fade power 1.5; Bumper top speed ×0.92. Ice practice baselines are the 7 Nov rows above.

| Build | Dry | Wet | Night | Ice | Result |
|---|---|---|---|---|---|
| No nodes (dry practice, from the combinations test) | 7.7 (2 clean, 149 s) | 3.0 | 3.0 | 2.0 | baseline |
| Drifter + Quick steering (the stack as it can be built now) | 6.0 (2 clean, 146 s) | 2.3 | 4.7 | 1.3 | no longer dominant |
| Rally tyres, retuned | 6.0 (2 clean, 154 s) | 2.7 | 2.7 | 2.7 | now a little weak |
| Rally tyres, retuned, wet practice | 6.7 (1 clean, 160 s) | 4.3 | 4.0 | 4.0 | an ice option; worse elsewhere than wet practice alone |
| Bumper, 8% slower | 8.0 (3 clean, 155 s) | 3.3 | 6.3 | 0.3 | fair: always finishes dry, too slow for gold |
| Swivel eyes | 1.7 | 0.3 | 1.3 | 0.0 | broke training in all 3 seeds: removed |
| Driver aids, 1 point | 8.0 (3 clean, 150 s) | 4.3 | 4.0 | 1.3 | a little strong: now 2 points |
| Traction control, 1 point | 7.3 (1 clean, 166 s) | 5.0 | 8.0 (3 clean) | 5.0 | strong off dry roads, 17 s slower on them: now 2 points |
| Ice spotter, ice practice | 4.0 | 2.0 | 5.3 | 5.3 | between no node (3.7 on ice) and Ice studs (6.3), with no speed cost: kept |

- Traction control finished all 8 at night in every seed without night practice, as headlights with night practice did.
  It is the clearest "conditions specialist" so far; its dry-road time is its cost.
- Driver aids and Traction control at 2 points, and Rally tyres between the two tunings, are untested.

## 8 Nov 2026: Rally tyres, middle setting

Grip ×0.875 and fade power 1.25 (between the too-strong 0.9 / 1 and the slightly weak 0.85 / 1.5), 2 points. Seeds 1 to 3.

| Build | Dry | Wet | Night | Ice |
|---|---|---|---|---|
| No nodes (from the combinations test) | 7.7 (2 clean, 149 s) | 3.0 | 3.0 | 2.0 |
| Rally tyres, middle | 7.7 (2 clean, 143 s) | 4.0 | 4.0 | 0.7 |
| Rally tyres, middle, wet practice | 6.7 (2 clean, 151 s) | 5.0 | 5.0 | 3.0 |
| No nodes, wet practice (tyre test) | 8.0 (157 s) | 7.3 | 6.3 | 0.7 |

A mild edge on dry roads (6 s quicker, as reliable) and a little better wet and at night, weaker on ice, for 2 points. Kept.
With wet practice it is worse than wet practice alone everywhere but ice.

## 16 Nov 2026: can the reward sliders be made to matter?

`scripts/rewardCheck.ts`. The app's exact training flow with one slider at full, then the car drives 40 dry tracks it has
never seen (Grand Prix 1 and 32 more). Strength multiplies the slider's weight in `sim.ts`. One car per row, seed 1, so
this shows direction only. Lap time is the mean over the 5 tracks all ten cars finished.

| Car, sliders | Finished of 40 | Crashed | Avg speed, % of top | Steering change per step | Lap s |
|---|---|---|---|---|---|
| Default car, all zero | 37 | 0 | 80 | 0.038 | 15.5 |
| Speed ×3 | 40 | 0 | 82 | 0.037 | 15.5 |
| Speed ×6 | 10 | 29 | 85 | 0.039 | 15.4 |
| Crashes ×5 | 35 | 0 | 78 | 0.037 | 15.5 |
| Jerky steering ×10 | 38 | 2 | 83 | 0.038 | 15.5 |
| Jerky steering ×30 | 8 | 29 | 79 | 0.024 | 15.8 |
| Speed ×6 with crashes ×5 | 35 | 0 | 73 | 0.033 | 17.0 |
| Fast car (top-speed setup), all zero | 37 | 0 | 59 | 0.034 | 17.5 |
| Fast car, crashes ×5 | 29 | 1 | 58 | 0.027 | 16.2 |
| Fast car, speed ×3 | 5 | 22 | 54 | 0.028 | 15.1 |

- **As shipped the sliders are too small to act.** An attempt is worth about 130 checkpoints of progress. At full, speed
  adds about 8, a crash costs 15, and jerky steering costs under 1.
- **Stronger weights go from no effect to a wrecked car, with no useful middle found.** Speed ×3 did nothing on the
  default car and ruined the fast car; ×6 ruined the default car. Jerky steering did nothing at ×10 and at ×30 the car
  stopped turning enough.
- **Lap time on finished laps did not improve at any weight.** Progress already rewards speed, so the bonus buys crashes.
- **The crash slider has nothing to fix.** Cars trained with no extras did not crash on unseen tracks, on either setup.
  Their failures are getting stuck or running out of time.
- Not done: more than one seed per row. The weights in `sim.ts` are unchanged.
- **Verdict: the What to reward panel was removed from the Garage.** New cars train with no extras. Saved cars keep the
  weights they were built with, at the shipped strength.

## 16 Nov 2026: cars for the rival ladder

`scripts/rivalCars.ts`. 21 cars, each raced on Grand Prix 1; candidates are kept in `scripts/rival-candidates.json`. The
default build was trained with 2% to 100% of the budget (seeds 1 and 2), and the full budget on rally tyres (seeds 1 to
4) and on the Drifter with quick steering (seeds 1 and 2).

- Budget against result is not smooth: 7% (seed 1) finished all 8 in 196.8 s, while 60% finished 7 of 8 on both seeds.
- The default build at full budget finished all 8 in 150.4 s, just outside gold (149 s). A typical player's first car
  lands at 143 to 156 s, so a ladder of default cars alone would be cleared in one or two races.
- Rally tyres gave 8/8 in 142.9 s and 143.5 s, and 7/8 twice. The Drifter gave 8/8 in 146.3 s and 2/8.
- The ladder (`src/rivalCars.ts`, written by the script): 0/8, 3/8, 5/8, 6/8, 7/8, then 196.8, 175.0, 150.4, 146.3 and
  142.9 s. `npx tsx scripts/rivalCars.ts check` confirms each stored result; run it after any sim or track change.

## 16 Nov 2026: three new nodes (Pace notes, Narrow body, Test day)

`scripts/nodeCheck.ts`, variants `notes`, `narrow`, `testday`, seeds 1 to 3, each on the default build with dry practice.
Tracks finished of 8 per seed, then the mean; dry also shows clean runs and their mean time.

| Build | Dry | Wet | Night | Ice |
|---|---|---|---|---|
| No nodes (from the combinations test) | 7.7 (2 clean, 149 s) | 3.0 | 3.0 | 2.0 |
| Pace notes | 3, 8, 8 = 6.3 (2 clean, 148 s) | 2.3 | 4.0 | 2.0 |
| Narrow body | 7, 8, 8 = 7.7 (2 clean, 153 s) | 4.3 | 2.7 | 4.0 |
| Test day | 2, 8, 8 = 6.0 (2 clean, 153 s) | 2.7 | 6.0 | 2.0 |

- **Narrow body: kept, 2 points.** As reliable as no nodes on a dry road and 4 s slower over a clean run, and it
  finished more tracks in the wet and on ice, where a sliding car needs the room.
- **Test day: kept, 2 points.** Twice as many night tracks finished (4, 7, 7), with no night practice. On a dry road
  it was slower and had one bad seed, so it is a trade and not an upgrade. Why it helps at night is not known.
- **Pace notes: not offered.** No quicker and no more reliable than no nodes on any road; like nitro, the brain does
  not learn to use the input in the budget. The engine still accepts it (`notes`), as with intermediate tyres. Things
  to try if revisited: a nearer window than 2 to 5 checkpoints ahead, or two inputs (near and far).
- Three seeds each, so the means are rough: the spread between seeds is as large as the differences.

## 24 Nov 2026: Grand Prix 3 (mixed roads), does the build decide the result?

`scripts/mixedCheck.ts`. A first-time walkthrough found that an untouched default car won gold in Grand Prix 1 on its first race (148.6 s, and 149.3 s on a second run). Default cars finish Grand Prix 1 in 147 to 151 s and the best tuned car in about 143 s, so no gold line separates them. Grand Prix 3 uses the same eight tracks on other roads. The first mix (two tracks each of dry, wet, night and ice) was too easy: the fully trained default ladder car finished 5 of 8. Each ladder car was then raced on every track under every road, and the mix was set to wet, ice, ice, dry, night, ice, wet, night, each track on a road the dry-road cars mostly failed it on.

| Car | Grand Prix 1 | Grand Prix 3 | Dry (1) | Wet (2) | Night (2) | Ice (3) |
|---|---|---|---|---|---|---|
| Ladder cars built for dry roads (9 of 10) | 0/8 to 8/8 | 0 to 2 of 8 | 0 to 1 | 0 | 0 to 1 | 0 |
| Clean Lap (default, 35% of the budget, slow) | 8/8, 175 s | 6 of 8 | 1 | 2 | 2 | 1 |
| Default, wet practice, seed 1 | 8/8, 159 s | 4 of 8 | 1 | 2 | 1 | 0 |
| Default, wet + night + ice practice, no parts, seed 1 | 4/8 | 2 of 8 | 1 | 0 | 0 | 1 |
| Wet + night + ice practice, Headlights and Ice studs, seed 1 | 8/8, 157 s | 8 of 8 | 1 | 2 | 2 | 3 |
| Wet + ice practice, Traction control and Ice studs, seed 1 | 8/8, 167 s | 8 of 8 | 1 | 2 | 2 | 3 |

- **The build decides it by whole tracks:** 1 of 8 for a default car, 4 with wet practice, 8 with the right practice and parts. That is the spread Grand Prix 1 does not have.
- **There is a cost:** both cars that finished all 8 were 8 and 18 s off the dry gold time in Grand Prix 1, so one car does not win gold in both.
- **Practising on every road without the parts made the car worse** (2 of 8, and only 4 of 8 on dry roads).
- **Limits:** one training per build, so luck is not measured. Two different builds won gold at the first try, so gold may be too easy once the answer is known; their Grand Prix 3 times were not recorded. A slow, under-trained car finishing 6 of 8 suggests slowness alone goes a long way. The mix was chosen against five cars and may flatter them.
- **Decision:** ship it with medals by tracks finished (gold 8, silver 7, bronze 5), shown once Grand Prix 1 has been finished. Revisit gold once more seeds and real players have raced it.
