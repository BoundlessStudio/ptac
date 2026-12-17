# Pokémon Tactics · Legends of the Wild

A single-player Pokémon fan game. Build a party of six and lead two or three partners at a time on rotatable 3D battlefields. Progress lives in the current browser.

**[Play Pokémon Tactics](https://ptac.rgbknights.com/)** · [Watch Ditto and Mew use Transform](preview/ditto-transform.mp4) · [Run locally](#development)

[Combat update and test results](COMBAT.md) · [Search all 257 moves and 151 Pokémon](feedback/combat-update/Battle-guide.html) · [Move list](feedback/combat-update/Move-list.csv) · [Learn levels](feedback/combat-update/Learnsets.csv)

![Main menu on Sunbrook Bridge](preview/main-menu.png)

[Watch the 81-second opening](preview/opening.mp4) · [Watch the gameplay preview](preview/tactics.mp4) · [Main theme](preview/opening-theme.mp3) · [Music room](#music) · [Tactical design review](TACTICS.md) · [Model review](REVIEW.md) · [151-model gallery](preview/model-review.html)

[Compare the updated battle effects with version 23](preview/skills/index.html) · [Watch 20 moves](preview/skills/showcase.mp4) · [Browse the earlier 205-move effects showcase](preview/skills/library.html)

The effect previews use staged casts on Sunbrook Bridge. While paused, choose a move to inspect its key frame. Switch to **Compare** and drag the divider or use **Loop move** to follow one cast at a slower speed. The previews are kept outside the game and its offline package.

## Play

[Play at ptac.rgbknights.com](https://ptac.rgbknights.com/). No account is needed. The [original GPT Site address](https://pokemon-tactics-legends-of-the-wild.rgbknights.chatgpt.site/) stays available. You can also open [index.html](index.html) directly in a WebGL 2 browser. Each address and browser has separate saves. To switch, use **Menu → Save files → Export** at the old address, then **Import save** at the new one. A temporary-save warning means the current tab is the only copy until you export.

Choose **New game** and [pick your first partner](preview/first-partner.png). Pikachu, Bulbasaur, Charmander and Squirtle all travel with you. Your pick leads and starts with extra Friendship. Enter a name if you like and choose **Start journey** for a four-scene prologue. It leads straight into Tamsin’s **River lesson**. Choose Preview and Confirm for each move, then **Begin Chapter 1**. The on-screen controls let you pause, revisit a scene, or skip the story or lesson separately. Enable Reduce motion in Settings to advance the story at your own pace.

**Continue** restores the last slot, including a partially completed lesson. **Save files** lets you load another slot or import a backup. Opening the main menu or watching the story leaves existing saves untouched. A new game uses an empty slot first. **Menu → Main menu** saves and returns to the title.

Check the turn order in [Chapter 1 on Sunbrook Bridge](preview/public-site.png). Move toward the bridge, preview an attack, then confirm. Try [catching Eevee](preview/catch-eevee.png). On the [victory screen](preview/party-victory.png), give it a nickname and open its Pokédex entry. Pick a newly learned move to [compare it against any of your four](preview/move-comparison.png). **Continue** takes you to the conversation, then the map. **Menu → Back to world map** leaves an unfinished campaign encounter. You can deploy again from the map.

To replay the lesson in Sandbox, open **Menu → Game modes → River lesson**. Preview and confirm each of the five moves. Stay in Free play and switch to an Ice move with the flask to freeze the crossing. Leaving practice restores your campaign encounter. The [quick reference](PLAY.txt) covers keyboard, mouse, sound, touch gestures and saving.

## Music

On a first visit, tap the **speaker** at the top right of the main menu to enable sound. [Route 209 – Daylight](preview/opening-theme.mp3) continues through the four story scenes, all five moves in the River lesson and Tamsin’s last line. Going back or skipping a scene leaves the music playing. **Begin Chapter 1** brings in [Something in the Grass](preview/wild-theme.mp3) for your first battle.

[Listen to ten Pokémon](preview/pokemon-cries.wav). The sample plays Bulbasaur, Charmander, Squirtle, Pikachu, Pidgey, Ekans, Jigglypuff, Onix, Lapras and Mew in that order. The game makes all 151 voices locally. Tap a portrait in [Inspect](preview/status-inspect.png) or the speaker on a partner’s model to hear just that Pokémon. In [Settings](preview/cry-settings.png), **Sound** switches game audio on or off and **Auto cries** controls whether Pokémon call on their own. You can still request an individual cry when game sound is off.

| Volume | What you hear |
| --- | --- |
| Music | The background score, including Route 209, battles and the victory music |
| Effects | Skills, movement, surroundings, Poké Balls and the short catching, healing and evolution tunes |
| Pokémon | Cries in the field, party, evolution reveal and Pokédex |
| Interface | Buttons, menus and target selection |

The [four sliders](preview/audio-phone.png) work independently. Older preferences use your existing Effects level for both Pokémon and Interface until you adjust them. A zero stays muted.

Tap the **music note** beside the speaker to open the [Music room](preview/music-room.png). Choose a song, seek or pause. The Day button switches to [After Dark](preview/music-phone.png) on Route 209 and to the night arrangement on each of the eight regional themes. The preview uses its own volume control and plays the full endings. Closing it restores your game audio settings.

*The First Throw* and *Postcard by Ferry* are available in the Music room. *Follow My Lead* plays in practice. The Worldheart battle keeps the same beat in phases one and two, then switches to *Worldheart Ascending* on the next beat. Use **Final phase** to hear the change at 1:30 in [One Last Throw](preview/finale-theme.mp3).

The stereo album includes 35 supplied MP3s and an M3U8 playlist. Run `npm run soundtrack` with the original listening masters in `../pokemon-music` to create the album and checksum locally. The gameplay videos above were recorded with the earlier score.

## What's playable

| Feature | Included |
| --- | --- |
| Story | 32 missions, eight kingdoms and badges, eight faction decisions and three endings |
| Exploration | 56 optional encounters, day and night expeditions, roaming and shiny Pokémon |
| Combat | 40 authored fields, 13 objectives, 18 types, 257 moves, 18 type paths plus Balance and six weather states |
| Guardians | 10 multi-phase encounters featuring Articuno, Zapdos, Moltres, Mew and Mewtwo |
| Roster | 151 playable species, each with one full-detail rig and an optional shiny palette |
| Other modes | Skirmish, four-round trainer tournament, wild expeditions, 12-floor Battle Tower, battlefield editor and Sandbox |

- Open your [Trainer Card](preview/trainer-card.png) from the map or menu. Select a Gym Badge to see its Leader and route. The [Hall of Fame](preview/hall-of-fame.png) records your team when you first finish the story, even if you later change their moves.
- Equip up to four moves. In the Pokédex, filter by **Coverage** for damaging non-Normal attacks outside the Pokémon’s types or **Stat changes** to find setup moves. In Party, select a move to compare replacements. Relearning is free.
- [Watch Ditto and Mew use Transform](preview/ditto-transform.mp4) on Sunbrook Bridge. Ditto knows only Transform. Choose a Pokémon on either team, [check its moves and stats](preview/ditto-transform.png) and take its form until recalled or knocked out. [Mew](preview/mew-transform.png) can bring three other moves alongside Transform. See [how copying works](TACTICS.md#use-transform).
- Lower Defense with Tail Whip to strengthen a physical hit. Lower Sp. Def with Fake Tears for a special attack. Speed changes recovery time. Steps tell you how far you can walk. A queued attack retains its impact time.
- **Type matchups** in [the briefing](preview/team-matchups.png) checks your four moves against each opponent. Swap leads before battle. The [Move reminder](preview/move-reminder.png) can suggest an already learned move for a tough opponent. Compare any of the four slots and choose **Save party** to keep the new moves and order. Lead swaps also work between Tournament rounds and Tower floors.
- [Pokémon vary in size](preview/field-sizes.png). Every Pokémon, including Onix and guardians, occupies just the tile under its ring. Wings and tails can hang over neighboring tiles. Tap the center of a ring or an HP bar. When a larger Pokémon blocks your selection, [the overlapping area fades](preview/field-overlap.png). [Watch the camera rotate around Rattata](preview/selected-pokemon.mp4).
- Inspect a portrait in the turn order to see movement, facing, abilities, moves and terrain. Right-click a unit or hold it on a touch screen. Select a target on the field or use an available portrait in the forecast.
- Point at a blue tile or [hold it on a touchscreen](preview/river-step.png) to check its movement cost, terrain effects and threats. Lift your finger to keep the preview. Tap to move.
- Open **Moves** and pick a foe’s portrait to [compare your four moves](preview/battle-matchup.png). Review the [outlined area, HP changes and friendly fire](preview/attack-area.png). A clock marks delayed damage. **Stronger** opens a new preview.
- [Green tags](preview/guest-growlithe.png) identify allies who act on their own. Guests fight and escorts follow a gold route. A [dashed shield link](preview/escort-preview.png) shows who you would protect. A solid link shows active protection.
- Choose **Moves → Thunderbolt → Compare positions**. Select an opponent and a blue origin to see the impact, friendly fire and nearby enemies before walking. Choose a position to move, review the aim and confirm the attack. **Undo** returns you to the start of your turn.
- Tap an opponent to [compare the four equipped moves](preview/eevee-options.png), check immunities and see catch chances. Choose a move to aim. A partner who needs to move first can compare positions before walking.
- **Instant** moves hit on this turn. **Charge** locks the highlighted area and gives opponents time to get clear or interrupt. Sunlight makes Solar Beam instant. **Recharge** hits now and costs the user its next turn. Check the hourglass before confirming and open [the timing guide](TACTICS.md#move-timing) for examples.
- [**Field skills**](preview/timing-traversal.png) in Party → Moves list the traversal moves a partner has learned. Keep a partner that knows Fly, Surf, Dig or Teleport in your party to meet the corresponding request. Any of the six can help, even with the move unequipped. Climb uses the natural climbing trait.
- Open **Turn order** under the portraits or press **O**. See the next turns, hazards, round change and charged impacts. Aim a charged move to see its [tentative impact time](preview/timing-aim.png). Hover, focus or tap an underlined term for a definition. Previewing an interrupt selects an attack without committing it. Timing and damage depend on the field at resolution.
- Tap the enemy beacon’s HP or **Compare moves** to check your [four attacks against a barrier](preview/fort-moves-390.png). A good type matchup can save energy. Once the barrier falls, check the new weather and push any defender away before finishing the beacon.
- In a [rescue](preview/rescue-brief.png), finish a turn beside the [sealed Poké Ball](preview/rescue-bay.png) and guide the Pokémon back. Keep the gold route clear. An adjacent defender reduces damage from moves by 35%. The escort registers as seen in the Pokédex.
- Tap a portrait in Turn order to see [condition details](preview/status-inspect.png). The [party list](preview/status-party.png) explains the same symbols on touch, hover or keyboard focus.
- Read the mission strip before moving. Gold dots show the traveler's route. Red chevrons mark the next reinforcement. Block that tile to deny entry. When available, **Hold positions** and **Escort to gate** play out guard turns after showing what they will cost.
- Open **Formation** at the briefing or from the menu before the opening move. Place, swap and turn partners on the actual field. The tray reports adjacent protection, Friendship bonuses and enemy reach. **Battle** commits your plan. Back discards your placements. In a beacon defense, keep a partner beside the beacon to halve the damage it takes.
- Tap a [move row](preview/charge-charizard.png) to aim or the [info icon](preview/charge-ember.png) for cost, timing, damage modifiers and keyword definitions. The **Turn order** panel lists [possible interruptions](preview/timing-interrupt.png) and can show [a route to interrupt a rival](preview/timing-counter-walk.png).
- Use [Surf](preview/partner-surf.png) to connect pools, then open [Turn order](preview/partner-order-390.png) on Pikachu’s turn to preview [Thunderbolt](preview/partner-bolt.png). [Rival trainers](preview/partner-threat.png) can set up attacks too. Moving out of range, changing the weather or switching can foil their plans.
- Use **Threats** or **T** to compare attacks available immediately with those that need movement. Forecasts show forced landings, interrupted charges, friendly fire, hazards and connected water. Guard compares four facings against the first incoming charge if the field stays as shown.
- Tap the row of Poké Balls in battle to see [your party](preview/battle-party.png), including the HP, energy and status of every reserve.
- When a partner faints, [choose who goes out next](preview/choose-next.png). The clock pauses. Review incoming moves, first turn and landing tile before committing. Auto takes the first eligible partner. **Settings → Choose after fainting** lets you use party order during manual play too.
- To [treat a reserve](preview/medicine.png), choose the partner in **Battle party** or select a medicine in **Bag** and tap the portrait under **In Poké Balls**. If a partner's place is taken, [Revive](preview/revive.png) restores half HP inside its ball. An empty place still needs an open tile in range. Using an item ends the turn.
- Choose **[Switch](preview/party-switch.png)** before moving or undo your walk. The incoming Pokémon occupies that tile now. It acts after 18 ticks plus half its usual recovery. The [switch forecast](preview/switch-forecast.png) checks the incoming Pokémon’s typing, ability, held item and exposure to charges. Switching uses the current turn and keeps your Poké Balls. Partners in a Poké Ball recover 1 EP every 24 ticks. **End Turn** recovers up to 2 EP. Missions below level 12 use two leads, later missions use three. Set leads by changing your party order.
- Open the **[Pokédex](preview/pokedex.png)** to compare six base stats, size, abilities, matchups, habitats and evolution families. Search by number, name, move or ability. Filter the [move list](preview/pokedex-moves.png) by Physical, Special or Status to plan your four slots. Party shows each individual’s stats after leveling, gear and training.
- Select [All areas](preview/areas.png) to see how many species remain in each region and sanctuary. The **Party & PC** filter shows the species you have today. The **Shiny** filter opens their shiny palettes.
- Finish all 151 Pokédex entries to earn the [diploma](preview/diploma.png) and Shiny Charm. Every wild Pokémon gets a second shiny roll. Open [Pokédex → Shiny](preview/shiny-rates.png) for the odds per roll. [Auto, Run and the attack preview](preview/shiny-warning.png) flag risks to wild shiny Pokémon.
- Open the **Bag** to heal a partner, give it a held item or [use an evolution stone](preview/stone-bag.png). Giving a new item returns the previous one to the Bag. Using a stone opens a preview. Only confirming the evolution consumes a stone.
- Buy a [Berry at the Poké Mart](preview/berries.png) and select **Bag → Held items → Give**. Sitrus restores HP, Lum prevents a status condition and Leppa restores energy. Check [the forecast](preview/berry-forecast.png) for both sides’ reactions before committing. Open [Battle party](preview/berry-eaten.png) to see what each partner ate.
- Use the **Pokémon Centre** to heal your party and stored Pokémon for free without changing the time. In **PC Storage**, search for a move, ability or item, filter by type or mark a favorite in its summary.
- Leveling unlocks moves for every species except Ditto. You can change a moveset for free between battles. Catch records in [Party](preview/caught-partner.png) show the original ball, location, day and level for new captures. Earlier saves retain their Pokémon without invented histories.
- In **Party → Training**, pick one boost at each of levels 4, 8, 12 and 16. [Bulbasaur](preview/grass-poison.png) has Grass and Poison columns. [Pikachu](preview/electric-balance.png) has Electric and Balance. Every single-type partner shares the Balance column. Mix choices freely. Resetting costs nothing. Expand **Current moves** to see which moves benefit from Attack or Special Attack.
- In **Gear & evolution**, compare stats and abilities before evolving. Use a held stone or one from the bag. Keep your four equipped moves or replace one. Training choices follow the evolved types. Older saves keep learned moves, including previous signatures, and return points for the new training choices. A battle saved under the old deployment rules keeps its starting lineup until the next battle.
- [False Swipe](preview/false-swipe.png) leaves a target on at least 1 HP. At level 5, 27 species can equip it. **Type matchups → Move reminder** offers it before eligible wild encounters. It uses a regular slot. Burn, poison and hot ground can still knock a target out on its own turn.
- At the Mart, tap a price to buy one item or choose [Qty](preview/mart-order.png) to order several. Buying ten of one kind of ball earns a Premier Ball. The bonus repeats for every ten in that order. Choose **Bag → Sell** to review and confirm the quantity and proceeds.
- **Catch** lets you [compare Poké Balls](preview/ball-odds.png) before throwing. The [info button](preview/catch-chance.png) shows how a lower HP total or a status condition could help. Try a Quick Ball in round one, a Net Ball for Water or Bug types, a Dusk Ball at night or a Timer Ball as the encounter goes on. In wild expeditions, [Run](preview/wild-return.png) brings your catches home. An hour passes, your party keeps its injuries and used items stay spent. There are no victory rewards.
- Track wild species from the Pokédex. Two clues in a marked habitat guarantee a sighting on the next expedition there. Win with a deployed partner at 125 Speed or higher to earn both clues at once. A marker identifies the target in battle. Watch for a warning before an attack would knock it out or when switching to Auto. The [End day button](preview/end-day-map.png) uses a bed icon. It opens a [confirmation](preview/end-day.png) with the current and wake-up times. Cancel is focused first. The Centre asks before both morning and evening rests. Visit a Mart for equipment, supplies and stones.
- A scouted expedition keeps the same opponents when you change formation or reload. The map names the actual leader. A Pokédex pin moves the safety warnings immediately, while the first local target keeps the clues. **Next group** means the sighting is guaranteed on your next new outing in that habitat.
- Each legendary guardian has two campaign challenges. Clear either one for a gift and a Seen entry. Win the other, tougher encounter to recruit it. The Pokédex shows both victories and any previously recruited guardian stays yours.
- In **Game modes → Battle Tower**, [choose two Lv. 25 rentals](preview/tower-draft.png) from six. First entry is free. Later entries cost 50 ₽ when you start the first battle. Clear floor 4 to get the fee back. In-progress runs from the previous rules restart for free. Campaign progress and your best floor are safe.
- [Swap and Deploy](preview/tower-prep.png) exchange just two teammates. HP carries over. Recruit one rival after a win or skip. At six, [compare the two Pokémon](preview/tower-compare.png) before deciding. Choose supplies after floors 3, 6 and 9. Floor 8 restores half of everyone’s maximum HP, including fainted teammates.
- Defeat all three Tower guardians on floors 4, 8 and 12 to finish. [Choose one prize](preview/tower-prize.png) from your final recruits or take 600 ₽. A recruit keeps its nature, individual stats and shiny status at your party’s rounded average level. Rentals, guardian bosses, temporary bonuses and supplies stay in the Tower. Tower wins do not count toward the two campaign challenges.
- All 93 alternate models including the eight Pikachu caps are reserved for the future hat system. They stay in the local source library. Public and offline builds omit their rigs and portraits. Older saves and suspended battles switch appearances back to the base species and retain progression. Shiny partners use the same rig with a different palette.
- In the editor choose a template or start from a blank field, paint elevations and props, set blue and red starts, and use Goal for objectives with a destination. **Test** opens team setup. The File menu exports and imports maps as JSON, separately from the three story slots.

## Source and game data

- The supplied design brief informed the original story, encounters and dioramas. Playtesting led to four moves, type-specific training and a smaller field team.
- The character meshes, skinning and actions were converted from the supplied [Biochao Gen 1 pack](https://biochao.gumroad.com/l/maiwuw). The original .blend files remain in Gen1. [The runtime manifest](assets/manifest.json) records source files, rigs, material warnings and animation mappings. There were 222 source files, including multiple rigs in some files. The duplicate Zapdos variant in pm0125_31.blend is counted once under pm0145_31.blend. Kakuna and Kabuto use their hit reactions and a fade when fainting. Some source actions serve more than one purpose.
- This is an unofficial fan game. No redistribution license for the supplied character assets was verified. The public build serves converted runtime assets, which visitors' browsers download to play. It contains no original .blend files, private saves, build tools or credentials.
- [PokéAPI species data](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv) helped establish base values and typings. The [move table](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/moves.csv) provided a cross-check on types and damage classes for 139 moves with matching English names. Each appears on a species or an earlier form in the [move eligibility records](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_moves.csv). For the 993 new species and move pairings, [the reference check](tools/reference-moves.mjs) requires the original species’ own learn record in version group 20, 23 or 25. Damage, learning levels, alternate colors, evolution rules, story and tactical balance are specific to this game. See [software and data credits](NOTICES.txt).
- The built-in ImageGen tool produced the trainer portraits, illustrated atlas and scenic backgrounds. [Current artwork](art/field/) includes the twelve-speaker sheet and the day and night maps. [Earlier art and source briefs](art/) are preserved. [Skill effects](src/effects.js), [persistent hazards](src/fx-ground.js) and [camera fading](src/sightline.js) run in the 3D scene. The game loads optimized WebP copies. The Pokémon portraits were rendered from the supplied 3D models in Three.js. The [music player](src/music/player.js) loads recordings on demand, using the repeat markers from the supplied WAVs. [Sound.js](src/sound.js) mixes Music and Effects independently. Route 209 is credited to Hitomi Sato in the supplied studio notes.

### Battle effects

The [move timings](src/skill-style.js) set the impact and reaction cues. The [battle renderer](src/effects.js) anchors effects to the current pose, projects them onto the affected squares and restores the scene after each cast. The game uses the same models at all zoom levels.

The [CC0 collections from Effekseer](https://effekseer.github.io/en/contribute.html) supplied 16 texture masks and 75 particle paths from six sample projects. The [texture sheet](src/skill-atlas.js) and [motion data](src/skill-paths.js) are already included in the source. To rebuild the texture sheet from the original archives, run `node tools/pack-skill-art.mjs`. See [NOTICES](NOTICES.txt) for credits.

## Development

Open [index.html](index.html) in a WebGL 2 browser to play the checked-in build. For development, use Node 24 and npm. Browser tests use Chrome.

The [original Blender models](Gen1/Gen1) and large [review files](preview) use Git LFS. For a full checkout, install Git LFS before cloning. If you already have a clone, run `git lfs pull` to download those files. For a smaller checkout, set `GIT_LFS_SKIP_SMUDGE=1` when cloning. The game, its runtime assets and the automated battle tests work with either checkout.

```sh
git clone https://github.com/BoundlessStudio/ptac.git
cd ptac
npm ci
npm run build
npm start
```

Open [the local game](http://127.0.0.1:4173/) after the server starts. Run `npm test` in a second terminal to check the game and animation data.

`npm run build:site` builds the public edition in `sites/legends-of-the-wild/dist`. You can test that build with `node tests/hosted.mjs`. Publishing and the historical save-upgrade tests use a separate Sites checkout with its own history. Use `npm run package` to create a local offline ZIP and checksum under `release/`. Generated archives, local test saves and the Sites checkout stay out of Git.

The [1200 × 630 sharing card](assets/pokemon-tactics.jpg) is rendered from Sunbrook Bridge and the seven opening combatants. [The card scene](tools/social-scene.js) uses a posed formation, validates each occupied square and fits the posed mesh inside the square. Gameplay and starting positions are independent of the card. The canonical link, Open Graph fields, X card and VideoGame data live directly in [index.html](index.html) for crawlers that do not run JavaScript.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install locked dependencies |
| `npm run build` | Bundle the browser code, styles, fonts and notices |
| `npm start` | Run the optional local preview on 127.0.0.1 port 4173 |
| `npm run review:skills` | Render all moves, check interrupted casts, verify hit timing and terrain changes, and inspect the six-species bridge scene. Screenshots go to `.work/combat/skill-staging`. |
| `npm run test:combat` | Coverage thresholds, unit tests and deterministic combat checks covering stats, equipment, moves, timing, four-slot sets, switching, skirmishes and campaigns |
| `npm run test:combat:coverage` | Measure the unit suite on 16 modules including Transform, Tower and challenge rules in Node 24. Require 100% line coverage and at least 95% of functions and branches across those files. |
| `npm run test:combat:faults` | Check that tests catch 75 deliberate mistakes, including incorrect Transform stats, failed recalls and duplicate rewards, in isolated processes without changing source files |
| `npm run test:combat:weather` | Test every ordered move pair with each of six starting skies, with a partner and an opponent. Replay one with `node tests/battle-sequences.mjs --partners --weather=Sun --case=4481` |
| `npm run test:combat:collection` | Complete the Pokédex five ways with a single campaign as the starting point. Add `-- --browser` to check each final throw, Run, reload, diploma and Shiny Charm in Chrome. |
| `npm run test:combat:duels` | Play all 22,801 ordered species pairs with their starting moves on Sunbrook Bridge |
| `npm run test:combat:rentals` | Play all 26,352 rental openings to an outcome. Verify supplies, camp choices, rewards and reloads. |
| `npm run test:tower` | Check draft, money, gear, recruitment, 6,480 reward paths, complete climbs, saves, exact swaps, the tournament and desktop and phone layouts. |
| `npm run test:tower:balance` | Play 360 runs across all ordered picks in 12 drafts, then 250 runs with type-aware picks. Report every floor reached. |
| `npm run test:tower:playthrough` | Use only Chrome controls with two fixed campaign seeds. Draft, play the 12 floors with Auto, equip supplies, collect a recruit, reload and resume the original battle on desktop and touch. |
| `npm run guide:tower` | After `test:tower` and `test:tower:upgrade`, package actual browser screenshots into the [offline playtest guide](feedback/Battle-Tower-Playtest.html) and check the guide at seven sizes. |
| `npm run test:tower:upgrade` | Create genuine v30 saves, resume them on a local candidate and import a paused expedition into a fresh offline mobile profile. Set `TOWER_PLAYTEST_DIR` to an extracted build to test the ZIP. The hosted checks run on loopback. |
| `npm run test:expeditions` | Exercise expedition identity, clues, odds, guardians, Run, menu warnings, save integrity and touch controls. |
| `npm run test:combat:lineups` | Test every pair of party sizes from one to six across all 40 maps and 13 objectives |
| `npm run test:combat:matrix` | Play all 18,720 combinations of field, objective, weather, difficulty and deployment size. Replay one with `node tests/battle-stress.mjs --full --case=14515 --trace` |
| `npm run test:combat:settings` | Play all 449,280 combinations of the seven skirmish setup selectors. Replay one with `node tests/battle-stress.mjs --settings --case=53362 --trace` |
| `npm run test:combat:missions` | Check charge replies, siege phases, escort paths and partner attacks in story and side missions |
| `npm run test:combat:stories` | Play 180 campaign paths using four starters, three difficulties, three routes and five training approaches. Totals go to `.work/trainer/reports/combat-483-results.json` by default. |
| `npm run test:combat:full` | Run the routine checks, fault checks and nine extended simulation suites above |
| `npm run test:combat:ui` | Rebuild and exercise combat controls, forecasts, tooltips and the Pokédex in Chrome |
| `npm run test:combat:guide` | Rebuild and test the self-contained field guide and both CSV files |
| `npm test` | Run the unit tests and check movement in every local animation, including the locked variants. |
| `npm run verify` | Build, check every animation, run combat checks, compare forecasts, play campaigns and rental challenges, test the guide and run the full browser suite |
| `npm run verify:full` | Run the normal verification, the fault checks and nine extended simulation suites and all optional quest routes |
| `node tests/adventure.mjs --working --run=story --trainer=Fern --first=1 --faction=Crown --mobile --landscape` | Play all 32 chapters on the local build with the browser controls and Auto. Use a unique run name. Add `--resume` to continue from the last map checkpoint. |
| `node tests/target-preview.mjs` | Resolve attack and catch forecasts in 906 matchups across all species and weather conditions |
| `node tests/target-walk.mjs` | Check the suggested path, actual walk and final aim on all 40 boards |
| `node tests/browser-suite.mjs charge-replies move-taps` | Check touch targets, move details, charge warnings, and interruption after walking on six layouts |
| `node tests/browser-suite.mjs teamwork` | Check partner previews, reload, four move slots, weather, Helping Hand and rival warnings on six layouts |
| `node tests/partner-bridge.mjs` | Start on Sunbrook Bridge, catch Eevee and use Surf followed by Thunderbolt through the normal controls. Append the site URL to check a public release |
| `node tests/partner-series.mjs` | Play all 88 story and side battles with five parties on three difficulties and verify the targets before each partner action |
| `node tests/charge-replay.mjs` | Play each suggested reply across 151 species and six weather conditions with one opposing turn before impact |
| `node tests/browser-suite.mjs fort movement` | Check the two siege phases, tap the beacon through a full camera orbit and verify that legal movement tiles remain accessible |
| `node tests/strongholds.mjs` | Play five sieges with four parties in six starting weather conditions at all three difficulties, saving and reloading at the phase change |
| `node tests/browser-suite.mjs guidance` | Test four move comparisons, safe alternatives, touch previews, ally roles and crowded area attacks at four angles on five screen sizes |
| `node tests/browser-suite.mjs opponent closing-round` | Tap an opponent, check the four moves and test beacon protection, deadlines and the switch forecast |
| `node tests/initiative.mjs` | Check 906 turn schedules for 151 Pokémon against actual wait actions |
| `npm run test:transform` | Exercise Ditto and Mew against 150 eligible species on both sides. Check previews, combat, captures, switching, old saves and the 3D models on phone and desktop layouts |
| `npm run test:transform:balance` | Play 1,200 level 25 Skirmishes as Ditto and Mew. Compare solo and doubles results, record which side they copy, and reload each new form. Check 302 Ditto duels in each of six weather conditions. |
| `npm run test:timing` | Check the three move timings, charge interruption, recovery, weather, all eight traversal requests, all 1,840 local animation clips, tree fades and the phone and desktop controls |
| `npm run test:timing:site` | Build an isolated site candidate, load a version 30 save and check both the compressed models and the timing, traversal and camera controls on localhost. |
| `node tests/turn-timing.cjs` | Aim a charged move, browse stats and moves from Turn order and check the risk of an earlier hit |
| `node tests/simulate.mjs --choose` or `--last` | Test party-order and alternate send-outs over 104 battles, including saving and loading each pending choice |
| `node tests/browser-suite.mjs replacements party-medicine` | Check send-outs after simultaneous knockouts, paused attacks, medicine and party recovery at seven screen sizes |
| `node tests/safe-return.mjs` | Run 864 escort and rescue scenarios, saving and reloading the rescue party on release |
| `node tests/browser-suite.mjs rescue status-icons auto-replace` | Rescue Horsea, check condition symbols and toggle Auto while a knockout is in progress |
| `node tests/forecast.mjs --berries` | Compare 3,228 previews to actual turn results with three kinds of held Berry |
| `node tests/browser-suite.mjs berries berry-forecast` | Buy, give and use Berries, undo a hazardous move and recover suspended turns in Chrome |
| `node tests/campaign-matrix.mjs --profile=berries` | Try all four first partners, three routes and three difficulties with optional Berries purchased from earnings |
| `npm run test:objectives` | Verify the actual win condition in 48 story and side missions with positional or timing goals |
| `node tests/opening.cjs` | Test the loading screen, title controls, automatic and paused prologue, the five guided moves, Continue, save protection, import and Chapter 1 in a fresh browser |
| `npm run test:terrain` | Check all 40 maps in Chrome on Low, Balanced and High, including a 1080p pass. Orbit the fields, check bank and waterfall seams from 0.64× to 4.15×, and test terrain changes, sightline fades and six Pokémon per field. |
| `node tools/terrain-review.mjs` | Build the [offline terrain gallery](preview/terrain-review.html) from the camera checks. Optionally pass two PNG paths to include a before and after comparison. |
| `node tests/open-camera.cjs` | Check camera framing at each transition without relying on the player to resize the window |
| `node tests/title-layout.cjs` | Tap through the prologue and all five lesson steps with reduced motion and check the controls at eight screen sizes |
| `node tests/opening-recovery.mjs` | Simulate interrupted model and script downloads against a local copy of the Site and resume the saved lesson after recovery |
| `node tools/opening-reel.cjs` | Record the full opening through Pikachu’s first turn, with game audio, at normal speed |
| `node tests/browser-suite.mjs cries encounter-calls` | Check all 151 voices in Web Audio, the appearance of an incoming Pokémon, evolution, wild encounters and independent sound controls |
| `node tests/adventure.mjs --run=audio --trainer=Robin --first=4 --faction=Crown --audio --mobile --landscape --motion` | Use the guest controls for a 32-chapter playthrough with music, effects and full motion enabled |
| `node tests/music.cjs` | Play through the opening, check music continuity and audio settings, and exercise all tracks in the Music room |
| `npm run import:music` | Recreate the game recordings and timing table with FFmpeg and ffprobe. The default source is the sibling `pokemon-music` directory. Pass a different folder after `--` if needed. Run `npm run build` afterwards. |
| `npm run soundtrack` | Package the original listening MP3s and playlist, check each recording, and refresh the previews. The source directory is the same as for the importer. |
| `node tests/browser-suite.mjs audio-channels recordings` | Check all four volume sliders against real Web Audio output and compare each repeat against its recorded pickup. |
| `node tools/tactics-reel.cjs` | Record the opening orbit, portraits, map and River lesson from the local game with Chrome and FFmpeg |
| `node tests/campaign-matrix.mjs --run=check` | Exercise all four partners, three routes and three difficulties. Use `--profile=natural` for level and earned stone evolutions, or `--profile=casual --difficulty=Relaxed` to keep starting moves and forms. |
| `node tests/evolution-gallery.cjs` | Load all 72 changes of species with the real 3D rigs, including skip and reduced-motion checks |
| `node tests/browser-suite.mjs registration trainer centre pc switch-portraits after-battle defenders matchups mart wild-practice poke-balls wild-return battle-party round-party` | Check the trainer, badge case, Hall of Fame, healing, storage, rewards, lead swaps and wild encounters with real browser controls |
| `npm run test:quests` | Follow new games on all three faction routes through 32 chapters, 56 optional requests, travel gates and ten guardian encounters on Standard |
| `npm run test:odds` | Check 100,000 groups per region, rare trails on foot, shiny odds with and without the Charm, and 100,000 throws against their forecasts |
| `npm run test:collection` | Play through all 151 entries with earned money and confirm the last throw, victory, Run, reward and reload in Chrome |
| `npm run test:assets` | Play every base rig in the Pokédex and on the opening board, check 40 fields, inspect two full squads and test all 151 models in front of a selected Rattata |
| `node tests/browser-suite.mjs selection-fade aim-overlap` | Orbit past Blastoise and Onix. Check the fade, camera, HP bars, touch targets and the adjacent legal attack tile. |
| `npm run test:clearance` | Check animated vertices against raised terrain in four facings, including corners, passes, all 40 maps and the guardian poses. Use `node tests/clearance.mjs --deep --hosted` after building the site to check the encoded rigs |
| `npm run review:models` | Inspect local base and archived rigs, motion samples, rotations, palette and outline coverage in Chrome |
| `node tools/visual-review.mjs` | Produce the [local review gallery](preview/model-review.html) from the captured base-model frames |
| `npm run package` then `npm run test:offline` | Create an offline ZIP, verify its contents and play it with the network disabled |
| `npm run build:card` | Render the sharing card from the game models, fonts and environment before a Site build |
| `node tests/collection.mjs --style=catcher --run=catcher` | Use earned money, bulk orders, False Swipe and Premier Balls to complete the Pokédex. `--style=bulk` keeps the original move sets. |
| `npm run build:site` | Produce the deployable static Site and validate animation precision |
| `node tests/hosted.mjs` | Check all site files over a local HTTP server and inspect the binary models |
| `node tests/hosted-game.mjs` | Play the staged site with a fresh profile and check its whole Pokédex, guard controls and tracking |
| `node tests/review.mjs` | Verify all 1,661 gallery frames and test local search, type filters, comparison and mobile layout offline |
| `node tests/sharing.mjs` | Validate the card, metadata, robots.txt and sitemap in the Site build. Pass `https://ptac.rgbknights.com/` to check the live domain |
| `node tests/live.mjs` | Check the public game in a clean Chrome guest session |
| `node tests/campaign-matrix.mjs --profile=prepared` | Run all 36 starter, route and difficulty combinations with the Move reminder. For a comparison, repeat with `--profile=natural` |
| `node tests/browser-suite.mjs signatures move-reminder` | Play Splash, test Solar Beam under clear skies and in sunlight, and change moves from the briefing |
| `node tests/browser-suite.mjs field-guide field-party type-growth bag rest feedback` | Exercise the Pokédex, moves, switches and training before and after evolution in Chrome |
| `node tests/end-day.mjs` | Check the map and Centre using touch controls, five cancellations, a reload and one confirmed day. Pass the public URL to test the live site. |
| `node tests/first-victory.mjs` | Play the opening battle, catch Eevee, switch to Squirtle and reload with the same rewards and learned move. Add `--miss` to check the missed throw and replacement after Pikachu faints. Each path uses a repeatable campaign seed. Pass the public site URL to check the live game. |
| `node tests/guest.mjs` | Play Formation, Threats and the entire River lesson through the public controls on desktop and tablet, then reload the original campaign |
| `npm run test:combat:upgrades` | Build a local candidate in `.work/upgrade-candidate`. Load versions 4, 5 and 7 through 31 from the local Site history, resume an in-progress turn, and verify Undo, key bindings and reload in a temporary Chrome profile. Use `npm run test:combat:upgrades -- --version=31` to focus on the old Transform countdown |
| `node tests/published.mjs` | Compare the public files with the staged build and verify that archived models and the old form atlas are unavailable |

The Site loads individual compressed GLBs on demand. The hosted conversion uses normalized 16-bit joint rotations. It checks every key against the local float data and fails above 0.005° error. The offline edition uses self-contained JS envelopes around the compressed GLBs so browsers can load models directly from disk. WebGL 2, Pointer Events and DecompressionStream are required.

### Rebuilding from the original models

The compiled game includes every base species. Only rerun these steps after changing the source files or exporter. Use Blender 5.3 as tested and run from this folder with the Blender executable on PATH. The audit and conversion scripts disable embedded file scripts and write intermediates under .work.

```powershell
New-Item -ItemType Directory -Force -Path .work | Out-Null
blender --factory-startup --disable-autoexec -b -P tools/audit.py -- 25 6 9 143 94 95
blender --factory-startup --disable-autoexec -b -P tools/actions.py
blender --factory-startup --disable-autoexec -b -P tools/export.py -- 1-151 forms
node tools/pack.mjs
blender --factory-startup --disable-autoexec -b -P tools/check-library.py
node tools/portraits.cjs
node tools/portraits.cjs --forms
node tools/portraits.cjs --shiny
npm run review:models
node tools/visual-review.mjs
npm run build:site
```

Check the export log for FAILED entries. Every zoom and graphics setting uses the same mesh. The local audit also checks the archived rigs. Fifteen archived variants lack at least one of the seven battle motions and will need attention before any future release. To extend the game, start in [roster](src/roster.js), [rules](src/rules.js), [boards](src/boards.js), [story](src/story.js) and [campaign](src/campaign.js). [Combat](src/combat.js) holds the deterministic simulation and [stage](src/stage.js) handles its visual presentation.

