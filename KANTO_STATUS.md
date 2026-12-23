# Pokémon Tactics · Kanto combat update

[Search the checklist and mission index](KANTO_STATUS.html) · [Open the game](index.html) · [Design document](GAME_DESIGN.md) · [Playtest report](REVIEW.md)

**Scope** — 2.0 replaces Update 32’s campaign from the opening screen through the Champion’s postgame. It keeps the tactical combat system. The first seven Gyms scale to Badge count and can be visited in any order. Giovanni is eighth.

**Scale** — 59 destinations, 71 connections, 44 story encounters, 78 optional requests, 48 tactical fields, 24 speaking characters, eight Gyms and a five-match League. The 122 story and request entries reuse fields. Wild expeditions, the League, the rental Tower and practice matches are separate. The roster has 151 base Pokémon, 184 Pokémon moves and eight distinct battlefield techniques.

**[Play online](https://ptac.rgbknights.com/).** You can keep playing your Update 41 campaign. If you last played before Update 41, start a new journey in one of ten separate slots. Earlier data stays intact. Audio, graphics and accessibility preferences carry over. Export new saves in format 4 and share new Challenge Cards in format 2. [Read the Update 43 patch notes](release/Pokemon-Tactics-Update-43.html).

**[Update 43 story and combat recheck](V2_STORY_REVIEW.md)** covers the changes since Update 41, including quest directions, dialogue, battlefield warnings and persistent stat stages. An Update 41 player can continue without restarting.

The checklist follows Jamie’s final answers. **Built** means the feature is in the local game. **Kept** covers existing mechanics brought forward. **Retired** covers deliberate exclusions. Section 10 records the first local build. Sections 11–20 track the independent review, refinements and reruns. Section 21 lists work reserved for a later update. Section 22 covers the public Community League release. Section 23 records the follow-up on player feedback and campaign difficulty. Sections 24–29 identify the local changes under test after the first public 2.1 release. The linked files show where each item lives or how to test it.

## 01 · Campaign replacement

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Design and scope | Built | The replacement design covers all five phases, from Oak’s first lesson through the complete Pokédex. The Word edition includes the combat update. | [Word edition](Pokemon_Tactics_Game_Design.docx) |
| World and narrative | Built | Kanto replaces the fictional map, geography, missions, dialogue, Leaders and Badges. Rocket operations and rival encounters connect the regions. | [Story](src/kanto/plot.js) |
| Old politics | Retired | The Crown, Commons, Keepers, political reputation, faction endings and guardian mythology are out of the campaign. | [Design](GAME_DESIGN.md) |
| Battlefield trainers | Retired | Trainers speak, teach, introduce battles and direct teams. No trainer pieces, trainer HP, stamina, classes, specializations or proximity checks for switching, catches or items. | [Battle setup](src/campaign.js) |
| Old save conversions | Retired | No legacy journeys, collection transfers or conversions. Older saves are detected and rejected. The game leaves them separate from the ten current slots. | [Upgrade checks](tests/release-upgrade.mjs) |
| Reset and preferences | Built | Explain the change once. Start the collection, shinies, Pokédex, levels, friendships, inventory, currency, story, requests, reputation, exploration, Tower and suspended battles from scratch. Keep device preferences. | [Reset checks](tests/reset.cjs) |
| Backup controls | Built | Name the trainer and destination on saves. Import, export, cancel and confirm replacement. Reject incompatible files without damaging the selected slot. | [Slot checks](tests/save-identity.cjs) |

## 02 · Oak and the first team

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Title and introduction | Built | Load into the main menu with New game, Continue, settings and saves. Oak introduces Kanto. The player names the trainer and meets the rival. | [Opening](src/opening.js) |
| One starter | Verified | Choose Bulbasaur, Charmander, Squirtle or Pikachu. Oak explains the differences. A Pikachu start adds a Squirtle reward for Misty’s request so all four still fit one journey. | [Four openings](tests/registration.cjs) · [Party and rewards](tests/pikachu.test.js) |
| Friendly duel | Verified | The rival picks a counter-type or Eevee against Pikachu. Eevee evolves into Jolteon at four Badges. Practice Tackle or Pikachu’s Iron Tail. Either outcome advances. | [Guided battle](tests/oak-guide.cjs) · [Rival](tests/pikachu.test.js) |
| First Route 1 catch | Verified | Pidgey pecks at berries until a hit or throw. Oak lends Pikachu False Swipe only for lessons. A failed throw leaves a playable encounter. | [Lesson rules](tests/kanto-wild-lessons.test.js) |
| Meadow choice | Verified | Follow Rattata or Bellsprout. Only the selected Pokémon appears. It approaches, retreats and can counterattack gently. The alternative stays available on expeditions. | [Choices and replay](tests/kanto-wild-lessons.test.js) · [Opening paths](tests/kanto-skips.mjs) |
| Relay and rest | Built | Practice switching with two active partners and one reserve. A recall uses the action. The resting Pokémon regains energy. Oak lends only any missing practice partners. | [Oak’s relay](src/kanto/oak.js) |
| Interactive instruction | Built | Highlight real tiles and controls. Wait for the player, react to mistakes and explain movement, timing, types, terrain, forecasts, catching and support. Oak’s gold footprints give a touch-friendly way to move. | [Guide](src/kanto/oak-ui.js) |
| Skip, return and replay | Built | Start guided. Skip lessons individually. Return from Viridian for missed catches while short-handed. Practice preserves the campaign, and completed teaching steps are remembered across the current slots on the device. | [Replays](tests/ask-oak.cjs) |
| Viridian services | Built | Tour the Center, Mart, party and Move Reminder. Show all available moves in Viridian and offer one new suggestion at a time. Compare against the current four. | [Move Reminder](tests/move-reminder.cjs) |
| Optional Forest | Built | Practice status, terrain and a coordinated follow-up. Tail Whip sets up Quick Attack. Route 2 also leads to Pewter without this lesson. | [Forest](tests/oak-forest.cjs) |
| Call Professor Oak | Built | Reach Oak from the menu or Pokédex. Ask about goals, matchups, evolution, move categories, stat changes, capture, tracking, tactics, research and legendary clues. | [Advice](src/kanto/advice.js) |

## 03 · Exploring Kanto

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Illustrated atlas | Built | The supplied high-resolution map anchors the playable day and night views. Show weather, ambient motion, current position, visited places, connections, local catches and outstanding work. | [Map](src/kanto/map.js) |
| Navigation | Built | Drag, pan, pinch, wheel, zoom, choose a pin or use the accessible place list. A panel shows encounters, local services, nearby stops, routes and why a path is closed. | [Map checks](tests/atlas-targets.cjs) |
| Branches and shortcuts | Built | Select connected stops, take optional paths, solve obstacles once and revisit freely. Discovery, story progress and Badge count are separate. | [Travel](src/kanto/travel.js) |
| Seven opening towns | Built | All seven non-Giovanni Leaders can be first from Viridian. Reach Cinnabar by public crossing before Surf. Pin a Gym through its coach and Leader fights. | [Gym guide](tests/gym-guide.cjs) |
| Technique eligibility | Built | Earn each technique independently of its battle equivalent. A compatible partner can help from the PC. Use actual learnability. No field technique consumes a combat slot. | [Field rules](src/traversal.js) |
| Cut and Fly | Built | Learn Cut on the S.S. Anne to open permanent shortcuts. Earn Fly through Air mail on Route 16. Take off outdoors and return to a visited town or city with a Pokémon Center. | [Technique tests](tests/field-moves.test.js) · [Travel tests](tests/traversal.test.js) |
| Surf and Strength | Built | The Safari warden opens water travel. A Fuchsia request enables boulder puzzles, including a reset and a saved partial solution. | [Puzzle tests](tests/kanto-puzzles.test.js) |
| Flash, Dig and Teleport | Built | Pewter’s quarry unlocks cave lighting. Diglett’s Cave teaches an escape route. Bill’s call at Sea Cottage unlocks return to the last Center. | [Travel checks](tests/kanto-trips.test.js) |
| Persistent health | Built | Carry HP and lasting conditions between ordinary encounters. Mark fainted partners. Start the next healthy partner without reordering the party. Revive restores half HP. | [Party health](tests/party-health.cjs) |
| Centers and rest | Built | Heal party and PC for free without advancing time. Resting until dawn or dusk previews the time and asks for confirmation. | [Recovery](src/kanto/care.js) |
| Blackouts | Built | An ordinary defeat returns to the last Center, restores the team, costs 10% of cash rounded down and advances to the next morning. Opening lessons, the League, Tower and practice use separate rules. | [Health rules](tests/kanto-health.test.js) |

## 04 · Badge circuit and rival

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Free order and caps | Built | Choose any order for seven Gyms. The nine training caps are 10, 15, 20, 25, 30, 35, 40, 45 and 60. The last Badge lets players outlevel the League. | [Levels](src/kanto/leaders.js) |
| Gym encounters | Built | Each Gym has a coach, a themed field and a Leader. A first victory grants its Badge, prize money, reusable signature TM and access to local follow-ups. | [108 lineups](tests/kanto-lineups.test.js) |
| Pewter and Cerulean | Built | Brock teaches height and defense with Boulder and Rock Tomb. Misty teaches water and crossings with Cascade and Water Pulse. | [Leaders](src/kanto/leaders.js) |
| Vermilion and Celadon | Built | Lt. Surge uses Speed and timing with Thunder and Thunderbolt. Erika uses status and area control with Rainbow and Energy Ball. | [Leaders](src/kanto/leaders.js) |
| Fuchsia and Saffron | Built | Koga uses poison and hazards with Soul and Sludge Bomb. Sabrina repositions units with Marsh and Calm Mind. | [Leaders](src/kanto/leaders.js) |
| Cinnabar and Viridian | Built | Blaine uses sun and pressure with Volcano and Flamethrower. Giovanni combines terrain and team attacks with Earth and Earthquake. | [Leaders](src/kanto/leaders.js) |
| Giovanni last | Built | The eighth Gym requires the other seven Badges and the resolved Silph takeover. Show missing leads and why the Gym is closed. | [Prerequisites](src/kanto/progress.js) |
| Eight rival meetings | Built | Pallet, Route 22, Cerulean, S.S. Anne, Pokémon Tower, Silph, Victory Road and the title match. The rival’s starter and team evolve with the journey. | [Continuity](tests/kanto-chronology.test.js) |
| Rematch help | Built | Compare both outgoing damage and incoming danger. After a loss, suggest a counter from the PC or a reachable habitat, a useful move and a way to track or swap. | [Counter tests](tests/kanto-counters.test.js) |

## 05 · Team Rocket and story choices

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Local investigations | Built | Start at Mt. Moon’s theft, Nugget Bridge’s recruitment pitch or Vermilion’s smuggling operation. Jenny’s report tracks clues, required steps and later cases. | [Investigation](tests/investigation.cjs) |
| Game Corner | Built | Any two leads open the Hideout. Raid the facility, confront Giovanni and recover the Silph Scope. The third lead remains available. | [Route permutations](tests/kanto-routes.mjs) |
| Mt. Moon choice | Built | Secure fossils for a flank, help Clefairy for an ally or follow Rook to reduce the guard. Earn two points with that cause. A late visit still affects Silph. | [Consequences](src/kanto/progress.js) |
| Lavender and Snorlax | Built | Use the Scope in Pokémon Tower. Protect Mr. Fuji, earn the Poké Flute and wake the sleeping Snorlax. | [Story beats](src/kanto/plot.js) |
| Silph Co. | Built | Bring the three reports and rival’s service key. Protect staff, break the signal and beat Giovanni. Earn the Master Ball. The takeover can finish with zero to seven Badges. | [Progression](src/kanto/progress.js) |
| Permanent commitment | Built | Confirm Research, Rescue or League at Silph. Explain the future ally and ending before committing. This choice is independent of Mt. Moon. | [Choice tests](tests/kanto-choices.cjs) |
| Rocket opposition | Built | Grunts, a scout, scientist, executive and Giovanni fight through ambushes, reinforcements, traps, smuggling blocks, infiltrations, rescues, escorts, sabotage and legendary protection. | [Battle objectives](tests/objective-ui.cjs) |
| Notoriety | Built | Five states progress from Unknown to Public Enemy #1. Recognition changes dialogue and unlocks harder optional cases. No Rocket result removes owned Pokémon. | [Journal](src/kanto/journal-ui.js) |
| Late campaign | Built | Follow research through the Mansion, uncover the final Leader, clear the Victory Road obstacles and meet the rival again before Indigo. | [All story stops](src/kanto/plot.js) |

## 06 · Standing, towns and people

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Three organizations | Built | Oak rewards discovery and conservation. Joy and Jenny reward rescue. League officials reward tactical challenges and tournaments. All three advance together. | [Standing](src/kanto/progress.js) |
| Five ranks per cause | Built | Thresholds are 3, 8, 15, 25 and 40. The committed group can reach 40. The other two stop at 39. Track one-time benefits and supplies. | [Rewards](src/kanto/rewards.js) |
| Old maximum ending | Retired | The ending for maximizing every group is gone. The Silph decision picks the recognition. Starter, Mt. Moon and town honors personalize the epilogue. | [Endings](src/kanto/plot.js) |
| Local recognition | Built | Complete three local requests in each of ten settlements for a permanent reward. Use milestones instead of separate town friendship meters. | [Town jobs](src/kanto/requests.js) |
| Pallet and Viridian | Built | Oak’s field station and special research open in Pallet. Viridian recognition discounts Poké Balls by 20%. | [Local benefits](src/kanto/requests.js) |
| Pewter and Cerulean | Built | Pewter’s museum supplies the other fossil. Cerulean unlocks a fishing pier with rare Water encounters. | [Local benefits](src/kanto/requests.js) |
| Vermilion and Lavender | Built | Take the mail ferry to the islet. Visit Mr. Fuji for a party friendship session. | [Local benefits](src/kanto/requests.js) |
| Celadon and Fuchsia | Built | Earn a 10% supplies discount and access to the warden’s private Safari reserve. | [Local benefits](src/kanto/requests.js) |
| Saffron and Cinnabar | Built | Silph supplies an Expert Belt and Wise glasses. The lab opens advanced training. | [Local benefits](src/kanto/requests.js) |
| Leader relationships | Built | Badge, personal request and later rematch for every Leader. A mentor can send an autonomous partner to a matching local job without occupying a party slot. | [Mentor tests](tests/kanto-mentors.test.js) |
| Returning cast | Built | 24 supplied character portraits and new dialogue cover Oak, the rival, Joy, Jenny, Bill, Mr. Fuji, Tess, Hank, Leaders, Rocket and the Elite Four. | [Field dialogue](src/kanto/field-lines.js) |

## 07 · Collection and expeditions

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Kanto habitats | Built | 53 destinations have encounter pools. Common routes, Forest, caves, Pokémon Tower, Safari, Power Plant, islands, Mansion, Victory Road and Cerulean Cave use local rosters. | [Habitat data](src/kanto/atlas.js) |
| Sighting accuracy | Kept | Separate tracks from confirmed sightings. Track a species, earn clues and reveal a planned encounter. Formation, preview and reload preserve the booked hunt. | [Encounter matrix](tests/expedition-matrix.mjs) |
| Capture and Auto Catch | Kept | Preserve species catch rates, nature, individual stats and four Auto Catch settings. Report who joined and where the catch went. | [Capture controls](tests/auto-catch.cjs) |
| First outing and retreat | Verified | Spread out the first group in Viridian. Wild Pokémon can act at once. A solo player who skipped the catch lessons can borrow Pidgey on pre-Badge hunts. Run costs one hour and keeps catches without prizes, experience or new clues. A blackout forfeits those catches. | [First hunt](tests/first-outing.test.js) · [Return](tests/first-return.cjs) |
| Rare and shiny odds | Kept | Rare trails 10%. Standard shiny 1 in 512, rare leader 1 in 256, designated event 1 in 64 and legendary 1 in 4,096. The Shiny Charm adds an independent roll. | [Odds](src/wild-odds.js) |
| Pokédex and PC | Built | Regional and local progress, sources, Seen and Caught, six stats, type, ability, learnsets, evolution, tracking, storage and a diploma at 151. | [Complete save](tests/public-dex.mjs) |
| Missed choices | Built | Earn both remaining starters through requests. Restore both fossils and Old Amber. Rematch at the Dojo for the other fighter. Earn enough Eevee for all three evolutions and one to keep. | [Single-save collection](tests/battle-collection.mjs) |
| Evolutions | Kept | Preserve level, time, friendship, stone, training and individual rules. Keep Pokédex credit after evolving. | [Evolution tests](tests/evolution.cjs) |
| No outside trading | Built | A repeatable Linking Cord path covers Kadabra, Machoke, Graveler and Haunter. No version-exclusive species or external trade is required. | [Collection sources](src/kanto/sources.js) |

## 08 · Tactical combat and presentation

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Existing tactical engine | Kept | A party of six fields two or three at a time. Switch from a Poké Ball at an action cost. Recover energy in reserve. The opening duel is the one-on-one exception. | [Switch tests](tests/battle-switches.mjs) |
| Move and stat rules | Kept | Four equipped moves at most. Physical and special offense and defense, stat stages, terrain, skills, abilities, held items, conditions, weather, formation, coordination and separate Speed and movement. | [Combat reference](COMBAT.md) |
| Timing and forecasts | Kept | Instant, charge and recharge. Show scheduled hits, areas, affected units, predicted damage, type advantage, allied protection, terrain and friendly-fire warnings. Switching cannot bypass recharge. | [Forecasts](tests/forecast.mjs) |
| Transform | Kept | Ditto can borrow an active ally’s or opponent’s form and combat capabilities until recall. Mew retains a broader move list. | [Transform](tests/transform.test.js) |
| Mutual immunity | Built | From round ten, if both last partners cannot damage each other, Struggle can temporarily replace one unusable attack. Recoil costs one quarter of maximum HP. Saved moves remain intact. | [Rules](src/combat.js) |
| Battlefield variety | Built | 48 fields support height, water, hazards, barriers, weather shifts, cover, displacement and mission-specific objectives. AI controls enemy teams and independent guests. | [Fields](src/boards.js) |
| Models and visibility | Kept | Use all 151 supplied full-detail base models. Variants stay locked. Keep species scale, one central tile, camera movement, fading obstructions and visible stumps. | [Model overview](assets/manifest.json) |
| Sound and motion | Kept | Retain the supplied score, skill effects, cries and animations. Route 209 spans the opening. Separate Music, Effects, Pokémon and Interface volumes. Short catch, healing and evolution tunes stay on Effects. | [Audio](tests/audio-channels.cjs) |
| Interface and access | Built | Desktop and phone layouts, both orientations, keyboard focus, reduced motion, location list, touch-friendly guidance, proportional portraits and named friendly NPCs. | [UI coverage](tests/browser-suite.mjs) |

## 09 · League, legendaries and postgame

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Five consecutive fights | Built | Lorelei, Bruno, Agatha, Lance, then the rival. Inspect opposing teams before entry. Lock the party and gear. Carry injuries and conditions. Save, treat and reorder between wins. | [League rules](src/kanto/league.js) |
| Shared supplies | Built | Stock up at the entry desk and use the campaign Bag through the first title. Winning spends used items. Title defenses share six Potions, six Full Restores, five Revives and two Ethers. A loss or withdrawal restores entry supplies and restarts at Lorelei. | [League tests](tests/kanto-league.test.js) |
| Hall of Fame | Built | Record the actual winning lineup. Award 1,200 ₽ for the first title. Show the personalized conclusion and allow future defenses. | [Title run](tests/league-run.cjs) |
| Two legendary victories | Built | First victory earns respect, Seen and a keepsake. A harder second fight earns trust, one recruit and Caught. Show progress in the Pokédex. Roll shiny eligibility on joining. | [Recruitment](tests/guardian-recruit.cjs) |
| Legendary birds | Built | Articuno at Seafoam, Zapdos at the Power Plant and Moltres on Victory Road. First encounters can happen before the League. Recruitment opens after the title. Missed first meetings remain available. | [Trials](src/kanto/legend-rules.js) |
| Mewtwo and Mew | Built | Champion-only research opens Cerulean Cave and Oak’s special storyline. Psychic terrain changes and Transform give the encounters different challenges. | [Requests](src/kanto/requests.js) |
| Returning challenges | Built | Defend the title, rematch all Leaders, investigate Rocket remnants, finish advanced battles, pursue shinies, earn town honors and complete the Pokédex. | [Postgame](tests/campaign.mjs) |
| Battle Tower | Kept | One 12-floor rental mode. Pick two of six. First run free, then 50 ₽ refunded at floor four. Guardians every fourth floor. Recruit or skip, compare at capacity, swap exact slots, heal and deploy. | [Tower rules](src/tower.js) |
| Tower rewards | Kept | Supplies on floors three, six and nine, partial recovery on eight. Keep one eligible recruit or 600 ₽. Exclude rentals, legendaries and Tower gear. Restore the suspended campaign battle. | [Full climb](tests/tower-playthrough.mjs) |
| Other modes | Built | Sandbox and Skirmish remain separate practice options. Tournaments contribute to League standing. | [Modes](src/modes.js) |

## 10 · Verification and release

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Progression logic | Verified | Checked 5,040 Gym orders for each of four starters, including Pikachu. These 20,160 paths cover 109,592 coach and Leader transitions with supplied outcomes to isolate routing. | [Order test](tests/kanto-orders.mjs) |
| Choices and skipping | Verified | Checked 1,152 opening variations, 384 Rocket itineraries and 72 pairs of story stages and decisions. Includes one-time rewards, return trips and restored saves. | [Route tests](tests/kanto-routes.mjs) |
| Played campaigns | Verified | All 168 separate playthroughs reached Champion across four starters, both meadow choices and three difficulties. One changed plans for the League. | [Full simulation](tests/kanto-itineraries.mjs) |
| Every Gym order in combat | Verified | All 60,480 combinations of starter, Gym order and difficulty reached Champion. The simulations shared earned checkpoints and allowed retries. They played 2,707,423 battles over 45,011,311 turns. The Champion rival caused the most losses on Standard and Expert. | [Championship sweep](tests/kanto-champions.mjs) · [Run all orders](tests/kanto-sweep.mjs) · [Local results](KANTO_BALANCE.html) |
| Victory Road rival | Verified | The test player now returns to the correct habitat after healing. It cleared the original rival fight in three rounds and won the League. The loss screen checks reserves and offers a specific PC swap or a reachable trail. | [Retry controls](tests/rival-retry.cjs) · [Hunt regression](tests/kanto-scouting.mjs) |
| Whole Pokédex | Verified | The revised touch and Expert desktop journeys both reached 151/151, with Snorlax last. Five collecting strategies and two full cross-browser backup checks also passed. | [Checks](preview/kanto/verification/fern-trainer-diploma.png) · [Checks](preview/kanto/verification/trainer-diploma.png) · [Checks](tests/battle-collection.mjs) |
| Expeditions | Verified | 1,892,736 plans, 634 habitat and species pairs and 500 consecutive returns with reloads. The natural and Charm samples preserved the expected rarity difference. | [Odds checks](tests/expedition-matrix.mjs) |
| Campaign transfers | Verified | All 70 import, reload and export checks passed on 14 saves from the local Pikachu journey across five fresh browser profiles, including a return to the offline ZIP. Five more transfers kept 151 caught, eight Badges and 98 partners. | [Transfer tests](tests/portable-journey.mjs) |
| Tower transfers | Verified | Two full climbs, one desktop and one touch. Eleven checkpoints per climb across five profiles gave 110 transfers. Each resumed its suspended patrol, transferred the prize once and kept the new recruit out of the earlier battle’s EXP. | [Checks](tests/tower-playthrough.mjs) · [Checks](tests/portable-journey.mjs) |
| Desktop and phone play | Verified | Chrome, Edge, Firefox and WebKit checks ran on desktop. The Android 15 WebView emulator kept Important calls and the chosen Bellsprout after a restart. Attack, catch and switch previews survived rotation or backgrounding. | [Playtest record](REVIEW.md) · [Battle layouts](tests/phone-field.cjs) |
| Physical devices | Untested | Physical devices, native Safari and battery life remain untested. Android coverage used a temporary offline WebView app in an emulator. Automatic approval review blocked the earlier Android Chrome launch. | [Limits](REVIEW.md) |
| Visual checks | Verified | 151 model run cycles, 1,161 animation slots and 412 embedded images. Checked 276 dialogue pages at nine sizes, 2,553 camera views per quality setting and 2,089,840 model placements. | [Checks](tests/terrain-views.cjs) · [Checks](tests/field-lines.cjs) |
| Regression and release build | Verified | Both coverage runs passed the same 955 tests. The 157 browser entries passed across the initial run and targeted reruns. The offline ZIP contains 377 runtime files. The local web candidate contains 380. | [Test commands](README.md) · [Browser suite](tests/browser-suite.mjs) |
| Publication | Retired | There is no separate public 2.0 release. The public site at ptac.rgbknights.com runs 2.1. Keep ZIPs and private playtest saves local. | [Community League](COMMUNITY_SCOPE.md) |

## 11 · P0 · Save integrity

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| 01 Storage capacity | Verified | Use one 5,000-partner limit for balls, Run, rewards, PC choices, the Tower and suspended battles. Never replace a valid slot with invalid state. | [Checks](tests/capacity.test.js) · [Checks](tests/capacity.cjs) |
| Concurrent saves | Verified | Pause a stale tab when another tab changes or clears the slot. Keep both copies through Export or Save here. Check again after every overwrite, import or reload prompt. | [Rules](tests/slot-races.test.js) · [Three sizes](tests/slot-races.cjs) · [Three browsers](tests/two-windows.mjs) |
| 02 Large backups | Verified | Export and reimport a full PC, including metadata, names, moves and a suspended battle. Accept valid current-format exports above 2 MB and reject incompatible journeys before writing. | [Checks](tests/capacity.test.js) · [Checks](tests/capacity.cjs) |
| Save links | Verified | Share an encrypted copy online. Open the link or QR, enter a separate code and confirm a destination in one of ten slots. Keep the original and protect the chosen slot if storage fails or another tab changes it. | [Service](tests/save-links.test.js) · [Browser checks](tests/save-sharing.mjs) |

## 12 · P1 · Rewards and teaching

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| 03 Fossil choices | Verified | Use the same level rules for either choice and the later fossil, at every Badge count. | [Checks](tests/kanto-refinements.test.js) |
| 04 Fighting Dojo | Verified | Match both fighter rewards to the active tier, including a reload before choosing. | [Checks](tests/kanto-refinements.test.js) |
| 05 Emergency supplies | Verified | Remove the sell and rest money loop. Keep a recovery path for a trainer with no money or balls. | [Checks](tests/kanto-refinements.test.js) |
| 06 Celadon recognition | Verified | Give an extra savings benefit even if all other discounts are active. Check all 51 purchasable items and resale. | [Checks](tests/kanto-refinements.test.js) |
| 07 Meadow catch | Verified | Only the chosen partner appears. Enforce one catch when resuming a prior lesson. Leave the other species available in the wild. | [Checks](tests/kanto-refinements.test.js) |
| 08 First outing | Verified | Keep the protection tied to opening progress and the Viridian layout. Eliminate forced passes from all ordinary expeditions. | [Checks](tests/first-outing.test.js) · [Backup behavior](tests/kanto-wild-lessons.test.js) |
| 09 Oak’s advice | Verified | Suggest a switch only if it is legal. When one foe is immune to the entire team, check whether a Revive can bring back a partner with an answer. | [Checks](tests/kanto-refinements.test.js) · [Checks](tests/coverage-rescue.test.js) |
| 10 Cut shortcut | Verified | Connect Hidden Grove to a second stop. After clearing the tree, revisit the shorter path in either direction. | [Checks](tests/kanto-refinements.test.js) |
| 11 Habitat promises | Verified | Check every documented example, including Golbat at Victory Road, against the final pools. | [Checks](tests/kanto-refinements.test.js) |

## 13 · P1 · Pokémon progression

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Badge populations | Verified | Open up each population in stages. Keep unusual early finds, full Champion pools, the rare trail roll and existing shiny odds. | [Checks](tests/kanto-progression.test.js) |
| Tracking and discovery | Verified | Apply gates to ordinary groups, rare leaders, clues and tracking. Show unlock conditions and current species counts in the Pokédex and map. | [Checks](tests/kanto-progression.test.js) |
| Rival’s team | Verified | Preserve a recognizable core and the starter counter. Let evolution, party size and tactics follow both encounter and Badge count. | [Checks](tests/kanto-progression.test.js) |
| Rocket operations | Verified | Give Rocket teams appropriate evolution stages, moves and tactical depth whether the player arrives early or late. | [Checks](tests/kanto-progression.test.js) |
| Opening moves | Verified | Review early Earthquake and Hydro Pump, enemy coverage and power. Preserve existing owned move unlocks and four equipped slots. | [Checks](tests/kanto-progression.test.js) |
| Badge caps and evolution | Verified | Check earned EXP at the cap, the next level, stats, typing and additional move choices when evolving. | [Checks](tests/kanto-progression.test.js) |
| Small parties | Verified | Keep recovery viable with a single starter, no spare cash and a loss before the first Badge. | [Checks](tests/kanto-progression.test.js) |
| Gym rematches | Verified | Differentiate rematches with weather, field changes and new tactics. Leave the seven-way opening intact. | [Checks](tests/kanto-progression.test.js) |

## 14 · P2 · Exploration

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Pallet and Route 1 | Verified | Return home for family and research messages. Follow optional grass paths, visible encounters and discoveries. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Forest and Mt. Moon | Verified | Bug catching, hidden items, Pikachu, an alternate passage, fossils and a Clefairy event. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Cerulean and Vermilion | Verified | Water and fishing challenges, ferry schedules and rotating harbor encounters. Keep the early crossing usable. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Lavender and Celadon | Verified | Memorials, friendship, ghosts, exclusive department store stock and the permanent grove path. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Fuchsia and Cinnabar | Verified | Give Safari hunts their own rules. Connect fossils and research notes to Mewtwo. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Victory Road and Cerulean Cave | Verified | Test technique use and party choices before the League. Offer difficult postgame expeditions and discoveries. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Return opportunities | Verified | Show newly reachable rewards and revisit hints. Resolve each discovery once, including across saves. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Cut and Surf | Verified | Use the tree path, a hidden item, a hidden crossing and bonus encounters for returning players. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Strength and Flash | Verified | Add boulder sequences, an alternate exit and a hidden chamber or item revealed by light. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |
| Fly, Dig and Teleport | Verified | Provide an explicit Fly destination list, emergency Dig during an expedition and quick return to the last Center. | [Checks](tests/kanto-discoveries.test.js) · [Checks](tests/kanto-discoveries.cjs) |

## 15 · P2 · Collection

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Eevee recovery | Verified | Repeat postgame research after exhausting the four one-time gifts. Warn before evolving a last specimen with other branches still missing. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/pc-safety.cjs) |
| Acquisition methods | Verified | Account for used rewards, remaining opportunities and Tower eligibility. Show where and when a partner can still join. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/pc-safety.cjs) |
| Ownership and completion | Verified | Show progress by route and town. Distinguish Seen, Caught, Owned and Evolved. Recognize a complete living collection. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/pc-safety.cjs) |
| Evolution decisions | Verified | Filter missing evolution opportunities. Preview types, stat differences and upcoming moves. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/pc-safety.cjs) |
| PC safety and comparison | Verified | Compare two of the same species. Protect favorites, the starter, active members, rare partners and the last specimen. Confirm any duplicate release. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/pc-safety.cjs) |
| Capture record | Verified | Display place, day, ball and original level in a consistent way for catches, gifts and Tower recruits. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/pc-safety.cjs) |

## 16 · P2 · Recognition and story

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Rank rewards | Verified | All fifteen ranks grant the listed benefit at the intended threshold. Check crossing multiple ranks, every item in each pack, the three unique top ranks and the Mt. Moon habitat preview after a reload. | [Rank checks](tests/kanto-milestones.test.js) · [Map check](tests/kanto-milestones.cjs) |
| One-time milestones | Verified | Claim 15 awards in the Journal. Battle evidence survives revivals, switching and a save. Reopening a result cannot duplicate points or rank supplies. | [Checks](tests/kanto-milestones.test.js) · [Checks](tests/battle-report.test.js) |
| Silph commitment | Verified | One request branches into a rooftop survey, a medical escort or a match with Lance. The choice also gives faster trail tracking, daily field care or an optional four-round invitational. Only that group can pass 39. | [Checks](tests/kanto-milestones.test.js) · [Checks](tests/kanto-milestones.cjs) |
| World reactions | Verified | Rival setbacks, the last defeated Leader, completed rescues, Rocket notoriety and Oak’s reports on the collection change the dialogue. | [Checks](tests/kanto-dialogue.test.js) · [Checks](tests/field-lines.cjs) · [Checks](tests/kanto-milestones.test.js) |
| Bird encounters | Verified | Follow the skiff, electrical pulses and burning trail to three sanctuaries. Each has a lead-in, local discovery, first win and post-Championship recruitment. | [Checks](tests/kanto-milestones.test.js) · [Checks](tests/kanto-milestones.cjs) |

## 17 · P2 · Guidance and combat

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Oak’s reactions | Verified | Oak explains the actual choice after the encounter. Winning, taking an alternate action, skipping and demonstrating the requested skill leave distinct records. | [Checks](tests/kanto-lessons.test.js) · [Checks](tests/oak-guide.cjs) |
| Live attack preview | Verified | Oak can open an exact forecast against a reachable opponent, including attacks that catch a second Pokémon. Check the current turn, target and damage again. Leave confirmation to the player. | [Checks](tests/oak-forecast.test.js) · [Checks](tests/ask-oak.cjs) |
| Damage comparison | Verified | Compare two Ice attacks against the same opponent, then see why a Ground type ignores Thunderbolt. The lesson uses the actual forecast. | [Checks](tests/kanto-drills.test.js) · [Checks](tests/oak-drills.cjs) |
| Pace and reserves | Verified | A short practice contrasts Speed, steps and recovery. The switch prompt previews the first EP restored and opposing turns before entry. | [Checks](tests/kanto-drills.test.js) · [Checks](tests/decisions.test.js) |
| Timing practice | Verified | Call Oak for five optional exercises with nine outcomes. Practice interrupting, moving aside, guarding, sunlight and recharge. Resume without touching the campaign party. | [Checks](tests/kanto-drills.test.js) · [Checks](tests/oak-drills.cjs) |
| Coordination and loss | Verified | The optional Forest exercise demonstrates a real setup and hit. Oak names the deciding move and looks for a practical answer in the party. | [Checks](tests/oak-forest.cjs) · [Checks](tests/battle-report.test.js) |
| Battle decisions | Verified | Charge clocks above Pokémon, interrupt highlights on safe instant moves, tap for unavailable moves and the timing of each incoming opponent on recall. | [Checks](tests/battle-decisions.cjs) · [Checks](tests/decisions.test.js) |
| Prepare for Indigo | Verified | Compare moves by partner at Victory Road and the League desk. After defeat, weigh move power and attack stats when recommending a PC partner or reachable trail. A trainer who lost 18 League runs won on run four after catching Electrode. | [Checks](tests/indigo-plan.test.js) · [Checks](tests/indigo-plan.cjs) · [Checks](tests/kanto-counters.test.js) · [Checks](tests/league-advice.cjs) · [Checks](tests/champion-counter.mjs) |
| Harbor formation | Verified | Place a defender on the friendly loading gate to prevent a first-turn leap behind the line. Quick Attack can still exploit a gap. The same Expert journey now finishes. Tested the gate, swaps, Undo and a reload on five touch layouts. | [Combat](tests/gate-opening.test.js) · [Touch](tests/gate-opening.cjs) |
| Danger and results | Verified | Preview the foes in reach and what a weather change will do. Review damage dealt, HP saved, assists and deciding attacks after the fight. Struggle is valid in the report after a reload. | [Checks](tests/battle-report.test.js) · [Checks](tests/battle-report.cjs) · [Checks](tests/battle-decisions.cjs) |
| Human playtests | Untested | Try both Gym battles and both late rival fights with teams from actual journeys. The offline kit supports three difficulties and separate practice saves. Automated play cannot tell us whether the player understood their choices. | [Local setup](README.md) · [Twelve starts](tests/kanto-playtest.mjs) |
| Type coverage in Cerulean | Verified | A fourfold weakness to every lead can outweigh an Electric attack. Suggest a safer partner, cover gaps and show a specific warning. All five formerly blocked Expert orders reached Champion. | [Misty replay](tests/misty-advice.cjs) · [Backup plans](tests/kanto-adapt.test.js) |
| Boss tactics | Verified | Leaders use distinct tactical preferences. Keep Lt. Surge, Blaine and the two late rival fights on the human playtest list before adjusting difficulty. | [Checks](tests/kanto-progression.test.js) |

## 18 · P2 · Mobile and accessibility

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Map priorities | Verified | The active route or next challenge comes first. Choose any of seven Gyms. Symbols separate Gyms, story, requests, tracking and the current goal. Filters survive reload. Search and paths keep hidden stops accessible. Fly still lists eligible towns and cities. | [Checks](tests/map-priority.test.js) · [Checks](tests/map-filters.cjs) · [Checks](tests/atlas-targets.cjs) |
| Accessible controls | Verified | Keep visible words in control names and describe shortcuts separately. Check 16 screens. Distinguish 24-pixel tap areas around neighboring pins, labels and buttons on 11 layouts. | [Checks](tests/accessibility.cjs) · [Checks](tests/atlas-targets.cjs) · [Checks](tests/dialog-focus.cjs) |
| Compact battlefield | Verified | Optional compact controls returned 54–62 pixels of height in portrait and 21 in landscape. Touch and hold for help. Select forecast rows for damage, friendly fire or immunity without changing aim. | [Checks](tests/phone-field.cjs) · [Checks](tests/forecast-links.cjs) |
| Camera and lifecycle | Verified | Remember zoom, pitch and heading. Reset or opt out. Recheck the visible field after Android reports temporary portrait dimensions on waking in landscape. Preserve the action, damage numbers, health bars and target. | [Checks](tests/view-settings.test.js) · [Checks](tests/phone-lifecycle.cjs) · [Checks](preview/kanto/verification/23-resumed.png) |

## 19 · P0 to P2 · Regression checks

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Interrupted opening | Verified | A brief asset interruption retries automatically. A persistent failure leaves the reload action visible while late assets finish. Continue returns to the same saved turn. | [Opening tests](tests/opening-recovery.mjs) |
| One group, two approaches | Verified | The same rare Route 1 expedition lets a player try two opening decisions. Test the missed throw, blackout and recovery, then play for an attacking win. Both result saves settle once. | [Rare trail](tests/browser.cjs) |
| Storage and round-trip tests | Verified | Exercise 4,999, 5,000 and 5,001, multiple catches, pending rewards, blocked storage, local quota and large backup import/export. Restore 128 distinct saved games without changing data and repeat 163 decisions. | [Checks](tests/capacity.test.js) · [Checks](tests/capacity.cjs) · [Checks](tests/kanto-backups.mjs) |
| Reward and economy tests | Verified | Exercise both fossil and Dojo choices in every tier, emergency rest abuse, resale and recognition effects. | [Checks](tests/kanto-refinements.test.js) · [Checks](tests/kanto-discoveries.test.js) |
| Teaching tests | Verified | Exercise both meadow choices, skipped, assisted and alternate solutions, context-sensitive advice and five optional practice battles. | [Checks](tests/kanto-refinements.test.js) · [Checks](tests/kanto-lessons.test.js) · [Checks](tests/oak-drills.cjs) |
| Progression tests | Verified | Exercise every rival, Rocket team and wild pool at each Badge tier. Check move strength and rarity independently. | [Checks](tests/kanto-progression.test.js) |
| Collection and field tests | Verified | Cover missed evolutions, exhausted sources, rare-partner protection, all seven field techniques and persistent rewards. | [Checks](tests/kanto-collection.test.js) · [Checks](tests/kanto-discoveries.test.js) |
| Broken cover and forced movement | Verified | All 48 layouts have a Jump 1 escape route under each tree and rock. Raised 20 tiles on 13 maps. Squirtle now escapes a Water Gun push after Rupture on Route 20 in round 16. All 539,136 combinations of Skirmish settings finished in 46 rounds or fewer. | [Checks](tests/combat-deadlocks.test.js) · [Checks](tests/battle-stress.mjs) · [Checks](tests/battle-settings.mjs) |
| Rotation after a quality change | Verified | Confirm moving 3D graphics in the title, an attack preview and Pokédex. Real screenshots caught a blank then a frozen picture in Windows WebKit that internal frame counters missed. Retested in Chrome, Firefox and WebKit. | [Composited frames](tests/render-resize.mjs) · [WebKit relay](preview/kanto/verification/webkit-relay.png) |
| Lost 3D view | Verified | Block confirmation and offer a backup if the phone loses graphics. Resume on the same target and forecast. Tested rotation, three quality settings, a rebuilt field, the separate Pokédex viewer and a manual reload. | [Recovery test](tests/graphics-recovery.cjs) · [Paused screen](preview/kanto/verification/graphics-paused.png) |
| Mobile lifecycle tests | Verified | Chrome hid, froze, resumed and showed the game during targeting, switching, catching and dialogue. Repeated all four interruptions on an Android 15 WebView emulator using the offline build. Hardware testing remains open. | [Checks](tests/phone-lifecycle.cjs) · [Checks](tests/phone-field.cjs) · [Checks](preview/kanto/verification/70-ready.png) |
| Full rerun | Verified | Rechecked the revised journey, every Gym order, expeditions, collection, status, mobile lifecycle and release builds. The playtest report keeps earlier measurements separate. | [Reference](REVIEW.md) |

## 20 · Kanto art and soundtrack

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Scenery by destination | Verified | [Compare 99 settings on 48 layouts](preview/kanto/field-review.html) from 194 encounter cases. The offline viewer checks all 594 screenshots and seven sizes. Checked 4,752 browser views across three screen sizes, four headings, two light settings and two zooms. Checked 7,659 terrain views across three graphics settings. | [Checks](tests/field-sites.test.js) · [Checks](tests/kanto-scenes.cjs) · [Checks](tests/terrain-views.cjs) · [Checks](tests/field-review.mjs) |
| Caves and memorials | Verified | Give Diglett’s Cave, Cerulean Cave, Rock Tunnel and Pokémon Tower distinct tunnels, deep caverns and memorial architecture. | [Checks](tests/field-sites.test.js) · [Checks](preview/kanto/ART.md) |
| Kanto workplaces | Verified | Use offices for Silph Co., industrial storage for both Rocket Hideout branches and electrical equipment for the Power Plant. Replace incompatible skylines. | [Checks](tests/field-sites.test.js) · [Checks](tests/kanto-fields.mjs) |
| Sea routes | Verified | Ocean Routes 19 and 20 have 39 and 31 water tiles. Checked deployment and movement across all 151 Pokémon, water interactions, weather, switches and resume. | [Checks](tests/sea-routes.test.js) · [Checks](tests/kanto-scenes.cjs) |
| Indigo Plateau | Verified | Give all five League opponents a shared visual identity, including the Champion’s Court, at normal and close zoom. | [Checks](tests/field-sites.test.js) · [Checks](tests/kanto-scenes.cjs) |
| Atlas and portraits | Verified | Approved 6,144 × 4,096 map and 24 originals matched byte for byte. Packed portraits leave room for headwear and align shoulders. Checked all 24 at six dialogue sizes and 35, 45, 72 and 136 pixels, with role colors and readable labels. | [Checks](tests/kanto-art.test.js) · [Checks](tests/portrait-scale.cjs) · [Checks](tests/artwork.cjs) |
| Kanto recordings | Verified | 23 songs and nine alternate arrangements in the Music Room. All 35 album tracks have individual sleeves, original MPEG frames and artist credits. Verified the M3U8, embedded titles and Route 209 through Route 1. | [Checks](tests/music.test.js) · [Checks](tests/music.cjs) · [Checks](tests/soundtrack.mjs) |
| Previews and history | Verified | The Kanto gallery has three Kanto recordings, 192 searchable move clips on 42 fields, 1,661 model views and 320 terrain shots. The archive holds the first 257 Kanto move clips. | [Checks](preview/kanto/index.html) · [Checks](preview/history/index.html) · [Checks](tests/kanto-media.mjs) |
| Previously cached artwork | Verified | Start the game after caching the old cast and both maps. Use the current artwork in dialogue, on the map and in the Music Room. Verify generated URLs against file contents. | [Warm browser](tests/art-upgrade.mjs) · [Site files](tests/hosted.mjs) |
| Release identity | Verified | The live 1,200 × 630 Community League card uses six posed game models and custom Badges. A new filename and checksum replace the old preview. The previous image URL still works. | [Checks](tools/social.mjs) · [Checks](tests/sharing.mjs) |
| Art and sound tests | Verified | Decoded all 8,890 move frames and 5,474 gameplay frames. Checked the three sound mixes, local links and six screen layouts. All 35 album tracks retain their original MPEG audio. | [Checks](tests/kanto-reels.mjs) · [Checks](tests/review.mjs) · [Checks](tests/soundtrack.mjs) |

## 21 · P3 · Future work

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Later updates | Deferred | Following partners, Hall history, personality dialogue, seasons, rotating research, Tower modifiers, Leader invitationals, shiny showcase and New Game Plus remain outside this pass. The Community League ships in 2.1. | [Checks](COMMUNITY_SCOPE.md) |

## 22 · The Community League

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Trainer Card | Verified | Style the portrait, border, finish, ribbon and title. Show the first partner, official Badge order, playtime, achievements, records and selected community Badges on a visual PNG. | [Check](tests/community-cards.mjs) |
| Profile tiers | Verified | All six finishes can be earned through the existing story, Pokédex, Tower, rematches and chosen organization. Featured partners stay separate from defenders and follow the right PC slots after a release. | [Check](tests/community-social.test.js) · [Detail](tests/pc-safety.cjs) |
| Pokégear calls | Verified | Oak, the rival, Joy, Jenny, Bill, Mr. Fuji and eight Gym Leaders respond to the current journey. Calls, replies, invitations and history persist. Choosing a destination never bypasses a travel gate. | [Check](tests/community-resume.cjs) · [Detail](src/community/contacts.js) |
| Challenge Cards | Verified | Share seven match formats through one PNG with a versioned link and QR. Preview the actual field and the victory conditions. Blind matches keep opponents hidden on the preview. | [Check](src/community/cards.js) · [Detail](tests/community-cards.mjs) |
| Image and link import | Verified | File picker, link, image paste, drop, QR recovery and simulated camera access and denial. Resized PNGs, JPEGs and a screenshot worked. Damaged or conflicting data is rejected. | [Check](tests/community-visit.mjs) · [Detail](src/community/png.js) |
| Riverbend Gym | Verified | Play the matchup on the social card. Both teams start on the six depicted tiles. A repeatable 12-turn guest victory earns one community Badge. | [Check](tests/community-river.mjs) · [Original card](preview/community/LIVE_2.1_Riverbend-Gym.png) |
| Dense QR codes | Verified | Reconstructed a full custom challenge and the longest encodable link after metadata removal, rotation, JPEG and WebP resizing. A 1,440 pixel resize previously broke the largest codes. | [Check](tests/community-dense.mjs) · [Detail](src/community/png.js) |
| Accessible League dialogs | Verified | Automated axe-core checks on 17 dialogs in each of three layouts. Screen reader use on a physical phone remains unverified. | [Check](tests/community-ui.cjs) |
| Teams and strategy | Verified | All 151 species, Shiny partners, duplicates, one to six members, level 50 or original levels, legal training, moves and item policies. Two or three active with six AI approaches. | [Check](tests/community.test.js) |
| Custom battlefields | Verified | Transfer the 11 × 8 board from the editor with terrain, architecture, heights, props, starting slots and objectives. Reject blocked paths, trapped starts and inaccessible goals. Leave local drafts intact. | [Check](src/community/design.js) · [Detail](tests/community-resume.cjs) |
| Creator proof | Verified | Require a win for fixed teams, mirrors and puzzles. Replay legal actions on import. Changed cards, removed actions and false wins fail validation. | [Check](tests/community-objectives.test.js) · [Detail](src/community/match.js) |
| Battle simulation | Verified | 7,488 matches on 48 fields covered 13 goals, six styles and both active limits in 122,834 turns. Replayed 242 matches and checked the same results. Every goal produced both wins and losses. | [Check](tests/community-matrix.mjs) |
| Community Badges | Verified | Keep custom Gyms separate from the official eight. Track attempts, dates, personal best and winning team. Repeated imports and repeat wins give no extra Badge. | [Check](src/community/records.js) · [Detail](tests/community-social.test.js) |
| Results and rematches | Verified | Share outcome, survivors, AI, MVP, turns, effective hits, combos and new Badge. Add a return QR only after creating a reciprocal match. | [Check](tests/community-visit.mjs) |
| Campaign isolation | Verified | Resume after a reload without changing the original battle, Tower or editor. An old forfeit prompt cannot discard newer turns played in another tab. | [Check](tests/community-resume.cjs) · [Detail](tests/community-tabs.mjs) |
| Kanto saves in 2.1 | Verified | The original 2.1 release reopened 128 earlier fixtures, including 20 Tower states and 28 active fights. Update 41 starts fresh. | [Check](tests/kanto-backups.mjs) |
| Public preview | Verified | All 229 files matched the hosted candidate. Checked both the main and versioned links with Discord, Facebook and X crawler identities. Older messages may retain a cached preview. | [Check](tests/sharing.mjs) · [Detail](assets/pokemon-tactics-community-league-21.jpg) |

## 23 · Campaign and player feedback

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Pikachu’s journey | Verified | The fourth starter meets Eevee in the lab and Jolteon later. Two public Pikachu campaigns reached Champion. One continued through all 151 Pokédex entries, all 59 stops and all 78 requests. | [Rules](tests/pikachu.test.js) · [Browser journey](tests/adventure.mjs) |
| Second catch | Verified | Oak names the chosen partner. Only Rattata or Bellsprout appears in this lesson. The alternative remains on ordinary trails. Tested skipping, returning, a loan for practice and one permanent catch. All 1,364 empty first returns in 2,880 solo starts recovered both missed partners at no cost. | [First outing](tests/first-outing.test.js) · [Recovery](tests/kanto-first-recovery.mjs) · [Browser](tests/kanto-solo-ui.mjs) |
| Wild behavior | Verified | All 11,448 wild battles across 53 habitats finished, including 1,804 independent reload checks. No detected stalls, repeated movement loops, missed detours, avoidable friendly fire or premature wakeups. Capture and shiny odds stayed unchanged. | [Simulation](tests/kanto-wild-sweep.mjs) |
| Move choices | Verified | Each starter has four equipped moves and one alternative at level 5. Offer at most one move per level after the starting set, group multi-level gains and show six stats at replacement. Keep the Move Reminder free. | [Unlocks](tests/kanto-move-practice.test.js) · [Stats](tests/kanto-move-stats.test.js) |
| Regional hub | Verified | Desktop keeps a compact sidebar. Phones show the map and a separate location view in either orientation. Keep one Party and one Pokédex entry and preserve camera, filters and selected destination across menus. | [Navigation](tests/kanto-city.cjs) · [Layouts](tests/kanto-hub.cjs) |
| Map rotation | Verified | Fit the map before the first visible frame after resizing, including tablet to phone changes, manual pan and the return from a hidden view. | [Rotation](tests/kanto-rotation.cjs) |
| Pokégear Inbox | Verified | The count opens Inbox. Mark all read keeps invitations, past conversations and new arrivals. Explain notification symbols and offer a next action across map, battle, equipment and community screens. | [Inbox](tests/kanto-inbox.cjs) · [State](tests/kanto-alerts.test.js) · [Symbols](tests/notice-guidance.cjs) · [States](tests/notice-guidance.test.js) |
| Party care | Verified | Show the condition, partner and treatment with a tap, mouse or keyboard. Multiple conditions, the fifth portrait, fainted duplicates, save and healing are covered. | [Pointer](tests/kanto-mouse.cjs) · [Care](src/kanto/alerts.js) |
| Earthquake | Verified | The user is safe on all twelve legal flat aims. Other grounded allies still face damage. Keep Flying immunity, terrain, damage previews and actual outcomes consistent. | [Earthquake](tests/kanto-earthquake.test.js) |
| Current campaign paths | Verified | All 168 itineraries finished across four starters, two meadow choices, three difficulties and seven starting Leaders. The run covered 1,176 Leader and position combinations in 14,583 battles and 256,822 turns. | [Itineraries](tests/kanto-itineraries.mjs) |
| First Badge | Verified | Compare going straight to the Gym, checking Type matchups or taking two expeditions first. The 16,128 paths use 768 starting teams. Cinnabar is the hardest direct opening. | [First Gym](tests/kanto-first-gym.mjs) · [Live 2.1 campaign](LIVE_2.1_CAMPAIGN_REVIEW.html) |
| Outnumbered teams | Verified | After a story duel loss, offer an available PC partner or a reachable habitat and a useful move. Replayed one four-partner Pokémon Tower save across 6,144 fights. Retain the rival’s team and all rewards. | [Replays](tests/kanto-quiet-floor.mjs) · [Advice](tests/kanto-reinforce.cjs) |
| Save replay | Verified | Replayed 211 checkpoints, including 55 active fights and 20 Tower states. Checked all 316 decisions and reviewed the six that changed when Earthquake stopped hurting its user. | [Backups](tests/kanto-backups.mjs) |
| Follow-up after a loss | Verified | Reopened the 19 remaining Cinnabar teams and two remaining Vermilion teams from the first Badge comparisons. All earned the target Badge with one to four additional outings. Every extra result passed a save and reload. | [Replays](tests/kanto-gym-followup.mjs) · [Playtest report](REVIEW.md) |
| Changing builds during a battle | Verified | Tested both sides of a faster opponent’s attack. All three browser engines preserved the player’s decision and resolved an interrupted attack exactly once. Checked new advice, pinned tracks and a further reload. | [Update test](tests/kanto-beta-upgrade.mjs) |
| Full Pokédex transfer | Verified | Imported and exported the same completed public journey across five fresh browser profiles, including mobile WebKit and a return to the extracted ZIP with networking off. All five retained eight Badges, 151 caught and 94 stored partners. | [Transfer](tests/portable-journey.mjs) · [Offline checks](tests/offline.mjs) |

## 24 · Local beta fixes · Party and switching

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| P0 · Manual replacements | Verified | If the opponent cannot attack, both reserve previews still open. Back and reselect work after Dragonair faints from poison. Sending a replacement does not spend a voluntary recall. | [Battle fixture](tests/switch-repro.mjs) · [Regression tests](tests/switch-preview.test.js) |
| P0 · Voluntary switches | Verified | Compare both directions from Switch and Battle Party. Unavailable attacks and Transform display correctly. Previewing spends nothing. Confirmation uses the correct turn and entry time. | [Manual switching](tests/switch-preview.cjs) · [Matchups](src/matchup-ui.js) |
| P1 · Party profiles | Verified | Previous and Next wrap through the actual one to six slots, including fainted and duplicate partners. Keep the active tab, distinguish individuals and protect the selected model against late loads. | [Order and edits](tests/profile-nav.test.js) · [Interactive checks](tests/profile-nav.cjs) |
| P1 · PC profiles | Verified | Browse the full filtered and sorted results beyond the current page. Handle empty, one-result and changing lists. Back restores the original filters, page, scroll and card. | [PC ordering](src/storage.js) · [Navigation](src/profile-nav.js) · [Storage](tests/pc.cjs) |
| Touch and keyboard | Verified | Buttons, arrow keys and horizontal swipes all work. Keep input editing, model rotation, pinching and vertical scrolling separate. Test short phone screens and rotating during a profile. | [Gestures](tests/profile-nav.cjs) · [Styles](src/team.css) |
| Changes to a partner | Verified | Rename, train, equip, change lead, evolve, swap, store and withdraw the displayed individual. Keep browsing independent of lineup and save edits. | [Full flow](tests/profile-nav.cjs) · [Team](tests/team.cjs) · [Care](tests/party-health.cjs) |
| Maximum collection | Verified | With six active party members and 4,994 stored, both ends of the PC work at phone, tablet and desktop widths. Tested a full save, long names, four-digit counters and the Move Reminder in Chromium, Firefox and WebKit. | [Browser engines](tests/profile-engines.mjs) · [Fixture](tests/profile-fixture.mjs) |

## 25 · Local beta fixes · Contacts, story and habitats

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| P0 · One invitation | Verified | Use one primary sender for each job. Joy and Jenny point to the same stairwell rescue. Merge old duplicate invitations while keeping history and previous replies. | [Messages](src/community/contacts.js) · [History](tests/gear-stories.test.js) |
| P0 · Replies and traveling | Verified | A thank-you leaves an active request available to track later. Tracking replaces the prior destination. Read, preview and Mark all read leave travel alone. Closed requests stay closed. | [Accept and route](tests/gear-routes.cjs) · [Inbox](tests/community-social.test.js) |
| P1 · Quieter calls | Verified | Choose Important, Balanced or All updates. On the same thirteen-stop trip without a Badge these settings produced zero, one or three alerts. All three messages stay available in History. | [Delivery](tests/call-frequency.test.js) · [Settings](tests/call-frequency.cjs) · [Travel](tests/gear-stories.test.js) |
| P1 · Rival and story order | Verified | The rival references the player's actual progress, starter and team. Route 22 no longer invents a deadline. The eight-Badge check belongs on Route 23. Match the closing speaker to what happened. | [Progress](src/kanto/progress.js) · [Dialogue](tests/kanto-dialogue.test.js) · [Field](tests/field-lines.cjs) |
| P2 · Returning characters | Verified | Ask a different question at each Gym milestone. Browse requests, call back about the chosen mission, thank the caller and accept or track it later. History keeps the original wording. | [Leader questions](tests/leader-talk.test.js) · [Dialogue](tests/contact-voices.cjs) · [Jobs](tests/contact-requests.cjs) · [Callbacks](tests/contact-requests.test.js) |
| P1 · Local habitat | Verified | Keep all resident portraits below the active expedition after arrival. Distinguish possible residents from a confirmed group. Check visibility, counts, locks and missing species through Champion across all 53 habitats. | [Habitat rules](tests/habitat-details.test.js) · [World](src/kanto/world-ui.js) |
| Route 4 and tracking | Verified | Show 8 of 11 caught, nine available, Golbat at three Badges and Clefable at four in the two-Badge example. Open a portrait, track, and return to the expanded group without rerolling or spending supplies. | [Desktop and touch](tests/kanto-habitat.cjs) · [Exploration](tests/kanto-milestones.cjs) |

## 26 · Local beta fixes · Wild behavior and survival

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| P0 · Harmful conditions | Verified | Consider the user's status, a companion's lost activation, immunities, protective abilities and held Berries. Check alternate aims for Sleep Powder, including the caster and nearby wild partners. | [Safety](src/kanto/wild-risk.js) · [Forest examples](tests/kanto-field-risk.test.js) |
| P0 · Surviving movement | Verified | Evaluate entry and landing separately. Compare water curing a burn, exposure to fire and clouds, drain, and status damage during recharge. Injured Horsea and Geodude both survive by using the water tile. | [Risk tests](tests/kanto-field-risk.test.js) · [Turn engine](src/combat.js) |
| P1 · Six instincts | Verified | Check group attacks, cover and safe retreats. Seel can flank Zubat to reach Raichu. A healthy Tangela or Weepinbell closes the gap before rooting, while an injured one can still heal. | [Planning](src/ai.js) · [Behavior](src/kanto/wild-tactics.js) · [Expeditions](tests/kanto-wild-sweep.mjs) · [Firing positions](tests/wild-loop-guard.test.js) · [Ingrain](tests/wild-ingrain.test.js) |
| P2 · Nearby activity | Verified | A hit, a failed throw or a capture leaves a short-lived signal. Nearby partners react on their own turns. Suspending and resuming keeps the signal without adding an action or random roll. | [Signals](src/kanto/wild-sense.js) · [Replays](tests/kanto-habitat-sense.test.js) |
| P2 · Species behavior | Verified | Check eleven reactions in real turns, including puzzled Psyduck, a protective Kangaskhan, Snorlax asleep and awake and all three legendary birds in their weather. Keep responses brief at higher speeds. | [Instincts](tests/kanto-habitat-sense.test.js) · [Poses](tests/action-poses.test.js) · [Decisions](tests/wild-moments.test.js) · [Playback](tests/wild-moments.cjs) |
| Combat parity | Verified | Replay 318 fixed command sequences with the revised combat rules across 53 habitats. Compare combat results after 3,414 turns, including failed throws and charge timing. AI can choose different commands. | [Recorded commands](tests/action-combat.json) · [Parity](tests/action-parity.mjs) |

## 27 · Local beta fixes · Animation and field feedback

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| P0 · Skipped turns | Verified | Name the Pokémon and cause for sleep, flinching and recharge. Show waking, water curing burn, poison exposure and recovery for each unit as the queue advances. | [Events](tests/battle-signals.test.js) · [Feedback](src/field-feedback.js) |
| P0 · Attacks and breakouts | Verified | Close-range casts use the move’s behavior. Match a failed throw to the target’s actual condition, including sleep and paralysis. Differentiate injured, startled and defiant responses. | [Motion](src/action-motion.js) · [Throws](src/capture.js) · [Field test](tests/field-acting.cjs) |
| P0 · Battle feedback | Verified | Keep scripted reinforcements clear and remove generic summoned creatures. Attribute overlapping damage, recovery and conditions to the right source. | [Event checks](tests/battle-signals.test.js) · [Impacts](tests/field-impact.cjs) |
| P1 · Animation library | Verified | 1,841 optional actions load on demand across 151 full-detail models. Verified pose fallbacks and locked variants. Balanced six-Pokémon combat ran at 58.5–59 fps on an RTX 3070 across Chrome and Edge. On the Android 15 emulator it averaged 29.8 fps in portrait and 28.8 in landscape, with frame gaps up to 170 ms. | [Rigs](tools/action-clips.py) · [Packing](tools/action-pack.mjs) · [Fallback](tests/action-poses.test.js) · [Timing](tests/desktop-frames.mjs) |
| P1 · Berries | Verified | Use 149 eating actions and two cocoon responses. Verify attachment and visibility in three poses from three angles on all 151 base species. | [Attachment](tools/bite-anchors.mjs) · [Views](tests/action-render.mjs) |
| P1 · Movement | Verified | Bend grass near each footfall and let it spring back. Preserve roots, flowers and plants on nearby ledges. Match takeoff, landing, flight, swimming, sand, snow, digging and teleport effects to the path. | [Travel](tests/field-travel.cjs) · [Rig scan](tests/action-motion.mjs) · [Forms](tests/transform-models.cjs) · [Grass](tests/field-conditions.test.js) |
| P1 · Effects | Verified | Keep simultaneous damage and recovery readable above the right Pokémon. Show conditions, guarding, charging, interruption, protection, stat changes, impact, drain, ability, item and weather reactions. | [Impact](tests/field-impact.cjs) · [State](tests/action-poses.test.js) · [Effects](src/pose-fx.js) · [Replay checks](tests/action-parity.mjs) |
| P1 · Capture information | Verified | Show Auto Catch’s target and attempts. Warn about a threatened Shiny or tracked Pokémon. Distinguish the first catch, a new Pokédex entry and a Shiny catch. Check mobile, reduced motion and battle speed. | [Capture checks](tests/catch-signals.cjs) · [Risk](src/catch-feedback.js) · [Registration](tests/battle-signals.test.js) |
| P3 · Later animation work | Deferred | Persistent footprints, elaborate expressions, unique victory celebrations, further environmental interactions and nature or friendship animations remain outside this pass. | [Scope](GAME_DESIGN.md) |


## 28 · Update 41 · Pokémon moves and partners

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Remove duplicates | Verified | Remove 65 invented moves and consolidate 45 more. Keep 139 recognized moves, add 43 and retain eight techniques that change movement or terrain. Check every entry and learner. | [Disposition](feedback/combat-update/Retired-moves.csv) · [Catalogue](tests/identity-catalog.test.js) |
| Wisp and Colony | Retired | Retire the generic summon and its attack. Keep Will-O-Wisp as a burn move. Story partners, reinforcements and boss phases retain their own rules. | [Commands](tests/battle-actions.mjs) · [Phases](tests/battle-phases.mjs) |
| Learnsets | Verified | Check all 2,982 pairings at levels 1–55, including earlier forms, starter choices, signature moves, early finishers, Ditto, TMs and the four-slot limit. | [Levels](feedback/combat-update/Learnsets.csv) · [Loadouts](tests/battle-builds.mjs) · [Unlock pacing](tests/kanto-move-practice.test.js) |
| Physical and special | Verified | Compare the right attack stat on each selected move. Test status moves, terrain, immunities, allies, forecast and actual HP loss. | [Interface](tests/identity-ui.cjs) · [Battle guide](feedback/combat-update/Battle-guide.html) |
| Conditions and healing | Verified | Bite can cause a flinch. Thunder Wave halves Speed. Compare healing by weather, the wait for Wish, Rest, trapping, screens, interruption and defenses. | [Commands](tests/identity-actions.test.js) · [Moves](src/field-moves.js) |
| Switching attacks | Verified | U-turn and Volt Switch can land with no reserve. Baton Pass needs a legal replacement. Test traps, Pursuit, duplicate species, incoming stat changes and timing. | [Interactions](tests/identity-actions.test.js) · [Timing](tests/battle-switches.mjs) |
| Species abilities | Verified | Check the original forms, 47 abilities, immunities and activation conditions. Magnemite is vulnerable to Ground attacks. Gastly has Levitate. | [Reference](tests/reference-identity.json) · [Abilities](tests/abilities.test.js) |
| Equipment | Verified | Apply Eviolite only when a partner can still evolve. Exercise Choice Scarf, Assault Vest, Big Root, Boots and the correct stat in each comparison. | [Equipment](src/rules.js) · [Actual effects](tests/identity-actions.test.js) |
| Evolution and collection | Verified | Use the level, stone or Linking Cord paths. Check all 72 evolutions and the retained move list. Keep access to the 151 base forms within one journey. | [Evolution data](src/evolution-paths.js) · [Tests](tests/evolution-moves.test.js) |
| Move gallery | Verified | Record each of 192 moves with a legal learner and target, including incoming partners. Decode 6,619 frames and search by all 151 species. Preserve the previous catalogue separately. | [Gallery](preview/kanto/skills/index.html) · [Checks](tests/kanto-media.mjs) · [Guide](tests/combat-guide.cjs) · [Sound and skill effects](tests/skills.cjs) |

## 29 · Update 41 · New journeys and sharing

| Work | Status | What changed | Evidence |
| --- | --- | --- | --- |
| Fresh start | Verified | Save format 4 uses separate slots and a one-time explanation. Leave older saves intact. Preserve device preferences. Verify import, export and recovery in the current format. | [Slots](tests/save-identity.cjs) · [Old installations](tests/kanto-beta-upgrade.mjs) |
| Format 2 Challenge Cards | Verified | Encode the new move and item tables. Decline earlier payloads in links, PNGs and QR codes. Keep the printed edition separate and protect active local matches. | [Cards](tests/community-cards.mjs) · [Visits](tests/community-visit.mjs) · [Resume](tests/community-resume.cjs) |
| Riverbend Gym | Verified | Complete the revised match before export. Test the local Gym with a trainer who has finished or skipped the four opening lessons, including a copy without metadata. Repeat victories must award only one Badge. | [Playable PNG](preview/community/Riverbend-Gym.png) · [Record and play](tests/community-river.mjs) |
| Hunt preparation | Verified | Compare a healthier reserve when tracking a catch, keep useful False Swipe coverage and reject fourfold risks. Confirming changes only the intended starting pair. Recheck cancellation, tracking and odds. | [Paired hunts](tests/kanto-hunt-study.mjs) · [Interface](tests/hunt-pair.cjs) |
| Champion advice | Verified | On itinerary 62, repeated attempts reached the Champion but lost. Follow the Dratini suggestion after the same first three losses. Catch it in Cerulean, then reach the title with Dragonair and Thunder. | [Browser](tests/league-dragon.cjs) · [Routes](tests/kanto-itineraries.mjs) |
| Reverting Ditto | Verified | A Choice Scarf lock belongs to the copied moves. Clear it when the disguise ends. Check a caught Ditto, recall and reloading without changing unrelated combat state. | [Transform](tests/transform.test.js) · [Replay](tests/action-parity.mjs) |
| Moving catch target | Verified | Follow a paralyzed Rattata to its new square, use False Swipe, replace Pikachu and resume. The Premier Ball chance is 99% at 1 HP and 83% without paralysis. | [Browser](tests/wild-practice.cjs) |
| Lava crossings | Verified | Route around a dangerous landing even when the detour starts away from the target. Check Weedle in rain and Parasect in snow. Test Arcanine’s sustained healing against Raticate. | [Paths](tests/cinnabar-paths.test.js) · [Settings](tests/battle-stress.mjs) |
| Contested banner | Verified | On Route 20, Goldeen can cross the shoals for a physical attack while Shellder holds the banner. Keep a lone defender in place. | [Lineups](tests/battle-lineups.mjs) · [Defenders](tests/cinnabar-paths.test.js) |
| Pursuit and phases | Verified | If Pursuit triggers a boss phase during movement, reassess the attack against the new terrain and positions. Reproduce skirmishes 52937 and 56045. | [Battle replays](tests/battle-stress.mjs) |
| Useful equipment | Verified | Choose held items that can actually help the equipped moves and evolutionary stage. Explain inactive gear before equipping it or evolving. | [Gear](tests/active-gear.test.js) · [Party and Bag](tests/bag.cjs) |
| Recovery screen | Verified | Check for dangerous reserves, suggest available counters and explain the cost of losing range or exposing a charge. On Victory Road compare held items, or review how evolving changes Speed before deciding. | [Browser](tests/kanto-training.cjs) · [Late Misty](tests/cerulean-route.test.js) · [Comparison](tests/cerulean-route.cjs) · [Victory Road](tests/victory-gear.test.js) · [Gear controls](tests/victory-gear.cjs) |
| Practice kit | Verified | Open Surge, Blaine, Victory Road and the Champion at three difficulties. Reload restores the checkpoint. Browser saves and preferences stay separate. | [Isolated sessions](tests/kanto-playtest.mjs) |
| Public release | Verified | Update 43 is live on ptac.rgbknights.com. Update 41 introduced the current save format. Checked the public build, all 151 motion files, the first lesson, save and resume, the returning-player notice and preserved preferences. | [Update 43 review](V2_STORY_REVIEW.md) · [Public checks](tests/live.mjs) · [Community League](COMMUNITY_SCOPE.md) |
