import {firstId} from '../trainer.js'
import {gyms,rivalTeam} from './leaders.js'
import {species} from '../roster.js'
import {landmarks} from './atlas.js'
import {stronghold} from '../barriers.js'

export const wireBriefing=trusted=>(trusted?
 'Rocket’s trap for Zapdos could hit the whole plant.':
 'Rocket’s trap is live! The ground wire runs inside the beacon.')+
 ' Keep a partner beside the beacon to halve each hit for five rounds. A Ground type can shrug off Thunder.'

export const cast=[
 ['Professor Oak','Pokémon Research'],['Rival','Your neighbor in Pallet Town'],['Nurse Joy','Pokémon Rescue'],['Officer Jenny','Pokémon Rescue'],
 ...gyms.map(g=>[g.name,g.venue+' Leader']),
 ['Bill','Pokémon storage researcher'],['Mr. Fuji','Pokémon caretaker'],['Tess','Bug Catcher'],['Hank','Hiker'],
 ['Rocket Grunt','Team Rocket'],['Rocket Scout','Team Rocket'],['Dr. Vale','Rocket scientist'],['Executive Rook','Team Rocket'],
 ['Lorelei','Elite Four · Ice'],['Bruno','Elite Four · Fighting'],['Agatha','Elite Four · Ghost'],['Lance','Elite Four · Dragon']
]
export const guilds={
 Research:['BookOpen','Pokémon Research','Professor Oak','Investigate habitats, recover fossils and study rare species.'],
 Rescue:['Heart','Pokémon Rescue','Nurse Joy and Officer Jenny','Help injured Pokémon, escort partners and stop smugglers.'],
 League:['Trophy','Pokémon League','Kanto Gym Leaders','Challenge trainers, solve tactical problems and enter tournaments.']
}
export const storyline=[],requests=[]
export const catalogByKey={}
function operation(list,key,place,title,speaker,objective,enemy,opening,closing,options={}){
 if(!landmarks[place]||catalogByKey[key])throw Error('Invalid mission '+key)
 const {region,map}=landmarks[place]
 const q={key,n:list.length,side:list===requests,place,region,map,title,speaker,objective,enemy,level:5,
  details:opening,talk:[[speaker,opening]],closing,requires:[],...options}
 list.push(q);catalogByKey[key]=q
 return q
}
export const mission=(...args)=>operation(storyline,...args)
export const request=(...args)=>operation(requests,...args)
export const contextOf=q=>q.side?{side:q.n}:{main:q.n}
export function complete(c,k){
 const q=typeof k==='string'?catalogByKey[k]:k
 return !!q&&(q.side?c.side:c.done).includes(q.n)
}

// Rehearsals are separate from the journey. A loss in Oak’s yard is still
// a shared memory, but a skipped lesson (even if replayed later) isn’t.
export const battledInPallet=c=>complete(c,'duel')&&!c.skipped.includes(catalogByKey.duel.n)
export const labMove=id=>id===25?'Iron Tail':'Tackle'
export function labAdvice(friend,rival){
 const move=friend.moves[0],other=rival.moves[0]
 return move===other?'you’ll both use '+move+'.':
  'try '+move+' with '+friend.name+'. '+rival.name+' will use '+other+'.'
}
mission('duel','pallet','Our first battle',1,'duel',[4],
 'I chose the type with an edge. We’ll both use Tackle for practice. First one down to half HP rests!',
 'Look at that! A step to one side changed the whole fight. Let’s try it on Route 1.',
 {rival:0,tutorial:'duel',level:5,weather:'Clear',fieldLimit:1})
mission('catch','r1','A rustle in the grass',0,'capture',[16],
 'Pidgey is pecking at my berries. Move closer and use False Swipe. If it hops away, follow it and try a Poké Ball.',
 'You caught a partner of your own. Now look in the meadow. Who else would fit your team?',
 {tutorial:'catch',level:3,weather:'Clear',wild:true,requires:['duel']})
mission('catch2','meadow','A second set of tracks',0,'capture',[19],
 'Choose a trail. This time your wild partner might move away or fight back. Watch where it goes and check the range of your throw.',
 'It takes trust to act together. I’ll show you how to rest one partner while another covers the path.',
 {tutorial:'catch2',tracks:[19,69],level:3,wild:true,weather:'Clear',requires:['catch']})
mission('relay','meadow','Pass the baton',14,'duel',[10,13],
 'Show me a switch, then land one hit with either partner. Watch the energy of the one you recalled.',
 'The Center is just ahead in Viridian City. Professor Oak wants to show you around.',
 {tutorial:'relay',level:4,weather:'Clear',requires:['catch2']})

for(const g of gyms){
 const place=['pewter','cerulean','vermilion','celadon','fuchsia','saffron','cinnabar','viridian'][g.id]
 const trainer='coach'+g.id
 const tactics=[
 'Look at the height before you move. See if the high path changes your predicted damage.',
 'Check the outline on the water. A connected pool can carry an Electric attack much further.',
 'Electric attacks won’t hurt Diglett, but Magnemite has Flash Cannon. Check its range before sending a Ground type forward.',
 'Watch the gaps between your partners. A single area move can catch them both.',
 'Zubat can throw your plans off with Confuse Ray. Keep a second partner close enough to take over.',
 'Leave room behind your first partner. Who could get there in a hurry?',
 'Sunlight favors Fire. Ponyta can close the gap with Flame Charge. Check its reach before you move.',
 'The man upstairs built this court to break formations. Never give him two targets for one attack.'
 ][g.id]
 const final=g.id===7?{min:7,requires:['takeover']}:{}
 mission(trainer,place,g.venue+' training',g.id%2?14:15,'duel',g.apprentice,tactics,
  [
   'You made it up in one piece! Brock’s waiting in the quarry. Who will you send out first?',
   'Here comes Misty. Choose your swimmers while I find us a couple of towels.',
   'My Magnemite blew a fuse. Give me a minute to get the lights back on for Lt. Surge.',
   'Erika’s been watching from the shade. I’d give your partners a breather before you meet her.',
   'You can stop looking for Koga. He was standing right behind us the whole time.',
   'Sabrina asked me to save you a spot. She knew you’d be the next challenger.',
   'You’ve earned a cool drink. Take a moment to plan for Blaine before you tackle his quiz.',
   'The door upstairs is open. Take your time choosing your leads. Giovanni can wait.'
  ][g.id],
  {coach:g.id,map:g.map,weather:g.weather,...final})
 mission('gym'+g.id,place,g.venue,g.npc,'duel',g.teams[0],g.line,g.id===7?
  'You kept the team together. I could not. The Earth Badge is yours. Show all eight Badges on Route 23 to reach Victory Road.':
  [
   'I cut this Boulder Badge from the heart of the quarry. Take Rock Tomb too. Next time we’ll train together.',
   'That was worth getting soaked for! Here’s the Cascade Badge and a Water Pulse TM. Come back for another lap.',
   'You kept pace to the very last turn. Pin on that Thunder Badge. I’m throwing in Thunderbolt for good measure.',
   'I pressed a flower into your Rainbow Badge. Take Energy Ball with you, and come visit the garden again.',
   'The Soul Badge is yours. Take Sludge Bomb as well. My students could learn a thing or two from you.',
   'I could see that Marsh Badge in your hand when you came in. What you’ll do with Calm Mind is up to you.',
   'What travels around Kanto and never takes a step? Your new Volcano Badge! Here’s Flamethrower for the road.'
  ][g.id],
  {gym:true,gymId:g.id,map:g.map,weather:g.weather,requires:[trainer],min:g.id===7?7:0})
}

mission('west','r22','The long way around',1,'duel',[16,4],
 'I found the road to the Pokémon League! Let’s train together on Route 22.',
 'I’ll follow the river up to Cerulean City. See you by the bridge!',
 {rival:1})
mission('riverside','cerulean','Race to the cape',1,'duel',[17,63,5],
 'That’s Bill’s place past the bridge. He can bring a partner all the way from Pallet to his Sea Cottage!',
 'I saw a recruiter handing out gold on the bridge. Strange way to make friends.',
 {rival:2,requires:['west'],map:8})
mission('ship','anne','All hands on deck',1,'duel',[17,20,64,5],
 'The captain wants the deck cleared before we cast off. How about one match before the tide changes?',
 'The captain taught us Cut! A Pokémon that can use it can open the Hidden grove beside Celadon City.',
 {rival:3,requires:['riverside'],tech:'cut'})
mission('farewell','tower','The quiet floor',1,'duel',[17,58,64,5],
 'I came to leave flowers. The rattling overhead stopped the moment Mr. Fuji came downstairs. Shall we train quietly?',
 'Rook’s key card fell out of a crate upstairs. It opens the service lift at Silph Co. I’ll meet you there.',
 {rival:4,requires:['fuji','ship']})
mission('lift','silph','The service lift',1,'duel',[18,102,65,130,6],
 'The lift can carry only one team. Let’s settle who takes the top floor. I’ll lead the employees out if you win.',
 'Take my key card. Jenny found a way around the security gate. I’ll stay with the staff.',
 {rival:5,requires:['farewell','harbor','bridge','fossils']})

mission('fossils','moon','A crate of moonstones',3,'rescue',[41,23,19],
 'Hear that scratching? Clefairy’s in the crate I marked with a Poké Ball. Get beside it, then guide Clefairy back to me.',
 'The field team is safe. We can save a fossil, help the injured colony or follow Rook. We have time for one.',
 {rocket:1,traveler:35,org:'Rescue',choice:'moon'})
mission('bridge','r24','The last nugget',17,'duel',[23,41,52],
 'Five trainers crossed this bridge today. None of them turned down my offer. Join us, or earn your way through.',
 'I picked up the recruiter’s delivery list. The money for those nuggets came from the Game Corner.',
 {rocket:1,org:'League'})
mission('harbor','vermilion','What’s in the crates?',3,'block',[52,96,19],
 '‘Fresh fruit,’ it says on every cage. Since when does fruit squeak? Guard the blue gate for five rounds while I get them out!',
 'There’s a tunnel map on the back of the delivery list! It leads to the Game Corner in Celadon City.',
 {rocket:1,org:'Rescue',map:6})
mission('raid','hideout','Cards on the table',19,'siege',[20,109,96],
 'The lift runs on that generator. If you mean to stop this shipment, you’ll have to get past my crew.',
 'The shipment’s stopped! I’ve switched the lift to emergency power. There’s someone in a suit waiting downstairs. This could be our buyer.',
 {rocket:2,evidence:2,...stronghold('Electric'),org:'League'})
mission('scope','hideout','The collector',11,'duel',[95,111,115],
 'You followed the money right to my door. Tell me, what would you pay to see what’s hidden?',
 'Take the Silph Scope. Look closely at the ghosts in Lavender Town. Ask yourself what frightened them.',
 {rocket:2,requires:['raid'],keyItem:'Silph Scope',org:'Research',map:37})
mission('fuji','tower','A light for the lost',13,'escort',[92,93,104],
 'Use the Scope. The smallest shadow is Cubone. Walk with it to the light and we can both find our way out.',
 'This flute used to settle Cubone. Play it beside a sleeping Snorlax and you may get your road back.',
 {rocket:1,requires:['scope'],traveler:104,keyItem:'Poké Flute',org:'Rescue'})
mission('employees','silph','The last open stairwell',2,'guard',[82,97,110],
 'My Chansey is holding the stairwell. Protect the evacuation beacon for five rounds while everyone gets downstairs.',
 'The scientists made it out! But the lab is still telling Team Rocket where to find them.',
 {rocket:2,requires:['lift'],ally:113,org:'Rescue'})
mission('signal','silph','The listening machine',18,'siege',[101,89,82],
 'The antenna reads the pulse of every Poké Ball in town. Shut down that console and the whole network goes dark.',
 'I’ve lost the Rocket signal! One screen is still lit. That’s Giovanni calling from the boardroom.',
 {rocket:2,requires:['employees'],org:'Research',...stronghold('Water'),map:36})
mission('takeover','silph','Who gets the key?',11,'duel',[53,31,34,112,115],
 'You could use this network to find every rare Pokémon in Kanto. You’ve come this far. Tell me what you intend to do with it.',
 'The president asked me to give you our only working Master Ball. We also need your help deciding who will look after the network.',
 {rocket:3,requires:['signal'],gift:'Master Ball',choice:'silph',org:'League'})
mission('warden','safari','The warden’s crossing',15,'rescue',[111,84,102],
 'A Dratini’s caught in the ropes across the stream! Look for the Poké Ball marker. I’ll hold the ropes while you guide it back.',
 'Take Surf! A Pokémon that can use it will help you cross water, even from your PC.',
 {tech:'swim',traveler:147,org:'Rescue'})
mission('boulder','fuchsia','A heavy favor',15,'control',[66,111,75],
 'I’ll tie the ropes. Can you hold the clearing for three rounds while I work?',
 'You can now use Strength. A partner in your PC can help push the stones on Victory Road.',
 {tech:'strength',org:'League',map:15})
mission('beacon','pewter','Light in the quarry',0,'guard',[41,46,27],
 'The survey lamp is our way out. Protect it while the museum crew maps the new passage.',
 'The lamp is yours. A partner who can use Flash will help you through Rock Tunnel.',
 {tech:'flash',org:'Research'})
mission('post','r16','Air mail',14,'duel',[21,16,84],
 'The mail carriers are testing a new line. Keep up with my birds and I’ll show you the way back.',
 'You earned Fly! A Pokémon that can fly, even one in your PC, can take you back to a place you’ve visited.',
 {tech:'fly',org:'League'})
mission('tunnel','diglett','Under the road',15,'escape',[50,27],
 'The ground is giving way! Get one partner to the exit flag by the end of round five.',
 'A partner that can use Dig will take you back to the cave entrance, even from your PC.',
 {tech:'burrow',org:'Research'})
mission('network','bill','A call from Bill',12,'duel',[63,100],
 'Let’s try out my new receiver. Can you hear your partners back at the Pokémon Center?',
 'You earned Teleport! Even a partner in your PC can use it to take you back to your last Pokémon Center.',
 {tech:'phase',org:'Research'})
export const pierIntro='The Poké Flute woke Snorlax! One big stretch and it’s taking up the whole pier.'
mission('flute','r12','Wake the pier',13,'defeat',[143],
 pierIntro,
 'Did you hear that yawn across the bay? We can reach the pier and Cycling Road again.',
 {wild:true,requires:['fuji'],org:'Rescue',openingMoves:{143:[2,'Giga Impact']}})
mission('notebook','mansion','Names in the ash',0,'siege',[89,126,110],
 'There’s a notebook under that hot furnace! Break the Fire barrier and hit the red beacon so I can reach it.',
 'One name survived the fire. Mewtwo. The last page points to the cave outside Cerulean City.',
 {org:'Research',...stronghold('Fire'),keyItem:'Research notes'})
mission('gate','victory','The climb to Indigo',15,'duel',[67,75,95,112],
 'You’ve got all eight. One last stretch to the summit. Watch which Pokémon can reach you when the path gets narrow.',
 'I saw your friend resting by the summit marker. Take a breather before you head up there.',
 {level:43,fixed:true,min:8})
mission('summit','victory','One more before Indigo',1,'duel',[18,112,65,130,59,6],
 'Look at us, all the way from Pallet Town. One more match before we take on the League?',
 'I’ll go ahead and wait for you. I want to know what it feels like to defend the title, even if it’s only for a minute.',
 {rival:6,requires:['gate'],level:44,fixed:true,min:8,map:31})
// The journal can reopen a scene much later. Use the order in which
// these two jobs were settled, even if the second has since been won.
// Both jobs in each comparison belong to the same history.
function earlier(c,q,key){
 const history=q.side?c.side:c.done
 const previous=history.indexOf(catalogByKey[key].n),now=history.indexOf(q.n)
 return previous>=0&&(now<0||previous<now)
}
// Briefing and result can have different speakers. Keep the mission key,
 // speaker at deployment and number of saved dialogue steps unchanged.
const handoff={bridge:3,raid:3,ambush:3,executive:3,signal:3,takeover:12}
export const closingLine=q=>[handoff[q.key]??q.speaker,q.closing]
export function sceneFor(c,q){
 const scene={details:q.details,closing:q.closing,talk:q.talk}
 let opening
 const pikachu=firstId(c)===25
 switch(q.key){
  case 'duel':
   if(pikachu)opening='You picked Pikachu? Show me that Iron Tail! Eevee and I will try Tackle. First one down to half HP rests!'
   break
  case 'catch':
   if(pikachu)opening='Pidgey is busy eating my berries. I’ll lend Pikachu False Swipe for practice. It leaves at least 1 HP. Move close, try it, then throw a Poké Ball.'
   break
  case 'catch2':
   opening=(c.grassPick??c.meadowPick)===69?
    'You followed Bellsprout’s tracks! Watch for Vine Whip. If it pulls you closer, try False Swipe, then a Poké Ball.':
    'You followed Rattata’s tracks! It can dart in for a Tackle. Let it come close, then try False Swipe and a Poké Ball.'
   break
  case 'mentor1':
   if(pikachu){
    opening='Squirtle keeps swimming back to check on Goldeen. Help Goldeen finish a lap safely and Squirtle can join your team. Leave a square open at the bend.'
    scene.closing='Goldeen’s back in the swim of things. Look who’s paddling over to you! Take good care of Squirtle.'
   }
   break
  case 'scope':
   if(earlier(c,q,'fossils'))opening='Those fossils were the beginning. People will trade anything for a chance to see what’s hidden.'
   else if(earlier(c,q,'raid'))opening='A list from a bridge, a map from the docks. Two scraps of paper led you here. Imagine what you could see with the Silph Scope.'
   break
  case 'west':{
   // A reopened Journal entry remembers how many Badges the player
   // held then. The team preview for a new battle uses the live count.
   const badges=complete(c,q)?gyms.filter(g=>earlier(c,q,'gym'+g.id)).length:c.badges.length
   const ace=species[rivalTeam(firstId(c),1,badges).at(-1)].name
   opening=badges===0?'I just found out it takes eight Badges to challenge the Pokémon League! Bet I get my first one before you do.':
    badges===7?'Seven Badges already?! '+ace+' and I have been working on something special. Ready to see it?':
     'You’ve earned '+badges+(badges===1?' Badge':' Badges')+' since Pallet Town. Can you read '+ace+'’s next move?'
   scene.closing=badges>=4?'You spotted it! I’ll need a new trick for our match by the river in Cerulean City.':
    'You and your partners have a rhythm now. Let’s try that again by the river in Cerulean City!'
   break
  }
  case 'riverside':
   if(earlier(c,q,'bridge'))scene.closing='I heard you turned down a whole bag of gold on that bridge. Good. I’d hate to race you in a Rocket uniform.'
   break
  case 'harbor':
   if(earlier(c,q,'raid'))scene.closing='The labels match the deliveries to the Game Corner. Now we know who paid for those cages.'
   break
  case 'bridge':
   if(earlier(c,q,'raid'))scene.closing='I checked the recruiter’s list against the hideout records. That same account was paying the crew on this bridge.'
   break
  case 'gym7':
   if(!earlier(c,q,'boulder'))scene.closing+=' Learn Strength in Fuchsia City. You’ll need it in the pass.'
   break
  case 'starterA':
   if(pikachu){
    opening='Bulbasaur is ready to leave my lab. Show me how you’d make room for a Grass type on the team.'
    scene.closing='Bulbasaur is in good hands.'+(earlier(c,q,'starterB')?'':' Nurse Joy in Viridian has news about Charmander.')
   }else if(earlier(c,q,'starterB'))scene.closing='That’s all three of my first partners out in the world together. I couldn’t ask for a better field team.'
   break
  case 'starterB':
   if(pikachu){
    opening='Charmander’s been keeping the ward warm. Protect it while I move the patients inside.'
    scene.closing='Thank you! Charmander is ready for a journey.'+(earlier(c,q,'starterA')?'':' Oak has a Bulbasaur waiting for you in Pallet Town.')
   }else if(!earlier(c,q,'starterA')){
    opening='Protect the outdoor ward. One of Oak’s partners has been helping me here while the other stays at the lab.'
    scene.closing='Thank you for keeping the ward safe! Take my helper to Pallet Town. Oak still has a partner waiting for you.'
   }
   break
  case 'eevee0':scene.closing='See how Eevee keeps looking back at you? I think you’ve found a new traveling companion.';break
  case 'eevee1':scene.closing='There goes my receiver again. This time Eevee is calling for you!';break
  case 'eevee2':scene.closing='Eevee walked right out from under the awning. I knew it would feel safe with you.';break
  case 'eevee3':scene.closing='Eevee has found a home with you. An evolution stone can change its path, or you can raise it just as it is.';break
  case 'research':
   if(c.ending)scene.closing='Whatever left these prints copied your partners perfectly. Stay close, Champion. Look for movement in the leaves.'
   break
  case 'farewell':{
   const missing=['fossils','bridge','harbor'].find(k=>!earlier(c,q,k))
   if(missing)scene.closing='I found a key card for the service lift at Silph Co. Jenny still needs the report from '+
    ({fossils:'Mt. Moon',bridge:'Nugget Bridge',harbor:'the harbor in Vermilion City'})[missing]+'. I’ll hold on to the key while you check it out.'
   break
  }
  case 'intercept':
   if(earlier(c,q,'legend145b')){
    opening=wireBriefing(true)
    scene.closing='The beacon held! The trap is disconnected. You and Zapdos can return here safely.'
   }
   break
 }
 if(pikachu&&(q.key==='starterA'||q.key==='starterB')&&!earlier(c,q,'mentor1'))
  scene.closing+=' Ask Misty in Cerulean City about Squirtle.'
 if(opening){
  scene.details=opening
  scene.talk=[[q.speaker,opening]]
 }
 return scene
}
// These opening lines come from the person actually present. They cannot
// assume the order in which the three local operations were discovered.
export const reactions={
 fossils:['They’ve posted your picture by the lift. They still haven’t spotted me.','The lookout just called for Rook. I’ll keep the radio busy while you open the crate.'],
 bridge:['I recognize you from the bulletin. Glad you came to hear my offer.','Rook promised me a promotion if I brought you in. He never said I had to fight you.'],
 harbor:['The smugglers recognized you. They’re loading the last truck early.','The ship is leaving without its crew. Now’s our chance to stop the truck.'],
 raid:['A few missing shipments and you think you can walk into my office?','I sent my best crew after you. It seems I’ll have to finish the job myself.'],
 scope:['So this is the trainer who keeps losing me money.','Rook gave me quite a list of your accomplishments. Allow me to add one defeat.'],
 fuji:['Every time they hear footsteps, they ask if it’s you. That gave me time to hide Cubone.','When the guards heard you were coming, they abandoned their posts. One frightened Pokémon stayed behind.'],
 employees:['The guards left the stairwell to look for you. We have a little time.','I heard your name over the intercom. Every Rocket in the building is heading this way.'],
 signal:['They told me to disconnect the transmitter if you got upstairs. I’m too close to stop now.','Your name keeps coming up on my screen. Shall we see what the network knows about your team?'],
 takeover:['I see the guards have been no more help than Rook.','My executives put you at the top of their list. I wanted to meet you again before I made my decision.'],
 ambush:['There’s the trainer from the bulletin!','Two trucks for one trainer. Rook really is worried.'],
 executive:['Every report I sign has your name in it.','Giovanni took my keys. I can still stop you.'],
 escapees:['We found their transport. It’s empty.','They left a stack of wanted posters behind. You’re still at the top of the list.'],
 intercept:['We intercepted a warning from a lookout. They know you’re here.','They’ve been watching the road for you. I crossed the river behind them and found their trap.']
}
export const choices={
 [catalogByKey.fossils.n]:[3,'The last lift is leaving. Where do you go?',[
  ['Research','Secure the fossils','Oak found an old passage beneath the Game Corner. Take it to flank the generator.'],
  ['Rescue','Help the injured Clefairy','The rescued Clefairy will join the fight at the Game Corner.'],
  ['League','Follow Executive Rook','Jenny intercepted the shift schedule. There will be one fewer guard in the Hideout.']]],
 [catalogByKey.takeover.n]:[12,'Who will you permanently represent? Only this group can reach rank five. This decision changes your final chapter.',[
  ['Research','Give Oak the archive','You and Oak will use the network to protect habitats. A research partner will help in Viridian.'],
  ['Rescue','Give Joy the rescue line','You and Joy will turn every receiver into a distress beacon. A rescue partner will help in Viridian.'],
  ['League','Give the League the keys','You will train Leaders to keep the network secure. A League partner will help in Viridian.']]]
}
export const endings={
 Research:['The living atlas','Oak opens a field notebook. A child has marked the exact place a wild partner returned to its family. The Silph network now maps safe habitats, and the new Champion is its first field researcher.'],
 Rescue:['No call goes unanswered','A bell rings at the Pokémon Center. Joy hands you the receiver. It’s the first call from a trainer stranded on the coast. The rescue line you chose at Silph Co. is open across Kanto.'],
 League:['The next challenger','A young trainer asks which Gym to challenge first. You turn the map around and let them choose. Days later, back in Pallet Town, you help them plan their first match on the League’s new training network.']
}
export const ending=c=>c.commitment||'Research'
