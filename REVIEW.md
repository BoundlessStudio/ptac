# Pokémon Tactics 2.1 · Community League and Kanto playtest report

[Public beta](https://ptac.rgbknights.com/?v=2.1) · [Play locally](index.html) · [Full checklist](KANTO_STATUS.html) · [Community League verification](COMMUNITY_SCOPE.md#10--release-evidence) · [Game design](GAME_DESIGN.md) · [Trainer’s guide](TACTICS.md) · [Combat reference](COMBAT.md)

**[Update 41](release/Pokemon-Tactics-Update-41.html) starts a fresh Kanto journey.** Earlier campaigns remain in their original slots. Sound, graphics and accessibility preferences carry over. Recreate older Challenge Cards with the new combat rules.

**[Read the latest story and combat recheck](V2_STORY_REVIEW.md)** for the side-by-side results from Update 41 and Update 43. The sections below preserve earlier playtest results, including runs before Pikachu joined the starter lineup.

## Quick check for beta players

1. Finish or skip Oak’s four opening lessons. Open [Riverbend Gym](https://ptac.rgbknights.com/#c=AgJWofUuhFWQy0orQRCG_7l4knPwwrnJOYJQguIuoGsvEDEiCIKKrlvTJoNJeuyeMQwo6EJc-QA-io_ga_gi-vdMoji1qK6vq_-_psIgiCaBqYPkSttTPWjLTtFH7cDkmZYVNLf1ldbSNb22k6yr5dQm7Y5uyJYaSGFyS2jZkCqbDbR1cp5QQslQFaLOrHFuE-tHXZWROHGmryXTqj809mJBTrSylcine1NRXoZJ1pWUVrqB_SNbiONdMujI4WWe2KynJU_Lcax_2JDd7PX2ydG3Y0xb0p46o48Rl1uKOM2LVmKJipSC3z_cghABA2EMRPer-BGj9oIYW5j1OCZh4gET-IYbYKnsmXguSZ1sNvpPhL81TfSLz67xJ_CkTskY_3CMOezVSMLfU548YBL3mMb0aMPSLBdK_7doaWYtWp7fCO4QMeoI0SrPMcfwOSwjQIsRsp4pme_zf-FpMOqpyCLjkbFYVp9s3Fvxca5YVVW9FcVIlT6conIbe3FOsp9-R1--d5q-QZs) or try the [playable PNG](preview/community/Riverbend-Gym.png) through **Community League → Open Challenge**. The teams are provided. Compare the six starting positions with the [new link preview](assets/pokemon-tactics-community-league-21.jpg).
2. Take one turn, choose **Save & leave** and resume. Win twice and check that one Riverbend Badge appears in the community collection. Campaign money, party HP and the official Badge count should stay unchanged.
3. In a journey, display a favorite partner and an earned community Badge on a Trainer Card. Save the PNG and try importing it as a challenge. It should be declined. Use **Create Challenge** to share an actual match.
4. Open Pokégear. Accept an invitation and follow the route. Check that an unfinished route still has to be crossed. Look for Oak’s advice after changing the party.
5. On a phone, rotate while choosing a replacement. Leave the game briefly, return and confirm the same choice. Report the device, browser, screen orientation and last action if the screen stops responding.

The [public checks](tests/live.mjs) compared the deployed files with the candidate and followed a new game through the first lesson. The [metadata checks](tests/sharing.mjs) compared the new image and sharing tags at both public addresses. Changing the page URL helps with cached previews. Existing messages can retain old images.

The first follow-up fixed two issues. Releasing a partner before a featured PC slot could change the Trainer Card lineup. Confirming an old forfeit dialog in another tab could erase a newer Community League turn. The [PC checks](tests/pc-safety.cjs) and [two-tab test](tests/community-tabs.mjs) cover both fixes.

## Campaign review with Pikachu

[Open the interactive review](CAMPAIGN_REVIEW.html) to compare the first Gym with each starter and meadow partner, inspect eight browser journeys and replay the Pokémon Tower comparison. It works offline. All four starters reached Champion, and all three organization endings occurred. Six journeys used public builds and two used local builds. The first three ran before Pikachu joined the starter list.

**The main risk for new players is knowing when to change their team.** In Standard, just one of 256 small parties earned the Volcano Badge on its first direct attempt. The Gym trainer stopped 207 of them. A free change of moves or lineup raised the total to 35. Trying two wild expeditions before preparing raised it to 169. These are results from Auto, including the effect of additional experience and catches. The test cannot tell us whether human players enjoy that difficulty.

| Stop | What happened | What a tester can try |
| --- | --- | --- |
| [Viridian City](tests/kanto-first-recovery.mjs) | Of 2,880 solo starts without money or balls, 1,364 came home without a catch on outing one. All those trainers recovered both missed partners from Oak. | On a phone, choose **Explore city**. Choose **Catch a partner with Oak** twice. The [recovery guide](CAMPAIGN_REVIEW.html#solo) shows the buttons. |
| [Cinnabar Island](tests/kanto-cinnabar.mjs) | In a separate Rain Dance trial, 40 of 256 earned the Badge on the first attempt and 237 had it by the second. We carried all 19 remaining saves forward. Nine won after one more expedition and all 19 within four. | Read the trainer’s advice before entering. Try Rain Dance or follow the Cerulean City lead for Psyduck. |
| [Vermilion City](tests/kanto-surge-options.mjs) | An early Squirtle team went from zero wins in 256 trials to 36 after relearning Mud Shot. On the Diglett trail, 79 caught one immediately and 254 by the eighth outing. The two remaining teams caught Diglett on outings nine and ten. Each won its next match. | Look for the Electric immunity. Try switching and see whether the player understands the difference between receiving a clue and seeing a Pokémon. |
| [Pokémon Tower](tests/kanto-quiet-floor.mjs) | Volt lost twelve times with four partners. A Route 9 Machoke made five. Volt then won in three rounds. In 256 paired trials on Standard without held items, the original team won 53 times and the larger team won 136. Using Type matchups raised the latter to 148. | After a loss, look for the open party slot. The game can now offer a useful stored partner or a reachable trail and a relevant move. |
| [Victory Road](tests/kanto-summit-sixth.mjs) | Ember lost nine times with five partners. On a copy of the first loss, we caught Voltorb in Saffron. The same Standard team won 61 of 256 trials with it in storage, 175 with it in reserve and 206 after evolving it into Electrode. | Look beyond the first three opponents. Thunderbolt hits the rival’s Gyarados and Blastoise hard. Save it for them and switch away from Rhydon. |
| [Indigo Plateau](tests/league-advice.cjs) | A Bulbasaur team changed its lineup after repeated Championship losses and won with Electrode. The same hint opens an owned partner’s record when available. | Check the moves on both sides. A partner that resists the last hit can still be weak to another move. |

The [follow-up tests](tests/kanto-gym-followup.mjs) retained actual inventory, clock, levels and capture results. Every additional match, including a defeat, went through the save loader. They establish a way forward in those saves. A player can still decide that a long hunt is too frustrating. Ask about that before tuning catch rates. We left the rates unchanged.

### Can a solo trainer recover without cash?

Yes. The [opening recovery test](tests/kanto-first-recovery.mjs) took each starter through 120 seeds, three difficulties and two Auto Catch choices. The trainer skipped all four lessons, sold every ball and spent the full balance at the Viridian Mart. The next expedition supplied three loan balls. Oak’s Pidgey helped without taking a permanent spot in the party.

We tried two paths from each unsuccessful first return. On one, the player went back to Oak and finished both missed lessons. All 1,364 saves produced a three-partner team without spending a coin, a ball or a game hour. The [browser check](tests/kanto-solo-ui.mjs) imported a Bulbasaur blackout, finished both catches and reloaded in Chromium landscape, WebKit portrait and Firefox desktop. Farfetch’d remained pinned.

On the other path, the player kept hunting. Both Auto Catch choices kept a new partner on the first attempt in 758 of 1,440 runs. With Unregistered, 90% had a second partner by outing five. Sticking with the originally advertised species on Tracked & Shiny took ten outings to reach that point. All 14 saves still searching after 24 trips had pinned Farfetch’d. Oak’s two lessons were still available and worked in all 14. The longest hunt took 65 trips. These are repeated simulations of an extreme starting position. Ask testers whether the free alternative is easy to find after one defeat.

### What helped on Victory Road?

[Ember’s public journey](CAMPAIGN_REVIEW.html#summit) started on a phone layout in WebKit. Charmander, Pidgey and Rattata went straight to Cinnabar. After a defeat, the player caught Psyduck in Cerulean City, used Run and won both Gym fights. Tangela joined later. With five partners and extra training, the team eventually won on Victory Road with Golduck in front. It proceeded to win the League on the first try. The run took 83 battles after the four lessons.

We replayed the [boulder puzzle checkpoint](tests/kanto-summit-entry.mjs), beat the gate in two rounds and used the same Viridian Center. The clock, team, money and original nine-round loss matched. Our [lead and item comparison](tests/kanto-summit-gear.mjs) held the team at its original levels. With no held items, Tangela in front won 46 of 256 Standard trials. Golduck won 20. Distributing five items from the Bag produced 42 and 18 wins respectively. Switching leads alone didn’t reproduce the later win reliably.

The sixth-slot test used a separate continuation from that first loss. Voltorb joined on the second Saffron expedition at level 45 with Thunderbolt. All three teams kept the same progress from those expeditions. Voltorb and Electrode used the same moves. On Expert, the five won 24 of 256 trials, the six with Voltorb won 133, and the six with Electrode won 193. Across three difficulties, the two comparisons covered 6,912 battles and 211,029 turns. Ask testers whether they notice the empty party slot and can find a useful partner without help.

### Progression, saves and feedback

- [Route checks](tests/kanto-orders.mjs) covered 20,160 starter and Gym-order combinations with simulated outcomes. The [skip cases](tests/kanto-skips.mjs) returned from all 1,152 openings, including 576 practice teams with a loan. The [recovery checks](tests/campaign-recovery.mjs) interrupted 756 journeys, produced 24,948 ordinary losses and 3,780 League losses, and exercised 99,792 reloads.
- [Real battles](tests/kanto-itineraries.mjs) completed all 168 itineraries in 13,327 battles and 225,462 turns. The [Silph trials](tests/kanto-routes.mjs) won 32 championships, one per starter and possible Badge count at the takeover. These test groups overlap in what they cover.
- [Wild play](tests/kanto-wild-sweep.mjs) covered 5,088 encounters, 53 habitats, 59,062 wild turns, six instincts, 196 moves and 796 reloads. The checks flagged no skipped detour, repeat loop or premature wake. Only the chosen species appears for the second catch. Ordinary wild groups can respond from their first turn.
- [Saved games](tests/kanto-backups.mjs) reopened all 128 earlier Kanto checkpoints and 211 Community League checkpoints. The newer set included 55 active fights, 20 Tower states and 316 decisions. Six decisions changed after [Earthquake](tests/kanto-earthquake.test.js) stopped damaging its user. Grounded teammates still need to move clear.
- [Pokégear and party care](tests/kanto-inbox.cjs) name unread messages and explain conditions on touch screens. [Desktop](tests/kanto-mouse.cjs) adds hover and keyboard access. [City navigation](tests/kanto-city.cjs) retains the map view on return. The [rotation test](tests/kanto-rotation.cjs) checks the first visible frame.
- The [2.1 upgrade check](tests/kanto-beta-upgrade.mjs) switched the active site files on one test origin, with the previous script still in cache. Chromium, Firefox and WebKit resumed on the same player decision and resolved an interrupted opponent attack once. The [full Pokédex save](tests/portable-journey.mjs) crossed five fresh profiles from the extracted ZIP through three web profiles and back to the offline build. All five retained 151 caught, 94 partners and eight Badges.
- All 752 rules tests passed. The Kanto modules measured by `npm run test:kanto:coverage` reached 100% of lines, 96.64% of branches and 99.55% of functions. The [battle matrix](tests/battle-stress.mjs) played 22,464 combinations and two extra probes across 403,271 turns, including 11,156 switches, 4,237 throws, 4,182 charges, 1,118 recharges and 38,680 reloads. The [Pokédex run](tests/battle-collection.mjs) finished all five collection strategies across 411 fights.
- The [Skirmish settings test](tests/battle-settings.mjs) played all 539,136 setups. It covered 13 objectives, all 151 species on both sides and every one of the 257 moves. All battles finished within 46 rounds. Across 9,911,158 turns the test reloaded 912,689 times. The final build uses the same 74 test and game source files for this simulation.
- The [Championship music check](tests/finale.cjs) followed two full journeys to the final opponent. The key changed on the beat when the rival had two partners left, both when the count dropped from three and when a double knockout took it directly from four. Both fights reached victory music once.
- All [141 deliberate faults](tests/battle-faults.mjs) triggered at least one test. The [Community League match matrix](tests/community-matrix.mjs) covered 7,488 combinations of field, objective, strategy and active limit. A public Pikachu journey went on to collect all 151 species, finish 78 requests and visit all 59 stops.

## Where to start a playtest

1. Pick one starter. Try losing the first duel. Oak should heal the team and send you to Route 1. Catch Pidgey, then choose the tracks of Rattata or Bellsprout. The relay should teach switching with two on the field and one in reserve.
2. In a second slot, skip one or both captures. Oak lends only the missing relay partners. Visit Viridian City to catch the missed partners. Replaying a lesson must never award a second catch.
3. Try an early expedition. After a catch, compare [Oak’s advice](preview/kanto/home.png) and the [return summary](preview/kanto/guide/wild-return.webp). Try returning or playing on. A win keeps the catch and earns rewards. Run keeps the catch and costs one hour. A blackout releases the expedition’s catches.
4. Check the [Move Reminder](preview/kanto/guide/move-reminder.webp), then [choose a Gym](preview/kanto/gyms.png). Pick a Leader far from Viridian. Check the route, travel there, save, reload and complete the trainee and Leader encounters. The Forest is optional.
5. At Mt. Moon, make one choice and look for the consequence at the Hideout or Silph Co. At Silph, read the permanent commitment before confirming. The chosen group can reach 40. The other two cap at 39.
6. Compare all five opposing lineups at Indigo Plateau. Take a loss after an Elite Four win and inspect the party, items and money. The next attempt starts at Lorelei with the original resources. On winning, compare the Hall of Fame with the team you actually used.
7. Return for a second legendary encounter, defend the title and try the Tower. Check that the Tower gives a choice of one eligible recruit or the cash prize. No rental gear should enter the Bag.

When reporting a problem, include the starter, number of Badges, difficulty, location, opponent, move and device orientation. A save exported just before the issue helps reproduce the exact battle.

## The refinement pass

All eleven reported issues have focused checks. Use the [review index](KANTO_STATUS.html) to filter them by priority and open the relevant tests. This section records the local 2.0 checkpoint with 59 destinations, 71 connections and 78 optional requests. The 2.1 findings above include the fourth starter and the latest combat tests.

| Test | What the check establishes |
| --- | --- |
| [Collection capacity](tests/capacity.test.js) and [browser storage](tests/capacity.cjs) | Stop before a 5,001st addition. Exercise manual and automatic catches, multiple simultaneous rewards, pending choices, Tower transfers, reserved space, full storage and failed writes. Round-trip a 5,000-partner backup over two million bytes. |
| [Returning players](tests/art-upgrade.mjs) | A browser that had cached both atlas sizes and the old cast could reuse them in Kanto. The hosted game and stylesheet now request the updated files by checksum. The repeat test kept the older images in the cache. |
| [Two tabs](tests/slot-races.cjs) | A stale browser tab could replace a newer journey. The repeat test on three screen sizes exported the paused game, kept a copy in a second slot and loaded the other tab’s latest save. A change during the confirmation stopped all five pending operations. [Overlapping starter choices](tests/two-windows.mjs) kept the first journey and allowed a second copy in Chrome, Firefox and WebKit. |
| [Backup continuations](tests/kanto-backups.mjs) | Replay 128 distinct snapshots from local automated journeys. These include all three starters and endings, 41 starts without a Badge, 50 saves with the title and 20 Tower states. Check identical restoration and repeat 163 decisions across 28 unfinished fights. |
| [Live forecasts](tests/oak-forecast.test.js) | Check legal advice for all 151 species and compare it with actual combat. The [browser test](tests/ask-oak.cjs) includes the second target of Thunderbolt. Opening the preview costs no turn. |
| [Rewards and opening](tests/kanto-refinements.test.js) | Choose either fossil or either Dojo partner from zero through eight Badges. Check resale after rest, discounts in either order, a single marked catch, berries with extra partners, legal Oak advice, the Cut exit and the documented habitats. |
| [Progression](tests/kanto-progression.test.js) | Check early wild levels and moves, rival and Rocket growth, identity, known moves and status changes across the Badge circuit. Hidden obsolete groups can refresh. A [previously shown lineup](tests/indigo-plan.test.js) remains fixed on reload. |
| [All 15 ranks](tests/kanto-milestones.test.js) | Check every reward at the point the trainer qualifies, including each item in a pack and crossing two ranks at once. [After a reload](tests/kanto-milestones.cjs) the unvisited Mt. Moon revealed all ten possible species at eight Research points. |
| [Party planning](tests/indigo-plan.cjs) | Compare attack sets before the League. Test pending selections, individual undo, cancellation, two of one species, keyboard, touch, confirmation and save. Once the League starts, the team stays locked. |
| [Every Skirmish setting](tests/battle-settings.mjs) | Across the seven selectors, all 539,136 combinations finished in at most 46 rounds. These include 41,472 per objective. The simulations played 9,947,200 turns, switched 178,418 times and reloaded 912,536 times. Every Pokémon appeared on both sides and all 257 moves were used. |
| [Battlefield combinations](tests/battle-stress.mjs) | Play all 22,464 prescribed cases with all 151 species. Including two extra probes, the runner played 404,378 turns with 11,262 switches, 4,239 throws and 38,659 reloads. It selected moves with a charge 4,172 times and moves with a recharge 1,131 times. |
| [Mobile lifecycle](tests/phone-lifecycle.cjs) | Rotate, hide, freeze and resume during aiming, replacement, catching and dialogue. Compact mode adds 54–62 CSS pixels of playable height in portrait and 21 in landscape in the measured viewports. |
| [Accessible controls](tests/accessibility.cjs) and [map pins](tests/atlas-targets.cjs) | Axe found no automated violations in 16 tested views after fixes to the title, map, skills, party and Music Room. The map check sampled the center and eight points around each of 20,034 targets across 11 layouts. These checks complement keyboard and touch play. A real screen reader playthrough remains unverified. |
| [Opening recovery](tests/opening-recovery.mjs) | Interrupt the hosted model or offline script, retry a transient failure once and keep Reload visible if it fails again. An interrupted game bundle also resumes the same saved lesson. |

At the local 2.0 checkpoint, all 650 automated rules tests passed. Across 34 test files, the [deliberate fault checks](tests/battle-faults.mjs) detected all 110 changes, including a misplaced capture limit, a forbidden switch and an incorrect matchup recommendation. The instrumented [campaign modules](package.json) reached 100% line, 96.38% branch and 99.76% function coverage. The [combat suite](COMBAT.md) reached 100% line, 97.16% branch and 98.35% function coverage across its selected modules. These figures measure the code exercised by the checks. They cannot exclude all bugs.

### Compare the Kanto battlefields

The [offline field review](preview/kanto/field-review.html) groups 194 story, branch, League and wild encounter cases into 99 distinct settings on 48 tactical layouts. Try Diglett’s Cave, then use **Same layout** to open the Rocket Hideout. The paths match. The rock walls give way to storage crates, electric lighting and a night skyline. Compare day and night or desktop, portrait and landscape. The [gallery check](tests/field-review.mjs) reads all 594 images without a connection and checks the controls at seven sizes.

The [scenery check](tests/kanto-scenes.cjs) sampled 4,752 views across four headings, two lighting conditions, two zooms and three viewports. The [terrain check](tests/terrain-views.cjs) sampled 7,659 views across the three graphics settings for holes in the ground.

## First three-starter campaign benchmark

Before the fourth starter, we checked all 5,040 orders of the first seven Leaders with three starters and three difficulties. The [interactive balance report](KANTO_BALANCE.html) is generated separately for the current roster. The pilot branches from earned saves, so each shared fight counts once. Every path beat Giovanni, the Elite Four and the Champion. The three Silph commitments each finished 15,120 times. Retries count toward the totals. Human first-attempt win rates remain unknown.

| Difficulty | Titles | Battles | Turns | Defeats | Paths that changed plans |
| --- | ---: | ---: | ---: | ---: | ---: |
| Relaxed | 15,120 | 358,504 | 6,492,629 | 8,961 | 0 |
| Standard | 15,120 | 528,437 | 8,700,695 | 51,327 | 7 |
| Expert | 15,120 | 583,494 | 9,338,582 | 59,491 | 10 |
| **Total** | **45,360** | **1,470,435** | **24,531,906** | **119,779** | **17** |

The [results checker](tests/kanto-results.mjs) verifies the mandatory wins and records each change of plan. The report runs offline and supports filtering and CSV export. Include the Pokémon Tower rival alongside the four targeted fights below when comparing the pilot’s experience with player feedback.

## What the simulations covered

| Question | Evidence |
| --- | --- |
| Can all seven early Leaders be first? | [Order check](tests/kanto-orders.mjs) walked all 5,040 orders with each starter. It settled 82,194 trainer and Leader transitions, checking 147 starter, Leader and Badge-count combinations with save validation. This test supplies victories to isolate progression. |
| Do the scaled Gyms keep their identity? | [Lineup checks](tests/kanto-lineups.test.js) inspected all 108 trainer, Leader and rematch teams. Every team has distinct species, four different moves and a damaging option per partner. Every Leader’s ace carries the signature TM move. |
| Must the investigation follow a single route? | [Independent Rocket paths](tests/kanto-routes.mjs) exercised 288 combinations of evidence order, Hideout timing, starter and Badge count, settling 11,520 missions and restoring 1,152 saves. A separate set of 24 campaigns played 1,792 battles in 29,736 turns. All became Champion, including the runs that cleared Silph Co. before their first Badge. |
| Can the teams actually win? | [Variable campaigns](tests/kanto-itineraries.mjs) reached 126 championships in 9,945 real battles and 173,024 turns. They covered all 882 combinations of starter, meadow partner, difficulty, Leader and non-final Gym position, using 126 seeds and 42 complete orders. |
| Does party management change the outcome? | The [fixed-seed comparison](tests/battle-campaigns.mjs) reached 135 championships across five play styles, three starters, three difficulties and three commitments. It played 9,724 battles in 166,864 turns. |
| Can a skipped lesson strand the player? | [864 openings](tests/kanto-skips.mjs) covered all 16 skip patterns, both meadow choices, every starter, all difficulties and three seeds. All reached Viridian. The 432 relay practices used 432 temporary partners in total. |
| Can each cause finish the postgame? | [Three full journeys](tests/campaign.mjs) cleared 44 story encounters and 78 requests each, then defended the title. The Research, Rescue and League runs used 157, 187 and 187 battles respectively. |
| Can one player complete the Pokédex? | [Five collecting strategies](tests/battle-collection.mjs) resumed independent copies of one earned Champion save. Each reached 151/151 without trading, with 434 additional battles combined. Chrome checked the last throw, Run, a single diploma and the Shiny Charm after reloading. |
| Can the game reuse a reward or misreport a sighting? | [Expedition checks](tests/expedition-matrix.mjs) exercised 1,892,736 plans, 634 habitat and species combinations, and 500 consecutive returns with reloads. The seeded natural sample still produced 498 shinies among 250,219 Pokémon and 1,008 with the Charm. |
| What about the Tower and practice modes? | [Settlement checks](tests/tower-matrix.mjs) exercised 6,480 runs covering 77,760 floors. [Rental battles](tests/battle-rentals.mjs) ran 23,472 Tower openings and 2,880 tournament openings, including uneven and fainted squads. Skirmish and Sandbox returned to the saved campaign. |

A [second sample](tests/odds.mjs) checked 100,000 expeditions per habitat. Of the 5.3 million groups, 530,637 had a rare trail (10.012%). The lowest local rate was 9.780% on Route 5 and the highest was 10.206% in the Safari Zone. The test also made 100,000 actual throws. An average displayed chance of 68.198% gave 68,264 successes.

### The rental Tower

The [automated rental pilot](tests/tower-balance.mjs) played each of the 30 ordered pairs in 12 drafts. Another 250 runs picked rentals by their matchups. The pilot can see the next opponents, recruit, heal and switch. It gets no retry after a lost battle.

| Rental selection | Starts | Floor 1 | Floor 4 | Floor 7 | Floor 8 | Floor 12 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| All ordered pairs | 360 | 354 | 181 | 80 | 20 | 7 |
| Chosen by matchup | 250 | 250 | 133 | 71 | 13 | 3 |

Only 33 of the 151 runs that reached floor eight earned its recovery break. Check that players see the next opponents, know which rentals to rest, and understand when the partial heal happens. These results come from one automated strategy with different drafts. They do not justify a difficulty change on their own.

In [draft 535](tests/ascent.mjs), Aerodactyl and Nidoking reached the final floor but lost to Mewtwo. Starting with Aerodactyl and Gengar instead won the same Tower in 188 turns. Both paths now check save validity between turns. The [color check](tests/tower-matrix.mjs) counted 202 shiny opponents among 100,000 eligible encounters and 408 with the Charm on the same seeds.

Both [packaged climbs](tests/tower-playthrough.mjs) started during *A patrol at dusk*. The desktop run kept Dragonite and the touch run kept Starmie. Both arrived at level 51. Testing eleven checkpoints per run through [five fresh browser profiles](tests/portable-journey.mjs) gave 110 transfers. The original patrol resumed at tick 31 with 7,682 ₽, the same active Pokémon and one new partner waiting until the next battle.

### Where players needed another attempt

The varied runs included retries, defeats and tactical changes. The counts below include repeat fights by the same trainer. They describe automated decisions, so they cannot estimate a human player’s chance of winning.

| Fight | Defeats / attempts | What to watch |
| --- | --- | --- |
| Rival at the League | 196 / 322 | Does the trainer save enough healing for the fifth opponent and change starters between matches? |
| Lt. Surge | 80 / 206 | Does the player notice Ground coverage and Speed changes before deployment? |
| Rival at Victory Road | 97 / 223 | Does the player check the rival’s evolved starter and reserve coverage? |
| Blaine | 77 / 203 | Is the benefit of changing the weather clear? |

The [private playtest kit](tools/kanto-playtest.mjs) lets a tester open all four fights at each difficulty without overwriting a campaign. Each sample comes from a finished run with Squirtle, Bellsprout and the Rescue commitment. The current 2.1 kit uses runs of 53 battles on Relaxed, 65 on Standard and 64 on Expert. The course, seed and starting picks match. Captures, supplies, levels, weather and injuries reflect each run. The Championship begins immediately after Lance. [Run the check](tests/kanto-playtest.mjs) with `npm run test:kanto:playtest` after packaging.

Check all four with human players. These are encounter attempts by automated trainers, including repeated losses. A simulation reaching the title cannot establish how fair or understandable the encounter feels.

The [Vermilion opening](tests/gate-opening.test.js) exposed a first-turn loss after a fast enemy jumped behind both defenders. Formation now permits a defender to occupy the escape square. Replaying the same Expert campaign succeeded without changing the opposing squad, the rewards or the test strategy.

When Misty was the seventh Gym, five Expert routes with Squirtle failed after 16 attempts. On one team, Thunder Punch could hurt every opponent. Every one could hit Golem for four times normal damage. The game now avoids recommending a lead with that exposure and checks each opponent for a safe answer. [Oak’s warning](preview/kanto/verification/misty-retry-390.png) names the exposed partner. The [original Expert route](tests/misty-advice.cjs) found Voltorb on Route 5 and won on its fourth attempt with Electrode in the party. All five routes reached Champion without changing Misty’s team, terrain or stats.

The [alternate plan check](tests/kanto-adapt.test.js) also separates searching from deploying. A Bulbasaur team took six field trips looking for Butterfree in Viridian Forest. The trainer caught Butterfree and kept the original lineup for the winning League attempt. The report records the training without counting a team change.

At Victory Road, one Expert party with Venusaur, Gyarados, Raticate, Fearow, Nidoking and Pidgeot lost 16 times with its old moves. Using the optional [Indigo plan](preview/kanto/guide/indigo-plan.webp) after the second loss, the same route won on the third attempt. For the Gym-order sweep, the report distinguishes orders where the first plan failed and the alternate plan won. A completed path still has to win every required battle.

A second Expert trainer took Koga first, then Misty, Sabrina, Lt. Surge, Brock, Erika and Blaine. A fixed party failed to win the League in 18 runs. The [replay](tests/league-advice.cjs) followed the [loss screen](preview/kanto/verification/league-advice-390.png) after the third loss. It caught Electrode at the Power Plant and won the fourth run using the same difficulty. That recommendation accounts for the opposing reserves. A suitable partner already in the PC gets priority. No opponent stats or encounter odds changed.

In Vermilion Gym training, a nearly fainted Magnemite held off Venusaur and Golem until nightfall. Steel blocked Poison and Levitate blocked Ground. [Oak now checks for a usable Revive](tests/coverage-rescue.test.js) when every survivor lacks a damaging answer. On the same Expert path the trainer recovered Seaking, used Water Gun and won in round ten. A Standard path used Tentacruel instead and won in round eleven. Neither change adds a move or bypasses immunities.

### A complete run on a phone layout

Rin chose Squirtle and Bellsprout. The automated [Chrome playthrough](tests/adventure.mjs) used the normal touch controls in a 390 × 844 viewport. One reload after Erika stalled while loading models. After a fix to retry asset loads and keep the error message visible, the run continued from its own checkpoint. It reached the [Rescue ending](preview/kanto/verification/champion.png) on day 23, cleared all 78 requests, visited all 59 places and defended the title. Research and League reached 39 and Rescue reached 40.

At that point the trainer had registered 37 species. After 64 more expeditions, Snorlax completed [all 151 entries](preview/kanto/verification/complete-kanto.png). The [Shiny Charm](preview/kanto/verification/shiny-charm.png) and [diploma](preview/kanto/verification/trainer-diploma.png) were available. The player owned 97 Pokémon at the end, since evolving one partner can register several species.

The [transfer check](tests/portable-journey.mjs) took 14 checkpoints, from the rival lesson through the title, through five profiles. Each imported, reloaded and exported the game. The chain ran from offline Chrome through Firefox, portrait WebKit and landscape Chrome, then back to a different offline Chrome profile. We repeated those five transfers for the completed Pokédex. Eight stages from Fern’s journey included all four field puzzles, Silph Co. and the League. Fern’s completed collection added a ninth save. Including the 22 Tower checkpoints above, all **230 transfers of 46 saved games** passed.

### A second route in landscape

Sol chose Charmander, postponed the Route 1 catches and practiced the relay with two of Oak’s Pokémon on loan. The [return trip](preview/kanto/verification/webkit-late-offer-2.png) recovered both missed lessons. Sol chose [Blaine first](preview/kanto/verification/webkit-gym6-turn.png), then challenged Lt. Surge, Sabrina, Brock, Koga, Erika, [Misty](preview/kanto/verification/webkit-gym1-turn.png) and Giovanni.

This run earned the [title](preview/kanto/verification/webkit-champion.png), completed 78 requests across 59 destinations and registered 36 species. After a [loss to Mew](preview/kanto/verification/webkit-legend151b-result-0.png), Sol finished recruiting all five legendaries. A first defense of the title ended in defeat. Gyarados, Mewtwo, Slowbro, Electabuzz, Lapras and Starmie [won the rematch](preview/kanto/verification/webkit-league4-result-1.png) in four rounds. WebKit 26 handled 4,811 simulated inputs and 172 battles in an 844 × 390 touch viewport. The portrait check sampled 18,869 Pokémon and 1,831 people across 48 screen arrangements.

The [first capture of the relay](preview/kanto/verification/webkit-relay.png) shown here comes from a retest. On the original run, changing quality on the title screen left the 3D scene blank until the first reload in Windows WebKit. A single image copy after each resize restored one frame, but the scene stayed frozen. The Windows WebKit renderer now copies a pixel at the end of each frame to keep the visible picture current. Other tested browsers need no copy.

The [screen comparison](tests/render-resize.mjs) measures what reached the screen. All three engines showed terrain and models through four graphics settings changes and two rotations of the phone. Moving the camera changed 38–51% of the frame while preserving the [aim](preview/kanto/verification/webkit-battle-844.png) and the [forecast from the other side](preview/kanto/verification/webkit-battle-rotate-844.png). The [Pokédex portrait](preview/kanto/verification/webkit-dex-390.png) also [rotated](preview/kanto/verification/webkit-dex-rotate-390.png) on command.

### What the Expert run revealed

Fern chose Bulbasaur and Bellsprout and fought [Sabrina first](preview/kanto/verification/fern-gym5-turn.png). A team with Seaking, Weepinbell, Shellder, Pidgeot, Venusaur and Gyarados took six attempts at the Silph Co. transmitter. The same team reached the Championship four times, winning on the fourth attempt after 100 battles across the journey. The [Research ending](preview/kanto/verification/fern-champion.png) on day 37 remembered the pursuit at Mt. Moon, Fern’s choice at Silph and the six partners that actually won.

The third defeat exposed a weak recommendation. Caterpie, Metapod and Butterfree had tied on type coverage and the first species in the habitat list won. The advice now considers attack power and the matching physical or special stat. A [regression](tests/kanto-counters.test.js) checks Butterfree’s Swarm and Electroweb before Surf, then Electrode’s Thunder and Abyss when the Power Plant is reachable. It also distinguishes the stronger of two PC partners with the same species and moves.

A [replay of the original file](tests/champion-counter.mjs) reproduced the first defeat in six rounds. [Firefox desktop](preview/kanto/verification/league-retry-1360.png), [Chrome portrait](preview/kanto/verification/league-retry-320.png) and [WebKit landscape](preview/kanto/verification/league-retry-844.png) showed the two moves and their targets. The Pokédex button opened Electrode. Returning and reloading the saved game preserved the journey.

Fern’s [Silph Co. investigation](preview/kanto/verification/fern-takeover-turn.png) led to a postgame with all 78 requests complete, 59 places visited and all five legendary partners. A third try at the rematch secured a title defense. Starting with 36 registrations, 61 more expeditions brought the [Pokédex to 151](preview/kanto/verification/fern-complete-kanto.png). The [Charm](preview/kanto/verification/fern-shiny-charm.png) and [downloaded diploma](preview/kanto/verification/fern-trainer-diploma.png) worked on day 100. The Firefox run covered 266 battles and 6,669 automated inputs. The final PC and party contained 100 partners.

### Restoring an interrupted picture

Pikachu aimed [Thunderbolt at Rattata](preview/kanto/verification/graphics-before.png) for 23 damage. With the WebGL context taken away, the [recovery message](preview/kanto/verification/graphics-paused.png) blocked Confirm and offered a backup. After recovery, [the same forecast](preview/kanto/verification/graphics-after.png) was active. [The test](tests/graphics-recovery.cjs) covers three screen sizes and graphics settings, alternate manual reload, switching to another field and losing the separate Pokédex context. Former geometry and image handles are released before the phone restores graphics.

### Resuming on Android

In 2.1 a fresh Android 15 emulator running the offline build in a debug WebView reported a five-second focus timeout. This happened on the first rotation and backgrounding of the Challenge Card preview while the host also ran simulations. The cause remains unknown. The draft survived restarting the test app. Separate and combined retries succeeded on the preview and in a match. Saving and resuming worked, and switching to Charizard still worked after rotating and leaving the app with the switch dialog open.

A fresh Android 15 WebView emulator briefly reported portrait dimensions when returning to a landscape attack preview. The camera stayed stretched even though the forecast and health bars kept the correct information. The game now measures the visible canvas again during the transition. The [original aim](preview/kanto/verification/23-resumed-before.png) and [resumed aim](preview/kanto/verification/23-resumed.png) match. Tackle took Squirtle from 78 HP to 54 as predicted.

Fern switched apps during dialogue and a Poké Ball forecast, then rotated the [landscape forecast](preview/kanto/verification/44-resume.png) back to [portrait](preview/kanto/verification/45-back-portrait.png). Pidgey still had 43 HP with a 46% catch chance. It broke free and was caught after more practice. Skipping the other catch brought Oak’s loaned Rattata into the relay. The [portrait switch](preview/kanto/verification/70-check-portrait.png) kept the same [64-tick cost](preview/kanto/verification/70-ready.png) after rotation and suspension. Rattata [took Charmander’s tile](preview/kanto/verification/71-field.png). After a forced stop, Continue restored the [same active turn](preview/kanto/verification/74-loaded.png), including Oak’s next instruction. This run used packaged game files in a network-disabled test harness.

## Earlier playtest findings

The following field notes preserve how the first build exposed problems. Its encounter samples predate the current progression and scenery.

Two of the original 126 paths stalled. A short Grass-heavy party repeatedly lost a new catch before the Route 22 rival fight. Another team relied on a Water-weak Nidoking against Misty. Following the same advice shown to the player resolved both. One used Run to keep Poliwrath. The other tracked Voltorb. The revised runs use the existing catch rates, encounter tables and Gym teams.

One later test player went to a Pokémon Center to heal and searched for Voltorb in the wrong town. Its Grass-heavy party lost to the Victory Road rival 16 times. The [simulator](tests/kanto-scouting.mjs) now verifies the requested habitat both before and after revealing a group. The original route caught Dugtrio in Diglett’s Cave, beat the rival in three rounds and won the title. A second route caught Meowth and Voltorb on Route 5 and also became Champion. Both used the original encounter rates and opponent teams.

The [Victory Road results](preview/kanto/guide/rival-reserves.webp) now flag a dangerous reserve when at least half the party lacks protection and nobody has a safe answer. [Browser tests](tests/rival-retry.cjs) followed both recommendations with a full team. Tracking survived reload and a PC swap replaced only the chosen slot.

In a landscape WebKit run, Juniper reached the level 35 cap with three Water types and a Pidgeot. Twelve attempts with different leads failed against Lt. Surge. After reopening the save and losing once more, the trainer followed the [Pokédex suggestion](preview/kanto/surge-advice.png). Diglett joined on the second expedition and took the lead. The team [won in four rounds](preview/kanto/surge-retry.png). The test kept every loss, spent item and failed throw.

One touch playthrough lost the postgame Power Plant defense nine times before the beacon survived. Three opponents can use Thunder. Jenny now tells the player how to halve the damage and why a Ground type can hold the position. This changes the briefing only.

## Browser and battlefield checks on the first build

![A title defense in Champion’s Court with a team drawn from the party and PC](preview/kanto/defense.png)

The [browser journey](tests/adventure.mjs) uses the visible controls, reads the resulting saves and resumes through Continue. Chrome reached Champion on desktop and in both phone orientations. Desktop and portrait runs also cleared all 77 requests and visited all 59 destinations. The PC was used to bring Mew, Mewtwo and Zapdos into a second title defense. A Firefox Expert playthrough started with Bulbasaur, beat Lt. Surge first and reached the [Rescue ending](preview/kanto/rescue-ending.png) on day 17. The first League run ended at the rival. The trainer completed six expeditions before returning to Lorelei and winning all five fights. A separate Firefox save took Sabrina first. In WebKit portrait, the trainer took two tries at the League, cleared all 77 requests, visited all 59 destinations and defended the title. A separate landscape run beat Koga first.

Juniper’s full landscape WebKit journey began with Squirtle and Erika’s Gym. The rival won twice at Indigo before Juniper became Champion. The trainer completed 77 requests, visited 59 destinations and earned the trust of Articuno, Zapdos, Moltres, Mewtwo and Mew. Rescue reached 40 while League and Research stopped at 39. During one title defense, a browser reload hit the test’s 30-second start limit. The test resumed from the last completed map checkpoint. The attempts that finished with a loss restarted at Lorelei. Bringing Mewtwo out of the PC for Tentacruel helped the trainer win all five rounds and defend the title on day 81.

In the local web candidate, Cedar chose Charmander, caught Pidgey and Bellsprout, and earned Badges in Vermilion, Fuchsia, Saffron, Cinnabar, Cerulean, Pewter, Celadon and Viridian. The trainer pursued the executive at Mt. Moon and later committed to Research. Cedar played 62 battles after the four opening lessons. The [portrait scan](tests/portrait-scan.mjs) checked 8,312 Pokémon portraits and 783 character portraits across 45 layouts during the run.

A separate [browser collection check](tests/public-dex.mjs) continued the desktop Champion’s save with 36 species registered. It used the PC, Marts, field travel, Auto Catch and the regular evolution prompts. Across 69 further expeditions, the trainer won 59 and used Run to keep catches in 10. Dratini completed the Pokédex. The [151 entries](preview/kanto/complete.png) and [Shiny Charm](preview/kanto/charm.png) survived a reload. The trainer still had the Master Ball and could save the [diploma](preview/kanto/diploma.png).

A separate Android 15 emulator ran an offline WebView on the same game files. A trainer named Nova took Squirtle into the rival duel. After resuming in portrait, the trainer tapped Oak’s movement hint, turned the phone sideways and [previewed Tackle](preview/kanto/android-preview.png). On Route 1, Nova backed out of an out-of-range move, caught [Pidgey](preview/kanto/android-catch.png) and taught Squirtle Ice Beam. The move remained equipped after restarting. In the [meadow](preview/kanto/android-tracks.png), the attack would have knocked out Bellsprout and injured Pidgey. The trainer used Quick Attack instead and caught Bellsprout on the first throw.

Nova named Bellsprout **Clover**, [switched it into the relay](preview/kanto/android-switch.png), bought ten Poké Balls and exchanged just Clover and Pidgey in the party. The [Move Reminder](preview/kanto/android-reminder.png) still showed the same four equipped moves after reloading. On the [map](preview/kanto/android-map.png), Nova zoomed in, dragged the map, tapped Pewter City and turned the phone sideways. The [selected route](preview/kanto/android-pewter.png) stayed open.

From Viridian, Nova took Route 2 directly to Pewter, beat Hank, healed and defeated Brock in three rounds to earn the [Boulder Badge and Rock Tomb](preview/kanto/android-badge.png). After closing the app, [Continue](preview/kanto/android-reopen.png) returned to [Pewter at 21:00](preview/kanto/android-resumed.png). The [Gym guide](preview/kanto/android-badges.png) showed one Badge and the level 15 limit. [Party](preview/kanto/android-party.png) kept Squirtle’s 7 HP, Clover’s nickname and fainted state, and Pidgey as the second fit partner. Those screens were recorded before adding an explicit Fainted label and revising the Gym dialogue.

The [party health test](tests/party-health.cjs) checks two Bellsprout, a fainted favorite, lasting conditions, a PC partner, a party with no healthy leads and a Revive followed by reload. It verifies lead selection and swaps at six sizes.

The [field dialogue test](tests/field-lines.cjs) renders 266 pages at nine viewport sizes, including a 320-pixel-wide phone and a 320-pixel-tall landscape view. It checks names, dialogue, portrait proportions, scrolling and buttons. The [story checks](tests/kanto-dialogue.test.js) keep the briefing and opening lines distinct while preserving the player’s Rocket history and Silph decision.

- The [portrait tests](tests/partner-portraits.cjs) checked the separate Move Reminder in Viridian, the Cinnabar lab and switching duplicate species across eleven screen sizes. They measure the visible frame and check the crop in the regular and shiny portrait sheets.
- The [map target checks](tests/atlas-targets.cjs) covered eleven screen sizes, with all 59 locations as the current stop, a selection and a zoom destination in five layouts. They verify that a label cannot steal a tap meant for a neighboring marker.
- The [guided opening](tests/oak-guide.cjs) reached Viridian with each starter using either the marked tile or the “gold footprints” button in Oak’s dialogue. A stale destination was rejected. The trainer still chooses and confirms the attack.
- The [keyboard checks](tests/dialog-focus.cjs) covered Tab, reverse Tab, Space and Escape in menus, confirmations and battle commands.
- The [first safe return](tests/first-return.cjs) replays the same Nidoking catch. One path keeps Nidoking by Run. Resuming Auto in the other leads to a blackout. Both start with the same team, supplies and battle state.
- The [backup transfer test](tests/portable-journey.mjs) imported Indigo’s completed Pokédex, reloaded and exported it to the next profile. Offline Chrome, Firefox, portrait WebKit, landscape Chrome and a fresh offline Chrome profile agreed on every saved campaign field, including all 151 catches, eight Badges and 102 current partners.
- Cedar’s 14 backups passed the same five-profile test. Each of the 70 handoffs used Import, Continue after a reload and Export. Checkpoints included a wild opponent’s turn, the Mt. Moon choice, the Silph takeover, a partly solved Victory Road puzzle, the League intermission, the title fight and its result. An opponent already acting could finish. The test required the next player command to remain unspent.
- The [offline Tower run](tests/tower-playthrough.mjs) started with a seeded postgame save, paused *A patrol at dusk* and played all twelve floors with the game’s own Auto controls. Eleven positions from the rental draft through the return to Viridian passed 55 transfers across the same five profiles. Each browser tested an unclaimed prize and an already claimed one. Both paths resumed the same request, turn, clock and field with a single level 51 Dragonite added in the fifth party slot. The campaign wallet and Bag stayed unchanged. A second run switched between portrait and landscape, drafting different partners and keeping Starmie. Both trainers finished the suspended patrol and reloaded its result. Each earned the request reward once. The new fifth partner gained no experience in a battle it had never entered.
- [Save checks](tests/release-upgrade.mjs) loaded the earlier game and the candidate at the same local address. Old slots stayed separate. New slots and settings survived reloading. The reset explanation appeared once.
- Every base species loaded. The model checks covered 151 run cycles, 1,161 animation slots and 412 embedded source images. A missing texture, missing model or blocked game bundle was tested against an existing save.
- The [camera sweep](tests/terrain-views.cjs) checked 2,441 views across all 48 maps at each of three quality settings. The terrain gap check found no openings. The separate clearance survey checked 2,089,840 model positions.
- The [move pair tests](tests/battle-sequences.mjs) exercised 257 × 257 combinations in six weather states, both for allies and for opponents. [All 96 deliberate faults](tests/battle-faults.mjs) were detected.

## Limits and reproduction

Phone coverage includes browser touch and viewport emulation on Windows and an Android 15 WebView emulator. Physical devices, Chrome for Android, native Safari and battery use remain untested. The game uses local browser storage. A different origin or profile needs an exported Kanto save. Campaign backups do not carry device-local Community League records or Pokégear history. The [local verification commands](README.md#verification-and-distribution) include the offline ZIP, web candidate and extended combat suites. They do not publish the game.
