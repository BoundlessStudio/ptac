# Pokémon Tactics · Kanto combat update

Choose Bulbasaur, Charmander, Squirtle or Pikachu in Pallet Town. Catch your next two partners yourself. From Viridian City, choose any of seven Gym Leaders, investigate Team Rocket and decide whom you’ll stand with at Silph Co. Giovanni waits for the eighth Badge.

**[Play Pokémon Tactics](https://ptac.rgbknights.com/)** · [Update 50 announcement](release/Pokemon-Tactics-Update-50-Discord.txt) · [Update 43 patch notes](release/Pokemon-Tactics-Update-43.html) · [Update 43 announcement](release/Pokemon-Tactics-Update-43-Discord.txt) · [Previous update with gameplay clips](release/Pokemon-Tactics-Update-41.html)

**Update 50** expands Save files from three slots to ten and lets you [move a save between devices](#move-a-journey-to-another-device). The Bag and Poké Mart have 18 new items and icons for all 71 items. You can continue your Update 41 journey and use existing Update 41 Challenge Cards. [See the Kanto story checks, screenshots and test results](V2_STORY_REVIEW.md).

[Open locally](index.html) · [Community League features and checks](COMMUNITY_SCOPE.md) · [Quick start](PLAY.txt) · [Trainer’s guide](TACTICS.md) · [Combat reference](COMBAT.md) · [Release checklist](KANTO_STATUS.html) · [Campaign review](CAMPAIGN_REVIEW.html) · [Test report](REVIEW.md) · [Browse the 48 battlefields](preview/kanto/field-review.html)

![Six partners at Route 1 bridge and four custom Gym Badges](assets/pokemon-tactics-community-league-21.jpg)

## Play

Download or clone the game and open `index.html` in a WebGL 2 browser. Keep the assets folder beside it. Source hosting services usually display the file as text. Follow [Development](#development) to play through a local web server. The [public site](https://ptac.rgbknights.com/) uses the same combat rules. Each browser and address has its own saves.

**Coming from a version before Update 41?** Start a new journey and recreate older Challenge Cards. Sound, graphics and accessibility preferences carry over. Older saves remain untouched. This build opens format 4 saves and format 2 Challenge Cards.

### Move a journey to another device

Each browser has **10 save slots**. Your first three saves keep their original slot numbers. Open **Save files** from the title screen or the campaign menu.

1. In the online game, choose **Share link** beside a save. On a phone, tap the gold chain icon. Check the trainer and location, then choose **Create link**.
2. Scan the QR with your other device, or use **Copy link** or your device’s share menu. Send the six-digit code separately. Anyone with both can open the copy.
3. Open the link in the browser you play in. Enter the code, choose a slot, and confirm. Check the trainer carefully before replacing an occupied slot.

The link works for up to 24 hours. You can disable it on the sharing screen. Six incorrect codes close the link. A successful import saves the copy locally and asks the server to remove the link. If that request fails, the game tells you. Your original stays in place. To bring later progress back, make a fresh link from the device you played on. Community League records and device preferences stay local.

For offline play or a lasting backup, use **Export** and **Import** to move the JSON file. If another tab updates your active slot, saving pauses. Choose **Export current game** or **Save here** in a different slot to keep both. Choose **Load latest** to switch to the newer copy.

### Start playing

- Choose **Game modes** on the title screen or **Menu → Game modes** during your journey. Look for the crossed flags. Skirmish, Sandbox, Route 1 practice and the battlefield editor work from the title without starting a campaign. In the game menu, **Campaign** groups your journey tools, **Game modes** lists challenges and practice, and **Settings** contains audio, display, battle and keyboard preferences.
- Oak teaches movement, attack previews and catching. Pidgey pecks at berries until disturbed. Choose Rattata or Bellsprout for the meadow. Only the one you picked appears in that lesson. Find the other on a later expedition. Skip or replay individual lessons through Call Oak. With fewer than three partners, use **Catch a partner with Oak** in Viridian City. If you venture out alone there before your first Badge, Oak can lend a Pidgey for the expedition.
- On the [desktop map](preview/kanto/viridian.png), the gold button shows your next step. On [phones](preview/kanto/viridian-phone.png), tap **Explore city** for [services, missions, wild expeditions and paths](preview/kanto/explore-city.png). The map remembers your view. Explore 59 destinations, 71 connections, 44 story encounters and 78 requests. Viridian Forest is optional. Officer Jenny tracks open leads under **Journal → Rocket investigation** and at the locked final Gym.
- Train a new partner on **Route 1** at Lv. 2–5 or take your main team to **Route 22**, where levels scale with your party and Badges. The [habitat guide](GAME_DESIGN.md#wild-levels-by-location) lists all 32 fixed and 21 scaled locations. Search **Find a place** for `fixed`, `scaled` or a level such as `Lv. 5`.
- Open **Party** to see who needs healing. Tap the medal for your Trainer Card. The two gold counts on Menu and Pokégear refer to the same Inbox. **Mark all read** keeps invitations in History. Reach Professor Oak through Pokégear or call him directly from the battle menu.
- Lead two or three members of a six-Pokémon party. Every partner occupies one square. Type matchups, height, defensive cover, move timing and energy affect each turn. The [searchable battle guide](feedback/combat-update/Battle-guide.html) covers 192 moves and 151 Pokémon. Read the [changes to the old move list](feedback/combat-update/Retired-moves.csv) or browse the [video examples](preview/kanto/skills/index.html).
- Your [level 5 starter](COMBAT.md#starter-moves) has four moves equipped and one more to try. A partner learns at most one move per level after its starting set. If you gain several levels together, review the new moves in the free Move Reminder from Viridian onward. Compare the moves against your partner’s six current stats and choose which of four slots to change. The [phone preview](preview/kanto/vine-wall.png) shows how a physical move uses Attack.
- Check the [Gym guide](preview/kanto/gyms.png) for levels. Then open **Type matchups** before deploying. Even the introductory trainer can be dangerous. Rain Dance weakens Fire at Cinnabar. Mud Shot slows Electric opponents at Vermilion. Follow the trail suggested after a loss or try another Gym first.
- Win five consecutive matches at the League. Afterward, recruit legendary partners, rematch Leaders, try the Battle Tower and finish the Pokédex in one save. Sandbox and Skirmish are available separately for practice.

![Inspecting the route to Clefairy’s cage in Mt. Moon](preview/kanto/moon.png)

## Play a friend’s challenge

[Try Riverbend Gym online](https://ptac.rgbknights.com/#c=AgJWofUuhFWQy0orQRCG_7l4knPwwrnJOYJQguIuoGsvEDEiCIKKrlvTJoNJeuyeMQwo6EJc-QA-io_ga_gi-vdMoji1qK6vq_-_psIgiCaBqYPkSttTPWjLTtFH7cDkmZYVNLf1ldbSNb22k6yr5dQm7Y5uyJYaSGFyS2jZkCqbDbR1cp5QQslQFaLOrHFuE-tHXZWROHGmryXTqj809mJBTrSylcine1NRXoZJ1pWUVrqB_SNbiONdMujI4WWe2KynJU_Lcax_2JDd7PX2ydG3Y0xb0p46o48Rl1uKOM2LVmKJipSC3z_cghABA2EMRPer-BGj9oIYW5j1OCZh4gET-IYbYKnsmXguSZ1sNvpPhL81TfSLz67xJ_CkTskY_3CMOezVSMLfU548YBL3mMb0aMPSLBdK_7doaWYtWp7fCO4QMeoI0SrPMcfwOSwjQIsRsp4pme_zf-FpMOqpyCLjkbFYVp9s3Fvxca5YVVW9FcVIlT6conIbe3FOsp9-R1--d5q-QZs) or save the [Challenge Card PNG](preview/community/Riverbend-Gym.png). Lead Pikachu, Bulbasaur and Squirtle against Eevee, Charmander and Vulpix on the Route 1 bridge. Both teams are supplied at level 50. Win in 12 rounds to earn the Riverbend community Badge. Recreate cards made before Update 41 with the new combat rules.

Opening a Gym link or scanning its QR shows the Gym and Badge right away. If you’re new, choose **Start journey**, pick a trainer nickname and starter, and learn to battle with Oak. Your invitation waits while you play. You can use the usual **Skip** choice for one lesson or the remaining lessons. Skipped catches won’t add partners.

Community League unlocks when all four lessons are complete or explicitly skipped, before the optional city tour. The invitation opens for that trainer. On the title screen it uses the same save as **Continue**. Pokégear and Oak’s advice are available during the lessons.

Choose **Game modes → Community League → Open Challenge**. Choose an image, drop or paste a card, scan the QR or paste the full link. A link opened early stays in the address bar until you reach the map. Inspect the goal, field and rules. Choose your party or rentals if the host left the team open. The opposing team plays locally under AI control.

- **Create Challenge** offers a duel, Gym, rental, boss, mirror match, puzzle or scenario. Choose two or three active Pokémon. Customize defenders and starting positions, select a field or use your editor draft, then set rules, weather and dialogue.
- **Test battle** lets you try the match with the same limits a visitor gets. Win a fixed-team challenge before exporting it. Save the complete PNG or copy the link. A blind match hides lineups on the preview. The playable file still contains the team data.
- **Community Badges** keeps custom Gym wins separate from the official eight. Use **Last result** for a match picture. Only a deliberately added return challenge puts a QR on it.
- **Trainer Card** makes a nonplayable PNG. Pick featured partners, pin up to four community Badges and customize the design. Your defending team is separate.
- **Pokégear** lets you call a contact, ask for tactical advice and browse their available requests. Thank them now or accept a mission to start tracking it. Under **Settings → Pokégear calls**, choose Important, Balanced or All updates. Balanced is the default. Quiet invitations stay open in History while the job is available.

Community records, active matches, card settings, drafts and message history are local to this browser and trainer. A campaign save export carries your journey. It does not include that device’s Community League records. Keep the original challenge files for sharing or playing on another device.

For a link with the refreshed social preview, use [the versioned address](https://ptac.rgbknights.com/?v=2.1).

See the [campaign review](LIVE_2.1_CAMPAIGN_REVIEW.html) and [balance checks](LIVE_2.1_BALANCE.html) for the original Community League release. The [combat reference](COMBAT.md) covers the current rules.

## Design and implementation

[Browse the full status and mission index](KANTO_STATUS.html) or [read the checklist as text](KANTO_STATUS.md). Run `npm run guide:status` to regenerate the offline index after changing the checklist or campaign. Run `npm run test:status` to verify its filters and layouts.

Read the [game design document](GAME_DESIGN.md) or [download the Word edition](Pokemon_Tactics_Game_Design.docx). Run `python tools/design-doc.py` from the root with `python-docx` and the project’s Node dependencies to rebuild the Word edition.

| System | Start here |
| --- | --- |
| Map, discovery and field puzzles | [Atlas](src/kanto/atlas.js), [travel](src/kanto/travel.js), [map controls](src/kanto/map.js), [field techniques](src/traversal.js) |
| Missions, Leaders and postgame | [Plot](src/kanto/plot.js), [requests](src/kanto/requests.js), [Leader teams](src/kanto/leaders.js), [progression](src/kanto/progress.js), [League](src/kanto/league.js) |
| Oak’s lessons | [Action prompts](src/kanto/oak.js), [teaching screens](src/kanto/oak-ui.js), [contextual help](src/kanto/advice.js) |
| Collection and battles | [Encounter and rewards](src/campaign.js), [roster](src/roster.js), [combat](src/combat.js), [trainer AI](src/ai.js), [formation](src/formation.js) |
| Save boundaries | [Save checks](src/saves.js), [journey validation](src/kanto/validation.js), [lesson preferences](src/kanto/preferences.js) |
| Save transfers | [Save files](src/save-files.js), [link and code](src/save-transfer.js), [Worker](server/save-links.js), [storage and deployment](server/README.md) |

## Music

Use the speaker on the title screen to enable sound. [Route 209 – Daylight](preview/opening-theme.mp3) continues through the lab and Route 1. The music note opens the Music room, with its own listening volume. Use Day to hear After Dark or the night version of a regional theme. Tap a Pokémon’s portrait in Inspect or the speaker by its model to hear [its cry](preview/pokemon-cries.wav).

| Volume | What you hear |
| --- | --- |
| Music | Background score, battles and victory music |
| Effects | Skills, movement, surroundings, Poké Balls and the short catching, healing and evolution tunes |
| Pokémon | Automatic and requested cries |
| Interface | Buttons, menus and target selection |

The stereo album includes 35 supplied MP3s and an M3U8 playlist. Run `npm run soundtrack` with the original listening masters in `../pokemon-music` to create the album and checksum locally.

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

### Verification and distribution

See the [2.1 combat and touch verification guide](tests/contract/README.md) for case IDs, the reviewed rules, visual references, failure artifacts and replay commands.

| Command | Scope |
| --- | --- |
| `npm test` | Rules, saves, campaign progression and model data |
| `npm run test:change` | Focused regressions and a live action for each pair |
| `npm run test:pr` | All first uses, progression, independent calculations and core touch journeys on the candidate |
| `npm run test:ipad:full` | After `build:candidate`, run both browser engines on ten layouts, reduced heights, all starters, rotation and release comparisons |
| `npm run test:nightly` | Full verification, including every matchup and all iPad journeys |
| `npm run test:source` | Check browser code for invalid references, duplicate definitions and unreachable actions |
| `npm run test:motion` | Motion banks and three 318-battle replays covering the original loadouts, revised move levels and persistent stat stages. Check the full battle state and presentation side effects after each command. |
| `npm run test:combat:stages` | Compare setup, healing and switching in regular and experimental battles. Challenge Koga and Lorelei with a setup team. In all ten legendary encounters, compare the same team with and without a reset move and reload after each phase. |
| `npm run test:feedback:desktop` | Desktop browser checks for calls, notifications, field reactions, move comparisons and gallery examples |
| `npm run test:feedback:candidate` | Run the campaign feedback checks against the locally built web version |
| `npm run test:desktop:frames -- --timing` | After packaging and building the candidate, measure a six-Pokémon battle in a fresh browser profile. Use an idle accelerated desktop. Omit `--timing` to collect frame data without enforcing a hardware target. |
| `npm run test:contacts` | Caller dialogue, delivery frequency, request choices, acknowledgments, referrals, tracking and history |
| `node tests/cerulean-route.cjs` | Try the reserve counter and move advice from a late Cerulean defeat with a team raised in play |
| `npm run test:community` | Profile, Pokégear, card integrity, creator wins, battle outcomes, trainer unlocks and link import, image recovery, records and isolated play in desktop and touch browsers |
| `npm run test:community:matrix` | All 7,488 combinations of 48 fields, 13 objectives, two active limits and six AI styles. Writes a local results file. |
| `npm run test:community:candidate` | Run after building the web candidate to include the lesson gate, trainer play, two-tab safety and the hosted-style UI |
| `npm run test:menu` | Check title and map shortcuts, practice isolation, mode requirements, keyboard and touch navigation, settings and Community League access in Chrome |
| `npm run test:community:access` | Check the Community League dialogs on desktop and phone layouts with axe-core after building the web candidate |
| `npm run test:community:sharing` | With the web candidate and Playwright’s Firefox and WebKit installed, check the Riverbend PNG, QR-only recovery, a full Unicode challenge and the transport limit across Chrome, Firefox and WebKit |
| `npm run test:kanto:orders` | Each starter and all 5,040 choices of Gym order, using simulated outcomes at the progression boundary. Includes 1,152 opening paths, 384 Rocket routes, four journeys following Oak’s suggestions and two end-to-end habitat checks |
| `npm run test:kanto:rocket` | Play real battles through the League, completing Silph Co. at each possible Badge count with each starter |
| `npm run test:kanto:itineraries` | 168 complete campaigns with distinct seeds. Every combination of starter, meadow choice, difficulty, Leader and non-final Gym position plays a real fight |
| `node tests/kanto-first-gym.mjs 32` | Compare 16,128 opening routes across all four starters, meadow catches, difficulties, first Gyms and three preparation strategies. Review the instructor fight separately from the Leader. |
| `node tests/kanto-cinnabar.mjs 32` and `node tests/kanto-surge-options.mjs 256` | Play out the recommended recovery options at Cinnabar and Vermilion with the usual capture and tracking rules. |
| `npm run test:kanto:first-recovery` | Try 2,880 solo starts after selling every ball and spending the remaining cash. Check Oak’s alternate path on every unsuccessful first return. |
| `npm run test:kanto:summit-gear` | Replay Ember’s first Victory Road loss. Compare two leads and three ways to use held items, then test storing, fielding and evolving the same Voltorb. All three difficulties use matching seeds within each comparison. |
| `npm run test:kanto:first-ui` | Import a first blackout into the web candidate on a phone in both orientations and on desktop. Recover both missed partners while keeping the tracker and Bag unchanged. |
| `npm run test:kanto:gym-retries` | Resume teams that missed their initial Cinnabar or Vermilion goal. Keep their last save, supplies, earned levels and catch results through every retry. |
| `npm run test:kanto:tower-rival` | Compare Volt’s original party with a five-partner lineup on the same 256 battle seeds. Check equipment and free move changes separately. |
| `npm run test:kanto:dialogue` | Check the Kanto dialogue and guidance branches in one Node process. The 16 measured files must reach 100% line, branch and function coverage. |
| `npm run test:kanto:copy` | Generate calls, invitations, mission text and battlefield advice from four campaign paths and check the wording. |
| `npm run test:dialogs` | After building, use Chrome to check text selection, saved drafts, outside clicks and taps, keyboard focus, explicit exits, calls, protected choices and graphics recovery. |
| `npm run test:kanto:moment` | Check the rival, Blaine, rescue handoff, archived invitation, Journal and Oak on a live field in Chrome. |
| `npm run test:kanto:oak-options` | Open Oak’s seven topics and move explanations for every species before the first Badge and after the League in Chrome. |
| `npm run test:kanto:conversation-options` | Open the contact questions found in the four sampled journeys in Chrome. Follow invitations, thank callers, check the objective, call back and track a request. |
| `npm run test:kanto:notes` | Verify the Update 43 notes in Chrome with networking off. Check images, links, keyboard navigation and wording against the Discord copy. |
| `npm run test:review` | Build [the campaign review](CAMPAIGN_REVIEW.html) from recorded results and test all filters, browser journeys, mobile layouts and offline access in Chromium, Firefox and WebKit. |
| `npm run test:kanto:sweep -- --workers=4 --resume` | All 60,480 championship paths. Rebuild the [interactive balance report](KANTO_BALANCE.html) with `npm run guide:balance` and check it with `npm run test:balance`. |
| `npm run test:kanto:champions` | Separate long run. Win all 5,040 open Gym orders with each starter on one difficulty, including Team Rocket, Giovanni and the five League opponents. It shares earned map saves up to each choice and plays the battles after it. |
| `npm run test:quests` | Three complete campaigns with real tactical combat, all requests and a League rematch |
| `npm run test:kanto:ui` | Oak, navigation, matchups, story decisions, save boundaries, the League and responsive controls |
| `npm run test:kanto:journey -- --mobile --first=4 --pick=19 --postgame --mentors --scout --adapt` | Play through a fresh phone-sized browser with the public controls. Follow the suggested PC or habitat partner after a loss. Diagnostic saves and screenshots stay in `.work/adventure/` |
| `npm run test:kanto:journey -- --first=7 --pick=69 --path=Rescue --group=League --order=6420351 --scout --mentors --second --forest --collect --run=dex` | Complete a fresh browser journey, defend the title and fill all 151 Pokédex entries. Add `--resume` to continue from this run’s last saved return to the map |
| `npm run test:browser` and `npm run guide:images` | Capture current play screens, play the final Pokédex catch on this build and rebuild the Kanto guide images |
| `npm run verify` | Standard combat and browser checks |
| `npm run verify:full` | Extended combat, collection and campaign checks, including hundreds of thousands of simulated battles |
| `npm run test:candidate` | Local web release, save upgrades, textures, metadata, sharing, recovery, tablet touch paths, resize and paired release checks |
| `node tests/kanto-beta-upgrade.mjs --all --from=path/to/previous/dist` | Check a previous 2.1 release and the new web candidate at the same local address. Confirm a clean start with separate slots and unchanged older data in Chromium, WebKit and Firefox. |
| `npm run test:candidate:hub` | Exercise the hosted candidate’s map, city screen, rotation, Gym guidance, reinforcements, party indicators, inbox, gestures, wild actions and move review |
| `npm run test:resizing` | Check visible screenshots before and after changing quality, rotating a phone, orbiting a battle and rotating the Pokédex model. Includes WebKit, Chrome and Firefox. |
| `npm run test:tabs` | Open two new journeys against the same slot in Chrome, Firefox and WebKit. Test the stale-tab pause, backup and independent copies. |
| `npm run test:save-links` | Check the transfer service and move a save between isolated browser profiles in Chromium, WebKit and Firefox. |
| `npm run test:portable` | Move one Champion backup across slots in fresh desktop and touch profiles. Add `-- --all` to include Playwright Firefox and WebKit, or `-- --journey=NAME` to read a completed local journey under `.work/adventure/NAME`. With both builds ready, add `--distribution` to test the extracted ZIP and local web candidate. |
| `npm run package` and `npm run test:offline` | Build and check the local ZIP under `release/` |

Record browser journeys with `--milestones`. Use `node tests/kanto-backups.mjs --record` to freeze only simulator saves under `.work/kanto/backup-tests`. To create a separate four-starter set, include `--community --record`. The files are immutable. Omit `--record` to replay. Add `--complete` to require the full set of starters, all three endings, the complete Pokédex, Tower and in-battle saves. The Community set requires a complete collection on a Pikachu journey. These checks leave the player’s slots alone.

To check one order, run `npm run test:kanto:champions -- --starter=4 --order=2456103`. The starter is a Pokédex number. The seven digits are Gym IDs in the order you want to play, from Brock (0) to Blaine (6). Giovanni always comes last. A shorter prefix explores every continuation. For a full sweep, run each starter and first Gym separately or leave both options out. Add `--resume` to finish an interrupted division with the same options. The test compares hashes of restored checkpoints and counts shared fights once. Use `--report` to validate all 21 divisions for that difficulty. Results are grouped by build under `.work/kanto/`.

The default is Standard. Add `--difficulty=Relaxed` or `--difficulty=Expert` to a full sweep, an individual route or a report. Each setting has separate save hashes. Holding seeds, starter picks and decision strategies fixed across settings isolates the opponents’ behavior. Run `npm run test:kanto:report` after all three full sweeps to validate every route and summarize battles and losses by difficulty.

For a short cross-check, `npm run test:kanto:sweep -- --sample --workers=2` plays one complete order in each of the 84 combinations of starter, first Gym and difficulty. Leave off `--sample` to play all 60,480 paths. Add `--resume` to finish an interrupted run. The runner checks the game, test strategy, release and Node version, writes a log per combination and reports any paths still blocked. A full sweep can take several hours. After it finishes, `npm run guide:balance` and `npm run test:balance` build and check the offline playtest report with filters and CSV export.

To try the four fights flagged by playtesters, run `npm run package` then `npm run test:kanto:playtest`. Open the resulting `.work/kanto/playtests/<version>/practice/index.html` locally. Choose a difficulty and use **Play** to start on the battlefield. Reload to reset. This private kit uses the packaged game with an isolated copy of Rin’s team. Close the tab to discard the run. It is excluded from the site and offline release. See [the four playtest questions](REVIEW.md#where-players-needed-another-attempt).

For an interrupted journey, use `npm run test:kanto:journey -- --milestones --adapt --run=road` to record actual game saves from Oak’s lab to the title match. Run `npm run test:portable -- --journey=road --milestones --distribution --all` after building both distributions. The test follows files through each browser’s Import, Continue and Export controls in separate profiles. Use `--stages=rival,relay,wild` in place of `--milestones` to replay a shorter list.

For the Tower transfer check, run `node tests/tower-playthrough.mjs --milestones` after building the game. This starts from a seeded, postgame fixture, suspends a real Viridian request and plays all twelve floors through the UI. Use `npm run test:portable -- --journey=tower-535 --tower --distribution --all` to replay eleven saved positions across browsers, including a pending team replacement and a prize. For a touch run add `--touch` to the first command and use `tower-623` for the second.

`npm run build:candidate` creates a web build in `.work/kanto/candidate/dist/`. It does not publish. Generated ZIPs, checksums, private playtest saves and the separate Sites checkout stay out of Git. The web build ships the base models only. The [social card](assets/pokemon-tactics.jpg) uses the opening battlefield.

## Source and game data

- [Kanto artwork](art/kanto/) contains the supplied region illustration and 24 transparent portrait concepts. Run `node tools/kanto-art.mjs` to pack the map and cast. After changing the cast or Pokémon portraits, run `node tools/portrait-icons.mjs` to refresh the small menu icons. The in-game species portraits come from the 3D models.
- [Field and Gym compatibility](src/kanto/field-data.js) comes from a [fixed PokéAPI data snapshot](https://github.com/PokeAPI/pokeapi/blob/8ad646541e6b13fd4a51734ea7444bfd4da224be/data/v2/csv/pokemon_moves.csv). The [importer](tools/kanto-moves.mjs) accepts local source CSVs. Ordinary builds and gameplay need no download of move data.
- The character meshes, skinning and actions were converted from the supplied [Biochao Gen 1 pack](https://biochao.gumroad.com/l/maiwuw). The original .blend files remain in Gen1. [The runtime manifest](assets/manifest.json) records source files, rigs, material warnings and animation mappings. There were 222 source files, including multiple rigs in some files. The duplicate Zapdos variant in pm0125_31.blend is counted once under pm0145_31.blend. Kakuna and Kabuto use their hit reactions and a fade when fainting. Some source actions serve more than one purpose.
- This is an unofficial fan game. No redistribution license for the supplied character assets was verified. The browser build serves converted runtime assets, which visitors' browsers download to play. It contains no original .blend files, private saves, build tools or credentials.
- [PokéAPI species data](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv) helped establish base values and typings. The [move table](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/moves.csv) provided a cross-check on types and damage classes for 184 moves with matching English names. [The reference check](tools/reference-moves.mjs) looks for each species or an earlier form in the [move eligibility records](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_moves.csv). The [level list](feedback/combat-update/Learnsets.csv) also flags direct records for that species in version groups 20, 23 or 25. Eight tactical techniques are unique to this game. Damage, learning levels, alternate colors, evolution rules, story and tactical balance are specific to this game. See [software and data credits](NOTICES.txt).
- The [music player](src/music/player.js) uses repeat markers from the supplied recordings. Route 209 is credited to Hitomi Sato in the studio notes. See [software and asset credits](NOTICES.txt).

### Battle effects

The [move timings](src/skill-style.js) set the impact and reaction cues. The [battle renderer](src/effects.js) anchors effects to the current pose, projects them onto the affected squares and restores the scene after each cast. The game uses the same models at all zoom levels.

The [CC0 collections from Effekseer](https://effekseer.github.io/en/contribute.html) supplied 16 texture masks and 75 particle paths from six sample projects. The [texture sheet](src/skill-atlas.js) and [motion data](src/skill-paths.js) are already included in the source. To rebuild the texture sheet from the original archives, run `node tools/pack-skill-art.mjs`. See [NOTICES](NOTICES.txt) for credits.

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
npm run build:candidate
```

Check the export log for FAILED entries. Every zoom and graphics setting uses the same mesh. The local audit also checks the archived rigs. Fifteen archived variants lack at least one of the seven battle motions and will need attention before any future release. To extend the game, start in [roster](src/roster.js), [rules](src/rules.js), [boards](src/boards.js), [story](src/story.js) and [campaign](src/campaign.js). [Combat](src/combat.js) holds the deterministic simulation and [stage](src/stage.js) handles its visual presentation.
