# Verifying The Kanto Journey 2.1

Run the commands from the game root with Node 24, the locked dependencies, Chrome, and the Chromium, Firefox and WebKit builds installed by Playwright. Use `npm ci` and `npx playwright install chromium webkit firefox` in a fresh checkout. The paired release test also needs the Git objects for `20590e2`. Use a full checkout for release checks. These commands do not publish anything.

## Which checks to run

| When | Command | Main checks |
| --- | --- | --- |
| Editing | `npm run test:change` | Focused rules, Oak, invitations, Flail, wild routes, field geometry, the editor and one committed action per row, including eligible ally copies |
| Wild encounters | `npm run test:wild:routes` | Travel, resident lists, Badge gates, tracking, reactions, saves, catch percentages and actual throws |
| Extended wild checks | `npm run test:wild:full` | Route checks, expedition and odds sweeps, 18 seeds on every habitat and deliberate wild faults |
| Terrain and weather | `npm run test:combat:terrain:full` | All built-in boards, generated custom boards, objectives, resumes, shared maps, weather and live effects |
| Pull request | `npm run test:pr` | Source checks, progression, every first use, sampled recipient matrix and core touch paths on a fresh candidate |
| Combat | `npm run test:combat:full` | Existing combat suites, mutation checks, campaigns, ordered moves, all skirmish settings and the complete arithmetic matrix |
| Packaged build | `npm run test:candidate` | Build, upgrade, save, hosting and community checks, standard and tablet resizing, core tablet journeys, paired release comparisons |
| Full run | `npm run test:nightly` | `verify:full`, including the full combat matrix, all starters and sizes, live rotations and campaign checks |

Push and pull request checks are defined in `.github/workflows/kanto-tests.yml`. Full verification is long. Run it on a machine with enough time for the complete battle and WebKit sweeps. A local check reports success only after every selected shard finishes. Preserve the failing logs and images when diagnosing a failure.

## Read the numbers

The inputs under [2.1](2.1/) are the reviewed Kanto rules for release `20590e2`. They include authored field stats, abilities, type, category, range, cost, power, targeting, timing, conditions, evolution steps, natural unlock levels and teaching discs. [reference.mjs](reference.mjs) checks these against the separate roster, move and identity fixtures and derives the exact keys from the evolution chains without importing game code. [availability.mjs](availability.mjs) compares the live data and legal pools at every level.

| What is counted | Cases |
| --- | ---: |
| Native learnset | 2,982 |
| Additional moves retained through evolution | 125 |
| Natural and retained first uses | 3,107 |
| Additional disc-only pairs | 317 |
| Impossible permanent pairs | 25,568 |
| Total species × moves | 28,992 |
| Non-disc pairs × 151 species | 469,157 |
| Those contexts across six skies | 2,814,942 |
| Additional disc contexts across six skies | 287,202 |
| Additional ally Transform contexts | 1,812 |
| Complete action matrix | 3,103,956 |

The 25,885 pairs outside the natural pool include 317 legal only after teaching. A fresh catch, an evolved partner, a retained earlier move and a taught move have different histories. The suite exercises real learning, evolution, reminder, save restoration and battle actions. It also checks 350 earlier retained routes for moves the evolved species can learn later. Struggle, a copied form and Oak's practice loans have separate tests. The existing level-24 arithmetic catalogue intentionally uses synthetic decks.

The first-use tests use the earliest legal level. [pair-arithmetic.mjs](../pair-arithmetic.mjs) computes the pre-cap value independently. The broader matrix uses level 55 to make every tested progression reachable. [oracle.mjs](oracle.mjs) calculates expected damage, status, stages, reactions, healing and clocks from the frozen values. [exercise.mjs](exercise.mjs) compares live targeting, preview, battle panel markup and state after the action. Self, weather, terrain and field moves vary the other species in the encounter. Support and pivot cases vary the actual ally or reserve. The plain field isolates the selected rule. Geometry, equipment, captures, abilities, replacements, friendly fire, switches, campaign objectives and historical cases also have dedicated fixtures.

A Ditto without a copyable form must block Transform. The full run expects exactly 24 such refusals, checks that the field is unchanged and saves each reason and replay command in `.work/contract/full/blocked-*.jsonl`. An unexpected refusal fails. An integer key identifies each row, recipient, sky and role. The parent checks the union of shard bitmaps for missing, repeated and unexpected keys. A failing state, seed, stack and exact replay command are stored in `.work/contract/<mode>/`. Direct repros use a separate `replay` directory.

```sh
node tests/contract/progression.mjs --case=129-flail
node --test --test-name-pattern="^129-flail " tests/pair-calculations.test.js
node tests/contract/matrix.mjs --case=129-flail --recipient=60 --weather=Rain --role=primary --seed=417
node tests/contract/matrix.mjs --case=129-flail --recipient=32 --weather=Clear --role=primary --seed=4237028404
node tests/contract/matrix.mjs --full --workers=4
node tests/battle-stress.mjs --settings --case=289271 --trace
node tests/battle-stress.mjs --settings --case=538241 --trace
node tests/battle-stress.mjs --settings --case=404565 --trace
node tests/battle-settings.mjs --first=control --workers=4
node tests/battle-rentals.mjs --play --case=2841 --trace
```

Use `--first=control` to start with every banner battle and then finish the other settings. It changes the order only. Case 404565 checks that a spare defender can get around a snowy obstacle while a teammate guards the banner.

Keep the release reference files independent. For a content addition, review the intended values against the source change, append the new unlock and evolution routes, review the resulting keys in `pairs.tsv` and update explicit count assertions. Check the new first-use level and saved moves. A changed roster cannot silently replace its own expected answers.

## Checking a habitat or a field

[habitats.tsv](2.1/habitats.tsv) records the 59 stops and the ordered wild populations of the 53 habitats. Review a changed resident list against the intended design before editing this table. Order affects saved encounter rolls. [wild-reference.mjs](../wild-reference.mjs) computes the group, level, traits, colors, clock and Badge requirements without importing the game. Separate tests check the 71 roads, lessons, story exceptions, discoveries, catches and what happens on return. A new species needs a reviewed arrival tier, instinct and catch rate too.

The 634 species and habitat pairs must each appear naturally and through a completed trail. A new search must preserve the original leader. Once the field is revealed, retargeting and a save reload must preserve every individual. Reproduce the Route 1 rounding case with `node --test --test-name-pattern="Route 1 Pidgey" tests/wild-capture.test.js`.

[terrain-reference.mjs](../terrain-reference.mjs) calculates reachable tiles, costs, sight, hazards and affected areas independently. The 48 layouts, eight rematch courts and river lesson have fixed geometry. Each cell of the editor is sampled with all 274 brush combinations and all 420 combinations accepted on import. These are deterministic layouts. They cannot enumerate every possible arrangement of 88 tiles. The regular suite rotates the moves on generated fields. The full command checks each of the 192 move geometries under six skies on every layout. Separate tests execute equipped actions, verify deployment and compare the next turn after reloading.

Both terrain runs have 60 board tests. To distinguish them, the runner checks how many targets were actually visited on each of the 57 built-in layouts and both groups of custom boards. The full run requires 5,778,432 checks on built-in layouts, 27,777,024 on painted boards and 42,577,920 on imported boards. These count geometry checks, including out-of-range targets. The committed action matrix is counted separately.

Inspect the TAP reports under `.work/contract/`. The wild, editor and terrain checks reject missing, duplicate, skipped, cancelled or incomplete results. When adding new tests, review the named cases before changing the expected totals in [check-suite.mjs](check-suite.mjs).

## Testing the tests

`npm run test:field:faults` verifies the field and encounter regressions in [field-faults.tsv](2.1/field-faults.tsv). Use `-- --wild` or `-- --terrain` to narrow it. Each changed import must fail at the specified assertion in the named test after its clean control passes. A changed assertion requires manual review of the failure.

`npm run test:combat:faults` runs each fault in a separate process. The unmodified named test must pass first. The loader must apply exactly one replacement. The child must finish TAP with the expected assertion, no skipped cases and no unrelated exception. [faults.tsv](2.1/faults.tsv) records the expected test name, file, failing expression and any required message fragment. The stack location identifies the assertion even when the test checks several outcomes together. If the assertion changes, inspect the new failure before editing the recorded expression.

Reproduce Flail using `node tests/battle-faults.mjs --case=194` or `--case=195`. The two faults must produce 444 and 594 wrong HP results respectively, including 144 wrong knockouts each. The independent fixture covers all 70 HP values, three bearings and six skies. Cases 226 and 227 check the exact height at which vines obstruct Hyper Beam on a reloaded custom field. They reintroduce the original rounding error and a separate error allowing a shot through taller cover.

Cases 228–231 cover the timing of known weather damage, an exact Wish tie, the secrecy of a future Storm Call roll and the Sandstorm knockout threshold. Case 232 checks that a partner in the second lead position gets different advice from one on the bench. Cases 233 and 234 replay [Seafoam Falls](2.1/seafoam-538241.json) from its original settings. Chansey can deal 34 damage instead of 27 by attacking from a different tile. If Staryu knows Ice Beam, Chansey no longer has the team’s only answer to Water Absorb.

Case 235 checks an exact half point on a Route 1 throw. Cases 236–238 protect marked enemy starts and the switch away from a banner objective on a custom board. Case 239 checks the defender’s detour in the snow.

`npm run test:combat:pair-faults` verifies every named first use against a bad raw hit or a lost support effect. It checks both directions of each secondary-chance fault for 265 pairs and 31 focused defects separately. The diagnostic suite rejects a missing or stale replacement, an empty run, a crashed child, a timeout and unrelated failures.

## Touch journeys and images

Build once with `npm run build:candidate`. Then run `npm run test:ipad:full` or select one specific journey. The normal drivers use real browser touch input and public controls. The resize diagnostic is separate and uses internal hooks. No test uses a real trainer profile.

```sh
node tests/ipad-journey.mjs --candidate --engine=webkit --size=810x1080 --flow=lessons --starter=7
node tests/ipad-journey.mjs --candidate --engine=chromium --size=1080x810 --flow=rematch
node tests/ipad-journey.mjs --candidate --engine=webkit --size=1024x1366 --rotate --flow=care
node tests/ipad-layout.mjs --candidate --rotate --size=768x1024
node tests/render-resize.mjs --candidate --ipad
node tests/ipad-history.mjs
node tests/ipad-visual-faults.mjs
node tests/ipad-upgrade.mjs
npm run test:ipad:story
npm run test:ipad:contact
npm run test:ipad:capture
npm run test:ipad:missed
npm run test:ipad:reduced
```

The default pair of sizes is 810×1080 and 1080×810. Full journeys cover five sizes in both orientations and engines. Each device runs 11 paths, with all four starters for the full lessons and explicit skips. That gives 340 journeys plus 80 rotated journeys. The layout driver verifies that a trusted resize happens while the walking animation is active. Chromium supports contact sequences for hold, pinch and drag. The Windows WebKit driver exercises individual trusted taps, camera zoom, reset and rotation. A trusted visibility change, page hide and return check the saved expedition.

The layout and solo recovery tests also cover 1024×680, 1080×710, 768×910 and 820×1060 to allow for the browser controls. The eight additional journeys go from a solo loss through a local hunt to a deliberate second tap. Every move, the ball and the catch explanation must fit above the footer. The checks include the edges of the scrollable area because a clipped button can still receive a tap at its centre.

The invitation fixture draws the same QR modules as a printed Challenge Card, reads the pixels without its PNG metadata and opens the recovered URL fragment on the candidate. The trainer's public name must survive. The partner nickname must stay private. A physical iPad is still needed for Safari's compositor, multi-finger input, the software keyboard, OS app interruptions and camera scanning.

The upgrade test registers a trainer on the original 2.1 web bundle with the scanned invitation pending. It skips only the duel and walks one tile in the catch lesson. It then serves the updated build at the same address. Both engines and both orientations must restore the same slot, trainer, lesson, battlefield and campaign before the player can finish or explicitly skip the remaining lessons and open the original Gym.

The first Badge test starts without a save or an invitation. It uses the public settings, plays all three prologue screens, chooses Charmander, completes all four lessons, names Pidgey “Waffles” and checks that Waffles helps on the next catch. The same team travels to Celadon and uses Auto against the coach and Leader. The test checks the actual portrait images against the deployed partners, then reloads the save and opens the party again.

The missed catches test follows the same opening, cancels a skip and then explicitly skips each lesson. It accepts Oak’s offer in Viridian City, catches Pidgey, calls Oak on Pokégear and catches Bellsprout. Both field trips must survive a reload without using a player’s supplies, time or money. The final party must contain each earned partner once.

The contact test recreates the Flail and Poison case found by the independent turn forecast. In each orientation and engine, the original bundle offers a recovery time even when Magikarp would faint. The fixed build must warn at 1 HP and predict the next action at 30 HP. The driver checks the visible label and battlefield independently, commits each attack and plays on to the actual turn. The combat tests also check the exact Poison and Burn thresholds and healing from a pending Wish.

The capture test starts with a Route 1 Pidgey at 51 of 124 HP. The guide, target and confirmation must all round 58.5% to 59%. The old build shows 58% and misses a catch just below the 59% boundary. On the new build that roll catches Pidgey, while the next roll misses. Each throw costs one ball. The test opens **Run · Keep 1** to check the catch list and the cost before returning to battle.

For the solo loss, `Find a partner` must be the only gold action. The history driver adds an extra portrait and a competing primary action separately and checks that both are detected. It also clips 15 pixels from the bottom of the ball button while keeping its centre tappable. Starting the local hunt and choosing a solo rematch or the free heal are separate live paths.

The visual fault suite deliberately covers the map, hides the board and replaces Oak's hint in an isolated page. It must reject all three screenshots for the expected reasons and accept healthy frames before and after. A separate browser process draws solid colors on an independent WebGL canvas and compares readback with the composited frame. A Windows WebKit control failure is reported separately and never relaxes a game check.

For journey and visual failures check the matching `-failure.json` file in `IPAD_OUTPUT`. It records the assertion, elapsed time, load events, outstanding requests and visible text. If a frame is available, the file includes the hash of the matching `-error.png`. An empty frame fails and the original error remains available.

Every photo must show its marker in the composited image. Battlefields must change when the canvas is hidden and show visible terrain. The driver compares both the scene and a focused region with the reviewed reference. The verifier reopens the archived images and checks each required checkpoint and tap. The original 20 taps and their timings are frozen in the two `tap-traces` JSON files. The old bundle must reproduce the problem. The original recording had 14 unwanted clicks. A fresh replay can vary in count. The fixed game must have zero.

Use a clean `IPAD_OUTPUT` directory per shard. Combine separate directories with `node tests/ipad-verify.mjs all <chromium-folder> <webkit-folder>` or substitute `rotate`, `reduced` or `core`. A missing or duplicate device, journey, starter, photo, recorded tap or engine fails verification. The verifier checks the original targets and coordinates, event order and the exact button under the second touch. The driver retains failure images and errors. A diagnostic subset cannot satisfy a release run.

To protect a concurrent run, the journey and layout drivers can read a separate copy of the packaged site via `IPAD_CANDIDATE`. The final verifier always compares the recorded index, JavaScript, CSS and visual references to the standard candidate in `.work/kanto/candidate/dist`. Each archived journey image must match the recorded SHA-256 digest before it can be compared. A stale or mixed set fails verification.

Windows WebKit retains graphics memory across independent page contexts. The driver closes the browser after each group of four cases on that port. No browser is restarted in the middle of a journey, and failed cases are never automatically retried.

### Updating visual references

Only update references after reviewing intentional UI changes. Set `IPAD_OUTPUT` to a fresh folder for each of the following drafts.

```sh
node tests/ipad-journey.mjs --candidate --engine=chromium --all-sizes --record-samples
node tests/ipad-journey.mjs --candidate --engine=chromium --reduced --record-samples
```

Inspect the 350 standard and 20 reduced-height JPEGs, including the map and battlefield. A draft is excluded from verification. Explicitly run `node tests/ipad-approve.mjs --approve <reviewed-folder> <reviewed-reduced-folder>`, review the changed keys in `ipad-regions.json`, and run both engines again without the draft flag. No routine command approves images.
