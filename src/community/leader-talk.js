import {catalogByKey,complete} from '../story.js'
import {gyms,gymTeam} from '../kanto/leaders.js'
import {species} from '../roster.js'
import {moves} from '../rules.js'

// A trainer can pick any of seven Gyms first. Talk about the partner
// on the current roster, including the earlier forms of each ace.
function beforeBadge(c,n){
 const team=gymTeam(gyms[n],c.badges.length)
 const ace=species[team.at(-1)].name
 switch(n){
  case 0:return ['Has Onix ever lost in one hit?',
   'From full health? My Onix has Sturdy. Even a knockout blow leaves it with 1 HP. A little chip first, then your big hit. That’s how I split a boulder, too.']
  case 1:return ace==='Staryu'?
   ['Does Staryu mind a few weeds?','A single strand of pondweed and I have to stop the race. Staryu spins it into a knot! Try a Grass move like Vine Whip. Water types like Staryu take extra damage from it.']:
   ['Is that red gem watching me?','Ha! Starmie’s part Psychic. Even a little Rattata can give it trouble with Bite. If you tell Starmie I said that, I’ll deny it.']
  case 2:return ['Can I shake '+ace+'’s paw?',
   'After drills, recruit! A Physical hit right beside '+ace+' can leave you paralyzed by Static. Take two steps back and fire from there.']
  case 3:return ['What’s that scent in the tea room?',
   'I let '+ace+' sit beside the teapot. I do hope the leaves haven’t picked it up. My partner is part Poison. A Psychic attack works beautifully if you’d rather leave the matches at home.']
  case 4:return ['Why can’t I find '+ace+'’s tracks?',
   'I spent years learning to cross mud without a trace. '+ace+' was born with Levitate. Ground attacks miss it while it floats. Try a Psychic attack instead.']
  case 5:return ['Do you know which move I’ll pick?',
   'Only which one I’d worry about. Magic Guard keeps poison and burns from taking '+ace+'’s HP. But even a little Bug can land a super effective hit with Bug Bite.']
  case 6:return ['Can I fight fire with fire?',
   'Pop quiz! What eats a flame and asks for seconds? My '+(team.includes(37)?'Vulpix':'Ninetales')+'. Flash Fire absorbs Fire moves and makes its own flames stronger. Try throwing a rock.']
  case 7:return ['Why bring Persian to a Ground Gym?',
   'Persian has a talent for making small attacks count. Technician gives moves of 15 power or less an extra punch. Bring a Fighting move if you intend to challenge it.']
 }
}

// A question about the offered lesson, separate from its invitation.
const lesson=[
 ['Do I have to climb onto the flag?', 'Please don’t. I just straightened the pole! Stand on or beside the flag for three round endings. Push my team clear first. A contested round won’t count.'],
 ['How close should I swim to Goldeen?', 'Close enough for a splash in the face! Stay right beside Goldeen and it takes 35% less damage from attacks. You can dry off at the finish.'],
 ['What are the shields by the beacon?', 'Your posts, recruit. Put a partner on one and the beacon takes half damage. Five rounds on watch. I want that bulb back in one piece!'],
 ['Will Oddish let me pick it up?', 'It’s rather shy. Try stopping on the marked Poké Ball or a square beside it. That’s close enough to free Oddish, even if the other Pokémon are still about.'],
 ['How many students must I defeat?', 'None, if you’re clever. Keep one Pokémon standing through five rounds. See if you can make my students spend a turn walking when they wanted to attack.'],
 ['Can I put Drowzee to sleep?', 'I have read Drowzee three chapters of my driest textbook. Still awake. Insomnia blocks sleep. Save your lullaby for Abra.'],
 ['What if I don’t have a Fire move?', 'I keep a hammer by the furnace for just that reason! Rock, Steel and Fighting moves also do extra damage to the Ice barrier.'],
 ['Which of your partners would you avoid?', 'The two with crowns. A Physical attack from beside Nidoking or Nidoqueen risks poison from Poison Point. I would attack from a distance.']
]

// A completed lesson adds an autonomous ally to one particular town job.
// Never offer a second trip to a request already settled in this save.
const neighborhood=[
 ['Where’s Onix headed?', 'Pewter Museum. Onix will help with “Amber in the shale” and pick its own targets. Keep an eye out for Zubat. A Rock attack works well against those wings.'],
 ['Who’s whistling in the background?', 'That’s me calling Staryu! It’ll swim out on its own to help with “On the wrong bank” in Cerulean. Bring someone who can keep that poor Psyduck company.'],
 ['Need another pair of eyes at the port?', 'You bet! Look for “Harbor watch” in Vermilion. Raichu will patrol on its own. One foe through the gate and we’ve lost it, so let the runners come to you.'],
 ['Is there a spot to practice in town?', 'Try “The blossom bridge” in Celadon. My Vileplume will find its own place beside the river. If Vulpix comes near, a little Water would be very welcome.'],
 ['Can I try tracking you in the marsh?', 'Try tracking Weezing first. It will make its own moves in “Marsh crossing” in Fuchsia. Bring a Psychic move for the Poison types waiting there.'],
 ['Why did the lights just flicker?', 'The ward is running on batteries. Look for “Emergency power” in Saffron. My Kadabra can act on its own while your team keeps the generator safe for five rounds.'],
 ['Is that a bark or a rumble?', 'Both! Look for “Heat readings” on Cinnabar. Arcanine will act on its own. Keep the sensor steady and try a Water attack against the Fire types.'],
 ['Who knows Viridian’s streets best?', 'Dugtrio, though I doubt it has ever read a street sign. Try “Two lanes” in Viridian. Dugtrio acts independently. Leave a partner near the flag while it works.']
]

const machine=[
 ['How do I aim Rock Tomb?', 'Remember the slope on your Boulder Badge? Picture stones fanning out as they roll. Rock Tomb can slow several foes in that cone. Check the preview for friendly faces.'],
 ['Can Water Pulse win a race?', 'Sure! If the other swimmer goes backwards. The Cascade Badge came with Water Pulse. It can push a foe one tile. Try nudging someone off a flag just before the round ends.'],
 ['What’s your best trick with Thunderbolt?', 'Three targets, one shot! Your Thunder Badge TM can arc to two more foes within two tiles of the target. Aim for the middle of a tight group and check the preview.'],
 ['What should follow Energy Ball?', 'I like to plant in pairs. Energy Ball, the Rainbow Badge TM, has a '+moves['Energy Ball'].stageChance+'% chance to lower Special Defense. If you see the drop, follow up with another Special attack before your foe switches out.'],
 ['Can I follow my own Sludge Bomb?', 'The Soul Badge is no antidote. Sludge Bomb leaves a poison cloud. Inspect the ground before you move a partner into it. Even your own cloud can hurt you.'],
 ['What’s the quiet part of a battle for?', 'Close your eyes for a moment. Now look at the Marsh Badge TM. Calm Mind raises Special Attack and Special Defense together. Try it before trading Special attacks.'],
 ['Can Flamethrower hit two targets?', 'Ever opened a furnace door too fast? The Volcano Badge TM spreads out in a cone. Check who’s at the wide end before you turn up the heat.'],
 ['Is the Earth Badge TM safe to use up close?', 'For the user, yes. Earthquake spares the Pokémon that used it. A grounded partner in the blast gets no such courtesy. Read the preview before you commit.']
]

const challenge=[
 ['Is rain good for a quarry match?', 'I’d leave the raincoat at home. My Omastar and Kabutops both have Swift Swim. If you bring rain, you’ll speed up two of my partners.'],
 ['Who’s hogging the deep end?', 'Gyarados. I tried putting up a lane rope. It ate the floats! Grass does normal damage because Gyarados is also Flying. An Electric move hits both weaknesses.'],
 ['Anything I should know about Magneton?', 'It floats. It hums. And a Ground move still hits it extra hard! Don’t let the lack of boot prints fool you.'],
 ['Why keep a parasol beside the path?', 'It’s for Parasect. Dry Skin costs it HP in the sunshine. A Water attack would heal it, which would be a great kindness to me.'],
 ['What’s that dust in the rain?', 'Look carefully at Venomoth’s wings. Shield Dust blocks the extra ailments on damaging attacks. If you mean to put it to sleep, use a dedicated sleep move.'],
 ['Why keep Slowbro in reserve?', 'Slowbro may forget why it came back into its Poké Ball. Its body remembers. Regenerator restores a third of its HP on recall. Watch for it to return.'],
 ['What happened to your gloves?', 'Magmar offered to warm them up! Flame Body can burn a partner that lands a Physical hit from right beside it. Attack from farther away.'],
 ['Why are there two lightning rods?', 'One is Rhydon. The other is Marowak. Both absorb Electric attacks and gain Special Attack. I suggest you find another use for that electricity.']
]
const reflection=[
 ['Why does Aerodactyl fly so low?', 'It likes to look me in the eye. Quite a sight, isn’t it? Beside Aerodactyl, Pressure costs an opponent 1 EP of recovery. Give those wings a little room when you Guard.'],
 ['Does Lapras like being splashed?', 'Loves it. Water Absorb gives Lapras back a quarter of its HP when a Water move hits. Save the splashing for after the match and use a Grass attack instead.'],
 ['How does Jolteon recharge?', 'You should see it perk up around a socket. Volt Absorb turns an Electric hit into a quarter of its HP. Use Ground if you want to get its attention!'],
 ['Which tree gets the first ray of sun?', 'Exeggutor insists on a window seat. Chlorophyll raises its Speed in sunshine. A Bug move hits both its Grass and Psychic types for extra damage.'],
 ['Why did you keep Gengar a secret?', 'Even now I hear it laughing. Cursed Body can disable a move for a turn after a Physical hit from an adjacent tile. Carry a second attack.'],
 ['Did Starmie enjoy our match?', 'Its gem kept glowing long after we finished. Starmie has Natural Cure. Recall clears its ailments, so a trainer can bring it back free of poison.'],
 ['What’s the answer to the flying fire quiz?', 'Rock! Charizard is both Fire and Flying, so a Rock attack hits two weaknesses. My students keep bringing actual rocks to class. I really must reword that question.'],
 ['Did anything surprise you about Kangaskhan?', 'I once thought that guarding a child would be a distraction. I was wrong. Inner Focus prevents flinching. If you face another, use a Fighting move instead.']
]

export function leaderTopic(c,n,job){
 if(!c.badges.includes(n))return beforeBadge(c,n)
 if(complete(c,'rematch'+n))return reflection[n].slice()
 const trained=complete(c,'mentor'+n)
 if(!trained&&job?.key==='mentor'+n)return lesson[n].slice()
 if(trained&&c.ending&&job?.key==='rematch'+n)return challenge[n].slice()
 if(trained&&!c.league&&!c.puzzle&&!complete(c,catalogByKey['mentor'+n].assist))return neighborhood[n].slice()
 return machine[n].slice()
}
