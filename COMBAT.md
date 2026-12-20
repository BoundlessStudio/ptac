# Pokémon Tactics · Combat reference

[Browse all 192 moves](feedback/combat-update/Battle-guide.html) · [Move list](feedback/combat-update/Move-list.csv) · [Level unlocks](feedback/combat-update/Learnsets.csv) · [Trainer’s guide](TACTICS.md)

In the lab, Oak introduces the turn order and a neutral attack. On Route 1, compare the HP numbers above a target. **For catching** highlights a safe False Swipe. At the Viridian Move Reminder, fit the team to your next challenge. Each partner keeps its full list of learned moves.

## Starter moves

Your starter joins at level 5 with four moves equipped and a fifth available through the free Move Reminder in Viridian City. Learning a move leaves the four equipped slots unchanged. Oak temporarily changes your moves for practice and lends Pikachu False Swipe during capture lessons.

| Starter | Four equipped moves | Also known at level 5 | Learns at level 6 |
| --- | --- | --- | --- |
| Bulbasaur | Vine Whip, Vine Wall, Synthesis, Tackle | False Swipe | Sleep Powder |
| Charmander | Ember, Fire Spin, Flame Charge, Tackle | False Swipe | Iron Tail |
| Squirtle | Water Gun, Surf, Withdraw, Tackle | False Swipe | Rain Dance |
| Pikachu | Thunderbolt, Thunder Wave, Quick Attack, Thunder Shock | Iron Tail | Trailblaze |

## Choose when to commit

The 192 learnable moves share three timings. Pokémon can equip up to four moves. [Ditto](TACTICS.md#use-transform) brings only Transform. Mew can equip it alongside its other moves.

| Timing | Moves | Decision |
| --- | ---: | --- |
| Instant | 183 | Thunderbolt, Hydro Pump and Earthquake hit this turn. Check the damage, landing and friendly fire before committing. |
| Charge | 4 | Aim at a tile and pay the energy now. Check which rivals can interrupt the attack or leave the marked area before impact. |
| Recharge | 3 | Hit immediately and miss your next turn. A knockout or an immunity still costs that turn. |

**Solar Beam** fires immediately if the sun is out at launch. Otherwise it takes 42 ticks. Changing the weather later leaves a scheduled beam in place. The other charge times are 40 ticks for Skull Bash and 46 each for Sky Attack and Future Sight.

Open [Turn order](preview/kanto/guide/timing-order.webp) to see the impact alongside upcoming turns. A Pokémon can act before its own attack lands if it is quick enough. Look for the striped area, move clear or [interrupt the caster](preview/kanto/guide/timing-counter-walk.webp). Snare still allows one adjacent tile the Pokémon can normally enter, even in snow.

| Recharge attack | Category | Power | Range | EP | Effect |
| --- | --- | ---: | ---: | ---: | --- |
| Hyper Beam | Normal, special | 56 | 5 | 5 | Fires down a line. |
| Giga Impact | Normal, physical | 58 | 4 | 5 | Leaps into melee. Check the landing tile. |
| Blast Burn | Fire, special | 52 | 4 | 5 | Hits a cross and can ignite grass. Watch for allies. |

The [hourglass](preview/kanto/guide/timing-recharge.webp) marks the skipped turn. **Act** gives the next playable turn based on current Speed and known modifiers. Charging and recharging follow the individual Pokémon’s clock. Restoring HP, curing ailments or switching a teammate does not cancel recovery. Trainers weigh possible replies, hazards and a finishing blow before committing.

## When to switch

Stat stages last as long as a Pokémon stays in play. Their range is **−6 to +6**. One Swords Dance adds two Attack stages. After a Growl that takes you to −1, it brings you to +1. Healing to full keeps boosts and drops. A Full Restore cures paralysis without undoing a separate Speed drop.

| Your choice | What happens to stat stages |
| --- | --- |
| Recall, U-turn or Volt Switch | The departing partner loses its stages. Everyone else keeps theirs. |
| Baton Pass | The incoming partner inherits boosts and reductions. |
| Clear Smog | A successful hit deals damage before clearing that target’s stages. A substitute can take the hit instead. |
| Haze | Every active Pokémon returns to zero, including protected Pokémon and your own partners. |

Fainting also clears the partner’s stages. The next battle always starts at zero. Check the comparison on the move preview before you spend a turn. A +2 boost at +5 only gains one stage.

## What changed in the move list

**184 Pokémon moves and eight tactical techniques** are available across the 151 species. Rock Wall, Vine Wall, Ferry, Air lift, Transpose, Fault line, Cyclone and Storm Call change movement or the field. The [retired move list](feedback/combat-update/Retired-moves.csv) explains the other changes. A Pokémon can learn only the alternatives in its own move list or those it retains through evolution.

- **Bite** can cause flinching, interrupting a charge. **Thunder Wave** causes paralysis and halves Speed. **Rest** restores HP, clears conditions and puts the user to sleep.
- **Synthesis** heals more in sunlight. **Wish** heals the occupant of a chosen tile after 50 ticks. **Helping Hand** boosts a partner’s next damaging move by 50%.
- **Pursuit** punishes retreat and switching. **U-turn** and **Volt Switch** attack and then switch if eligible. **Baton Pass** carries boosts and reductions to a reserve.
- **Reflect** guards against physical attacks and **Light Screen** against special attacks. **Brick Break** can break screens. Use **Protect** or **Detect** to cover one turn, then let the defense recover.
- **Fire Spin** and **Whirlpool** limit a bound target to one step, block voluntary switches and deal damage on activation. Check what can hit you from the landing tile.

## What the preview means

- **Move** shows legal destinations. Compare height, terrain, predicted hazards and incoming charged attacks. Speed controls turn frequency. Movement and jump determine where you can reach.
- **Moves** compares each equipped move against one Pokémon. Choose a different portrait to see a different matchup. Physical hits compare Attack and Defense. Special hits compare Special Attack and Special Defense. A strong move can still lose to an immunity.
- A red warning marks friendly fire or a risky objective. Check the whole area, especially when water connects targets. Forecasts can change if a different Pokémon acts before impact.
- Guests act on their own. Keep an escort’s next tile clear. A shield link shows protection, including the 35% escort reduction and 50% beacon guard. An enemy can defend an exposed beacon too.
- In a one-on-one standoff with mutual immunity, Struggle can temporarily replace one blocked attack from round ten. It has recoil and leaves the Pokémon’s saved moves unchanged.

## Try a different plan

| Situation | What to look for |
| --- | --- |
| Water team against a Ground partner with an Electric attack | Check the incoming multiplier in Type matchups. After a loss, open the suggested PC partner or use the Pokédex to track a counter. |
| Several targets near a pool | Read every HP forecast. A Water move can connect tiles for a teammate’s Electric attack. |
| A charged attack lands before you move again | Check Turn order for a partner who can push or interrupt the attacker. A target with time to spare can leave the marked area. |
| An opponent is about to recharge | Use the lost turn to move out of reach or secure an objective. The penalty applies even on an immunity. |
| A barrier is down to its last HP | The hit stops at the break. Weather changes immediately. Check the new forecast before using your next move against the beacon. |

The [five barriers](TACTICS.md#break-a-barrier), [Transform](TACTICS.md#use-transform) and [Battle Tower](TACTICS.md#climb-the-battle-tower) each have specific rules. The campaign retains two or three active Pokémon, one-square movement and a four-move limit. The opening duel uses one partner on each side.

## Reproduce the checks

Use Node 24 with the dependencies installed. From the repository root, run one or more of the following.

```sh
npm run test:combat:coverage
npm run test:combat:faults
npm run test:combat:actions
npm run test:timing
npm run test:combat:missions
npm run test:combat:stories
npm run test:combat:collection -- --browser
```

See the [verification report](REVIEW.md) for the difference between simulated progress, real battle decisions and browser checks. Update 41 saves (format 4) and Challenge Cards (format 2) work with the revised rules. When resuming an Update 41 battle, each old timed stat change becomes one positive or negative stage.
