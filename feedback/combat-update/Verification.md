# First campaign · Historical combat verification

These counts, screenshots and JSON results describe the original region before the Kanto remake. For the current game, see the [Kanto playtest report](../../REVIEW.md) and [battle guide](Battle-guide.html).

[What changed](../../COMBAT.md) · [Play locally](../../index.html) · [Battle guide](Battle-guide.html) · [Build an offline copy](../../README.md#development)

**All 449,280 skirmish setup combinations reached a result with zero stalls or test failures.** All 180 campaign paths reached their endings. The game also passed 365 unit tests, 36 deliberate fault checks and 83 browser checks. These results are for the local build. The full verification suites were run in separate jobs.

[Skirmishes](#skirmishes) · [Move pairs](#move-combinations) · [Campaigns](#campaigns) · [Catching](#capture-and-the-pokédex) · [Test limits](#limits)

## What to try in a playtest

**Chapter 28, The feather court**, required a retry on 83 of 180 automated paths. Chapters 20 and 32 each took as many as nine retries on a single path. **Chapter 3, The sluice key**, is the first place to watch a new player. It required a retry on 51 paths. Watch whether players check the objective, turn order and move types before choosing an attack. At the next Gym, check whether they can find the Move Reminder without being told where it is.

These results come from the game's Auto player with a fixed starting seed. Human decisions, new seeds and party choices can change the outcome. The simulations allow losses and paid recovery with earned funds. A route only passes if it reaches its ending.

## Campaigns

All 180 paths reached the end of Chapter 32. Each of the four starters played every route on every difficulty with five approaches to training and items. The tests used seed 483 for each campaign and checked that saved battles could be restored. The 7,590 battles included 6,960 story attempts, 594 expeditions and 36 optional requests. The game completed 205,402 turns. The longest battle reached round 40.

| Difficulty | Paths finished | Chapters cleared on first attempt | Story losses | Training battles |
| --- | ---: | ---: | ---: | ---: |
| Relaxed | 60 / 60 | 1,823 / 1,920 | 127 | 61 |
| Standard | 60 / 60 | 1,651 / 1,920 | 509 | 263 |
| Expert | 60 / 60 | 1,627 / 1,920 | 564 | 306 |

The five approaches each include 36 paths and 1,152 first attempts. They change several choices together. The results cannot isolate the effect of one item or one move.

| Choices | First attempts won | Story losses |
| --- | ---: | ---: |
| Keep starting forms and moves, adjust after losses | 891 | 554 |
| Evolve using journey rewards and check Gym matchups | 991 | 317 |
| Also accept the Move Reminder's Gym suggestions | 1,057 | 140 |
| Use Gym suggestions and purchase Berries | 1,073 | 95 |
| Buy stones, use equipment and choose moves | 1,089 | 94 |

On the player's side, Auto used one of the 48 new moves 8,222 times in 91,932 move selections. It chose a move with a stat effect 10,352 times. Of these, 231 were pure setup moves. Opponents chose a stat effect on 12,470 of their 75,788 move selections, including 1,937 pure setup moves. That distinction matters when playtesting. Look for whether players notice they can lower Attack with Chilling Water while dealing damage, then compare that with spending a whole turn on Growl.

[Chapter and campaign totals](Campaign-results.json) · [Simulation rules](../../tests/campaign-matrix.mjs) · [All 180 paths](../../tests/battle-campaigns.mjs)

## Skirmishes

The [setup test](../../tests/battle-settings.mjs) covered the seven selectors on the skirmish screen. It checked every combination of **40 maps × 13 objectives × 6 weather conditions × 3 difficulties × 12 levels × 2 lighting choices × 2 opponent choices**. The two opponent selections both give wild opponents for Capture, so 449,280 selections represent 432,000 distinct configurations. Both inputs were tested. Each selection gets one seeded matchup. Both teams used all 151 species across the run.

| Metric | Result |
| --- | ---: |
| Battles completed | 449,280 / 449,280 |
| Recorded wins and losses | 278,569 wins · 170,711 losses |
| Turns | 8,990,264 |
| Restored checkpoints | 927,642 |
| Moves equipped and used | 253 equipped · 253 used |
| Charged moves | 627,038 |
| Voluntary switches | 172,065 |
| Replacement prompts | 213,406 |
| Ball throws | 88,238 |
| Longest battle | 44 rounds |
| Timeouts or failed checks | 0 |

[Results by objective](Skirmish-results.json) · [Setup enumeration](../../tests/skirmish-options.mjs) · [Replay instructions](../../COMBAT.md#replaying-a-case)

**Guardian skirmishes deserve a closer look.** Auto won 5,727 of 34,560 boss setups (16.6%). The simulator assigns a guardian to the opposing side and uses randomized teams. These figures describe those matchups. They cannot predict how a player with a prepared party will fare in the story.

One earlier failure on Pearl Fleet involved a lone defender repeatedly curing poison. The new trainer behavior can favor an attack in long fights. The same battle now ends in round 15. Replay it with `node tests/battle-stress.mjs --settings --case=111243 --trace`.

Two independent sweeps varied roster length and the number of active partners. Each finished before round 48.

| [Simulation](../../tests/battle-runner.mjs) | Battles | Turns | Wins | Losses | Restored checkpoints |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Party sizes](../../tests/battle-lineups.mjs) · all 36 combinations on 40 maps and 13 objectives | 18,720 | 285,169 | 10,352 | 8,368 | 33,536 |
| [Field conditions](../../tests/battle-stress.mjs) · all maps, objectives, skies, difficulties and both deployment sizes, plus two banner replays | 18,722 | 357,791 | 12,545 | 6,177 | 37,729 |

The tests check the command chosen by the trainer before the game can substitute a fallback move. An illegal order, an overlap, invalid energy, a change in the restored decision or reaching the round limit fails the test. A legal loss counts as a completed battle.

## Player choices

The [decision tests](../../tests/player-decisions.mjs) branched from 1,972 playable turns in 522 battles. They tried 14,553 walks. On 14,536 of those walks the same Pokémon could still act and undo its move. The tests checked Undo every time, including 1,964 after a reload. They also checked 3,626 legal switches, 12,482 blocked switches after moving, 606 replacement choices, 3,564 uses of medicine, 215 throws and 9,325 moves across all four slots.

The [learnset test](../../tests/battle-unlocks.mjs) committed all 3,534 native choices and 155 inherited choices in each of four slots, for 14,756 actions. Of those, 1,650 charged and 13,106 resolved immediately. The separate [four-slot test](../../tests/battle-catalogue.mjs) checked 63,514,296 slot arrangements for availability and order.

The [stat tests](../../tests/battle-catalogue.mjs) checked all 59,049 combinations of raised, unchanged or lowered Attack, Defense, Sp. Atk, Sp. Def and Speed on both sides. They compared 1,889,568 damage results covering physical and special attacks. The species, move, opponent and weather sweep compared another 6,544,038 forecasts.

## Move combinations

The [move-pair simulation](../../tests/battle-sequences.mjs) played every ordered pair of 253 moves, including repeats, under Clear, Rain, Sun, Snow, Sandstorm and Thunder. The first move could change the weather, create a barrier, alter a stat or displace the second Pokémon. The responder used the changed battlefield on its own turn.

| Who used the second move? | Completed | Charged actions | Unresolved pairs |
| --- | ---: | ---: | ---: |
| Opponent | 384,054 | 87,537 | 0 |
| Partner | 384,054 | 87,537 | 0 |

All 768,108 pairs finished. In six Snow cases, an obstacle or summon left no space for Air lift. The tests checked that the attempt failed without changing the battle. The responder could use the move when space opened. Try `node tests/battle-sequences.mjs --partners --weather=all --case=4481` for Sunny Day and Solar Beam. The game offers the shorter charge under the other five skies. With Sun already active the charge is already zero.

## Duels, missions and quests

| Check | Cases | Result |
| --- | ---: | --- |
| [Starting moves](../../tests/battle-matchups.mjs) | 22,801 | All 151 × 151 duels ended, including the 151 mirrors. In 88 matchups one side could deal no direct damage. There were no pairs with both sides immune. |
| [Charge replies](../../tests/charge-replay.mjs) | 906 | 766 suggestions, including 456 that needed a change of position |
| [Sieges](../../tests/strongholds.mjs) | 360 | 350 wins, 10 losses and 360 save checks |
| [Rescues and escorts](../../tests/safe-return.mjs) | 864 | 801 wins, 63 losses and zero stalls |
| [Partner moves](../../tests/partner-series.mjs) | 1,320 | 1,134 wins and 186 losses. Across both sides, 729 turns had a partner suggestion. On 627 the trainer picked a compatible move. On 283 it picked the exact move and aim from that position. |

In a [separate run with optional quests](../../tests/campaign.mjs), **each of the three routes cleared all 32 chapters, 56 requests and ten guardian encounters**, earning all eight badges on one save per route. Crown took seven defeats, Commons ten and Keepers five.

## Tower and tournament rentals

All [26,352 rental openings](../../tests/battle-rentals.mjs) finished before the time limit. The 23,472 Tower cases include every ordered selection of one to six survivors at each of 12 floors. The 2,880 tournament cases include all full-party orders at each of four rounds. The simulation recorded 21,661 wins and 4,691 losses over 670,310 turns. It checked camp recovery, 111,264 healing choices, 325,608 rejected item choices and whether reloading could duplicate a prize.

The earlier Gengar rental left some Tower parties unable to finish against Normal opponents. All 62 previously stalled openings on floor 11 now finish, with 51 wins and 11 losses. The routine suite replays those cases. Try `node tests/battle-rentals.mjs --play --case=19594 --trace`.

## Capture and the Pokédex

Five [capture strategies](../../tests/battle-collection.mjs) started from the same champion save with 18 species registered. All reached 151 using earned funds. The strategies covered 596 battles, 6,195 turns, 1,346 throws and 646 successful captures across all eight ball types. The tests compared each arrival with its original four moves, ball, level, individual stats, nature and Shiny status. The False Swipe strategy used the move 123 times.

| Strategy | Wins | Losses | Last catch |
| --- | ---: | ---: | --- |
| Weigh price and chance | 119 | 0 | Porygon · Quick Ball |
| Prefer the highest chance | 119 | 0 | Porygon · Quick Ball |
| Buy in bulk | 119 | 0 | Porygon · Quick Ball |
| Use False Swipe and buy in bulk | 115 | 1 | Porygon · Dusk Ball |
| Visit regions in reverse order | 121 | 2 | Tangela · Dusk Ball |

Chrome [replayed each final throw](../../tests/finish-dex.cjs) and verified the victory, a single payout across reloads, Run after capturing the last species, the diploma and the Shiny Charm on the next expedition. [Collection totals](Collection-results.json)

A separate [odds check](../../tests/odds.mjs) compared 100,000 throws with their forecasts. Predicted success averaged 62.383% and 62.377% succeeded. This is a check of the generated sample. Each target’s chance still depends on its species, HP, conditions and ball.

## Controls and saves

All 83 checks in the [browser suite](../../tests/browser-suite.mjs) passed. The skill check rendered all 253 moves across 34 motion families. A [six-Pokémon field check](../../tests/skill-staging.cjs) kept labels, grid and positions intact across Thunderbolt, Flamethrower, Hydro Pump, Hyper Beam, Shadow Ball, Rock Slide and Surf. Separate [forecast checks](../../tests/forecast.mjs) compared 4,770 previews across 265 commands and six weather conditions, with no held Berry, a Sitrus Berry or a Lum Berry.

Four browser journeys used the player controls, the in-game Auto switch and earned resources. All four reached the ending and earned all eight badges. These were separate playthroughs during development. The phone sizes use Chrome touch emulation. They cover layout and interaction, without measuring actual phone hardware.

| Lead | Route | Browser size | Story wins | Defeats |
| --- | --- | --- | ---: | ---: |
| Bulbasaur | Crown | 412 × 892 portrait | 32 | 18 |
| Squirtle | Keepers | 844 × 390 landscape | 32 | 1 |
| Charmander | Commons | 1366 × 768 desktop | 32 | 19 |
| Pikachu | Commons | 1366 × 768 desktop | 32 | 4 |

The Charmander run hit the browser script’s retry limit at the last Gym. The run resumed from the same checkpoint, bought Sitrus Berries with earned money and finished. The differing routes, seeds and party decisions limit what the runs can tell us about starter balance.

- **Save migration.** Chrome resumed synthetic battles from 24 earlier releases, versions 4, 5 and 7 through 28. The checks cover the roster, equipped moves, current HP, battle log, Undo, key bindings, comparison and reload. They use local copies from Site history.
- **Offline.** The [package check](../../tools/package.mjs) compared 214 extracted files byte for byte, including all 151 models. Chrome ran the extracted game offline with no test hook, completed the River lesson and continued from the autosave. A SHA-256 file identifies the local archive.
- **Touch.** The phone suite passed 2,000 camera checks across 40 maps in portrait and landscape. It also checked smaller and larger layouts, move selection, targeting, cancellation, touch explanations and overlapping units.

## How much the tests exercise

All 365 unit tests passed with no skips. Node 24 reported **100% line coverage, 96.03% branch coverage and 97.54% function coverage** across the 13 selected combat modules. `npm run test:combat` includes this check. A drop below 100% for lines or 95% for branches or functions fails the run.

The [fault checks](../../tests/battle-faults.mjs) ran ten test files against the original code and then introduced 36 isolated mistakes in memory. **The tests caught all 36 with failed assertions.** Examples include a Speed boost adding steps, expired boosts affecting a charged hit, a forecast missing a Berry heal, a move rename changing a held item and a Tower rental losing its last way to hit a Normal opponent. [Faults and the tests that caught them](Fault-results.json) · [Damage tests](../../tests/combat-stats.test.js) · [Charge tests](../../tests/charged-stats.test.js)

The tests check both sides of a decision. They confirm a legal choice and try illegal ones, compare predictions with resolved impacts, and replay decisions after restoring a save. A failure prints a case number in the larger suites. [Coverage details and replay commands](../../COMBAT.md#how-the-tests-work)

## Limits

Grouped counts describe different tests and can overlap. A four-move slot permutation checks selection and ordering. A full battle checks the resulting sequence of turns and the win or loss condition. The setup sweep uses one deterministic team assignment and seed per selection. There are many more possible teams, item histories, player decisions, random seeds and custom maps than any finite run can cover.
