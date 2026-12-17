# Pokémon moves, stats and type coverage

**Pokémon Tactics · Version 28 · Feedback from CanadianChicken**

CanadianChicken’s concern is how easily the public can read a battle. A new player sees **Haste ×2** and wonders whether they can reach the bridge or act before an opponent. In our game, Charm puts a target to sleep. Someone familiar with [Charm](https://pokemondb.net/move/charm) may expect a drop in Attack. Both are trying to predict the outcome before spending a turn.

**Recommendation.** Keep the original 151 and four move slots. Explain timing and movement separately, bring familiar stat changes into battle and give more species useful attacks outside their types. Keep distinct board actions such as Ferry and Vine Wall. The River lesson depends on them.

[Player guide](Battle-guide.html) · [All 205 moves](Move-list.csv) · [All 151 species and coverage options](Roster-review.csv)

## Short answer for the playtester

Speed determines when you act again. Move is the number of steps you can spend, Jump is how high you can climb and Range is how far you can aim. Haste ×2 raises Speed by 35% for two turns. You keep the same walking distance. The original 151 have modern types and stats, but we select their moves for this campaign. That’s why you see custom names, different effects and some familiar options missing.

## What I’d test first

1. **Clearer language.** Show “Speed +35% · 2 turns” and “1 step per turn · 2 turns”. Rename the Move stat to Steps. Reserve Moves for the four battle techniques. These wording changes can preserve current combat.
2. **Stat changes players recognize.** Try Tail Whip and Harden with a forecast showing which physical hits change. Then add special stat changes. A change such as making Charm lower Attack would also affect captures, AI decisions and existing teams.
3. **Better move choices.** Highlight unlocked attacks first, then test earlier access or a compatible new move. Only 14 species start with a familiar damaging attack outside their own types once Normal is excluded.
4. **A modern reference.** The species data matches current values. All 83 familiar move names debuted by Generation V. Test modern options that affect stats and type matchups in a single turn.

## What does each term mean?

| Current text | Suggested wording | What it changes in this game |
|---|---|---|
| Speed | Speed · turn timing | Higher Speed generally means earlier and more frequent turns. |
| Haste ×2 | Speed +35% · 2 turns | Shortens recovery. The number counts the affected Pokémon’s turns. |
| Slow ×2 | Speed −32% · 2 turns | Lengthens recovery. Walking distance stays the same. |
| Move | Steps | How much movement you can spend this turn. Difficult terrain can cost more than one step. |
| Snare ×2 | 1 step per turn · 2 turns | Caps the walking budget at one. A two-step tile can be out of reach. |
| Jump | Climb | How much higher the next tile can be in one step. |
| Range | Move range | How far away you can aim an attack or a support move. |
| Recovery | Until next turn | Time from acting to being ready again. Quick Attack and End Turn shorten it. |
| Charge | Hits in … ticks | Time until the marked tile is hit. Speed changes leave a pending impact in place. |
| Stun | Skip next turn | Loses a turn and interrupts a charge. |
| Power ×2 | Damage dealt +25% · 2 turns | Applies to physical and special hits. A move’s printed power is a separate number. |
| Shell ×2 | Damage taken −35% · 2 turns | Temporary protection. The permanent ability also named Shell subtracts 3 HP from a hit. |
| Marked | Damage taken +20% | Makes the target more vulnerable. |
| Veil | Direct targeting limited to 2 tiles | Distant attackers can still catch the target in an area effect. |
| Leap | Land beside foe | The user jumps to a free space by its target if there is room. |
| Arc | Jumps to 2 nearby foes | Up to two more foes within two tiles. Connected water can carry Electric damage farther. |

**One example to teach in battle.** At 100 Speed with four steps, a regular action takes 95 ticks to recover. Under Haste it takes 70. Under Slow it takes 140. The Pokémon still has four steps in all three cases. Snare leaves the 95 ticks alone and cuts the budget to one step. An existing charge keeps its scheduled impact unless interrupted.

**Why they look related.** A species’ built-in Speed sets its starting movement tier. The cutoffs are 97 and 131 on this game’s scaled species stat, before individual bonuses. Training Speed, using a Dawn ribbon or receiving Haste doesn’t move a Pokémon into a higher tier. A Sailcloth adds a step. The Runaway ability adds two below half HP.

## Does the game use a modern Pokédex?

**The species data does. The move selection leans heavily toward older games.** The roster uses the original Kanto forms. All 151 type combinations, 906 base stat values and 324 matchups between the 18 types agree with the current PokéAPI tables. For example, Clefairy is Fairy, Magnemite is Electric/Steel and Pikachu has separate Special Attack and Special Defense. The game scales those base values for tactical combat. It assigns its own abilities, levels, move effects and evolution rules.

Of the 83 familiar names, **62 debuted in Generation I, 12 in II, 4 in III, 4 in IV and 1 in V. None debuted in VI–IX.** Even a perfectly accurate name pass would leave a lot of modern Pokémon play missing.

The existing compatibility check accepts a move if the species or an earlier form in this roster learned it in *any* recorded version. For a modern comparison I used [Scarlet/Violet](https://pokemondb.net/pokedex/pikachu/moves/9), Sword/Shield and Brilliant Diamond/Shining Pearl. Scarlet/Violet alone has move records for 99 of these 151 forms. The three games together cover all 151. The comparison allows any recorded learning method, including machines, and keeps the project's earlier-form rule.

- **834 of 919 familiar species–move pairings** appear in that sample. 814 are direct matches and 20 come from earlier forms. Using the same earlier-form rule, 553 of 919 match Red/Blue alone.
- **85 pairings** need a closer look under this definition. Examples include Mew with Teleport and Charizard with Flame Burst. A missing record in this sample does not rule out another game, transfer or event. The 122 custom names are outside this check.
- For future design, use modern main-series eligibility first, document exceptions and keep one learn list per species. Avoid making a move available to every Pokémon of a type.

## How much type coverage do players see?

A new type can help a player beat something that resists their usual attacks. I counted a **coverage attack** when it deals damage, falls outside both of the user's types and has a type other than Normal. Normal hits can still be useful. They have no super effective matchups. Each row counts species with at least one qualifying move.

| Availability | Any move outside own types | Damaging move outside own types | Coverage attack | Coverage with a familiar name |
|---|---:|---:|---:|---:|
| Four default slots | 73 | 58 | 41 | 14 |
| Available by level 5 | 136 | 116 | 85 | 28 |
| Available by level 10 | 142 | 120 | 89 | 36 |
| Full learn list | 151 | 142 | 119 | 90 |

These are version 28's species lists. A player can select only four moves. The figures exclude extra moves retained from a previous evolution or a legacy save, and temporary copies from Transform. Qualifying moves can differ in quality and usefulness.

**Where to start**

1. **Show choices players already have.** Pikachu can relearn Iron Tail at level 1, yet its default four omit it. The [briefing already recommends](../src/move-reminder.js) stronger unlocked attacks with a type advantage. Show the same coverage information when a player edits the four slots in Party. The [guide](Battle-guide.html) now shows coverage when you select a Pokémon.
2. **Check timing before adding moves.** 30 species first get coverage after level 10. Squirtle gets Ice Beam at level 12, Charmander gets Iron Tail at 16 and Dragonite gets Thunder Punch at 22. Check when the player actually obtains or evolves each one. Consider offering one choice earlier if it would teach a matchup before a difficult battle.
3. **Try existing attacks for species with no coverage.** 32 have none in their own list. 18 of those already have an eligible attack in the game's move library, including [Slowpoke with Ice Beam](https://pokemondb.net/pokedex/slowpoke/moves/9), [Jolteon with Shadow Ball](https://pokemondb.net/pokedex/jolteon/moves/9) and Clefairy with Thunderbolt. Keep specialists like Ditto distinct. The [roster sheet](Roster-review.csv) identifies candidate moves and their source games.
4. **Keep four battle slots.** Offer extra options through leveling, relearning or a limited TM reward. Watch for everyone picking the same high-power move or all of a species’ weaknesses disappearing.

## Make stat changes matter

Only **Speed** has direct temporary stat increases and reductions from moves in version 28. Two moves apply Haste and 14 apply Slow. Five apply Power, five apply Shell and eight apply Marked. Those last three change damage across both attack categories. They cannot express a Pokémon that resists physical attacks yet is still vulnerable to special ones.

**A simple test.** Let Squirtle use Tail Whip to lower the target’s Defense. Pikachu’s physical Quick Attack should gain damage and special Thunderbolt should stay the same. Show both estimates before the player commits. That teaches the physical/special split through a decision.

| Move to test | What the player should expect | In this game today |
|---|---|---|
| [Growl](https://pokemondb.net/move/growl) / [Charm](https://pokemondb.net/move/charm) | Lower Attack. Reduce incoming physical damage. | Growl is absent. Charm causes Sleep. |
| [Tail Whip](https://pokemondb.net/move/tail-whip) / [Harden](https://pokemondb.net/move/harden) | Lower the target’s Defense or raise the user’s Defense. | Tail Whip is absent. Harden gives an ally or the user broad Shell protection. |
| [Calm Mind](https://pokemondb.net/move/calm-mind) | Raise the user’s Sp. Atk and Sp. Def. | No move gives this pair of stat boosts. |
| [Metal Sound](https://pokemondb.net/move/metal-sound) | Lower Sp. Def to set up a special hit. | Absent. Marked boosts both categories against the target. |
| [Agility](https://pokemondb.net/move/agility) | Raise the user’s Speed. | Absent. The Haste effect already supports faster recovery. |

**Modern moves that answer both requests**

| Species | Candidate | How it would play |
|---|---|---|
| [Jolteon](https://pokemondb.net/pokedex/jolteon/moves/9) | [Trailblaze](https://pokemondb.net/move/trailblaze) · Grass | Hit a Ground opponent and raise the user's Speed. It is physical, so Jolteon gives up some damage for the turn advantage. |
| [Clefairy](https://pokemondb.net/pokedex/clefairy/moves/9) | [Chilling Water](https://bulbapedia.bulbagarden.net/wiki/Chilling_Water_(move)) · Water | Damage a foe and lower its Attack to protect a teammate from a physical hit. |
| [Charmander](https://pokemondb.net/pokedex/charmander/moves/9) | [Breaking Swipe](https://bulbapedia.bulbagarden.net/wiki/Breaking_Swipe_(move)) · Dragon | Lower the Attack of nearby foes. Give the sweep a clear area preview. |
| Meowth | [Snarl](https://pokemondb.net/move/snarl) · Dark | Lower the opponents’ Sp. Atk, offering a response to special attackers. |

All four learn the proposed moves in Scarlet/Violet. None of those four moves is in the current game. For a first playtest, use a readable stat arrow, the remaining duration and a before/after forecast. Test one change per stat at a time, refresh repeated applications and clear temporary stat changes on recall. Those are proposed rules to test. Keep the separate terrain, Guard and switching decisions intact.

**What to ask next.** Can a player tell which ally benefits from Tail Whip, find a super effective attack against a pure Ground foe with Jolteon after it learns Trailblaze, and predict who acts sooner after a Speed change? Test with one new player and one experienced Pokémon player.

## How common are custom names?

| What was counted | Observed in the game |
|---|---|
| Unique move names | 205 across the 151 species. 83 match an English Pokémon move name, ignoring capitalization. 122 are custom. |
| Four default slots per species | 324 of 604 slots use custom names, about 54%. Each species counts once. |
| Default sets with zero or one familiar name | 61 of 151. Actual player loadouts can differ through leveling, evolution and relearning. |
| All four names custom | Nidoqueen, Clefable, Geodude, Graveler, Haunter, Weezing, Mr. Mime, Pinsir, Omanyte and Dragonair. |
| Widely offered custom moves | Vault appears in 147 species’ move lists and Fortify in 64. Only seven and four species respectively start with them. |
| Capitalization | Two matches need simple display fixes, **Poison Fang** and **Metal Claw**. |

Pikachu starts with four familiar names. A new Geodude starts with Rock Wall, Furrow, Flint and Slate chip. The difference helps explain why this feedback may depend on which Pokémon someone catches.

## Name changes worth trying

These are proposals. The public game still uses the names on the left. The matches below keep the current type, physical/special/status category and core effect. All current learners or an earlier form can learn the proposed move in at least one game in the reference data. The tactics version still has its own range, EP cost and field rules.

| Current name | Proposed display name | Eligible | Reason |
|---|---|---:|---|
| Raincall | [Rain Dance](https://pokemondb.net/move/rain-dance) | 31/31 | Starts rain. |
| Noonday | [Sunny Day](https://pokemondb.net/move/sunny-day) | 12/12 | Brings out the sun. |
| Sap tap | [Mega Drain](https://pokemondb.net/move/mega-drain) | 14/14 | Recovers half the damage dealt to foes. |
| Gravel spray | [Rock Tomb](https://pokemondb.net/move/rock-tomb) | 11/11 | Rock damage and lower Speed. Keep the cone visible in the description. |

## Where a rename would mislead

| Example | What happens here | Recommendation |
|---|---|---|
| String Shot / Web trap | String Shot limits steps. Web trap lowers Speed. [String Shot](https://pokemondb.net/move/string-shot) traditionally lowers Speed. | Show “1 step per turn” and “Speed −32%” now. Playtest exchanging the effects separately. |
| Thunder Wave | A susceptible target skips its next turn. [Paralysis](https://pokemondb.net/move/thunder-wave) normally reduces Speed and can prevent an action. | Spell out the guaranteed skip when it applies. Calling it Paralysis alone would imply different rules. |
| Charm | Puts the target to sleep. [Charm](https://pokemondb.net/move/charm) normally lowers Attack. | Choose whether to keep a sleep move or introduce an Attack reduction. |
| Static veil / Tailwind | Both grant Haste. Static veil targets one ally and gives no Veil protection. Tailwind covers a cross. [Tailwind](https://pokemondb.net/move/tailwind) has a broader effect in the main series. | Give Static veil a clearer name such as **Static Boost**. Describe who gets the boost on both moves. |
| Magnet / Magnet | The move pulls a target one tile. The held item increases Electric damage by 15%. | Keep the item name. Call the move **Magnetic Tug**. |
| Numb / Thought lock | These deal damage without an inherent stun or action lock. Numb can leave a poison cloud. | Use names that describe the attack, such as **Venom Jet** and **Mind Burst**. |
| Drake breath / Dragon Breath | Both already exist. One fires in a line, the other slows targets in a cone. | A label such as **Dragon Stream** would distinguish the line. |
| Sunstride / Flame Charge | Sunstride leaps beside a foe. [Flame Charge](https://pokemondb.net/move/flame-charge) raises Speed. | Keep the leap clear. The 12 learners can learn Flame Charge, but its defining boost is missing. |
| Vault / Quick Attack | Both leap. Quick Attack also shortens recovery. Only 26 of 147 Vault learners match Quick Attack in the reference. | Keep them distinct. Describe Vault as a short lunge. |
| Ferry / Surf | Lapras can know both. One carries a teammate and one floods the battlefield. | Keep both. Pair each name with the outcome in the River lesson. |

**Implementation caution.** The game uses move names as identifiers in saved moves, level-up lists and queued actions. Start with display labels or a tested migration. Preserve the four slots and test existing saves before release.

**Playtest question.** Show someone Tailwind, String Shot and Quick Attack. Ask which helps a teammate act sooner, which stops an opponent reaching the bridge and which moves the user beside a foe. If they can predict all three before confirming, the labels are doing their job.

### Evidence

[Battle timing, targeting and effects](../src/combat.js) · [Base movement and learning](../src/roster.js) · [Move definitions](../src/rules.js) · [Additional moves](../src/field-moves.js) · [Move details](../src/battle-moves.js) · [Name and learner check](../tools/reference-moves.mjs) · [PokéAPI reference tables](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv)

**How to read the files.** The player guide shows only current gameplay. The two CSVs separate current options from proposed names and candidate additions. The roster table uses the six unscaled Pokédex stats. “Modern sample” uses direct base-form records for new suggestions, and also accepts earlier Kanto forms when checking existing pairings. Machine includes TMs and TRs. An example source is given when more than one game qualifies. The listed levels for existing options belong to this campaign.

The comparison used [types](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_types.csv), [stats](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_stats.csv), [matchups](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/type_efficacy.csv), [move generation and category](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/moves.csv), [species eligibility](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/pokemon_moves.csv) and [version groups](https://github.com/PokeAPI/pokeapi/blob/master/data/v2/csv/version_groups.csv). The named comparison uses groups 25, 20 and 23. The Red/Blue check uses group 1.

The existing project check verified the 83 name matches for type, category and species eligibility, including earlier forms in this roster. This is a comparison of names and eligibility. The field effects and examples above come from the tactics engine. No gameplay or deployment changes were made.
