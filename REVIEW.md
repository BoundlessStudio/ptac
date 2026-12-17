# Pokémon Tactics · Gameplay and model review

[Play the public game](https://ptac.rgbknights.com/) · [Latest tactical review](TACTICS.md) · [Gameplay recording](preview/tactics.mp4) · [Compare all 151 models](preview/model-review.html) · [Open the controls guide](PLAY.txt)

## Combat and field playtest

Open [index.html](index.html) in your local checkout to play offline. See the [combat guide](COMBAT.md) for move counts and repeatable checks. The earlier Battle Tower playtest is covered below.

1. Inspect [Sky Attack](preview/timing-aim.png), follow the marked area in [Turn order](preview/timing-order.png) and [walk out of range](preview/timing-counter-walk.png). Try Solar Beam in Sun and in Rain.
2. Check the two times on [Hyper Beam](preview/timing-recharge.png). The hourglass marks the turn you miss. The next portrait shows when you can act.
3. Leave Fly unequipped on a level 6 Doduo. Check [One gull’s treasure](preview/timing-traversal.png), then move Doduo to storage. The briefing should tell you how to get Fly back.
4. Rotate past a [tree](preview/timing-stump.png) and watch the canopy disappear and return while the roots stay put. Move [Mr. Mime and Weedle](preview/timing-anchors.png), then cast or rest. Both should stay centered on their rings.

## Battle Tower playtest

Open the [local build](index.html) and choose **Menu → Game modes → Battle Tower**. The [illustrated guide](feedback/Battle-Tower-Playtest.html) works offline. The [restart prompt](preview/tower-restart.png) lets an existing player end a fixed-team run or return to the title without overwriting it.

1. [Choose two rentals](preview/tower-draft.png), review their moves and back out before pressing Battle. Check that you keep the free attempt. Later attempts cost 50 ₽ and refund it once when you clear floor 4.
2. After a win, [check the next opponents](preview/tower-recruit.png). Take a rival at full HP or skip. On [team preparation](preview/tower-prep.png), try swapping a reserve and a starter in either order. Confirm that only those two move. Try the same thing with a fainted partner between them.
3. [Compare a replacement](preview/tower-compare.png) once the team fills. Review both move lists, then skip. Repeat and replace one teammate. Their unused held item should return to the Tower bag.
4. Pick one supply after floors 3, 6 and 9. Check the party’s recovery after floor 8. Clear floor 12 and [review the prize](preview/tower-prize.png) before accepting. Reload and check your wallet, party, PC and bag.

The [balance simulation](tests/tower-balance.mjs) played 610 attempts through 3,830 battles. Of those attempts, 604 cleared floor 1, 415 cleared floor 4, 64 cleared floor 8 and 13 won. These are automated outcomes. In a human playtest, pay particular attention to how many supplies you have left when you reach Zapdos and whether the preview helps you choose a useful recruit.

The [reward matrix](tests/tower-matrix.mjs) uses staged wins to test all 30 ordered starting pairs and 27 supply choices across paid and free runs, both Charm settings and both party destinations. [Five full replays](tests/ascent.mjs) also play every turn from the first battle to the prize, with save and reload between floors. [Upgrade tests](tests/tower-upgrade.mjs) create real v30 runs at camp and over a suspended hunt.

The [production playthrough](tests/tower-playthrough.mjs) repeats the climb in Chrome using only the menus and Auto. It supplies the starting random seed, watches the autosaves and compares each lineup with an independent simulation. The desktop and touch runs use different teams. Both won, chose a floor 12 recruit and returned to the same campaign battle. Touch testing used browser emulation.

The [transfer checks](tests/tower-transfers.test.js) cover all 71 recruitable species at each of the 55 campaign levels. They also check the last free PC slot and the cash fallback when storage is full.

For a private test with an existing save, export a copy through **Menu → Save files**. Open [index.html](index.html) in a separate checkout and import the copy into an empty slot. **Restart free** ends only the old Tower run. **Leave Tower** returns to the campaign. Back leaves the file untouched. The transfer test imported a v30 save into slot 3 in a fresh offline Chrome profile, restarted, reloaded, entered floor 1 for free and withdrew. The paused expedition resumed with the same Pokémon, HP, items, catches, battle clock and random seed.

## Five things to try

1. **Scout the bridge.** Open Menu → Formation before moving Pikachu. Swap two partners and compare enemy reach, cover and friendship bonuses. Turn one partner, then undo the change. The arrow on the ground shows the direction used by the battle rules.
2. **Flood a route.** Open Menu → Game modes → River lesson. Preview the flood, then the Electric attack. Check the list of allies in the current before confirming. A pending attack can gain targets when water connects two areas.
3. **[Compare training paths](preview/grass-poison.png).** In Party → Training, try Grass or Poison on Bulbasaur. Reset for free, then look at [Pikachu’s Electric and Balance options](preview/electric-balance.png). Compare the next evolution’s movement, ability, stat changes and move slots before spending a stone.
4. **Track a species.** Mark a wild species in the Pokédex and visit a highlighted region. Win two expeditions there, or one with a deployed partner at 125 Speed or higher. If the target hasn't turned up already, the next expedition there will include it. The trail survives travel and reloads. Catching the target on a winning expedition clears it.
5. **[Catch a partner at 1 HP](preview/false-swipe.png).** Open **Type matchups → Move reminder** before a wild battle. Give Charmander False Swipe, save the party and leave time for the next partner to throw. Tap the info icon beside your chosen ball to [compare the chances](preview/catch-chance.png).

## Feedback review

| Player question | What to look for |
| --- | --- |
| What does recalling a Pokémon cost? | A [switch](preview/switch-forecast.png) ends the turn. The new partner faces any incoming attack on that tile. The old partner recovers 1 EP per 24 ticks in its Poké Ball. |
| Do I need to plan my training to get moves? | Leveling unlocks the full list for every species. Training offers stat choices based on type. No extra attack slot, role or mastery is required. |
| How do I choose between two moves? | [Compare both](preview/move-comparison.png) with the relevant battle stat, power, effect, type bonus and cost. You can cancel or choose a different slot. Hover, focus or tap underlined terms such as Haste, Leap and Arc. |
| Will I spend my stone? | [Use](preview/stone-bag.png) opens a preview. Give lets a Pokémon carry it. Only confirming an evolution consumes one. |
| Can I see when a charge hits? | The [turn order](preview/aiming-charge.png) shows a provisional impact while aiming. Committed attacks remain visible after you end your turn. |
| How can I plan around held items? | Check the [move forecast](preview/berry-forecast.png) for Berry use and the [battle party](preview/berry-eaten.png) for Berries already eaten. Switching also shows how the landing tile would affect your partner. |
| What happens to a new catch? | Win or choose Run on a wild expedition to keep it. [Results](preview/party-victory.png) show its destination, nickname and Pokédex actions, and EXP for each partner. [Party](preview/caught-partner.png) shows where and how it was caught. Older saves have no capture history to display. |
| Can I cancel resting? | The [map](preview/end-day-map.png) uses a bed marked **End day**. Both it and the Centre ask for [confirmation](preview/end-day.png). Back or Cancel leaves the clock unchanged. Tests covered all 48 start and wake-time combinations, five [screen sizes](preview/end-day-phone.png), repeated taps and reloading. |

## The opening ledge

| Before | Updated |
| --- | --- |
| ![A raised tile hides the middle of Charmander’s tail](preview/comparisons/charmander-before.png) | ![The entire tail and flame clear the bank on Sunbrook Bridge](preview/comparisons/charmander-after.png) |

The model looked correct in isolation. On Sunbrook Bridge the bank hid a section of the tail, and the movement overlay washed out the flame. The field now checks the full idle motion against nearby heights. It can turn and shift the model within its own cell. In a tight space it can also scale the entire model uniformly. The opening seven retain their size. The field marker, selection point, facing and combat position stay anchored to the assigned square.

Every zoom and graphics setting uses the same full-detail geometry. The game preserves the supplied rig, and the source Blender files remain untouched.

## Cross-checks against the design

| Area | Result |
| --- | --- |
| Positioning and combat | 1,302 previews checked against resolution across 205 moves, twelve items and six weather states. Includes 173 charged moves and 7,524 individual unit outcomes. |
| Abilities and Berries | The [ability tests](tests/abilities.test.js) cover starter boosts, status protection, switch timing and interactions between two damage sources. An extra 2,604 projections matched resolution, including 1,167 Sitrus, 504 Lum and 2,448 Leppa activations. |
| Objectives and AI | 104 simulated encounters completed without stalls. The fixed squads won 87. All 40 victories in the separate set of 48 objective battles met their stated goal. In separate continuous campaigns, the starting team used captures, supplies and training to clear all 32 chapters and 56 requests on each of the three faction routes. Each run included all ten guardian encounters. |
| Party and Pokédex | The [six base stats](preview/pokedex.png), measurements, evolution families and [move levels](preview/pokedex-moves.png) were checked for all 151 species. Each training choice changes the two stated stats. Every single-type partner has the same second column. [Switching partners](preview/party-switch.png) was tested at five screen sizes, including cancelling, confirming and reloading. |
| Progression | All three story endings, eight badges, the 12-floor Battle Tower and the four-round tournament were exercised. All 16 training combinations carried through all 72 evolution paths. The live [Charizard check](preview/fire-flying.png) covered evolution, stat changes, reloading and a free reset. |
| Exploration | 146 species can be tracked in their habitats. The five legendary species are acquired through guardian encounters. |
| Models | 222 Blender files yielded 151 playable rigs and 93 archived variants. Checked 1,161 base motion slots, 10,902 sampled poses, 2,416 orbit views, 1,208 health-bar clearances and all 151 shiny palettes. |
| Terrain | Tested all 151 species and the five enlarged guardians in four facings across seven arrangements, plus the opening seven in place. Both releases passed 4,375 placements and 345,625 idle samples apiece with no detected penetration of the raised tiles. |
| Battlefields | Checked all 40 authored maps and 65 views of full and partial squads on Sunbrook Bridge. Verified selection, ground markers and health bars across 755 unit views. |
| Save compatibility | Old variants resolve to their base species. The lock applies to loaded saves, suspended teams, the Pokédex and custom modes. Export a save before switching browsers or addresses. |

## Art changes and limits

- Corrected eye and cheek textures, including Tangela, Machop, Farfetch’d, Raichu, Ninetales and Porygon. Replaced solid fire and smoke surfaces with animated materials on the original meshes.
- Pidgey, Spearow and Goldeen now stay in frame during movement and rest. Extra sampling catches the widest part of Zubat and Golbat wingbeats. [Onix and all 150 other species](preview/field-sizes.png) have one ring over a single tile. The [camera check](tests/selection-fade.cjs) places Rattata behind Blastoise and Onix, verifies the overlapping pixels, checks ring and HP bar selection, then rotates clear.
- Kakuna and Kabuto use the supplied hit motion and a fade when fainting. Venusaur and Raichu use their roar as the victory pose.
- The terrain test samples idle poses, including motion between authored keyframes. Lunges, jumps and attacks intentionally move outside the resting cell. This check does not cover every possible pose, custom map or device.
- All 93 alternative models, including eight Pikachu caps, remain local for future hats. The public and offline games contain only the base models. Shiny colors use those same rigs.
- Fifteen archived variants lack one or more dedicated battle motions. These include twelve Gigantamax variants, alternate Rattata and Raticate, and Alolan Vulpix. The missing motions are recorded in the [local manifest](assets/manifest.json). Redistribution permission for the supplied pack has not been verified. See [source notes and repeatable checks](README.md).

## Trainer journey

[Choose a partner](preview/first-partner.png) and try the River lesson. Tamsin’s practice team is separate from the four Pokémon you take to the bridge. At home the Pokémon Centre heals the entire party and PC for free. The clock changes only if you choose to rest or take an action that costs time.

[Compare a Gym team](preview/team-matchups.png) before heading in. During a fight, the row of Poké Balls opens [the party screen](preview/battle-party.png). It shows who can switch in, how long they will wait and who needs to recover. A partner next to the beacon halves incoming damage. Check the path preview before walking away.

Look for a [Gym Badge on the results screen](preview/gym-victory.png), open your [Trainer Card](preview/trainer-card.png) on the map and check the [Hall of Fame](preview/hall-of-fame.png) after the last chapter. The examples here come from a Standard campaign that began with Bulbasaur and finished with Venusaur and five partners. The team won all eight badges with five defeats along the way.

## Moves and collection

The 151 species have distinct level-up lists. [Compare a replacement](preview/compare-moves.png) before deciding which of four moves to use. The [Move reminder](preview/move-reminder.png) only offers moves that partner has learned. Returning players keep their earlier choices. The [upgrade tests](tests/learnsets.test.js) cover all 8,305 combinations of species and level.

The [eligibility check](tools/reference-moves.mjs) compared 83 named moves with the [PokéAPI data tables](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv). A species can retain a move learned by an earlier form. A match means at least one game in the reference data permits it. The game sets its own learning levels, tactical effects, ranges, costs and power. Splash is a short hop across an obstacle. Flail gains power as HP falls. In sunlight, Solar Beam fires immediately.

The [campaign comparison](tests/campaign-matrix.mjs) uses four starters, three faction choices and three difficulties. All teams eventually completed their routes. The counts below include retries. The automated players use the same battle AI, so the comparison measures how those strategies work with that AI.

| Training and preparation | Runs | Average losses per run |
| --- | ---: | ---: |
| Training, equipment and hand-picked moves | 36 | 2.9 |
| Evolution and Move reminder suggestions at Gyms | 36 | 3.8 |
| Gym suggestions with held Berries | 36 | 2.9 |
| Evolution with the original moves | 36 | 7.4 |
| Original partners without evolution on Relaxed | 12 | 6.2 |

The [collection test](tests/collection.mjs) starts with a save that has earned eight badges. On Standard it registered all 151 species in 80 additional battles. It bought balls with earned money and used all seven kinds sold individually. Reloads kept each new partner’s species, individual values, nature, level, shiny status, ball and location. Earlier runs also finished with different search orders, budgets or difficulty levels. The latest save had 143 partners in the PC and party combined because an evolved partner retains its earlier Pokédex entries.

The [Poké Mart](preview/mart-order.png) has quantity controls, a Premier Ball for every ten balls of a kind in one purchase and a confirmation before selling. A [fresh browser playthrough](tests/wild-practice.cjs) bought ten Poké Balls, used False Swipe on Rattata and reloaded with 1 HP remaining on the target. Squirtle caught it with the bonus Premier Ball at a displayed 85%. Its original ball was still recorded after winning and reloading.

Two further automated runs started from the same Standard champion save. They preferred bulk orders when funds allowed and tracked missing species. The second used False Swipe on eligible partners. The party made 196 False Swipe attempts, and its four move slots stayed fixed. These runs illustrate particular play strategies. Different moves change the turns, opponents and resources a player will encounter.

| Strategy | Purchases | Throws | Premier Ball catches | Battles after the ending | Final Pokédex |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bulk orders | 50 | 406 | 9 | 85 | 151 |
| Bulk orders and False Swipe | 34 | 309 | 10 | 85 | 151 |

A [texture recovery test](tests/texture-recovery.mjs) reproduces an interrupted load and checks the cached model on a second visit. The browser now decodes embedded image data directly. All 412 source images matched the expected bytes in both builds.

## A complete Pokédex

The [last throw](preview/last-throw.png) registered Alakazam in Signal Vault with a Dusk Ball. [The test](tests/finish-dex.cjs) resumed a real campaign before the throw, won the battle and checked the same turn through a second route using Run. Reloading the result preserved one reward. The final [Trainer Card](preview/completed-trainer.png) recorded eight badges, 151 species, three shinies and 76 wild expeditions. Evolution can also add the last entry.

[The region search](preview/areas.png) compares all eight local lists and the sanctuaries. A registered species can have zero, one or several current partners. [Individual comparisons](preview/partners-phone.png) include health, offensive and defensive stats, speed, the four chosen moves and where each Pokémon was caught. Wisps and undeployed reserves no longer add sightings.

### Wild encounter balance in the local build

The [odds check](tests/odds.mjs) uses fixed input samples and actual encounters. Run `npm run test:odds` to repeat it. Each of the eight areas gets 100,000 untracked expeditions. Rare trails have a 10% chance, including on foot between regions. A rare trail always has a rare species at the front. On ordinary trails the chance that at least one rare appears rises from 9% to 30%. Together these give 18.1% in Larkspur Vale and 37% in the Hollow Crown. Night and missing entries influence which species appear within each group. Two tracking clues still guarantee the chosen species.

One [shiny roll](preview/shiny-rates.png) applies to each wild Pokémon at 1 in 512, or 1 in 256 for the rare trail leader. A wild species specifically marked `eventSpecies` in a contract gets 1 in 64. No event is active. A legendary guardian gets 1 in 4,096 on its recruitable encounter. The first victory awards the guardian seen on the field, including its color, nature and individual values. The [Shiny Charm comparison](tests/collection.test.js) checks 4,096 matched encounters and verifies that a bonus roll can affect any slot without disturbing the rest of the group.

A second set of 100,000 mixed expeditions produced 249,881 wild Pokémon. In that sample 479 groups contained a shiny and 959 did so with the Charm. With equally likely two- and three-Pokémon groups the expected chances are 0.507% and 1.011%. The [boundary tests](tests/odds.test.js) also check all 32,768 nature and stat combinations, the five guardian recruits and save compatibility.

To measure repeat sightings, I ran 50,000 matched starting seeds through 20 consecutive expeditions each in Larkspur Vale without the Charm. I kept the starter roster fixed and advanced the world two hours per expedition. I counted individual shiny Pokémon, including two in the same group. Version 23 produced at least two in 17,847 runs (35.694%). The local build produced at least two in 242 runs (0.484%). This comparison varies the starting seed in both versions to sample encounter sequences.

The [throw test](tests/odds.mjs) compares the guide, forecast and actual catch action for eight ball types over 100,000 fresh battles. It varies target health, status, level, round, held item, weather and time of day. The average forecast was 62.383% and 62.377% of throws succeeded. That average describes this mix of test conditions. Each player sees the rate for the current target and ball. Battles suspended in earlier releases retain their original odds until they end.

### Party positions

The [position picker](preview/team-switcher.png) reserves a 48 × 48 portrait for each partner. The name takes the remaining width. The [switching test](tests/switch-portraits.cjs) starts with Victreebel in storage, checks the six visible choices across nine viewports, swaps into the party, reorders the party and reloads. It also checks the sprite coordinates and aspect ratio for all 151 standard and shiny portraits with a long nickname.

## Playing through the story

The [browser campaign](tests/adventure.mjs) starts at the title, plays through the first catch with the controls on screen, then uses Auto for later battles. It visits the Pokémon Centre, adjusts the party, evolves partners and checks a real save export. These runs used a development build before the final adjustment to enemy charge decisions.

| Trainer | First partner | Route | Browser layout | Defeats before the Hall of Fame |
| --- | --- | --- | --- | ---: |
| River | Pikachu | Commons | Desktop | 3 |
| Tide | Pikachu | Keepers | [Touch portrait](preview/hall-touch.png) | 3 |
| Fern | Bulbasaur | Crown | Touch landscape | 2 |

Each trainer completed 32 chapters and eight Gyms, registered 16 species and made nine evolutions. All three lost the first attempt at the beacon in Chapter 3. The test uses browser touch emulation and the battle AI. It does not measure how difficult those battles feel to a person.

The [turn order test](tests/turn-timing.cjs) opens a Pokémon's summary and Pokédex entry from the timeline, then returns to an aimed Thunder. A possible [interruption](preview/interrupt.png) needs explicit confirmation. A charge that will land too late to interrupt an opponent gets no credit for that interruption in the AI's decision. One Tower team then lost to Blastoise on floor ten. Leading with Gengar instead of Charizard cleared the floor with the same supplies and opponents.

## Reading the opponent and defending the beacon

Tapping a foe used to pick the first attack in reach, even with an immunity. The [new comparison](preview/eevee-options.png) uses the active Pokémon’s equipped moves, then opens the same confirmation as **Moves**. A [browser test](tests/opponent.cjs) went to the Pokédex and back, checked a throw without using a ball, tried a walk, used Undo and attacked a Ground type with Quick Attack. The [combat checks](tests/opponent.test.js) include an indirect Surf that spares an ally and a Thunder that restores EP to its own user via Conduit at impact.

In an earned Chapter 3 save, one Fault line hit both Pikachu and the beacon. Damage processing used to remove Pikachu first and deal 40 to the beacon. The same attack now deals 20, with later attacks checking protection again. At the start of a defense, an idle Pokémon under a shared type threat can use Auto to spend its turn on a switch that keeps guard. From the same opening, switching Pikachu for Squirtle cost 73 ticks and the beacon survived with 36 of 88 HP. Other lead pairs still lost this test.

The [last round checks](tests/closing-round.test.js) verify that the fifth boundary precedes attacks tied with it. Turn order drops impossible actions and the victory report counts completed rounds of defense. Battle captions disappear as the results open. Separate checks cover switching a large defender out and the [warning about shared weaknesses](preview/weak-lead.png).

## Choosing a partner and treating the party

Lake caught Eevee and brought it to the first Gym. We let Squirtle faint in round two, [paused at the choice](preview/first-gym-choice.png), reloaded and got the same three options. Eevee entered. Pikachu used [one Revive](preview/first-gym-medicine.png) and spent a turn to restore Squirtle to 47 of 94 HP in its ball. [Switching Eevee for Squirtle](preview/first-gym-return.png) took a separate turn and 73 ticks. The staged and public versions passed this test using touch controls and a save earned in the first three chapters.

The [send-out test](tests/replacements.cjs) covers two knockouts from the same move and a Hydro Pump due eight ticks after the first knockout. The [medicine test](tests/party-medicine.cjs) checks both Battle party and Bag, Back, the resting partner’s HP and EP, model visibility and saving. Both ran at seven browser sizes, including 320 × 568 and 568 × 320.

## Rescuing wild Pokémon

The [Whelk Bay briefing](preview/rescue-brief.png) shows Horsea before the battle. At the [gold seal](preview/rescue-seal.png), finish an action to free the Pokémon. Then protect it on the [return trip](preview/rescue-home.png). All eight rescues have named Pokémon, as do the eight escort missions. A rescue adds a sighting to the Pokédex. It never counts as a catch. Mid-battle saves that already have a single seal still use the old win condition.

An early route planner sent Pidgey straight over three missing tiles even though it could only fly three squares in one turn. It had nowhere to land. The planner now checks landings at the end of each turn. On the same map Pidgey crossed the gap in three flights. The [16-mission test](tests/safe-return.mjs) finished all 864 combinations of party, weather and difficulty, including 432 save and load checks with a newly freed Pokémon. The parties won 840 and lost 24.

[Small condition icons](preview/status-field.png) replace three-letter abbreviations on the field. The [party list](preview/status-party.png) shows them beside each partner. Inspect a partner or rival for [the full effect and duration](preview/status-inspect.png). Haste speeds up later turns by 35% and leaves an existing charge on schedule.

The Highwatch Gym replay led to a separate change. Pressing **Auto** during Scyther’s knockout animation now carries through to the replacement decision. Press again before the animation ends to take control. The [browser test](tests/auto-replace.cjs) also covers two fainted partners in a single move and both ways to dismiss a Shiny warning.

## Recognizing a Pokémon by ear

Each base species has a [short original call](src/cries.js), synthesized in the browser. Related partners can share a melody and change voice with evolution. The [sample](preview/pokemon-cries.wav) includes all four starters, Pidgey’s chirp, Ekans’s hiss and the deep rumble of Onix. The [sound test](tests/cries.test.js) checks unique waveforms, start and end points, headroom, mean offset and average signal level. A [Chrome test](tests/cries.cjs) rendered all 151 through a 44.1 kHz mixer. Manual plays leave the game’s Sound setting alone.

Partners replacing a fainted Pokémon now appear in the same [burst of light](preview/ball-entry.png) as a voluntary switch. Evolution plays the new voice when its model appears. Wild encounters announce a visible Shiny or tracked partner before the ordinary lead. The [encounter test](tests/encounter-calls.cjs) checks that reserve Pokémon are quiet, loading does not repeat an encounter and the announcement leaves the turn queue and camera buttons readable in eleven layouts.

## Type matchups in sieges

The two main battles at the [foundry](preview/fort-forge.png) and the [signal tower](preview/fort-signal.png) and three optional requests now use two phases. The first hit that breaks the barrier changes the weather. An opponent can guard the beacon once it is exposed. The game divides the original HP budget between the two targets. [Compare moves](preview/fort-moves-390.png) accounts for type, weather, energy, range and nearby defenders. It opens the normal preview and leaves the player free to walk back or choose another target.

In a phone-sized Chrome replay of Chapter 19, Brook arrived with the six partners raised in the campaign. This run used touch controls throughout the battle with Auto off. Magmar pushed Pikachu out of its [Storm Bolt charge](preview/engine-impact.png). Magneton interrupted Blastoise's Seaquake. Vaporeon came in after Pikachu fainted and [broke the barrier](preview/engine-whirlpool.png), changing Sun to Rain. When [Thunder threatened three partners](preview/engine-thunder.png), Whirlpool [pulled Electrode out of position](preview/engine-interrupt.png). Venusaur used [Vine Whip](preview/engine-vine.png) against Golem's double weakness. Dewgong and Vaporeon finished the beacon. Reloading the [four-round victory](preview/engine-result.png) kept the same level gains and prize.

The [rules test](tests/fort.test.js) compares 1,550 damage projections across both phases. The [browser test](tests/fort.cjs) uses a controlled party for repeatable checks of charging, walking, Undo, a defender fainting during the hit, and a saved battle after the weather shift. The [camera test](tests/movement.cjs) turns through a full orbit around three beacons at four sizes, including 320 × 568. It checks the marker's tap target, nearby legal tiles and clearance from HP bars and controls.

## Choosing a move on a phone

A tap directly over **Burn** on Charizard's Ember row used to open a tooltip. The [full row](preview/charge-charizard.png) now aims the move. The [separate info button](preview/charge-ember.png) works even when the Pokémon lacks energy. The preview still offers tap, hover and keyboard definitions. [Touch tests](tests/move-taps.cjs) select moves by tapping their centers and keywords, including Arc, Leap and Haste. They also check that viewing details and canceling leave the battle unchanged.

I repeated Chapter 19 from the same saved town. The [new preview](preview/charge-storm.png) flagged Flame Burst in seven ticks, and [Turn order](preview/charge-replies.png) also showed Magneton. Later the [Seaquake preview](preview/charge-sea.png) showed that Magneton could interrupt Blastoise six ticks later. This time Blastoise used [Water Gun](preview/charge-change.png) immediately, dealing 59 damage to Magmar for 1 EP. Magneton chose Thunder instead. Auto finished the remaining turns of that replay.

The game checks which opponents could legally interrupt the charge with an instant move. A possible response is an example. The opposing trainer has not committed to it. The check uses the visible battle, existing charges and ordinary recovery between turns. It does not predict a series of new attacks, switches or changes of plan. The [rules tests](tests/charge-replies.test.js) cover timing ties, sleep, stun, fainting, a wall blocking a shove, immunities and a Lum Berry. [Browser tests](tests/charge-replies.cjs) also check that the player can walk into range and interrupt, or cancel without spending the turn.

An [Expert campaign](preview/hall-expert22.png) on the staged copy used Charmander, a landscape phone layout, music and effects. Dawn reached the Commons ending with eight badges after retrying Chapters 15, 21 and 28. The 156 automated campaign runs produced the same battle records as version 21. The new suggestions appear in manual battle.

## Partner attacks and rival trainers

In a fresh public game, I chose Squirtle and moved Pikachu onto the [path behind it](preview/bridge23-step.png). Pikachu [caught Eevee](preview/bridge23-catch.png) and Squirtle used [Surf on Rattata](preview/bridge23-surf.png). The [Turn order suggestion](preview/bridge23-turn.png) survived a reload. I previewed Thunderbolt, canceled and opened it again. The [forecast](preview/bridge23-bolt.png) and [battle history](preview/bridge23-result.png) both showed 29 damage to Rattata and 45 to Pidgey. The [test](tests/partner-bridge.mjs) uses the standard game controls.

[Six browser layouts](tests/teamwork.cjs) covered a constructed two-pool encounter, a save after Surf, four move slots, preview and cancel, Helping Hand, rain, and Solar Beam in the sun. When Arcanine [stepped off the water](preview/partner-dodge.png) the rival warning changed to name only Alakazam. Undo restored both targets. The rival can choose a different move on its turn. The suggestion adds no attack, EP or extra turn.

In the [battle simulations](tests/partner-series.mjs), trainers set up attacks with Surf, Noonday, Hail and Dune wind. Opposing wild Pokémon and Relaxed trainers skip the new coordination. The trainer weighs how many opponents can act before the partner. All 1,056 battles finished, with 921 wins for the player’s side. The parties were chosen to exercise the combinations, so this is a coverage check.

[Chapter 22](tests/simulate.mjs) exposed different landings when both sides fainted at once. The rival now lands before the player sees the choice, and Auto uses the same order. A [separate test](tests/replacements.test.js) checks the landing after reloading. In the [rental tournament](tests/ascent.mjs), the previous Pikachu opening lost to Ren. The test now tries every rental lead. Charizard and Chansey each won, and all four losses preserved the trainer’s own party and money.

In a [staged phone playthrough](preview/hall-commons23.png), Rio picked Pikachu and reached the Commons ending with eight badges after one retry at Chapter 19. This run began before the replacement fix. The campaign simulations and public checks use the corrected build.

## Local soundtrack and volume controls

The [channel test](tests/audio-channels.cjs) measured all four volume controls and the combined audio in Chrome. It isolated the score, battle sounds, Pokémon cries and interface sounds in turn. Music and Effects matched 18% and 72% in both orders. Muting Effects silenced all three fanfares and restored the score. Older two-slider settings preserved their mix, including a muted Effects level. Independent settings survived a reload. In separate playthroughs, a Quick Ball catch and a Thunder Stone evolution both triggered their effects with Music at zero.

[Browser playback checks](tests/music.cjs) covered the 23 Music room selections, nine alternate arrangements, ten viewport sizes and uninterrupted Route 209 playback through the guided River lesson. The [recording test](tests/recordings.cjs) decoded 37 stereo files at 44.1 and 48 kHz and compared both channels across all 33 marked repeats. The [Chapter 32 test](tests/finale.cjs) confirmed that the new phase begins on a 96 BPM beat. The full listening cut changes at 1:30.

## Published checks

[Version 23](https://ptac.rgbknights.com/) passed the [public file check](tests/published.mjs). The 179 game files matched the staged release. All 93 variant model addresses and the retired forms image returned HTML instead of game assets. The [local save upgrade test](tests/release-upgrade.mjs) restored the same party, moves, HP, history and Undo state from eighteen previous releases through version 22. See the [field guide](TACTICS.md#verification) for campaign and battle results.

On version 23, Delta chose Squirtle and reached the [Crown ending on the live site](preview/hall-public23.png) on Standard. The touch playthrough used a phone-sized Chrome window with music and effects enabled, caught Eevee and used Auto in combat after the first throw. It earned eight badges in 32 chapters, retrying the Chapter 22 banner battle once. The public [Surf and Thunderbolt replay](preview/bridge23-result.png) used a separate fresh profile and manual controls.

On version 22, Ivy chose Bulbasaur and reached the [Keepers ending on the public site](preview/hall-public22.png). The Expert run used touch controls in a phone-sized Chrome window with music and effects, caught Eevee and used Auto for combat after the opening throw. Ivy won all 32 chapters without a retry, earned eight badges and recorded 16 partners. This result covers one automated campaign. Difficulty still needs feedback from players.

On version 21, Spark picked Pikachu and reached the [Crown ending on the public site](preview/hall-public21.png). Brook chose Squirtle and reached the [Keepers ending](preview/hall-keepers21.png) in the staged copy. Both phone-sized Chrome runs played with sound and music enabled, caught Eevee, used Auto for combat after the opening throw, and earned eight badges. Each lost once. Spark retried the first siege and Brook retried the Chapter 22 banner battle. The manual rematch described above used a separate copy of Brook's earned save.

On version 20, Moss picked Bulbasaur and reached the [Commons ending on the public site](preview/hall-public20.png) with all eight badges. The phone-sized browser run had music and effects enabled, caught Eevee before handing battles over to Auto and lost the Chapter 3 beacon twice. It cleared the other 31 chapters on the first try.

In the [landscape playthrough](preview/hall-sol20.png) of the version 20 build, Sol chose Charmander and finished all 32 Crown chapters at 844 × 390. Music, effects, cries and motion were enabled. The campaign recovered from two losses, at the beacon in Chapter 3 and the banner in Chapter 22. On the public site, the browser replayed the [new voice controls](tests/cries.cjs), including a post-knockout send-out, a voluntary switch and evolution. [Wild entry calls](tests/encounter-calls.cjs) respected visibility and did not repeat after reloading.

On version 19 Iris chose Pikachu, caught Eevee and reached the [Keepers ending](preview/hall-public19.png) on the public site. The run earned all eight badges and recovered from one defeat in Chapter 19. The browser used a 412 × 892 touch viewport and Auto after the opening encounter.

A [replay](tests/adventure.mjs) of Lake’s original Chapter 28 checkpoint cleared Highwatch Gym in 11 rounds after a single press of Auto. A fresh [phone-sized run with Squirtle](preview/hall-brook19.png) earned all eight badges in the Commons story, with one defeat at Chapter 22. The signed-out public controls also passed the five End Day cancellations, a reload and a single confirmed rest.

On version 18, Lake started with Squirtle, earned eight badges and [finished the Commons route](preview/hall-public18.png) with one defeat in Chapter 22. At Highwatch Gym, Scyther could land a knockout before Auto had taken effect. The public playthrough resumed from the town save, [chose a replacement](preview/highwatch-choice.png) and then used Auto to finish. The separate landscape test with Bulbasaur completed the Keepers ending with two defeats at the Chapter 3 beacon.

On version 17, a fresh signed-out [public playthrough](tests/adventure.mjs) led by Pikachu cleared the Chapter 3 beacon on the first attempt. Sparky reached the [Keepers ending](preview/hall-public17.png) with eight badges, 16 species and nine evolutions after one defeat in Chapter 19. A separate [landscape run](preview/hall-ember17.png) on the staged build used Charmander with full motion at 844 × 390. Ember reached the Crown ending with the same badge, Pokédex and evolution totals after losses in Chapters 3 and 22. Both runs used the controls through Eevee’s capture, Auto for later battles, and exported the final save.

On version 16, a fresh signed-out playthrough with Squirtle as first partner completed the Commons ending using the on-screen controls and Auto. The trainer reached the [Hall of Fame](preview/hall-public.png) with all eight badges and 16 species registered, after one defeat in Chapter 22. Chrome emulated a 412 × 892 touch screen. The test checked the save exported after the ending. This was separate from the three development playthroughs.

We checked [the Music room](preview/music-room.png) in ten browser sizes, including [phone portrait](preview/music-phone.png). All 22 themes and eight night arrangements played. Seeking, switching tracks, pausing and closing the player preserved game preferences and saves.

We traced the title theme through scene jumps, Back, Skip, all five moves and the end of the River lesson. The music kept its place until Chapter 1. We also compared the [opening video](preview/opening.mp4) against the original recording at eleven transitions. All eleven aligned to the same audio sample offset.

[The public game](https://ptac.rgbknights.com/) was checked in fresh, signed-out Chrome sessions. On a touch screen emulated at 390 × 844, a guest cancelled the [End day prompt](preview/end-day-phone.png) five times, then reloaded with the prompt open. The time stayed at day 1, 09:00. One confirmation advanced it to day 2, 07:00. Cancelling at the Centre and reopening the save preserved that time.

A separate guest caught Eevee in an Ultra Ball on Sunbrook Bridge, recalled Charmander for Squirtle and used Auto to finish the mission. From the [results screen](preview/party-victory.png), the guest named Eevee and replaced Thunder Shock with Storm Bolt. Reloading kept the new nickname, catch details and move without granting another reward.

The [opening](preview/opening.mp4) showed real loading progress, the [main menu](preview/main-menu.png) and four scenes leading directly into the guided River lesson. We played all five moves, resumed [a lesson in progress](preview/continue.png), finished the exercise and confirmed that Chapter 1 started with the original team, supplies and first turn. Separate tests covered [Formation](preview/formation.png), [Threats](preview/threats.png), [Surf](preview/surf-preview.png) and [Thunder Shock](preview/chain-preview.png).

Touch emulation covered eight viewport sizes, from 320 × 568 to tablet layouts, including [portrait](preview/main-menu-phone.png) and landscape. Scene controls, reduced motion and camera framing were checked on the public build. These were browser simulations. Physical phones and tablets were not tested.

A local copy of the public release recovered from an interrupted model download. After simulated failures of a model and the game script, Reload game preserved the previous save and Continue resumed the lesson at Thunder Shock. Turns saved by versions 4, 5, 7, 8, 9 and 10 also survived the upgrade, including remapped keys and Undo.

The release test matched 178 static files byte for byte and the HTML entry point with the hosting service's inline script allowed. All 93 retired model addresses and the old variant portrait address returned the game’s HTML fallback. Both public addresses passed the social card, metadata and sitemap checks.

The offline ZIP for that release contained 177 files. It was extracted, checked byte for byte and played with networking disabled. The [packager](tools/package.mjs) writes a SHA-256 checksum alongside each local archive. The gallery, test captures, original Blender files and development tools stay outside both builds.

