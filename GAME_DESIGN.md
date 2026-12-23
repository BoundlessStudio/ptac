# Pokémon Tactics
## The Kanto Journey · Combat update

**Game design document**

Choose a route through Kanto, become Champion and build a Gym your friends can challenge. A Trainer Card tells the story of your journey. A Challenge Card lets another player step onto your battlefield.

![The illustrated Kanto region, from Pallet Town on the southwest coast to the Indigo Plateau](art/kanto/kanto.png)

Choose one partner. Catch the next two yourself. By Viridian City the map opens, and seven different Gym Leaders are ready to be your first opponent. Investigate Team Rocket in the places you visit, decide whom to support at Silph Co., and face Giovanni for the last Badge. Your rival will be waiting at the end of the Pokémon League.

### The promise to the player

A trainer who starts with Charmander can lead with Misty, return for Brock much later and still see a complete story. A trainer who chooses a different cause at Silph Co. earns a different ending. Both trainers can collect all 151 Pokémon in a single save.

---

## 1. The rules that carry forward

The game is a single-player tactical RPG for desktop and mobile browsers. Build a six-Pokémon party. Send out two or three at a time, change formation and switch through Poké Balls to manage positioning and energy. A friendly opening duel is played one-on-one.

### Combat

- Each Pokémon occupies one central square. Species size affects the model, never movement cost, occupancy, targeting or hit detection. Keep all 151 supplied base models, existing scale, camera controls and smooth obstruction fades. Cosmetic variants stay locked.
- Keep four equipped moves at most. Physical moves use Attack and Defense. Special moves use Special Attack and Special Defense. Speed controls initiative independently of walking distance. Retain stat stages, conditions, abilities, held items and type matchups.
- Break an otherwise endless duel when both final Pokémon are immune to all of each other’s attacks. From round ten, Struggle can replace one blocked attack until the stalemate clears. It costs a quarter of max HP in recoil. Never add a fifth move or change the saved four.
- Keep instant, charge and recharge timing. Show queued hits, affected tiles and damage. Recall cannot clear recharge. Earthquake spares its user and can hit grounded allies. Apply type immunity, weather, terrain, protection and coordination consistently in previews and combat.
- A switch takes the acting partner’s turn. Its replacement enters that square on the current recall schedule. Partners recover energy in reserve. Transform keeps its current target, identity and reversion rules.
- Retain evolution, friendship, natures, individual stats, training and species-specific moves. Keep the Pokédex, PC, expeditions, tracking, shiny hunting, rental Tower, music, cries, sound effects, animations and separate audio controls.

### What leaves the game

Kanto replaces the invented kingdoms, their factions, narrative, leaders, badges, endings and guardian mythology. The player commands Pokémon from outside the field. Trainers appear in dialogue, introductions and opponent tactics. They have no battlefield model, stamina, injury, class or proximity check. Item, capture and switch range continue to use the established Pokémon combat rules.

---

## 2. Oak’s opening lessons

A new journey starts guided. Oak speaks directly to the player through his portrait and asks for one action at a time. The aim is to make the next decision understandable without learning a vocabulary list.

| Place | What the player does | What Oak makes visible |
| --- | --- | --- |
| Main menu | Start or continue a journey, open Game modes or change settings. | Show returning players the reason for a fresh start once. |
| Pallet Town | Meet Oak, enter a trainer name and meet the rival. | A name and a face before any battle. |
| Oak’s laboratory | Choose Bulbasaur, Charmander, Squirtle or Pikachu. | Types, strengths and opening moves. Only the selected partner joins. |
| Training field | Move and preview Tackle or Pikachu’s Iron Tail. The duel ends when either partner reaches half HP. | Turn order, reach and predicted damage. The rival picks a counter or, against Pikachu, Eevee. Give each side a neutral attack. A loss still advances. |
| Route 1 | Weaken Pidgey and throw a Poké Ball. | Pidgey pecks at berries until a hit or throw. Practice False Swipe, even with Pikachu. Restore the original moves afterward. |
| Route 1 meadow | Pick Rattata or Bellsprout. | Only the chosen species appears. It approaches, backs away or answers with a light attack. Find the other on later expeditions. |
| Relay practice | Recall a partner and land a hit after switching. | Two active Pokémon and one reserve. A recalled partner recovers energy. |
| Viridian City | Use the Center, Mart, party screen and Move Reminder. | Free healing, supplies, reserve order and the full list of unlocked moves. |
| Viridian Forest | Optionally practice status effects, terrain and coordinated attacks. | Tail Whip opens a follow-up Quick Attack from high ground. |
| First Gym | Choose a route and take on a local trainer and Leader. | The Leader explains a specialty. The player makes every decision. |

From Viridian, use “Choose your first Gym” to pin any of seven Leaders. A pinned Gym stays in view through its trainer battle and Badge challenge.

---

## 3. Teaching through actions

Oak highlights a control, partner or tile. He waits for the action, explains the result and responds to other tactics. Let the player undo a move or change targets.

| Situation | Example of Oak’s voice |
| --- | --- |
| Movement | “Move closer. Which attacks can reach now?” |
| Types | “Resisted? Look for Super Effective or try a different partner.” |
| Preview | “Check the numbers. Will the attack hit a friend too?” |
| Terrain | “Try that higher square. How did the damage change?” |
| First catch | “That’s low enough! Open Catch and check your odds.” |
| Switching | “Your next partner takes this square. Is it safe?” |
| Coordination | “You set up your partner. What can it do next?” |

### Skipping and replaying

Let players skip any lesson. If fewer than three partners reach the switch lesson, Oak lends enough for one reserve and takes them back afterward. With fewer than three partners in Viridian City, return for each missed catch once. Award the partner without XP or money. Replays spend no supplies, duplicate no rewards and preserve suspended battles. Track lesson completion across Kanto slots on the device, separately from story progress.

### Discovering a move

Give each [level 5 starter](COMBAT.md#starter-moves) four equipped moves and one alternative. After the initial set, each species learns at most one move per level. Keep every move a partner learns, including moves from earlier forms and TMs. Introduce the free Move Reminder in Viridian.

From level 6 onward, space each species’ featured moves at least three levels apart. Favor signature moves. Show at most one “New move” highlight across the party after a battle. Only highlight a move the individual just learned. Group any other new moves by partner in the Move Reminder.

Show HP, Attack, Defense, Sp. Atk, Sp. Def and Speed under the comparison title. Include level, training, nature, individual values and held effects. Highlight each damaging move’s attacking stat as the selected slot changes. Use one row on desktop and two on phones.

### Call Professor Oak

Call Oak through Pokégear or directly in battle. He can point to the next reachable goal, explain a matchup, evolution, stat or move, walk through tracking and catching, suggest research or interpret a legendary clue. Gym Leaders teach advanced local tactics.

---

## 4. A connected, illustrated Kanto

The approved map is the landscape. Destinations, routes, travel controls and information sit above it so the player can change scale without losing text clarity. Give every stop a named, keyboard-accessible destination, including interior stops that share a town.

### Navigating a journey

- On desktop, keep a compact sidebar beside the map. Show the destination, local scenery, weather and a gold next step. Group services, local missions, expeditions and paths under short summaries. On phones, give the map its own screen in either orientation. Open the location to see the same groups. Preserve the view when returning or rotating.
- Favor nearby places and the objective. All places, search and filters reach distant goals. Support drag, wheel, pinch and explicit controls. Preview travel and gates before committing. Keep Party, Pokédex, Bag, Journal and Pokégear handy. The medal opens the Trainer Card with Badges in order. Show the crossed flags on the title screen and the Game modes tab. Keep the map header focused on the journey.
- In play, keep Campaign, Game modes and Settings as separate tabs. Keep Save files, How to play and Main menu together below the campaign tools. Show the current trainer and the reason for each locked mode. Browsing must never end a Tower run.
- Title-screen practice and the editor work without a trainer. Practice may borrow a saved party, but cannot overwrite a save or a suspended encounter. The editor uses its own local draft.
- Show daytime and night, animated environmental detail and the current weather. Respect reduced motion. Select a connected stop to see what lies ahead and why a passage is closed. Clear a route once and revisit freely.
- Pallet Town and Route 1 lead to Viridian City. From there, all seven non-Giovanni Gym towns must be reachable with zero badges. Viridian Forest is optional. A public crossing makes Cinnabar accessible before the player earns Surf.
- Fly requires an outdoor departure and a previously visited town or city with a Pokémon Center. Ordinary walking and public transport always leave a route home. A route unlock, Rocket operation and Badge are three separate pieces of progress.

### A trip to the Pokémon Center

Carry HP loss and ailments across ordinary fights. Show conditions beside the HP bars. Hover, focus or open Party to see who needs care and how to help. Leave fainted partners in their slots. The next healthy partner starts. Revive restores half HP. In battle it also sets EP to half the partner’s maximum, rounded up, whether the partner returns to the field or stays in its Poké Ball. A Center heals the party and PC for free without advancing time. Confirm rests and show arrival time. A normal blackout returns the party to its last Center, heals it, costs 10% of cash and advances to the next morning. Keep partners and progress. Lessons, practice, League and Tower use separate rules.

---

## 5. Story geography

These eight chapters organize the story and its locations. They describe a suggested itinerary. The first seven Badges can be earned in any order, and local Rocket investigations begin wherever the player goes.

| Chapter | Places and story beats |
| --- | --- |
| A Pokémon Journey Begins | Pallet Town, Oak’s lab, Route 1, Viridian City, optional Viridian Forest and Pewter City. Learn to battle and catch. Meet Brock at the quarry. |
| Trouble at Mt. Moon | Route 3, Mt. Moon, Cerulean City, Nugget Bridge and Bill’s house. Stop fossil theft, examine a recruitment pitch and meet Misty. |
| The Electric Port | Vermilion City, Diglett’s Cave and the S.S. Anne. Investigate smuggling, meet the rival, learn Cut and face Lt. Surge. |
| Shadows over Kanto | Rock Tunnel, Lavender Town and Celadon City. Follow the Game Corner trail to the Hideout, confront Giovanni and recover the Silph Scope. Erika teaches area control. |
| The Poison Trail | Pokémon Tower, Cycling Road, Fuchsia City and the Safari Zone. Rescue Mr. Fuji, wake Snorlax with the Poké Flute and earn Surf. Koga teaches attrition. |
| The Silph Takeover | Saffron City, the Fighting Dojo and Silph Co. Confront Giovanni, choose a permanent cause and receive the Master Ball. Sabrina teaches displacement. |
| Secrets of Cinnabar | Ocean routes, Seafoam Islands, Pokémon Mansion and the laboratory. Restore fossils, uncover Mewtwo’s history and challenge Blaine. |
| The Final Badge | Viridian Gym, Victory Road and Indigo Plateau. Expose Giovanni, earn the Earth Badge, face the rival and enter the League. |

A quest can require evidence, equipment or a rescue. No such requirement may quietly turn a first-choice Gym into a late-game Gym. Show the difference in the map and journal.

---

## 6. Gym difficulty and rewards

Each Gym has a trainer and a Leader. Give each of the seven opening Leaders a roster for each Badge count from zero through six. Giovanni has one final team. Keep species distinct on each team, including rematches. Moving a weaker partner to the front cannot lower a Gym’s level.

| Badges already won | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Training cap | 10 | 15 | 20 | 25 | 30 | 35 | 40 | 45 | 60 |
| Leader’s ace | 9 | 14 | 19 | 24 | 29 | 34 | 39 | 44 | — |

These are the initial balance targets. Giovanni is eighth and requires the Rocket story to be resolved. A Leader demonstrates tactics available to the player. Award a Badge, prize money, a signature TM and further local opportunities on first victory only.

| Leader and town | Badge and TM | Tactical lesson |
| --- | --- | --- |
| Brock, Pewter | Boulder, Rock Tomb | Use elevation and defensive cover. |
| Misty, Cerulean | Cascade, Water Pulse | Control crossings and wet ground. |
| Lt. Surge, Vermilion | Thunder, Thunderbolt | Change Speed and time attacks. |
| Erika, Celadon | Rainbow, Energy Ball | Control ground with vines and status. |
| Koga, Fuchsia | Soul, Sludge Bomb | Plan around poison and hazards. |
| Sabrina, Saffron | Marsh, Calm Mind | Displace opponents and reposition. |
| Blaine, Cinnabar | Volcano, Flamethrower | Use sunlight and offensive pressure. |
| Giovanni, Viridian | Earth, Earthquake | Change terrain and coordinate attacks. |

Show the current Badge tier and opponent levels in the Gym guide. Before both the local trainer and the Leader, use Type matchups to compare learned moves. Suggest Rain Dance at Cinnabar or Bulldoze or Mud Shot at Vermilion. Explain the choice between free ranged coverage and tracking Diglett for Electric immunity. Each reusable TM opens a compatible move early. Keep four slots. The Leader’s request and rematch are separate milestones.

After a loss, check the opponent’s other moves before suggesting a safe switch. Nidoking can hit Misty with Thunder Punch but is weak to Water. Jolteon can hit Pidgeot with Thunderbolt after using Trailblaze. On Victory Road check the rival’s reserves for threats to half the team. Offer a PC partner or a reachable trail. Let the player track, swap or retry.

---

## 7. Team Rocket’s operations

Rocket crews steal Pokémon, smuggle wildlife, control technology and exploit research. The player dismantles local operations, follows the connections between them and learns why Giovanni matters. A branch can change who arrives at a later fight. No Rocket event may remove a collected Pokémon permanently.

### The investigation

Officer Jenny tracks the fossil theft at Mt. Moon, recruitment on Nugget Bridge and smuggling at Vermilion Harbor. Any two leads open the Game Corner Hideout. Giovanni’s Silph Scope helps rescue Mr. Fuji in Pokémon Tower and open the Snorlax route. Bring all three reports and the rival’s service key to Silph Co. The takeover can end with zero to seven Badges. Jenny then identifies Giovanni as Viridian’s missing Leader.

The journal and the closed final Gym both lead to Jenny’s report. She points to the next reachable job, including meetings with the rival. Her postgame list keeps unfinished operations visible with any missing field requirements.

| Operation | What victory requires |
| --- | --- |
| Rescue | Reach a captive Pokémon and escort it to safety. |
| Interception | Hold the gate for the required rounds. Deploy a defender directly on it to stop a leap. |
| Hideout raid | Get past patrols or break the security barrier. |
| Hostage protection | Defend an evacuation point or the escort’s partner. Civilians stay off the field. |
| Laboratory sabotage | Break equipment while its defenders can still interfere. |
| Ambush | Survive approaching reinforcements. |
| Legendary protection | Hold the field against a capture crew. |
| Executive battle | Beat a trained team with coordinated switches and attacks. |

A barrier protects the outer 40% of a target’s HP. Breaking it changes the weather. Electric and Rock clear the sky, Fire brings rain, and Water and Ice bring sun. Blaine’s training furnace and the hidden lab in Cerulean Cave give players a second chance to practice these tactics.

### Notoriety

Grunts first recognize the player as a nuisance. Further disruption unlocks special challenges, executive intervention and finally Giovanni’s personal response. Display the five states as Unknown, Nuisance, Trouble Maker, Major Threat and Public Enemy #1. Each completed operation earns credit once. Higher notoriety adds dialogue and optional work without trapping the player.

---

## 8. A reputation with a consequence

Earn standing in Pokémon Research, Pokémon Rescue and the Pokémon League at the same time. A completed mission cannot pay reputation again. Standing thresholds and discounts are balance values to verify in playtests.

| Points | Research | Rescue | League |
| --- | --- | --- | --- |
| 3 | Research Assistant | Volunteer | Challenger |
| 8 | Field Researcher | Rescuer | Recognized Trainer |
| 15 | Senior Researcher | Senior Rescuer | Veteran Trainer |
| 25 | Research Specialist | Rescue Captain | Elite Trainer |
| 40 | Pokémon Professor | Kanto Hero | League Legend |

Oak rewards discovery, conservation, fossils and unusual sightings with supplies, better habitat information and new assignments. Nurse Joy and Officer Jenny reward recoveries and protection with medicine discounts, emergency supplies, assistance and rescues. Leaders and officials reward competition with training, battle supplies, TMs and tournament invitations.

### At Mt. Moon

After the theft, ask what the player will secure first. Protecting fossils earns Research +2 and a hidden approach. Helping injured Pokémon earns Rescue +2 and Clefairy’s aid. Pursuing the executive earns League +2 and intelligence about a later operation. Only the chosen consequence happens. Apply the consequence at the Celadon Hideout. If the player already cleared the Hideout, apply it to the transmitter room in Silph Co. instead. All fossils, Pokémon and required routes remain obtainable.

### At Silph Co.

The player makes a clearly signposted, permanent commitment. Explain the three consequences before confirmation and save the choice immediately. Only that organization can attain rank five. The other two can still reach rank four. No automatic commitment occurs from reaching a point threshold early.

The closing story honors a researcher, a rescuer or a competitive trainer according to that decision. The player may finish the story and catch every species under any commitment.

---

## 9. Town honors and returning faces

Local recognition comes from finishing a town’s requests. Leader relationships advance through the Badge, the Leader’s own request and a later rematch. Show the names of the steps and which ones are complete. A separate friendship meter for each town or Leader would obscure those goals.

| Settlement | Recognition opens |
| --- | --- |
| Pallet Town | Additional research assignments from Oak. |
| Viridian City | A discount on Poké Balls. |
| Pewter City | Fossil research and a second fossil at Cinnabar Lab. |
| Cerulean City | Fishing and additional water encounters. |
| Vermilion City | Special ferry destinations. |
| Lavender Town | Friendship activities with local caretakers. |
| Celadon City | Department store discounts. |
| Fuchsia City | More opportunities in the Safari Zone. |
| Saffron City | Silph equipment. |
| Cinnabar Island | Advanced laboratory services. |

### People who remember you

Bill opens up the technology behind storage. Nurse Joy explains free healing and rescue work. Officer Jenny follows crime reports between towns. Mr. Fuji puts the Pokémon’s safety first. Each Leader can send a partner to one local request if the player has already completed the Leader’s lesson. A guest acts independently, has its own marker and leaves every party slot free.

Brock sends Onix, Misty sends Staryu and Lt. Surge sends Raichu. Erika lends Vileplume, Koga lends Weezing and Sabrina lends Kadabra. Blaine calls on Arcanine and Giovanni on Dugtrio. Finishing the local request first costs no reward or progress.

### The rival

Meet in Pallet Town, on Route 22, in Cerulean City, on the S.S. Anne, in Pokémon Tower, at Silph Co., on Victory Road and in the Championship. Against Pikachu, the rival raises Eevee and arrives with Jolteon from the fourth Badge onward. Against the other three, the rival raises the starter with a type advantage. Keep each encounter available when its prerequisites are met, even if the player already visited that town.

---

## 10. Habitats, tracking and the Pokédex

Discover Pokémon in places that explain where they live. The map shows how many species the player has caught in each area. The Pokédex identifies a habitat or a concrete non-wild route to acquisition. Display type, ability, six stats, physical and special categories, moves, evolutionary requirements and legendary progress.

| Habitat | Examples |
| --- | --- |
| Route 1 and Viridian Forest | Pidgey, Rattata and Bellsprout on the road. Caterpie, Weedle and Pikachu in the forest. |
| Mt. Moon and Diglett’s Cave | Zubat, Geodude, Clefairy and Paras in the mountain. Diglett and Dugtrio in the tunnel. |
| Rock Tunnel and Pokémon Tower | Onix, Machop and Geodude underground. Gastly, Haunter and Cubone among the graves. |
| Safari Zone | Tauros, Chansey, Kangaskhan, Scyther and Pinsir. |
| Power Plant | Magnemite, Voltorb and Electabuzz. |
| Seafoam Islands | Seel, Shellder and Jynx. |
| Pokémon Mansion | Koffing, Grimer and Magmar. |
| Victory Road | Machoke, Onix and Golbat. |
| Cerulean Cave | High-level rare species after the League. |

### Wild levels by location

Use the location to choose the level rule. The 32 fixed habitats give players places to train a new partner at any Badge count. Roll each wild Pokémon uniformly across the listed range, including both ends. Use the midpoint rounded down for the expedition’s field size and rewards.

The other 21 habitats use the original party average and Badge limits. Round the party average, subtract one and clamp between the Badge floor and the encounter limit. Each wild Pokémon rolls from one below that level to two above it, capped at the encounter limit. Gym teams and levels still depend on Badges.

| Region | Fixed levels | Scales with party and Badges |
| --- | --- | --- |
| Kanto Meadows | Pallet Town 2–4, Route 1 2–5, Route 1 meadow 3–6, Viridian City 3–6, Route 2 4–7, Viridian Forest 3–6, Route 5 13–17, Route 6 10–15, Route 7 10–14, Celadon City 9–13, Route 8 16–21, Route 11 14–19, Route 16 17–22, Hidden grove 12–17 | Oak’s field station |
| Vermilion Coast | Nugget Bridge (Route 24) 12–16, Route 25 14–18 | Cerulean City, Sea Cottage, Vermilion City, Routes 12–14 and 19–21, Cerulean fishing pier, Harbor islet |
| Mt. Moon Foothills | Pewter City 6–9, Route 3 7–11, Mt. Moon 9–14, Route 4 11–15, Diglett’s Cave 6–10, Route 9 18–23, Rock Tunnel 20–25, Route 10 22–27 | None |
| Lavender Wetlands | Pokémon Tower 23–28, Warden’s reserve 30–36 | Lavender Town, Route 15, Fuchsia City, Safari Zone, Route 18 |
| Cinnabar Volcano | Pokémon Mansion 35–41 | Cinnabar Island |
| Seafoam Islands | Seafoam Islands 36–42 | None |
| Indigo Highlands | Cycling Road (Route 17) 25–31, Route 23 42–47 | Route 22, Victory Road |
| Central Kanto | Power Plant 34–40, Cerulean Cave 50–55 | Saffron City |

Show the local rule and level range on the map and in the Pokédex. Support level and rule searches in **Find a place**. Show the actual opponents’ levels before battle. Preserve confirmed groups across saves and retries, including groups confirmed under an earlier rule. Update the levels of unconfirmed bookings without changing their species, map or shiny rolls.

When a catch exceeds the trainer’s Badge limit, preserve the level in the encounter record and recruit it at the training limit with legal moves. Explain this before battle and when the catch joins, whether the player wins or uses Run.

### Trustworthy sightings

An expedition listing names an actual member of that group. A pin tracks clues. Confirm a sighting only when the target is present. Keep the two-clue guarantee, the Speed bonus and the separate random streams. A revealed group stays fixed. Show how many catches Run will keep. Before the first Badge, Oak explains Run after a safe catch on the introductory outing or with up to three partners. Wait if a shiny or tracked Pokémon remains. Leaving safely takes one hour and grants no EXP, prize or clues. A blackout forfeits that outing’s catches. Preserve the four Auto Catch options. A precious Master Ball always needs a deliberate player throw.

---

## 11. Completing all 151 in one journey

Every save must support every species. A first choice can matter without permanently excluding the alternatives. No other player, version, real-world timer or external trade is required.

| Choice or obstacle | How to complete the collection |
| --- | --- |
| Starter selection | Pick one in Pallet Town. Recover the others through Research, Rescue and wild Pikachu sightings. If you started with Pikachu, Misty’s request also awards Squirtle. |
| Mt. Moon fossils | Choose the Helix or Dome Fossil at Cinnabar Lab. Complete “The museum exchange” for the other fossil. Restore Old Amber for Aerodactyl. |
| Fighting Dojo | Choose Hitmonlee or Hitmonchan. Return for the other after a rematch. |
| Eevee | Keep one if desired and earn enough more for Vaporeon, Jolteon and Flareon. Fire, Water and Thunder Stones remain available. |
| Trade evolutions | Use a Linking Cord for Kadabra, Machoke, Graveler and Haunter. Obtain additional cords in the same save. |
| Other families | Show the next required level or stone before committing. Prior Pokédex entries survive evolution. |

### Encounter balance

A normal wild Pokémon rolls once at 1 in 512. A rare-trail leader rolls at 1 in 256. A designated event Pokémon rolls at 1 in 64. A legendary rolls at 1 in 4,096 when joining. The Shiny Charm gives one additional independent roll. A species does not receive multiple categories of base roll.

Keep the existing 10% rare-trail roll, the regional ordinary rarity curve, species catch data and existing nature and individual stat generation. On a first pre-Badge hunt in Viridian, spread out the group. Every wild Pokémon can act immediately. If skipping the catch lessons left the player alone, Oak lends a Pidgey for expeditions until a partner joins or the player earns a Badge. Preview, formation, load and retry must never advance the random stream to fish for a different individual.

### How wild Pokémon respond

Pack hunters pressure a shared target. Hunters pursue isolated opponents. Territorial Pokémon defend space and respond to ranged fire. Ambushers seek cover and flanks. Protectors assist a companion in danger. Cautious Pokémon withdraw, then reassess. Show a brief cue for a retreat, defense, recovery or distraction. Reconsider the route after a hit or capture. A reachable detour, safe finishing attack or useful support move should take priority over repeated guarding. Check allies at risk on every difficulty and respect an ally’s sleep effect.

---

## 12. Techniques that open the world

A field technique requires its story unlock and a compatible Pokémon in the collection. Check actual species learnability, including partners in PC storage. Do not infer eligibility from types, walking style, model shape or the four equipped moves. A combat move may be available before its matching travel technique.

| Technique | How to earn it | What it does in Kanto |
| --- | --- | --- |
| Cut | Duel on the S.S. Anne | Remove a small tree. The shortcut stays open. |
| Fly | Air mail on Route 16 | Take off outdoors and return to a visited town or city with a Pokémon Center. The flight takes one hour and costs nothing. |
| Surf | The warden’s crossing in the Safari Zone | Cross water to islands, isolated habitats and optional shorelines. |
| Strength | A heavy favor in Fuchsia City | Push a boulder to open a passage. Allow the player to reset the puzzle. |
| Flash | Light in the quarry in Pewter City | Illuminate a cave and reveal its safe path. |
| Dig | Under the road in Diglett’s Cave | Return to the entrance of a cave. |
| Teleport | A call from Bill at Sea Cottage | Return to the last Pokémon Center. |

### A usable gate

Show the obstacle, the needed technique, the relevant story objective and a compatible partner or reachable habitat. When an eligible partner is in storage, name that partner and use its help directly. Record cleared obstacles and return points. Escaping, losing a battle or switching the party must leave the player able to return.

### Important exceptions

Route 2 lets a player reach Pewter without entering Viridian Forest. A player without a Water starter can travel to Cinnabar for a first Gym battle. A player without a Flying partner can traverse the network on foot or by public crossing. A player who chose the wrong fossil for a particular team still has a route to the other fossil. Check all four starters and all seven first-Gym choices for these cases.

---

## 13. Five legendary Pokémon

A legendary encounter has two distinct victories. The first records Seen, awards a keepsake and earns respect. The second adds a stronger encounter with different conditions. Victory earns trust, recruits exactly one Pokémon and records Caught. Show progress as 0/2, 1/2 or 2/2 in the Pokédex.

| Pokémon | Where to find it | What changes on return |
| --- | --- | --- |
| Articuno | Seafoam Islands | Water and nearby tiles freeze. At ⅓ HP, ice spreads to open ground two to three tiles away. |
| Zapdos | Power Plant | Low ground floods. At ⅓ HP, the storm strikes the band one tile in from the edge. |
| Moltres | Victory Road | Nearby cover burns. Ground two to three tiles away sinks, burns and can turn to lava. |
| Mewtwo | Cerulean Cave | Ground sinks and low tiles flood. Dry tiles two to three spaces away can catch fire. |
| Mew | Oak’s special research | Vines grow where space permits. At ⅓ HP, the light changes and Mew refills its energy. |

At ⅔ and ⅓ HP the marked Pokémon raises Attack and Sp. Atk by one stage each. Show the actual affected squares in the forecast. Put counters to the marked Pokémon first in the Move Reminder. Against Zapdos, for example, suggest Ice Beam to a compatible partner before suggesting Ground moves against Electabuzz.

The three birds can be encountered before the League. Their recruitment encounters unlock only after becoming Champion. Both encounters remain available in the postgame if the first was missed. Cerulean Cave opens after the championship. Oak can begin investigating the tracks near Pallet earlier, but his follow-up and both Mew battles require the title.

Keep their identity visible even when Transform changes a model. Neither battle previews a future shiny recruit. Roll when the partner joins and persist that result together with its Pokédex record. A Tower guardian, practice opponent or ordinary wild encounter cannot stand in for a victory. A completed quest, reload or rematch cannot award a duplicate.

---

## 14. The League and life as Champion

After Victory Road, let players inspect all five opponents at the League desk. Use Prepare for Indigo to compare optional move changes at Victory Road and the League desk. After a loss, check the PC before suggesting a reachable trail. Weigh the moves’ power, relevant attack stats and weaknesses to enemy moves. Name up to two moves and their targets.

The eighth Badge lets players train to level 60. Keep the five opponents at levels 45, 47, 49, 51 and 53. Before the first title, let players stock up at the desk’s Poké Mart and use their own Bag across all five matches. Deduct what they used when they win the title. For title defenses, supply one kit of six Potions, six Full Restores, five Revives and two Ethers. Keep the player’s Bag intact.

Entry locks the party, moves and gear. Carry damage and persistent conditions. Allow saves, treatment and starter swaps between wins.

| Opponent | Specialty | Tactical question |
| --- | --- | --- |
| Lorelei | Ice | Can you keep a route open when water freezes? |
| Bruno | Fighting | Can you protect the back line from a shove? |
| Agatha | Ghost | Which condition must you clear first? |
| Lance | Dragon | Can you cover the space behind you against fast attackers? |
| Rival | Balanced | Can you counter a team that has grown alongside yours? |

Losing or withdrawing restores the entry team and Bag. Restart at Lorelei without a blackout charge. The first victory earns 1,200 ₽, records the winning lineup and opens an epilogue shaped by the starter, Mt. Moon, the Silph Co. commitment and town honors. Replays grant no duplicate prizes.

### After the championship

Open Cerulean Cave, Mew’s research, the birds’ return battles, Gym and League rematches, Rocket remnants, advanced tactical work and the rental Battle Tower. Keep regional collection goals, the Shiny Charm, town honors and attainable reputation ranks available. Sandbox and Skirmish remain independent practice modes. Tournaments contribute to League standing.

The Tower still offers two of six level-matched rentals, 12 floors, a boss every fourth floor, optional recruits and exact swaps at six. Keep the free first run, 50 ₽ re-entry, floor-four refund, items on floors 3, 6 and 9 and partial recovery on floor 8. Choose one eligible recruit or 600 ₽. No starting rental, legendary or Tower equipment transfers.

---

## 15. Presentation and save boundaries

### Art direction

Use the approved Kanto map and 24 supplied cel-shaded portraits. Preserve transparency, proportions, clear touch targets and readable labels at phone size. Give tactical details in the briefing. On the field, let the speaker react to the scene and the player’s decisions without repeating the briefing.

![Kanto cast including Oak, the rival, local leaders, Team Rocket and the Elite Four](assets/cast.webp)

### Save format 4 and the first journey in Kanto

Update 41 introduced save format 4 and a fresh start in Pallet Town. Show the reason once to players coming from an older format. Leave older data intact. Reject incompatible imports and suspensions before changing the current journey. Show the trainer and location. Confirm overwrites.

A fresh start clears the roster, Pokédex, inventory, story, Badges, reputation, exploration and Tower progress for the new journey. Preserve sound, display and accessibility preferences. Existing Update 41 saves continue with their partners and progress intact, including suspended battles.

Save decisions and rewards atomically. Restore a pending choice before allowing departure. Preserve a suspended encounter, tutorial step, field puzzle, expedition, League intermission and Tower decision across reload. A failed import must leave the current journey intact.

---

## 16. Delivery and release checks

The work continues through all five phases. A milestone gives the team a playable test route. It does not narrow the final campaign.

| Phase | What to verify before moving on |
| --- | --- |
| Kanto foundation | Start a new save, take Oak’s lessons, explore Viridian City, visit or bypass the Forest and win Pewter Gym. Confirm all seven opening paths. |
| Organizations and Rocket | Complete local work, see a choice affect another battle and challenge the first three Gyms in different orders. |
| The rest of Kanto | Resolve Silph Co., explore field puzzles, the Safari Zone, Pokémon Tower, the Hideout and Cinnabar. Win all eight Badges. |
| League and postgame | Play five consecutive League battles, the personalized ending, rematches, legendaries, research, Tower and a complete single-save Pokédex. |
| Testing and polish | Verify simulations, campaign branches, save boundaries, artwork, UI, camera, animation, performance and encounter balance. |

### Regression requirements

- Exercise all four starters, seven first Leaders, all 5,040 non-final Gym orders, Giovanni as the eighth Leader, each Silph choice and every other story branch. Test reachable goals, field prerequisites, time, defeat, retries, saves, reloads and duplicate settlement.
- Demonstrate one-save collection paths, storage, evolution, catches, unchanged odds and two distinct legendary victories. Recheck local rewards, each rank threshold, exclusive rank five and permanent choice effects.
- Retain combat tests for moves, statuses, switching, energy, AI, terrain, objectives, transformations and rental isolation. Test that no Rocket event removes owned Pokémon.
- Play on desktop and phones in both orientations. Inspect art and animation, map controls, text, keyboard access, camera obstruction and resource loading. Test the offline build and the hosted candidate.

**Update 43 is live on ptac.rgbknights.com. Continue an Update 41 journey or start a new one in Pallet Town.**

---

## Field example · Crossing Route 1

Blastoise floods the bank. Now Pikachu can hit two opponents across the river. In this preview, Thunder Shock will cost Snorlax 26 HP and Golduck 62 HP.

![Pikachu previews Thunder Shock against Snorlax and Golduck across a newly flooded bank on Route 1.](preview/kanto/route1-practice.png)

### A five-turn experiment

Open **Menu → Game modes → Route 1 practice**. The exercise fixes the starting positions and turn order. The ordinary battle rules determine the outcome.

| Partner | Move | What changes on the field |
| --- | --- | --- |
| Blastoise | Surf | Flood Snorlax’s bank. Golduck resists the first hit. |
| Pikachu | Thunder Shock | Check both targets on the newly connected water. |
| Lapras | Ferry | Carry Pikachu across. Check both landing tiles. |
| Venusaur | Vine Wall | Play the other side. Close the bridge to movement and shots. |
| Charizard | Flamethrower | Burn the vines. The open path remains on fire. |

### Testing a different decision

Use Free play to freeze the crossing or move an ally into the current. The forecast must change with the tiles and show any danger to teammates. Opposing trainers can use the same openings. Show the threat in turn order so the player has a chance to move or interrupt it. Leaving practice restores the campaign, including any suspended battle.

---

## 17. How Kanto changes with your team

Wild Pokémon arrive in stages. The Pokédex lists the next requirement. A trainer who raises a partner can reach its evolution ahead of the wild population. Training never makes that species disappear from its earlier habitats.

| Progress | What the player can discover |
| --- | --- |
| Before a Badge | Catch basic species and early cocoons. The forest can still yield Pikachu. |
| One or two Badges | Watch Pidgeotto, Poliwhirl, Weepinbell and later Haunter begin to appear. |
| Three or four Badges | Look for Butterfree, Raticate and Golbat, then species such as Slowbro and Magmar. |
| Five or six Badges | Find Pidgeot at five Badges. At six, look for Nidoking or Gyarados. |
| Seven or eight Badges | Search for Alakazam and Jynx. The League still guards access to Cerulean Cave. |
| Champion | Open every habitat tier, including Dragonite. Story and travel requirements still apply. |

### How the rival’s team grows

Keep the rival’s answering starter and a recognizable core. Let a late visit to Route 22 find experienced partners. A quick investigation of Silph Co. should face lighter teams even when the meeting has a high story rank. Evolve Rocket crews and add reserves as the player earns Badges. Count scheduled waves when setting the size of an interception.

Early enemies favor affordable moves. Keep Earthquake, Hydro Pump and recharge attacks out of ordinary low-level opening sets. Players keep the learned moves they earned. Use the same legal attacks, defenses and movement rules on both sides.

After a loss, help the player spot a weak matchup in the opposing reserves. Suggest an available PC partner or an accessible habitat when the team needs another option. At Victory Road, check the Bag for useful equipment the best counter can wear. Compare current stats with the benefits. Explain when a level evolution could help a partner act sooner. Equipping or evolving always requires an explicit choice.

### A reason to go back

Gym rematches change tactics, weather and the field. Leaders favor their signature strategies when two actions are close. A clear knockout or the chance to save a mission still matters more.

---

## 18. Return trips and local discoveries

There are 59 destinations, 71 connections and 26 local discoveries. Show the reason to return, the missing skill and the reward. A win can record progress. The player claims each discovery once.

| Where to return | What to try |
| --- | --- |
| Pallet and Route 1 | Tell Mom about the first Badge. Search the long grass. Use Cut by the fence to open the hidden shortcut to Viridian City. |
| Viridian Forest | Bring back a Bug type, clear a hidden path or spend a Potion to treat a hurt Pokémon. |
| Mt. Moon | Catch any wild Pokémon here with a Dusk Ball for “By lantern light”. The miners lend one per outing until you claim two Revives. Visit after dark for Clefairy tracks. Use Strength on the miners’ route and Flash to reveal prints in the rock. |
| Cerulean and Vermilion | Enter a Net Ball fishing contest or catch the species indicated by the harbor clock. Check ferry departures before sailing. |
| Lavender and Celadon | Leave a flower for a friendship boost. Cut through Hidden Grove to Route 3 and check the hollow tree. |
| Safari Zone | Catch by round three with loaned Net Balls. In the reserve, try a full-HP capture without using the Master Ball. |
| Cinnabar and the coast | Surf through the reef and explore tidal pools. Follow fossil clues from the lab into the Mansion. |
| Victory Road | Bring Strength and Flash. Win a hunt with three types represented on the field. Switching and dual types count. |
| Cerulean Cave | Follow the final research transmission. Survive a full wild encounter without a faint. |

### The safe way home

Fly lists only visited towns and cities with a Pokémon Center. Leave caves and buildings before flying. Dig brings a party back from a cave. Teleport returns to the last Center. These tools must respect a live encounter, one-way gates and unfinished puzzles. Show which partner can help, including partners in the PC. A cleared shortcut stays open when the team changes.

---

## 19. Consequences and collection safety

Each organization recognizes five one-time achievements. Confirm the result in the journal before granting one point. A journey can qualify for all fifteen, even though only the chosen organization can reach 40. Replaying a battle cannot award the same point again.

| Commitment | A milestone and the Silph Co. benefit |
| --- | --- |
| Research | Register 25 species. Investigate the rooftop aerial. The receiver can finish a tracked trail in one win. |
| Rescue | Protect an escorted Pokémon. Escort Chansey and call for a field heal away from a Center once per in-game day. |
| League | Win against a stronger team. Train with Lance and enter a four-round invitational. |

### Keep the choices fair

The first and second fossil or Dojo partner use the same progression scale. A choice survives a reload. A Champion who needs another Eevee can finish the family requests, take a new study at Pallet, win hunts in two different habitats and return for an Eevee. The study can be repeated.

Viridian reduces Poké Ball prices by 20%. Celadon adds ten percentage points to eligible discounts and sells four exclusive TMs. If the trainer has no ordinary ball and cannot afford one, an expedition can lend three Poké Balls. Return all unused loans. A Center rest never creates a resale opportunity.

### One collection, 5,000 places

Show Seen, Caught, Owned and Evolved separately. Compare individuals, check their origins and preview changes in types, stats and moves. Warn before using the last copy needed for a missing branch. Release only a confirmed duplicate in storage. Protect the starter, party, favorites, shinies, legendaries and the last of each species. Return any held item.

Reserve room for each catch and gift. Stop at capacity without spending a ball or losing a reward. Apply the same validation to backups, imports and local saves. An interrupted write or a full browser must leave the previous valid save intact. Pause saving in a stale tab and let the trainer keep both copies.

---

## 20. Reading the battlefield

During a first visit, teach only the next decision. Advanced examples belong in optional practice with Oak. Record which actions the player demonstrated separately from encounters won. Praise alternatives. When Oak recommends an attack, open the live forecast and leave the final choice to the player.

| Decision | Evidence the player should see |
| --- | --- |
| Which attack? | Compare physical and special damage on one target. Call out an immunity before committing. Include the reason an unavailable move cannot be used. |
| Where to stand? | Show enemies that can reach a destination and the terrain benefit. Distinguish turn speed from movement distance and recovery. |
| Interrupt or evade? | Count down above the charging Pokémon and in turn order. Mark legal interrupting attacks. Let Oak demonstrate charging, interruption and forced recovery safely. |
| When to switch? | Preview the incoming partner and risk before confirming. Recommend a switch only if an eligible reserve can take the turn. |
| What changed? | Signal incoming weather. Let the player inspect separate forecasts, decisive hits, assists and prevented damage. After a defeat, consider reserves as well as opposing leads. Look for a counter in the party or PC before recommending a hunt. |

### Readable at every scale

Offer a compact battle view. Keep tap explanations, the current map objective and the player’s preferred camera when rotating or resuming. Give Gym, story and local work distinct symbols. Let the player hide completed stops or optional markers.

The same tactical layout may host several missions. Match the setting to the destination, including Rocket branches. Use caverns, offices, memorials, open sea and the Indigo Plateau where the journey calls for them. Check the shoreline, model silhouettes and tile highlights from multiple sides at normal and close zoom.

Keep Route 209 continuous through the opening. Use Kanto names and art in the Music Room, including night arrangements, downloadable tracks and the playlist.

---

## 21. The Community League

Community League unlocks for each journey when the player finishes or skips Oak’s fourth opening lesson on Route 1. No Badge or city tour is required. Pokégear, Oak’s help and the basic Trainer Card stay available during the lessons. Choose Game modes → Community League from the title screen or the in-game menu. At the title screen, Continue determines the active trainer. Shared links wait for that trainer to unlock the League. Old guest records remain separate.

Share a team portrait on a Trainer Card. To offer a battle, create a separate Challenge Card. Players can use their party or rentals where the rules allow. The trainer AI controls the opposing team locally.

### A visual record of the journey

Show the trainer’s name, ID, portrait, title, first partner, active playtime and the eight official Badges in the order earned. Choose up to six featured Pokémon from the PC or follow the current party. A featured partner can stay on the card while another Pokémon defends the Gym.

Show Pokédex and Shiny counts, Champion status, organization ranks, milestones, battle and Tower records, community wins and up to four custom Badges. Let the player choose a background, border, finish, ribbon, portrait and earned title. Export a portrait-led PNG with no QR or playable payload.

| Card tier | Earn each tier in sequence |
| --- | --- |
| Standard | Begin a Kanto journey. |
| Bronze | Collect all eight official Gym Badges. |
| Silver | Defeat the Champion. |
| Gold | Register all 151 Pokémon as Caught. |
| Platinum | Win all twelve floors of the Battle Tower and defend the League title. |
| Holographic | Reach 40 with the organization chosen at Silph Co. and win all eight Gym rematches. |

### Calling people in Kanto

Pokégear starts with Oak and the rival. Joy checks the current party, Jenny shares Rocket leads, Bill checks PC capacity and Mr. Fuji gives care advice. Leaders offer tactics, requests and rematches as the player reaches their Gyms. Oak still answers questions about the current turn.

Show each invitation once. Label unread counts in Menu and Pokégear and lead the player to Inbox. Mark all read clears the displayed notices. Invitations remain in History, where players can accept active assignments. Identify closed ones. Accepting sets an objective. A map link previews the destination and respects travel costs and gates. Use story milestones without relationship meters or login schedules.

---

## 22. Building a Challenge Card

Begin with a party or rentals. Choose an identity, a battlefield, a defending lineup and the rules. Let the recipient inspect the objective and risks before accepting. In a blind match, hold back the opposing roster until the battle starts. The card still contains everything needed to play it offline.

| Format | What changes |
| --- | --- |
| Duel | Bring a team to face a friend’s defenders. |
| Gym | Give the Gym a specialty, dialogue and a custom Badge. |
| Puzzle | Supply both teams and demonstrate a solution. |
| Scenario | Set an objective. Choose whether visitors bring their own team. |
| Rental | Give both players fixed lineups and prove a visitor can win. |
| Boss | The first defender fights through three phases. |
| Mirror | Both sides field copies of the defending team. |

### Teams and rules

Allow one to six partners, including duplicates. Two or three can be active. The others wait in reserve and regain energy as in Kanto. Preserve species, Shiny state, original level, nature, individual stats, training, friendship, held item and up to four legal moves. Level 50 is the friendly default. Players may keep original levels instead. Permit held items, medicine, both or neither.

The six AI approaches are Balanced, Aggressive, Defensive, Control, Combination and Adaptive. They alter how the opposing trainer values legal actions. For example, Control prefers a useful interrupt, while Combination looks for an opening to assist a partner.

### The battlefield

Start from one of 48 layouts or the editor’s 11 × 8 field. Carry every tile, height, material, prop, structure, starting position and objective marker through the share. Set the weather and daylight. Asymmetric positions are legal. Require enough space for the teams, a connected playing area, exits from starting tiles and a reachable goal. Retain the ordinary editor draft separately.

---

## 23. Playing and sharing safely

Show the actual field, identity, Badge, rules and visible lineup on one Challenge Card PNG. Put the full match in the QR and the same link in the file. Use format 2 for this move and item list. Reject format 1 with a clear reason. The printed edition counts the author’s revisions. Keep saves, money and inventory private.

### Accepting a match

Open a link, paste or drop an image, choose a file from the gallery or scan the QR. Offer image and link import when the camera is unavailable. If an app strips the file metadata, use the readable QR. Reject conflicting copies, damaged data, unsupported versions and illegal teams. An oversized export must explain how to shorten the card without silently dropping any part of the match.

| Objective | Decision to make |
| --- | --- |
| Duel or defeat | Clear the opposing team. A boss fight ends when the marked leader falls. |
| Capture | Catch the marked Pokémon. If it faints, you lose. |
| Escort or rescue | Keep your friend safe on the way to the blue flag. On a rescue card, reach the flag or a square beside it to free the Pokémon. |
| Guard, block or survive | Protect the blue beacon, keep opponents off the blue gate or keep one Pokémon standing for five rounds. |
| Control or siege | Control the flag for three rounds. Contested rounds don’t count. In a siege, destroy the red beacon. |
| Escape or stealth | Reach the destination before the route closes or the third alarm sounds. |

Use the same deployment limits for creator tests and imported matches. For a fixed team, puzzle or mirror, replay the creator’s actions locally and require a win on that exact card. Changing the field, rules or teams requires a new proof.

### After the match

Keep the campaign, active battles, Tower, party health and supplies intact. Give no campaign rewards. Save attempts, dates, first victory, best turn count and winning team locally. A first Gym win earns one community Badge per card edition. Replaying the same card can improve a record without duplicating that Badge.

Offer a result PNG with both participants, AI style, outcome, turns, survivors, MVP, effective hits, coordinated hits and any new Badge. Include a return QR only after the player deliberately creates a reciprocal challenge.

---

## 24. Inspecting individual partners

Players use profiles to answer practical questions before a fight. Which of my two Pikachu is faster? Can I teach the one in the PC a useful move? Who needs healing before we go back to Victory Road?

| Where the player starts | What Previous and Next show |
| --- | --- |
| Party | Visit every slot in lineup order, including fainted partners. Show the current name, level, place in the lineup and total. |
| PC Storage | Follow the search, filter and sort order across every page. A pair with the same name and species still has two distinct profiles. |
| A single result | Show 1 / 1 and disable both arrows. An empty list offers a way to change the filters. |
| A changed filter result | Keep a newly evolved or renamed partner open. If it no longer matches, show the number of matches and continue at its neighbors. |

### Comparing without changing the lineup

Keep Summary, Moves, Training or Gear & evolution selected as the player browses. Refresh the stats, equipped moves, training, held item, health, model and Shiny appearance together. If two models finish loading in reverse order, only the current partner appears.

Allow a tap, the left and right arrow keys or a horizontal swipe on the header or details. Keep dragging and pinching the model available for rotation and zoom. Leave vertical scrolling, text fields, selectors and confirmation dialogs alone.

Back returns to the original list, page, position and filters. Merely browsing spends nothing and changes no save. Explicit edits always apply to the displayed individual.

### Switching during battle

A replacement preview must work even if one or both sides have no damaging move ready. Identify Transform and show when no attack is available. Keep the opponent’s strengths and weaknesses in the correct direction. Previewing either reserve and going back costs no turn. Confirming a replacement after a knockout and making a voluntary switch keep their respective combat costs.

---

## 25. Calls, stories and local habitats

Use calls for personal challenges, discoveries and developments in the investigation. Keep routine work on local boards and in the Journal. Travel and reloads must never repeat an invitation.

### When the phone rings

Balanced announces one update at a time, with one completed assignment between routine calls from the same person. Important covers major Rocket and League events and Pokédex completion. Select All updates to hear every invitation and milestone. Changes affect future alerts. Quiet messages stay in History.

Leaders discuss tactics, their team and local work. Topics change after a Badge, mentorship or rematch. Calling from an invitation should reach its sender about that job. Joy can explain how to rescue Vulpix on Cinnabar from anywhere in Kanto and still direct an injured party to a Center.

### One mission, one invitation

At Silph Co., Joy handles the evacuation. Jenny can refer the player to Joy’s invitation. Preserve replies to older duplicates. After the commitment, use the chosen branch’s speaker and destination.

| Action | What changes |
| --- | --- |
| Read or thank | Keep the current journey. Acknowledging a request still leaves the choice to accept it later. |
| Accept & track | Replace a conflicting route. If the goal is locked, lead the player to the first reachable prerequisite. |
| Mark all read | Clear the visible unread notices. Keep invitations and conversation history intact. |
| Track again | Restore an accepted objective after a detour. Keep the original answer and award no extra rewards. |
| Return later | Check availability again. Show a closed request as closed and preserve the words of the original conversation. |

Let the rival recognize the player’s Badges, starter and actual encounters. Recall the Pallet duel only if the player fought it in the campaign. Route 23 checks for eight Badges.

### Who lives here?

Show the current trail before local residents. Keep sightings, possible encounters, locks and missing species distinct. On Route 4, Golbat requires three Badges and Clefable four. Open tracking from a portrait and restore the map on return. Protect remote previews, the clock, supplies and prepared encounter.

---

## 26. A wild Pokémon’s next turn

Show a wild Pokémon reacting to its surroundings even when it spends the turn on defense. Its behavior must make sense over several turns. A player who keeps firing from a ledge should see the group change course or seek shelter.

| Situation | Decision on the next legal turn |
| --- | --- |
| A blocked route | Look for a firing position that spares companions. Try an off-center shot or a detour. Avoid rooting a healthy partner out of range. Reconsider a failed route or repeated retreat. |
| A recent hit or throw | Face the threat. A timid partner may withdraw to cover. A territorial one may move forward. Nearby allies can respond to a capture or protect an injured partner. |
| Low HP | Compare cover and withdrawal with a safe finishing hit. Check the actual landing after a dash or leap and the next tick of burn or poison. |
| A risky attack | Try other legal positions and aim tiles. Count allied damage, lost turns, harmful conditions and spent Berries. Include immunities and existing protection. |
| A sleeping target | Keep a useful sleep intact when possible. A winning attack can justify waking its target. Avoid repeating an effect that is already doing its job. |

### What the player sees

Geodude may prefer high stone. Magikarp seeks water. Zubat moves between sheltered flanks. A nearby electrical disturbance can draw Pikachu’s attention. A Pidgey that returns to its flock and a Rattata that scatters should look different even when both actions end with energy recovery.

In the first capture lesson Pidgey investigates a Berry. A hit breaks the distraction. The second lesson features just the chosen Rattata or Bellsprout, and the other remains available in the wild. The first ordinary hunt has no forced opening waits.

Store a recent disturbance until that Pokémon responds, including through a suspension. These reactions use the existing movement and activation rules. A gesture grants no extra attack, step, healing or capture roll.

---

## 27. Reading a busy turn

A player should be able to follow an attack from preparation to impact, then tell who can act next. Keep visual effects brief enough to see the grid, and keep the same information available at faster battle speeds and with reduced motion.

| On the field | What the player can read |
| --- | --- |
| Movement | Walk a short step, run a longer path and land after climbing. Air, water, grass, sand and snow have distinct motion cues. Keep the center tile fixed. |
| An attack | Face the target. Choose a strike or cast from the move, even at close range. Distinguish a charge, release, interruption, dodge, resistance and immunity. |
| Recovery | Identify the unit, source and amount for each HP change. Separate burn, poison and Leftovers. Show the water putting out a burn. |
| A skipped action | Explain sleep, flinching or recharge for each affected Pokémon, even when several activations pass together. Signal waking and recovery. |
| Reinforcements | Identify story partners and enemies as they arrive. Explain their mission role. A move can no longer summon a generic ally that looks like another Pokémon. |

### Catching a partner

Show whom Auto Catch will target and how many attempts remain. Flag a tracked or Shiny Pokémon in danger from a condition, terrain or an impending attack. If the ball opens, the Pokémon’s reaction should respect its health and condition. A sleeping Pokémon stays asleep until the battle rules wake it. Distinguish a first catch, a new Pokédex registration and a Shiny catch.

### Animation library

Use the existing full-detail base models. Load additional motions as needed and fall back to a valid pose if a clip is unavailable. Keep alternate forms locked. Match each Berry to the mouth or a suitable feeding point. Metapod and Kakuna use a subtle response. Verify the rig, anchor, appearance and camera angles for every species. Presentation must leave combat, timing and random rolls unchanged.


---

## 28. Which moves belong in Kanto?

**A new name should earn its place on the battlefield.** Start with a Pokémon move that the species or a prior form can learn. Add a tactical technique only when it gives the player a distinct way to move a unit or change the map. A different attack shape, status, color or power value alone does not qualify.

The catalogue has 192 entries. Keep 139 recognized moves, add 45 more and preserve the eight techniques below. Retire 65 redundant moves and fold the useful interactions from another 45 into compatible choices. Verify type, category, form and purpose as well as the name.

| Technique | Reason to use it |
| --- | --- |
| Rock Wall | Raise destructible cover against a firing lane. |
| Vine Wall | Close a path with vines. Fire can reopen it. |
| Ferry | Carry a nearby partner across water. |
| Air lift | Bring a stranded teammate to a square beside the user. |
| Transpose | Trade places with a foe, a rock, a wall or vines. |
| Fault line | Lower a strip of terrain to open a channel for water. |
| Cyclone | Draw a group closer. Check allied positions before aiming. |
| Storm Call | Bring lightning to marked tiles and connected water. |

### A species earns its moves

Quick Attack belongs to compatible Pokémon. Removing Vault gives Pidgey and Rattata room for other moves. Paras can drain with Absorb. Butterfree can trap with Infestation. Nobody calls in a generic Wisp. Will-O-Wisp burns a target. Shock Wave is an Electric special attack.

Keep an affordable finishing attack in ordinary starting sets. A species with a small movepool can start with fewer than four moves. Ditto knows only Transform. Mew can copy a form while keeping its broader choices outside that form.

---

## 29. Timing an attack or a switch

Most moves resolve immediately. Show the consequence before confirmation, including collateral damage, an upcoming delay and any exposure after acting. Use the same rules in predictions, opponent decisions and the resulting turn.

| Example | What the player can plan around |
| --- | --- |
| Thunderbolt | One of 185 instant moves. Check the connected targets first. |
| Solar Beam | Charge on the marked area, or fire immediately in sunlight. Sky Attack, Skull Bash and Future Sight also announce their targets. Move clear or interrupt the attacker. |
| Hyper Beam | Hit now and lose the next turn. Giga Impact and Blast Burn carry the same commitment. Recall cannot erase recovery. |
| Bite | Flinch interrupts a charge and costs a turn. Alert prevents an immediate repeat. Thunder Wave halves Speed without canceling the next action. |
| Fire Fang | Attack up close to try for a burn. Fire Spin and Whirlpool trap for two turns. The target loses 1/16 of max HP per turn, can move one step and can’t switch. |
| Rest | Restore HP and clear ailments, then sleep for two turns. Synthesis heals half in clear weather, two thirds in sun and a quarter otherwise. |
| Wish | Choose a square. After 50 ticks, whoever stands there recovers half the user’s max HP. An empty square wastes the heal. |
| Helping Hand | A partner’s next attack deals 50% more damage. Repeated uses do not stack. Fixed damage stays the same. |
| Pursuit | Expect a follow-up hit if the target retreats or switches before the end of its next turn. |

---

## 29.1. Battle stat stages

While a Pokémon stays on the field, track Attack, Defense, Sp. Atk, Sp. Def and Speed independently. Each starts at zero and ranges from −6 to +6. Add the signed amount of each successful change. At either limit, discard excess stages. A subsequent −1 always takes +6 to +5.

| Decision | Expected result |
| --- | --- |
| Use Growl, then answer with Swords Dance | Attack moves from 0 to −1 to +1. The opponent can still benefit from a second Growl. |
| Heal a partner | HP returns. Stat stages stay, even at full HP. A Full Restore can remove paralysis and leave a Speed penalty in place. |
| Change Speed | Recalculate recovery for new actions. Keep movement distance, turns already in the queue and charge impact times intact. |
| Recall or faint | Clear the departing partner’s stages. Changes it made to other Pokémon stay. Clear all stages at battle end. |
| Baton Pass | Give the incoming partner all five stages, including losses. Keep items, ailments and other temporary effects separate. |
| Haze | Reset all active Pokémon on both teams. Warn before removing friendly boosts. Protect and Substitute cannot stop this field effect. |
| Clear Smog | Deal special Poison damage using current stats, then reset the Pokémon hit. Immunity, protection and a hit absorbed by a substitute prevent the reset. |

For a positive stage n, multiply the stat by (2 + n) / 2. For a negative stage −n, use 2 / (2 + n). Keep training, individual stats, weather, gear and conditions separate. Show signed stages, capped effects, forecast values and recall consequences. A saved turn must resume with the same state and secondary effect outcomes. In a save from the previous combat update, interpret an active timed increase or decrease as one stage in that direction regardless of its remaining turns.

Koga’s Weezing can demonstrate Clear Smog when it joins his team. Lorelei’s Dewgong knows Haze. Both sides should consider the cost of clearing their own advantages before committing to a reset.

### Bring in a partner

U-turn and Volt Switch can deal damage without a reserve. After a hit, switch if the user can leave and a healthy reserve can enter. Baton Pass requires a legal replacement and carries stat changes, including reductions. Ailments stay behind. Show the incoming partner and recall delay. Charge the action once.

---

## 30. Raising a team that plays differently

Check the original Kanto form for each of the 151 partners. A Pokémon has one of 47 abilities in this ruleset. An ability must change the outcome it describes. Show its name and cause when it matters.

| Partner or item | Tactical consequence |
| --- | --- |
| Magnemite | Sturdy can save it from a knockout at full HP. Its floating model still faces a fourfold Ground weakness. Gastly has Levitate. |
| Zubat and Cubone | Inner Focus protects Zubat from flinching. Cubone’s Lightning Rod gives it a reason to face Electric attacks. |
| Chansey | Natural Cure clears conditions on recall. Jolteon can recover from Electric hits through Volt Absorb. |
| Eviolite | Give an unevolved partner 50% more Defense and Sp. Def while another evolution is possible. Check both stats before evolving. |
| Assault Vest | Gain 50% Sp. Def in exchange for giving up status moves. |
| Choice Scarf | Gain 50% Speed. Once committed to an attack, recall the Pokémon to change moves. |
| Heavy-Duty Boots | Ignore ground hazards while moving or landing. |

### When to evolve

There are 72 evolution paths. Bulbasaur evolves at levels 16 and 32. Charmander and Squirtle evolve at 16 and 36. Magikarp reaches Gyarados at 20, Zubat reaches Golbat at 22 and Dratini’s family finishes at 30 and 55. Keep stones and the four Linking Cord evolutions obtainable in one journey.

### Choosing a safer lead

On a tracked hunt, offer a healthy reserve at least two levels stronger with at least 15% more current HP. Require three quarters health, no ailments, no extra weaknesses against the group and no fourfold risk. Preserve useful False Swipe coverage. Show the swap and let the player decline without spending supplies or changing the encounter.
