# Pokémon Tactics combat update

[Browse moves and learn levels](feedback/combat-update/Battle-guide.html) · [Tactics handbook](TACTICS.md#move-timing) · [Local setup and test commands](README.md)

For an offline test, open [index.html](index.html) in your local checkout. If you want to use a campaign from another copy, export a backup through **Menu → Save files** first. Import it into a free slot. All 29 moves that could be charging in an old save keep their scheduled impact and paid energy cost. A queued Hyper Beam keeps its original damage and finishes without recharge. The next use follows the new rules.

## Choose when to commit

The 257 learnable moves share three timings. Pokémon can equip up to four moves. [Ditto](TACTICS.md#use-transform) brings only Transform. Mew can equip it alongside its other moves.

| Timing | Moves | Decision |
| --- | ---: | --- |
| Instant | 248 | Thunderbolt, Hydro Pump and Earthquake hit this turn. Check the damage, landing and friendly fire before committing. |
| Charge | 6 | Aim at a tile and pay the energy now. Check which rivals can interrupt the attack or leave the marked area before impact. |
| Recharge | 3 | Hit immediately and miss your next turn. A knockout or an immunity still costs that turn. |

Across 1,320 simulated battles, the share of moves that charged fell from **16.5% to 2.5%**. These were the same 32 story chapters and 56 requests with five party setups and three difficulties. Both sides used Auto. The earlier build charged 3,983 of 24,138 moves. This build charged 527 of 21,131 and used 131 recharge moves. This counts a move once when committed, excludes items and can vary with your team.

**Solar Beam** fires immediately if the sun is out at launch. Otherwise it takes 42 ticks. Changing the weather later leaves a scheduled beam in place. The other charge times are 40 ticks for Skull Bash, 46 for Sky Attack, 50 for Starfall and 55 for Meteor and Astral storm.

Open [Turn order](preview/timing-order.png) to see the impact alongside upcoming turns. A Pokémon can act before its own attack lands if it is quick enough. Look for the striped area, move clear or [interrupt the caster](preview/timing-counter-walk.png). Snare still allows one adjacent tile the Pokémon can normally enter, even in snow.

| Recharge attack | Category | Power | Range | EP | Effect |
| --- | --- | ---: | ---: | ---: | --- |
| Hyper Beam | Normal, special | 56 | 5 | 5 | Fires down a line. |
| Giga Impact | Normal, physical | 58 | 4 | 5 | Leaps into melee. Check the landing tile. |
| Blast Burn | Fire, special | 52 | 4 | 5 | Hits a cross and can ignite grass. Watch for allies. |

The [hourglass](preview/timing-recharge.png) marks the skipped turn. **Act** gives the next playable turn based on current Speed and known modifiers. Charging and recharging follow the individual Pokémon’s clock. Restoring HP, curing ailments or switching a teammate does not cancel recovery. Trainers weigh possible replies, hazards and a finishing blow before committing.

**Fighting fast teams.** A few trainers now open with single-target moves. In *The Seventh Bell*, Pidgeot uses Fly and Aerodactyl uses Ancient Power. Try sending two fast partners down opposite sides so one guard cannot spot both runners at once.

In *Lightning rod*, Zapdos keeps Thunder. Electrode uses Hyper Beam and Magneton can lower Special Defense with Metal Sound. You have a chance to strike while Electrode recharges. The battle still counts toward the same two guardian victories in either order.

The last Gym leads with Charizard, Blastoise and Venusaur. Gyarados enters from reserve, separating its Hyper Beam from Charizard’s opening Blast Burn. In a wild Skirmish where the last two Pokémon have no damaging answer to each other, Auto can try a practice ball. This uses the Skirmish bag.

## Travel and visibility

- The [mission briefing](preview/timing-traversal.png) checks learned Fly, Surf, Dig and Teleport across the party, including reserves. A learned move can qualify without taking a battle slot. The briefing can point to a partner in storage or the level needed. Climb uses the natural climbing trait. These checks do not alter movement in combat.
- Trees fade to a [solid stump and roots](preview/timing-stump.png) when they hide a Pokémon, a selected path or a target. The ground shadow settles at 20% opacity. The tile stays blocked.
- [Mr. Mime and Weedle](preview/timing-anchors.png) stay on their tiles after running. Attacks, hits, fainting, resting and celebrations no longer inherit the run endpoint. Intentional lunges and vertical movement are preserved.

## What the tests cover

- [Battle controls](preview/timing-recharge.png) show a preview before you confirm. Cancelling leaves the turn order unchanged. Tests exercise weather, displacement, interruption, sleep, forced replacements, healing and saving during recovery.
- Eight traversal requests at levels 1 through 55 for all 151 species give 66,440 eligibility checks. The old natural movement rule disagreed with the learned moves in 29 species and skill pairings at level 55.
- [Motion tests](tests/model-motion.mjs) play through all available animation keys and the transition from running, or from idle for 14 locked variants that cannot run. They preserve vertical movement and check that attacks come back to their anchor.
- Camera tests cover movement, targeting and rotation at 30, 60 and 144 Hz. The renderer also checks 6,195 terrain views across 40 maps and three quality settings.

### Transform checks

The [Transform tests](tests/transform.test.js) cover Ditto and Mew copying 150 species on either team, with 600 combinations in total. [Model checks](tests/transform-models.cjs) compare each copy to its source on the field, then verify both original models after they revert. [The upgrade test](tests/transform-upgrade.mjs) resumes a two-turn copy from Update 31 before switching to the new rules.

In [300 automated doubles battles](tests/transform-balance.mjs), teams with Ditto won 128 times, up from 95 with the previous move. Ditto copied its ally 105 times and an opponent 195 times. In singles its wins rose from 22 to 37 out of 300. These are level 25 Skirmishes on one map with the same weather, swapping sides for every pairing.

In the same 250 type-based Tower drafts used below, Auto cleared floor 4 in 133 runs and completed the Tower in four. On draft 623, Mew can turn Poliwhirl’s Water Gun against a team that includes Marowak. Choosing Venusaur and Dragonite at the start still allows a full clear.

## Update 31 playtest results

The offline ZIP for that release contained 214 files and the 151 base models. All files matched the build after extraction. The title, story, River Lesson, map and autosave worked in Chrome with networking disabled. See the [packaging instructions](README.md#development) to build a fresh copy.

| Check | Result |
| --- | --- |
| Skirmish | All 449,280 setups finished across 8,333,795 turns and 761,117 save reloads, with zero stalls. Both sides fielded all 151 species. All 257 moves saw use, including 87,737 charge attacks and 31,600 recharge attacks. |
| Move interactions | Every ordered pair of moves ran under all six weather conditions. That covers 396,294 cases on opposing teams and 396,294 on the same team. |
| Campaign | All 180 routes reached an ending in 8,237 battles, including rematches. Five collection runs completed the Pokédex in 616 battles and exercised all eight ball types. |
| Rental battles | 23,472 Tower starts and 2,880 tournament starts finished without stalls. The checks include fainted teammates, saving, healing and duplicate reward prevention. |
| Save compatibility | All 29 previously charged moves matched the earlier engine in 522 comparisons across three terrain setups and six skies. A real version 30 save resumed Hyper Beam at +43 ticks, dealt 76 damage and spent 5 EP once. |
| Rendering | The compressed base models passed 43,806 animation samples. Mr. Mime and Weedle stayed on their tiles in 14 transitions from running. No gaps appeared in 6,195 terrain views. |
| Automated checks | All 470 tests and 90 Chrome scenarios passed. Tests caught all 69 deliberately introduced faults. The offline guide also passed five layouts and all 151 portrait checks. |

**Tower difficulty to watch.** In 250 runs with type-based draft choices, Auto beat floor 1 every time. Of the 80 teams that reached floor 8, 17 cleared it. Five won the Tower. Floor 8 is a good place to compare the challenge of playing manually with the results from Auto.

## Reproduce the checks

Run commands in the project directory. Browser checks use independent Chrome profiles. The site check serves a local candidate.

| Command | Scope |
| --- | --- |
| `npm run verify` | Rebuild, run the rule and animation checks, simulate battles and complete the Chrome suite. |
| `npm run test:combat:settings` | Play all 449,280 Skirmish setups and write the results to `.work/battle-settings.json`. |
| `npm run test:combat:weather` | Resolve every ordered move pair with allies and opponents in each weather condition. |
| `npm run test:combat:stories` | Finish all 180 campaign routes, allowing formation changes and rematches. |
| `npm run test:combat:rentals` | Play all rental opening orders, including short-handed teams. |
| `npm run test:tower:balance` | Play 360 fixed pairs and 250 type-based drafts from the ground floor. |
| `npm run test:timing` | 37,146 turn schedules across 151 species, 41 timing-sensitive moves and six skies. Includes 2,718 recovery cases and 5,285 charge cases. Also tests charge interruption, reload, switch attempts, traversal, model motion, tree fades and desktop and touch layouts. |
| `node --test tests/traversal.test.js` | Eight requests at levels 1–55 for all 151 species, plus unequipped moves, evolution, travel time, storage and badge requirements. |
| `npm run test:motion` | Check 73,948 samples in 1,840 clips, including transitions and 41 intentional lunges. This covers the 151 playable models and all 93 locked variants. Only the playable roster ships. |
| `npm run test:terrain` | Check 40 maps at three quality levels, plus orbit, walk, undo and terrain rebuild checks in Chrome. |
| `npm run test:timing:site` | Compare a previously charged Hyper Beam against its version 30 result. Test 1,161 clips on the compressed base models and exercise the battle and travel UI over localhost. |
| `npm run test:combat:missions` | Check interruption, evasion, siege objectives and escorts. Count actual move timings in 1,320 story and request battles. |
| `npm run test:transform` | Check forms, stats, charge timing, switching, catches, saves, all eligible 3D models and five screen sizes. |
| `npm run test:combat:faults` | Introduce 75 isolated faults in subprocesses. Each altered rule must fail a test that first passed on the unchanged source. |
| `node tests/battle-stress.mjs --settings --case=27338 --trace` | Revisit the Sandshrew and Zapdos stalemate on Ash Lofts. |
| `node tests/battle-stress.mjs --settings --case=72915 --trace` | Play through repeated Snare in snow on Broken Throne. |
| `node tests/battle-stress.mjs --settings --case=242262 --trace` | Check that the Drift Landing infiltration still advances through rain and repeated Snare. |

The full Skirmish sweep covers the combinations of setup selectors. Each case has a reproducible team, equipment and decision sequence. It samples the much larger set of possible actions during play. Campaign checks use five training approaches, four starters, three difficulties and three routes. A successful campaign can include losses, legal formation changes and rematches. In the tests, a party that keeps its starting forms and moves can buy supplies, defend the gate and split up to slip past sentries. A party that evolves naturally tries its best two equipped counters together if every partner has already led. The tests allow ten attempts per chapter.
