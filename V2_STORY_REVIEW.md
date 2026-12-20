# Kanto story and combat recheck

[Open the local game](index.html) · [Play the live game](https://ptac.rgbknights.com/) · [Update 43 patch notes](release/Pokemon-Tactics-Update-43.html) · [Game design](GAME_DESIGN.md)

**20 December 2026.** Sites build 45 is live at [ptac.rgbknights.com](https://ptac.rgbknights.com/). It follows Update 43 and the mid-battle dialogue correction in build 44. I held back Update 42 after a 320 × 568 phone check caught overlapping map controls. Update 41 saves, including paused battles, carry forward. The earlier reset still applies to saves from before Update 41. Old save slots are left intact. Update 41 Challenge Cards keep their move and item numbers.

## Sites build 45

Clicking or tapping the shaded area around a dialog leaves it open. A drag that starts in a name or dialogue field can now end outside without losing the selection. Back, Cancel, Close and Escape still work where the game allows them. The [editing checks](tests/dialog-input.cjs) cover the six Challenge fields, reloading a draft and saving or cancelling a trainer name. [Keyboard checks](tests/dialog-focus.cjs) cover a board gesture interrupted by the menu. [The native graphics prompt](tests/graphics-recovery.cjs) stays open while the game recovers.

Oak follows the actual tracked Pokémon, checks for a safe throw and explains when the Move Reminder is available. Joy uses the current team, conditions, Bag and switching options. The rival remembers whether the lab duel happened. The Dojo and fossil lab tell the player exactly what remains before recruiting the other Pokémon. The [Chrome checks](tests/kanto-reply-ui.cjs) use suspended hunts and pending rewards and include desktop, narrow portrait and landscape layouts.

The local `npm run test:kanto:dialogue` command uses one Node process because merging separate coverage reports hid untested replies. All 182 tests passed, including 41 added in this pass. The 16 measured files covered 2,110 of 2,110 branches, 2,229 of 2,229 lines and 238 of 238 functions. The [tracking](tests/kanto-tracking-replies.test.js), [contacts](tests/pokegear-branches.test.js) and [quest guidance](tests/kanto-branch-guidance.test.js) tests assert what players should read at each step. The separate text check used 1,448 story states, 14 contacts, 91 letters and 6,088 calls across 488 quest setups. It generated 1,158 distinct question and answer pairs. Those are sampled state combinations. Full branch coverage does not guarantee every possible combination of saves, teams and quest orders was read.

All four local `npm run test:dialogs` checks passed in Google Chrome. The phone layouts used desktop Chrome with touch enabled. The public site now serves the verified script `b932a36b1c5831a3`. The archived Update 43 download still contains the earlier behavior.

## The earlier dialogue correction in build 44

Compare [the old call](preview/kanto/continuity/rival-update-43.png) with [the same call during the live duel](preview/kanto/continuity/rival-live.png). The rival names Pikachu’s Iron Tail and Eevee’s Tackle based on their actual moves. Once Clefairy is free, [Jenny](preview/kanto/continuity/jenny-live.png) and the [Journal](preview/kanto/continuity/escort-live.png) show its HP and explain how to protect it on the way to the blue flag. An older invitation keeps the original words and shows the current task separately.

At the time of Update 43, all 141 tests in `npm run test:kanto:dialogue` passed. The suite executed every line and 97.40% of the code branches in the 16 dialogue and guidance files measured. That figure measures code paths. The counts of actual replies and the limits of the review are [below](#dialogue-quests-and-the-battle-guide).

The [targeted live check](tests/kanto-moment.cjs) used Google Chrome 159 on [ptac.rgbknights.com](https://ptac.rgbknights.com/). It checked the rival and Blaine during battle, both stages of Clefairy’s rescue, the saved invitation, the Journal and Oak. Chrome loaded the packaged game script `707192e0d0852a41`. Across 376 web files, only the script and its link in the home page changed from the first Update 43 build. Only the script changed among the 373 [offline files](release/Pokemon-Tactics-Combat-Update.zip). The [ZIP checksum](release/Pokemon-Tactics-Combat-Update.zip.sha256) begins with `840582a07aed3879`. The campaign simulation inputs still match `bb82acf3ac7d58e8`. The full campaign results below are from the earlier run.

## What players will notice

- **Oak and the rival remember what happened.** Oak teaches [Pikachu’s actual Iron Tail matchup](preview/kanto/continuity/oak.png). The rival only recalls a duel the player actually fought. Mom uses Badge order, including when the first visit home comes late. The Journal keeps Jenny’s reports and [Bill’s Master Ball handoff](preview/kanto/continuity/silph.png) with the right speaker. Choices and rewards survive a reload without repeating.
- **A tracked goal gives a playable next step.** Following an inaccessible mission can send you to [an outstanding Rocket lead](preview/kanto/continuity/travel.png), a teacher or a compatible field helper. You keep the original pin. The route to Indigo checks Badges, Strength, Route 23 and Victory Road in sequence. [Silph callbacks](preview/kanto/continuity/callback.png) follow your chosen organization. A preview or a phone call never accepts work for you.
- **The story follows the field.** Vermilion’s [early mission](preview/kanto/continuity/gate-early.png) teaches defense. [Raticate’s warning](preview/kanto/continuity/gate-leap.png) appears when its team actually has Quick Attack. [Erika](preview/kanto/continuity/erika.png) gives the real chance of an Energy Ball drop. Other Leaders base their advice on the available moves and conditions.
- **A rematch can point to a different plan.** One six-Badge team lost 12 times against Lt. Surge despite already having Bulldoze. With no Ground type and several partners vulnerable to Electric attacks, the team needed another option. The revised [loss screen](preview/kanto/continuity/surge-stone.png) offered an affordable Moon Stone. The test bought it for 88 ₽, evolved Nidorina, taught Nidoqueen Earthquake, reloaded and [earned the Thunder Badge](preview/kanto/continuity/surge-badge.png) on the next attempt. The [same save](tests/vermilion-retry.test.js) checks that the offer respects the actual party, inventory and price. The player can decline it.
- **A young Psyduck can help in Cinnabar.** The [briefing](preview/kanto/continuity/rain-training.png) and [rematch screen](preview/kanto/continuity/rain-practice.png) tell you about Rain Dance at Lv. 5. Train an underlevelled partner in reserve during wild wins. [If Vulpix knows Sunny Day](preview/kanto/continuity/rain-sun.png), a strong attack may be worth more at low HP than another turn spent on weather. Of [256 Standard starts](tests/kanto-cinnabar.mjs), 177 earned the Badge in two attempts or fewer. Two of the remaining 79 teams previously lost eight more times. With the new advice all 79 recovered within five outings. The level, weather and loss checks use [two actual saves](tests/kanto-coaching.test.js).
- **Places change when you return.** The two Snorlax shortcuts stay open, the transmitter recording requires its case, and [Indigo Plateau offers title defenses](preview/kanto/continuity/return.png). Hidden encounters stay out of early mission descriptions. The [Route 11 ambush](preview/kanto/continuity/ambush.png) shows both trucks. The Celadon objective is [the bridge flag](preview/kanto/continuity/bridge.png), and the Power Plant asks you to [protect the beacon](preview/kanto/continuity/power.png).
- **Legendary attacks match the preview.** Compare [the old ice guard warning](preview/kanto/continuity/articuno-update-41.png) with [the new phase instructions](preview/kanto/continuity/articuno.png). [Articuno’s ice](preview/kanto/continuity/ice.png) can spread after Whiteout. [Zapdos’s first wave](preview/kanto/continuity/lightning.png) reaches dry ground. [Mew’s vines](preview/kanto/continuity/growth.png) can appear before Mew moves. The game checks actual tiles, occupied spaces, prior effects and weather. An arena with no eligible tiles says so.

## Dialogue, quests and the battle guide

The [dialogue check](tests/kanto-copy.mjs) reads the game’s own scripts, choices and conditions. Four sample journeys covered all four starters, three Silph commitments, both Route 1 choices and different Gym orders. Across 1,448 points before travel, on arrival and after a win, 14 Pokégear contacts produced 356 different question-and-answer combinations. During 488 active fields, 6,088 calls produced 811 combinations. Nine appeared in both sets, giving **1,158 distinct combinations**. The review counted 3,849 different lines and labels in 308,197 observations. Most observations are repeats.

I checked the [quest transitions](tests/kanto-moment.test.js) against the actual field and party. This included 122 briefings, 118 non-intro defeats, four pending choices, 10 rescues before and after the Poké Ball opened, all 11 flag challenges, every League opponent and title defense. The test scripts outcomes to isolate the words. A separate check uses a real end-turn command to free the trapped partner and reloads the resulting save. The [invitation checks](tests/kanto-conversation-options.mjs) cover 92 sender variants across 91 jobs and 15 referrals, covering 105 different jobs in all. They distinguish acknowledging a letter from tracking a quest. The [party and advice checks](tests/kanto-editorial.test.js) include all 151 species, injured teams and the League’s separate supplies.

**Where the check stops.** These are the choices the sample journeys and focused fixtures exposed. Other combinations of nicknames, move sets, prior losses, optional quest order and battle positions can change a line. The Chrome checks confirm controls and selected transitions. They don’t establish that every generated sentence reads well for every player. No children or physical phones took part in this review.

I reviewed the longer sentences individually. A simple count split the sample into 11,179 sentences and short labels, keeping abbreviations like “Mt. Moon” together. The median was seven words. Of the 59 entries over 15 words, 34 were distinct. The longest was Oak’s 22-word warning that Articuno can freeze dry ground two to three tiles away even when all the water is already ice. The [copy check](tests/kanto-copy.mjs) prints the longest line and flags repeated words, missing names, broken punctuation and old place names. I also checked the spelling warnings against the character, item and Pokémon names.

The [dialogue layout test](tests/field-lines.cjs) checked 2,484 pages for square portraits, readable lines and reachable buttons. The [portrait checks](tests/portrait-scale.cjs) include each character’s longest lines and the small field hints.

| What a player might ask | What the game now checks |
|---|---|
| Can I use False Swipe? | [Oak’s Gastly tip](preview/kanto/continuity/words-ghost.png) explains why it misses. He checks the target's type and ability, the actual equipped moves, legal targets and the difference between a move you can use now and one you could relearn. [Smack Down](preview/kanto/continuity/words-grounded.png) can change the answer. |
| Why does my rival keep telling me to catch a reserve? | After starter selection [the rival knows both partners](preview/kanto/continuity/words-rival.png). With five teammates fainted, the [call](preview/kanto/continuity/words-last.png) points toward recovery. It checks who can battle, including PC and reserve options. |
| Does Nurse Joy see my League team? | In this [League call](preview/kanto/continuity/words-kit.png) Sparky has 34 of 224 HP. The League Bag has two Full Restores. Joy checks the actual condition, the cost, available supplies and whether a [Rescue call](preview/kanto/continuity/words-field-care.png) can help. A Potion can heal a sleeping Pokémon. A fainted Pokémon needs a different remedy. |
| Will Speed help me cross the map? | [Lt. Surge](preview/kanto/continuity/words-speed.png) explains that Speed can bring a turn forward. Movement distance stays the same. The invitation separately shows how to protect the beacon. |
| Why can't I go there yet? | The [investigation card](preview/kanto/continuity/words-investigation.png) checks off the first of two reports and suggests real places for the second. Silph needs all three. [Field moves](preview/kanto/continuity/words-helpers.png) show where to learn a technique and which partner can help, even from the PC. |

### What counts as a win

I checked the 44 story missions, 78 requests, all three versions of the Silph assignment and 25 discoveries. Character dialogue gives a reason to care. The task names the destination and what to do. A tip can suggest a tactic without adding a requirement. The [objective tests](tests/quest-guide.test.js) check the 13 battle goals against actual actions, rewards, locks and saved progress.

- [Ripple count](preview/kanto/continuity/quest-cerulean0.jpg) uses a flag. A contested round earns no credit and keeps earlier progress. All 11 control missions use that rule. In [Between two trucks](preview/kanto/continuity/quest-ambush.jpg), the Grunt orders the road closed. The player needs to survive five rounds.
- [Clefairy at Mt. Moon](preview/kanto/continuity/quest-moon.jpg) shows the marked Poké Ball, how to free Clefairy and which flag it walks toward. All ten rescues switch to protection after release. [Eevee’s rescue](preview/kanto/continuity/quest-eevee1.jpg) tells you when a new partner can join.
- [A life in stone](preview/kanto/continuity/quest-fossilLab.jpg) tells you when to choose a fossil. Other collection jobs distinguish winning, catching, returning with a finding and claiming the reward. The [Forest lesson](preview/kanto/continuity/quest-forest.jpg) separates the tip about Tail Whip from the win condition.
- [Wake the pier](preview/kanto/continuity/quest-flute.jpg) allows catching or defeating Snorlax. With an empty Bag or a full PC the game gives an action you can still take. A [wild survey](tests/wild-words.test.js) can ask for a full-HP catch, so the tip accounts for the target, loan balls and progress. The combat replay still checks every original command and outcome, including three updated Reserve briefings.
- A [barrier](preview/kanto/continuity/quest-casefile.jpg) and the red beacon are separate targets. Blue gates and blue beacons have different loss conditions. Escape uses the actual round limit, including the custom limit on a Challenge Card.

[See the route to Seafoam before you have Surf](preview/kanto/continuity/map-locked-seafoam.png) and [the destination preview](preview/kanto/continuity/map-preview-seafoam.png). The map tests cover 11 viewport sizes, both marker modes, direct taps and saving after previewing a locked route.

### Reading the move and item cards

[Open the offline battle guide](feedback/combat-update/Battle-guide.html) to look up a move, ability or held item by name. [See the Focus Sash example](preview/kanto/continuity/sash.png).

The [battle guide checks](tests/guide-accuracy.test.js) cover 192 moves, 47 abilities and 35 held items. Every move was inspected in a real learner's loadout. I also checked the timing, energy, range, targeting and exceptions in the guide and compared key effects with resolved attacks.

- [Seismic Toss](preview/kanto/continuity/words-toss.png) tells a Lv. 55 Machamp that a hit costs the target 55 HP. An Attack boost or a Black Belt does not increase that number. The card identifies Ghost immunity.
- [Volt Switch](preview/kanto/continuity/words-volt-switch.png) warns that connected water can carry the hit back to the user or a partner. A miss, a trap or no eligible reserve can leave the user on the field.
- [Pressure](preview/kanto/continuity/words-pressure.png) and weather effects explain which Pokémon they affect. The [Utility Umbrella](preview/kanto/continuity/words-utility-umbrella.png) and [Synthesis](preview/kanto/continuity/words-synthesis.png) checks cover how weather changes the result. Expert Belt increases super-effective damage by 15%. The checks include neutral hits, resistance, immunity and all 18 type-boosting held items.

[Quest layouts](tests/quest-pages.cjs) covered 368 views at each of 1366 × 768, 390 × 844, 844 × 390 and 320 × 568. I inspected captured examples and checked the [move, ability and item panels](tests/guide-accuracy.cjs) across all four sizes. The layout tests check for cut-off text, unreachable scroll regions, working controls and returning from a preview. These are browser and editorial checks. Children and teens have not tested comprehension for this pass.

I checked the dates of all 79 [player guide](TACTICS.md) images. One victory screenshot still showed Seaquake, a retired move. The guide build now plays through the [final catch](tests/finish-dex.cjs) before it packages that screenshot. The [new image](preview/kanto/guide/dex-complete.webp) shows the Dusk Ball catch of Dratini completing the Pokédex, with Golduck’s Mud Shot in the battle breakdown.

Starting from the same earned Champion save with 32 species, [five collection strategies](tests/battle-collection.mjs) reached all 151 over 395 battles and 2,901 turns in total. All nine kinds of Poké Ball caught a Pokémon. I checked the final capture, reload, one-time reward, diploma and Shiny Charm in the browser for each run.

## What remains of the first campaign

I compared the current game with the old story and board definitions at `5794fed`. The five-word overlap check returned 28 shared terrain grids and two ordinary uses of “at the edge of the”. I found no old campaign line, faction objective, region or ending in the revised player-facing checks. The old phase warnings, gate references in unrelated missions, fantasy scenery and instructions for the former escort objectives were the important fixes. Vermilion’s loading gate and the Badge check on Route 23 serve real Kanto objectives.

The [continuity tests](tests/kanto-continuity.test.js) check the bundled text, NPCs, music titles, current guides, eight Badges, three endings and 39,528 generated mission contexts. Those are 122 assignments × four starters × nine Badge counts × three Mt. Moon choices × three Silph commitments. Some are deliberately out-of-order fixtures. [Story handoffs](tests/kanto-handoffs.test.js), [direction checks](tests/kanto-directions.test.js), [calls](tests/contact-requests.test.js), [battle briefings](tests/kanto-briefings.test.js) and [actual hazard projections](tests/kanto-phases.test.js) check state and behavior. A word search alone cannot establish continuity.

The revised source tree contains 247 JavaScript files. I also compared all 15,950 strings collected from the earlier game’s 153 JavaScript files with 27,535 in this revision. The optional Route 1 practice drill still teaches the same river tactics. Its original political story is gone. I moved the seven unused [early score files](tools/archive/pre-kanto-score/README.md) out of the game source. The game scripts, styles and 35-track Kanto soundtrack rebuilt byte for byte. All 37 in-game recordings, including cutdowns, match their offline audio bytes. The old names still have a purpose in the [archive](preview/history/index.html), the original model export credits and the music importer’s filename lookup. Future model exports use the Pokémon Tactics name. The public HTML, share description and social image use Kanto. The separate Sites project description still mentions eight kingdoms and the river. Its available metadata editor only exposes the title.

## Stat changes through a battle

Attack, Defense, Sp. Atk, Sp. Def and Speed each have an independent counter from −6 to +6. A −1 and a +2 leave +1. Excess stages at a cap disappear. At +2 the stat doubles and at −2 it halves. Speed affects recovery, leaving movement distance and committed impacts alone.

[Full Restore](preview/kanto/continuity/heal.png) cures ailments and preserves boosts and drops. That includes a Speed drop after paralysis is cured. Ordinary [recall](preview/kanto/continuity/recall.png), fainting and battle end clear stages. Baton Pass transfers both signs. [Haze](preview/kanto/continuity/haze.png) clears stages for every active Pokémon. [Clear Smog](preview/kanto/continuity/smog.png) uses the target’s current defenses for the hit and then resets that target if the hit connects. An older two-turn boost or drop converts to a single stage of the same sign. Storage and later fights keep the Pokémon’s permanent stats.

In the [controlled healing test](tests/stage-healing.test.js), a normal Tackle forecast 20 damage. The attacker used Swords Dance (+2 Attack), Tail Whip (−1 Defense) and String Shot (−2 Speed). Full Restore took the defender from 10 to 320 HP and cured paralysis. All three stages remained. The next Tackle forecast and dealt 42 damage. The defender’s recovery delay fell from 400 to 200 ticks because of the cure, with the Speed penalty still active.

[Move tests](tests/stage-impact.test.js) cover 48 existing moves. [Healing](tests/stage-healing.test.js), [resets](tests/stage-reset.test.js), [switches and recovery](tests/stage-paths.test.js), [saves](tests/stage-save.test.js) and [battle UI](tests/stage-ui.cjs) have separate checks. In 384 paired [AI simulations](tests/stage-balance.mjs) before and after the changes, the longest fight fell from 144 to 78 actions. Switches went from 326 to 347 and healing actions from 438 to 392. The player-side AI won 257 before and 248 after. A healing move restored HP for the eventual winner in 125 fights before and 117 after, counting winners on **either** side. For player-side wins alone those counts were 119 and 106. The longest streak of healing moves by one Pokémon dropped from 16 to four. One revised fight reached +6 and four reached −6. These numbers describe that sample. They do not predict a human win rate.

**Watch the second legendary fights.** The same parties won 93 of 120 legendary battles before and 82 after. The biggest swing was Mewtwo’s second fight, from ten wins in twelve to six. These fights combine the new stats and AI decisions. They cannot isolate the cause. Neither side used a reset move in the regular sample, so I ran a separate [paired trial](tests/stage-legendary.mjs). Each of 90 battles ran three ways. Only Golduck, Gengar or Weezing’s fourth move changed. With the original move the player-side AI won 65 times. With Haze it won 68 and with Clear Smog it won 69. Some earlier wins became losses. The test resumed from a save at all 540 phase changes and checked 39 reset decisions after reload. A separate [90-fight trial](tests/stage-response.mjs) challenged Koga and Lorelei with teams deliberately building boosts.

One [Expert battle in Cinnabar](tests/fixtures/blaines-mirror.json) uncovered a loop that was easy to miss in shorter samples. A transformed Ditto and Ninetales both reached −6 Sp. Atk. Both had Flash Fire. As soon as they recovered enough energy for Snarl, they spent it on Hypnosis. Night fell with Ninetales still on 10 HP. Both now reserve energy for a damaging follow-up late in a duel. Sleep remains useful when enough energy is available or a charged attack needs interrupting. The same fight ended in round 15. [The regression](tests/stage-ai.test.js) checks both participants and all three difficulties, including a mid-battle reload.

## Results for the original Update 43 and Update 41

| Check | Update 41 rerun | Update 43 |
|---|---:|---:|
| Automated tests | 955 / 955 | 1,119 / 1,119 |
| Browser entries | 157 / 157 | 170 / 170 |
| Campaign routes | 60,480 / 60,480 | 60,480 / 60,480 |
| Wild encounters | 11,448 / 11,448 | 11,448 / 11,448 |
| Save transfers | 70 / 70 | 70 / 70 from Update 41 and 70 / 70 new |
| Google Chrome battle timing | 54–59.2 FPS | 58.6–59 FPS |

All 194 deliberately injected faults were detected. The browser count covers test programs, several of which cover many screen sizes. All 169 entries in the main run passed, as did the separate compact phone check. I added the [Cerulean return](tests/kanto-clock.cjs) as the 170th entry and ran it on the same build. The save check uses 14 separate checkpoints × five browser and distribution combinations. The wild test took 137,019 wild turns on the original build and 135,954 with the new rules. It found no repeat loops, unsafe allied status hits or scripted first-turn holds. These are automated checks. The final platform check covers Google Chrome on desktop. I stopped the emulator check at your request. There is no new Android or physical device result.

The original Update 43 game script had SHA-256 prefix `455b01ca50b6b926`, the stylesheet `2a8dffc18baf2911` and the share image `85c2ca42865e2ee3`. I retrieved all 376 files from the public domain. All 375 assets and companion files matched the upload byte for byte. The host adds a single script to the HTML before the closing body tag. Removing that insertion gave an exact match. I also checked the title, Oak’s introduction, the Pallet duel, travel, switching, a damage preview, the Pokédex, Sandbox and reload in a fresh guest session. The corresponding Update 43 ZIP had SHA-256 prefix `85c8bfc4c89b37a6`. [Package checks](tests/kanto-distribution.mjs) inspect both editions, including the Kanto title, text, field backgrounds and stat rules. The web build has 376 files and the offline ZIP has 373.

### Desktop battle timing

The [Chrome measurements](preview/kanto/verification/desktop-recheck.json) include the two original 58.8 and 59 FPS readings. I ran the [same battle](tests/desktop-frames.mjs) twice on each build using Google Chrome 159.0.8154.110, six full-detail Pokémon, Balanced graphics and an RTX 3070. Each sample counts completed game draws during 7.2 seconds of Auto, after the opening pause. A separate Blender render shared the GPU during testing.

| Chrome on Windows | First run | Repeat with timing checks | Repeat 95th percentile frame gap |
|---|---:|---:|---:|
| Update 41, offline | 54 FPS | 59.2 FPS | 19 ms |
| Update 41, web files | 57.8 FPS | 59.2 FPS | 19.2 ms |
| Update 43, offline | 58.6 FPS | 58.9 FPS | 18.3 ms |
| Update 43, web files | 58.8 FPS | 59 FPS | 19 ms |

Update 41 had a 450 ms frame gap in the first offline run. Update 43 stayed below 100 ms in all four samples. Both versions passed the repeat timing checks. These short samples show how the opening turn panel behaved. They cannot isolate small differences between versions under varying GPU load. I served the web files locally to measure drawing speed. The live site was checked separately in a new guest session.

### A 48-round loss at Cerulean Gym

I played the [same route](tests/clock-route.mjs) from Oak’s lab with Squirtle on Standard. The first five Leaders were Sabrina, Brock, Erika, Lt. Surge and Blaine. On the second try against Misty, Slowpoke hit Seadra for 38 with Mud Shot in round 48. Seadra answered with Bubble for 8. Both were still standing when time ran out. [The result screen](preview/kanto/continuity/misty-clock-1366x768.png) records a loss. Oak refers to an earlier hit that knocked out Wartortle. He also suggests looking for Voltorb on Route 5.

The original test stopped at the round limit. I kept that strict first pass and added [a replay from the same five-Badge save](tests/kanto-clock.test.js). The replay checks for recent damage **in both directions**, a real defeat, the correct penalty and a later win against the same Leader. A stalemate, a second timeout or an invalid save still fails. The game rules are unchanged.

I checked the result and reloaded it in [portrait](preview/kanto/continuity/misty-clock-320x568.png) and [landscape](preview/kanto/continuity/misty-clock-844x390.png). The player paid 291 ₽ once, [woke up in Cerulean City on day 19](preview/kanto/continuity/misty-return-844x390.png) with five Badges, won against Misty on attempt four, beat Koga and Giovanni and completed the League.

### What the route checks measure

The [campaign runner](tests/kanto-champions.mjs) covers four starters × 5,040 first-seven Gym orders × three difficulties. Giovanni is always eighth. The test plays from Oak’s lab and branches from earned saves when the next Gym choice differs. It checks all 44 story wins, the Badge and TM order, the selected Mt. Moon outcome and Silph commitment, the five consecutive League wins and entry to the Hall of Fame. Retries, new team plans and optional detours are allowed. Fight totals count shared prefixes once. When a plan fails and the runner replays from a checkpoint, its successful attempt log includes retries. The discarded plan is tracked separately and its battles are excluded from those totals. A clear shows the route can be finished. The results describe that route and test seed. First attempts, different teams and other story branches can play differently.

Both builds reached the Hall of Fame on all 60,480 routes with retries. On Update 43 I compared the first sweep with the replay after correcting the Cerulean test. The saved states matched at all 164,386 checkpoints they shared. The replay added two checkpoints and finished the last route. Of 84 groups, 83 produced identical records. Only the Standard Squirtle group starting at Saffron changed.

| Automated campaign results | Update 41 | Update 43 |
|---|---:|---:|
| Battles | 2,707,423 | 2,728,161 |
| Turns | 45,011,311 | 45,144,904 |
| Defeats including retries | 339,097 | 337,904 |
| Routes needing a change of plan | 791 | 675 |
| League attempts | 197,660 | 199,850 |
| Losses to Lt. Surge | 21,311 of 44,795 | 22,196 of 45,680 |
| Losses to the Champion rival | 120,383 of 180,863 | 122,250 of 182,730 |

**The Champion is still the largest difficulty spike.** The rival won 66.9% of attempts on the new build, up from 66.6%. The biggest change is on Relaxed, from 14.4% to 20.5%. Standard moved from 72.2% to 71.8% and Expert from 76.2% to 76.6%. These are automated attempts, including rematches by the same team. Check the last battle on Relaxed with new players before adjusting the difficulty.

The [eight browser journeys](CAMPAIGN_REVIEW.html#routes) and [battle breakdown](KANTO_BALANCE.html) have separate records for the revised campaign. The [nonlinear Rocket tests](tests/kanto-routes.mjs) separately checked 384 routes, 15,360 missions, 1,536 reloads and 72 combinations of story progress and decisions. The [route checker](tests/campaign-paths.mjs) checked 384,918 distinct progression states. The [loss and recovery test](tests/campaign-recovery.mjs) forced 24,948 mission defeats and 3,780 League defeats across 756 journeys with 99,792 reloads. Its purpose is to check recovery. The [campaign matrix](tests/battle-campaigns.mjs) finished 180 of 180 paths over 15,199 battles. A [separate set of detours](tests/kanto-itineraries.mjs) completed 168 of 168 journeys in 14,796 battles. Four needed a revised League plan. These sets overlap in what they test, so I counted them separately.

All 48 fields ran in the [Community League challenge matrix](tests/community-matrix.mjs) with 7,488 matches and 140,489 turns. The [one-on-one check](tests/battle-matchups.mjs) completed all 22,801 ordered species pairs, including 151 mirror matches, in 159,551 turns. It exercised 146 moves. The [full catalogue](tests/battle-catalogue.mjs) separately checked 5,516,634 forecasts across species, moves, targets and weather at levels 24 and 55.

## Where to focus the next playtest

The [eight browser journeys](tests/adventure.mjs) used real controls, saved along the way and chose Auto for combat. All eight reached the Hall of Fame. The scripts checked the text on screen before 22,624 inputs. The table stops at each trainer’s first title. The 626 battles include retries, escapes and optional outings. These are scripted journeys, not a measure of how often people win.

| Trainer | Starter | First Gym Leader | Silph choice | Battles | League attempts |
|---|---|---|---|---:|---:|
| Kai | Pikachu | Koga | League | 123 | 7 |
| Ember | Charmander | Blaine | Rescue | 64 | 1 |
| Ivy | Bulbasaur | Erika | Rescue | 61 | 1 |
| Brook | Squirtle | Lt. Surge | League | 73 | 2 |
| Fern | Bulbasaur | Misty | Research | 94 | 3 |
| Storm | Pikachu | Sabrina | Research | 60 | 1 |
| Ash | Charmander | Brock | League | 86 | 2 |
| Rei | Squirtle | Brock | Research | 65 | 1 |

**Check the rival fight first.** All ten failed League attempts in these eight runs ended at the Champion. On a loss, check that you recognize the team and supplies restored at the entrance. See whether the rematch advice tells you what went wrong and gives you an option that your team, PC and current budget can support.

**Try a late first visit to a Gym.** Storm reached Vermilion Gym with six Badges and Pikachu as the starter. Try a similar route without a Ground type. Check that you can act on the recommended counter, leave without buying anything and still find your way back.

**Check the Silph detour.** Kai’s Pikachu run took the Rocket path before earning a Badge. With a callback still to reach, the trainer chose Follow, then reloaded. The goal sent Kai to [Mt. Moon](preview/kanto/continuity/detour-moon.png) for the missing report and then [to Silph](preview/kanto/continuity/detour-silph.png) without another pin. Kai chose Rescue at Mt. Moon and League at Silph Co., became Champion on the seventh attempt, defended the title and finished the Pokédex. The last 110 species took 58 extra expeditions plus evolution and research. Kai started the winning match at 10 p.m. and finished at midnight. The Hall of Fame records the entry day and the battle log shows the following day.

Rei took the opposite approach, beating all seven open Gyms before tracking the same [missing report](preview/kanto/continuity/seventh-moon.png). After the [Silph handoff](preview/kanto/continuity/seventh-silph.png), Rei earned the Earth Badge and won the League on the first try. The run ended with 78 requests, all 59 places and a successful first title defense. It checked what was visible before 4,778 inputs. Kai’s longer run covered 7,478 inputs.

**Try the Hiker and the rival with a short team.** An [older five-partner team](tests/kanto-summit-entry.mjs) lost to the Hiker with Graveler and Onix each at 1 HP. After returning to Viridian and losing 470 ₽, the trainer put Golduck beside Tangela, won in three rounds and restored the original order. The rival beat that team in four. In [256 Standard trials](tests/kanto-summit-gear.mjs), changing the lead and all five held items won only eight times. After [two Saffron outings](tests/kanto-summit-sixth.mjs), the five won 201 times. Keeping the newly caught Voltorb in reserve raised that to 255. Electrode won all 256. Only the last three figures compare the same point in the campaign. The outings also changed levels, the game clock and seed.

**Take a detour.** Skip the opening duel or do the Rocket leads in a different order. Follow a locked mission, then clear its prerequisite. Look for a route that advances on its own, a call that remembers what you actually played and a Journal entry that keeps the right speaker.
