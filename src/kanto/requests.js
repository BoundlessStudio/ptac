import {stronghold} from '../barriers.js'
import {request,requests,wireBriefing} from './plot.js'
import {gyms} from './leaders.js'
import {towns,gymPlaces} from './atlas.js'

request('forestClinic','forest','A pair in the grass',0,'duel',[13,10,11],
 'Watch the turn order. A move like Tail Whip can help the next attacker. Get two partners in reach of the same target.',
 'That is how a team changes the field together. You can replay our lessons whenever you like.',
 {tutorial:'forest',org:'Research',weather:'Clear'})
// Each town has three independent jobs. A trainer can complete all of them
// before or after the League. The local honor depends only on these jobs.
export const honors={
 pallet:'Oak opens his field station and a new research assignment.',
 viridian:'Poké Balls cost 20% less at every Mart.',
 pewter:'The museum supplies a second fossil for restoration.',
 cerulean:'Fish at the Cerulean pier for rare water Pokémon.',
 vermilion:'Take the mail ferry to the harbor islet.',
 lavender:'Visit Mr. Fuji for a party friendship session.',
 celadon:'Save an extra 10% of the original price at every Mart, on top of other discounts.',
 fuchsia:'Enter the warden’s private Safari reserve.',
 saffron:'Collect Silph’s Expert Belt and Wise Glasses.',
 cinnabar:'Use the lab’s advanced training service.'
}
const localJobs={
 pallet:[
 ['Seeds by the fence','control',[10,16],'I can hear chirping by the fence! Keep the flag clear of rivals while I count the nests.'],
 ['Home before dark','escort',[19,21],'This little Nidoran took a wrong turn. Can you walk it home to the blue flag?',29],
 ['Neighborly practice','duel',[16,56],'Show the new trainers how your opening pair covers both sides of the path.']],
 viridian:[
 ['A patrol at dusk','duel',[41,19,43],'Zubat loves to swoop past the canal! Beat the patrol team so our researchers can get through.'],
 ['A parcel for Joy','guard',[21,52],'The blue beacon marks my medicine locker. Can you protect it while I treat a patient?'],
 ['Two lanes','control',[29,32],'Hold the middle ground against a pair that always travels together.']],
 pewter:[
 ['Amber in the shale','duel',[74,50,41],'There’s an ancient wing inside this Old Amber! Beat the other team so the museum crew can dig it out safely.'],
 ['Under the rubble','rescue',[66,27,74],'I’ve marked the gap in the rubble with a Poké Ball. Can you help Sandshrew squeeze through?',27],
 ['Rock steady','duel',[74,95,50],'Try the lower path this time. Can you sneak around my team and hit from the side?']],
 cerulean:[
 ['Ripple count','control',[54,60,118],'I need a little water from the falls. Hold the area around the flag for three rounds while I fill my bottle!'],
 ['On the wrong bank','escort',[16,21,19],'Psyduck needs to get across. Leave it a safe place to land.',54],
 ['Current affairs','duel',[120,60,98],'Both teams can use the water. Leave yourself a dry path back!']],
 vermilion:[
 ['Under the pier','duel',[98,72,90],'The researchers need a safe path under the pier. Beat the other team and watch out for narrow paths!'],
 ['Stranded deckhand','rescue',[100,81,52],'Look for the Poké Ball marker on the docks. A little Krabby has a claw caught in a net. Free it and walk it home.',98],
 ['Harbor watch','block',[19,52,21],'Cover the gate until the last boat has left the harbor.']],
 lavender:[
 ['A fading sound','control',[92,41,96],'Hear that ringing under the stairs? Keep the area around the flag clear of opponents while I listen.'],
 ['A quiet walk','escort',[92,96,19],'Walk beside Cubone. A friend on the next square makes the whole trip safer.',104],
 ['Lantern round','survive',[92,93,42],'Stay standing until the lamps are lit. Switching can matter more than damage.']],
 celadon:[
 ['Glasshouse inventory','duel',[43,69,102],'The gardeners need plant samples. Beat the other team to clear the path. See those gaps in the vines?'],
 ['A missing courier','rescue',[52,20,44],'Our courier is missing! Free Meowth at the Poké Ball marker and help it get back to the store.',52],
 ['The blossom bridge','control',[37,44,70],'End three rounds on or beside the flag on the bridge. Keep opponents out of that zone. Watch both banks!']],
 fuchsia:[
 ['Hoofprints','duel',[84,111,102],'See those tracks in the mud? My team can close the gap in a hurry!'],
 ['The small one','escort',[48,23,84],'A Nidoran lost sight of its herd. Stay next to it on the way back.',32],
 ['Marsh crossing','duel',[48,24,109],'Let’s battle in the mud! Where could your next Pokémon land safely?']],
 saffron:[
 ['Prototype test','siege',[81,100,96],'Bill built a safety switch. Help us test it by disabling the machine marked with a red beacon.'],
 ['Emergency power','guard',[100,82,64],'The lights went out at the Pokémon Center! Protect the generator at the blue beacon for five rounds.'],
 ['Rooftop practice','duel',[56,63,66],'A short field favors quick steps. Protect the square behind you.']],
 cinnabar:[
 ['Heat readings','control',[37,77,109],'My sensor picked up heat under our feet! Hold the area by the flag for three rounds so I can get a reading.'],
 ['Out of the vents','rescue',[58,88,77],'Poor Vulpix is stuck on the other side of that hot vent. Free it at the Poké Ball marker and help it get home.',37],
 ['Under the sun','duel',[38,78,126],'Win a weather match against the harbor patrol. Plan for a Fire attack.']]
}
// Research, Rescue and League share a desk, but each request leaves
// someone in town with a different story to tell.
const localNews={
 pallet:[
  'Two nests! The taller grass hid the smaller one. I’ll have the gardeners leave this strip uncut.',
  'Nidoran heard its family before we did. Did you see those ears go up?',
  'The new trainers have drawn your opening positions in the dirt. I think you’ve started a tradition.'],
 viridian:[
  'We can mark a safe crossing here. Zubat use the channel at dusk, so we’ll put the footbridge a little higher.',
  'The medicine arrived just in time. My patient is back on its feet and looking for dinner.',
  'The Nidoran pair won’t even eat apart. Tomorrow I’ll teach the others how you held the middle.'],
 pewter:[
  'Look at the veins in that wing! Take the Old Amber to Cinnabar Lab. They have equipment I can only dream of.',
  'Sandshrew is already digging again. This time we’ve put up supports under the wall.',
  'I’ve been so busy looking up at those cliffs that I forgot to guard the path below.'],
 cerulean:[
  'See the tiny eggs in the sample? We’ll give the pool a few quiet days before anyone fishes here.',
  'Psyduck has made it across and still looks puzzled. That’s how I know it’s feeling better.',
  'I’m putting a flag on that dry patch. Next time I’ll remember to leave a way out.'],
 vermilion:[
  'The tide chart was fine. A whole colony of Shellder had moved from one piling to the next!',
  'Krabby has its claw free. The deckhands are gathering the loose nets before we leave.',
  'There goes the last boat. The captain saved a spot on the rail so you could wave them off.'],
 lavender:[
  'A little Cubone was tapping the banister in time with the bells. We’ll let it finish its song.',
  'Look back. Cubone is walking on its own now. Let’s give it a minute.',
  'Every lantern is lit. The trainers on the late shift can find their way home.'],
 celadon:[
  'A Bellsprout has been copying the vines around it. That explains why I counted a different number every day.',
  'Meowth won’t give up the parcel until the clerk signs for it. I think it deserves a tip.',
  'What a view from the bank! I’ll bring my next class here to see how you held that bridge.'],
 fuchsia:[
  'Those prints change direction just before the marsh. The herd knows where the ground gets soft.',
  'There’s the herd! Nidoran took one look over its shoulder to see if you were coming too.',
  'All that mud and you still found a safe place to land. I’m borrowing that route for our next drill.'],
 saffron:[
  'The safety switch cut power to the relay and left the rest of the lab running. Bill will be pleased.',
  'The lights stayed on in every room. Listen to that hum. The main generator is back.',
  'A few steps change everything up here. I’m going to practice that opening on a smaller court.'],
 cinnabar:[
  'Our sensor caught a sharp rise just before the vents opened. That gives the island an early warning.',
  'Six tails and barely a speck of ash. Vulpix found a cool spot behind the rocks.',
  'The patrol is passing out cold water. Come sit in the shade and tell us how you planned that match.']
}
// The survey, rescue and training visits use different approaches. They
// share one hometown and recognition ledger even on a nearby route.
const fields={
 pallet:[1,0,2],viridian:[0,2,4],pewter:[14,12,11],cerulean:[5,8,9],
 vermilion:[6,9,7],lavender:[18,17,16],celadon:[4,2,0],fuchsia:[15,19,16],
 saffron:[37,36,35],cinnabar:[24,23,20]
}
for(const town of towns)for(const [i,[title,objective,enemy,line,traveler]] of localJobs[town].entries()){
 const org=['Research','Rescue','League'][i]
 request(town+i,town,title,[0,2,14][i],objective,enemy,line,localNews[town][i],{org,local:town,points:4,map:fields[town][i],traveler,...(town==='pewter'&&i===0?{keyItem:'Old Amber'}:{}),...(town==='cinnabar'&&i===2?{weather:'Sun'}:{})})
}
export const localFor=town=>requests.filter(q=>q.local===town)
// Each mentor can send one independent partner on a job in their own
// town. The request can always be played first without that assistance.
const mentors=[
 ['Stone by stone','control','pewter0',95,
  'When I was little, I always raced for the highest rock. Today I want you to hold the middle while my team has the height.',
  'Good footing beats a steep hill. Now you know where to stand when the ground starts moving.',
  'Remember that lesson about looking up? This time I’m bringing Aerodactyl.',
  'You looked past the wings and found a way through the rocks. You’ve earned a seat at our table.'],
 ['A lesson in ripples','escort','cerulean1',120,
  'Goldeen missed the last practice lap. Leave a square open for it, then cover the next bend in the pool.',
  'See those ripples? Goldeen went straight back to the starting line. I’d call that a good lesson.',
  'One more lap, Champion. Lapras knows this pool better than I do.',
  'I’ll need a bigger pool if I want to keep up with you.'],
 ['Before the bell','guard','vermilion2',26,
  'Hold the beacon. Watch the turn order after a Speed change. You might get another chance to move before the next attack.',
  'That’s the rhythm. A good watch can tell when the next hit is coming.',
  'Jolteon sets the pace today. Try keeping up on the first lap.',
  'Even Jolteon stopped to catch its breath. I’ll put your time on the board.'],
 ['Seeds of change','rescue','celadon2',45,
  'Oddish is stuck behind a planter. I’ve marked the latch with a Poké Ball. Once it’s open, keep a path clear through the garden.',
  'Look at that little trail of leaves. Oddish knew the way home as soon as it saw the flowers.',
  'I left some shade for Exeggutor. I wonder who will make better use of it.',
  'You found a way to grow in a very crowded garden. Come back when the flowers open.'],
 ['A patient hand','survive','fuchsia2',110,
  'Your task is to outlast my students. Check how long the poison will last before you switch.',
  'A clever trainer knows when to leave the field. The marsh is a fine place to practice patience.',
  'My students think they know my team. I have kept Gengar a secret.',
  'Now you know the secret too. Let us see how long it takes the students to find it.'],
 ['The unseen square','duel','saffron1',64,
  'Before you move, look for an opening behind your partners. Can you cover it before my students get there?',
  'I saw several ways that battle might end. You found one I hadn’t considered.',
  'The future is cloudy today. Starmie sees a path through it. Do you?',
  'For once, I’m glad I couldn’t see the ending.'],
 ['A change of weather','siege','cinnabar0',59,
  'My students froze the vents! Break the Ice barrier to let the sun in, then destroy the heat sensor.',
  'Look at the dial. Back in the green! I’ll write this one up as a practical exam.',
  'Here’s your last question. How do you put out a fire that can fly?',
  'Full marks. Even Charizard wants to see your answer again.'],
 ['After the dust','duel','viridian2',51,
  'I used to order my partners into place. Today I want to see what they choose when I stand back.',
  'They stayed. I should have trusted them to do that a long time ago.',
  'You have the title. I have a new formation. Let us see how Kangaskhan handles a Champion.',
  'No orders left to give. Take care of the League, Champion.']
]
for(const g of gyms){
 const place=gymPlaces[g.id]
 const [title,task,assist,partner,lesson,thanks,rematch,closing]=mentors[g.id]
 const job=requests.find(q=>q.key===assist)
 job.support={mentor:g.id,partner}
 request('mentor'+g.id,place,title,g.npc,task,g.teams[0].slice(),lesson,thanks,
  {requires:['gym'+g.id],mentor:g.id,assist,org:'League',map:g.map,weather:g.weather,...(task==='siege'?stronghold('Ice'):{}),traveler:g.id===1?118:g.id===3?43:undefined})
 request('rematch'+g.id,place,g.name+' rematch',g.npc,'duel',g.teams.at(-1),rematch,closing,
  {requires:['mentor'+g.id],post:true,rematch:g.id,level:54,fixed:true,org:'League',map:g.map,weather:g.weather})
}

request('starterA','pallet','The partner who stayed',0,'duel',[21,19,43],
 'One of my research partners is ready to leave my lab. Show me what a new partner can learn from you.',
 'Take good care of this little one. Nurse Joy has news about the other research team.',
 {min:2,org:'Research',partner:'starterA'})
request('starterB','viridian','The last field team',2,'guard',[42,20,49],
 'Protect the Center’s outdoor ward. One of Oak’s partners has been helping me here.',
 'You can now raise all three partners from Oak’s original research team.',
 {min:4,org:'Rescue',partner:'starterB'})
request('fossilLab','lab','A life in stone',0,'duel',[74,95,75],
 'The fossil machine needs one last test. Win a battle in the lab, then choose the Helix or Dome Fossil!',
 'The machine is ready! Which fossil should we bring back first?',
 {requires:['fossils'],org:'Research',pick:[138,140]})
request('fossilB','lab','The museum exchange',0,'control',[141,139,76],
 'Pewter sent the other fossil! Hold the area around the flag for three rounds while the machine warms up.',
 'Listen. Another tiny heartbeat, after all these years.',
 {requires:['fossilLab'],honor:'pewter',org:'Research',partner:'otherFossil'})
request('amber','lab','Wings in amber',0,'duel',[42,22,142],
 'That wing from Pewter belonged to Aerodactyl! Win a battle to test its strength.',
 'We have an Aerodactyl ready to go home with you.',
 {requires:['pewter0'],org:'Research',partner:142})
request('spar','dojo','Kick or punch?',15,'duel',[56,66,106,107],
 'My two students train side by side. Win their respect and choose who joins you first.',
 'Hitmonlee’s ready to kick, and Hitmonchan’s got both gloves up! Who goes with you first?',
 {org:'League',pick:[106,107]})
request('spar2','dojo','The other discipline',15,'duel',[57,67,107,106],
 'Watch how a kick opens space for a punch. Can your team do the same?',
 'Both styles are yours to practice.',
 {requires:['spar'],min:3,org:'League',partner:'otherFighter'})
for(const [i,title] of ['A rooftop visitor','Second chances','Under the awning','The whole family'].entries()){
 request('eevee'+i,['celadon','bill','lavender','pallet'][i],title,[14,12,13,0][i],i%2?'rescue':'duel',
  [[52,37,133],[16,20,100],[93,97,133],[22,49,53]][i],
  ['An Eevee keeps watching our rooftop matches. Show it what a partner can do.',
   'Eevee’s trapped beside my radio! Open the latch at the Poké Ball marker and bring Eevee back safely.',
   'Eevee used to hide when it heard footsteps. A quiet battle might help it trust you.',
   'There’s an Eevee lost in the tall grass near my lab. Look for the Poké Ball marker and help it get home.'][i],
  'Eevee chose to come along. You can keep it as it is or try an evolution stone.',
  {min:i,requires:i?['eevee'+(i-1)]:[],org:i%2?'Rescue':'Research',partner:133,traveler:i%2?133:undefined})
}
request('poly','silph','The missing pixel',12,'control',[100,82,137],
 'My new program just vanished into that broken computer! Hold the flag for three rounds while I get it back.',
 'The restored program stepped right out of the screen. Meet Porygon!',
 {requires:['takeover'],org:'Research',partner:137})
request('research','garden','A print with no trail',0,'control',[25,132,122],
 'Every footprint ends beside this little patch of grass. Let’s wait here instead of following it.',
 'Whatever made those prints copied your partners perfectly. Meet me at Oak’s field station after the League.',
 {honor:'pallet',org:'Research'})
request('ambush','r11','Between two trucks',16,'survive',[20,24,109],
 'Rook said you’d be along this road. Cover the exits!',
 'The Pokémon are safe. I caught the registration on that last truck, too. Leave the paperwork to me.',
 {notoriety:2,rocket:1,org:'Rescue'})
request('executive','hideout','The last shift',19,'duel',[110,89,94,115,97],
 'You’ve become a major problem. I’ll take this assignment myself.',
 'You stopped the crew. I’ll take those access cards back to the station.',
 {notoriety:3,rocket:1,requires:['raid'],org:'League'})
request('escapees','mansion','The empty cages',3,'rescue',[89,126,53,112],
 'A Team Rocket member is still working in the mansion. Free Ditto from the lab and guide it to safety.',
 'A safe trip home. This time the cages stay empty.',
 {post:true,rocket:1,org:'Rescue',traveler:132})
request('intercept','plant','A wire to the sky',3,'guard',[82,101,125,110],
 wireBriefing(false),
 'The beacon held! I’ve disconnected the trap. Zapdos can choose its own path.',
 {post:true,rocket:1,org:'Rescue'})
request('advanced','indigo','One opening',23,'sneak',[149,142,130,148],
 'Can your team cross the arena before we raise three alarms? Look for a path instead of a knockout.',
 'I saw the opening a moment after you did. Well read, Champion.',
 {post:true,org:'League',level:55,fixed:true})
request('casefile','cave','A lab without a door',0,'siege',[97,65,82,137],
 'The mansion files mention a machine in this cave. Break the Rock barrier to clear the dust, then shut the machine down.',
 'There’s a stronger mind beyond this wall. Give it room to decide whether to approach.',
 {post:true,requires:['notebook'],org:'Research',...stronghold('Rock')})
request('trace','garden','A mirror in the leaves',0,'duel',[132,35,122,132],
 'Two Ditto are playing with Clefairy and Mr. Mime. A third shadow keeps copying the Ditto from the trees beyond the field. Keep the four busy while I take a look.',
 'Stay still. There, beyond the field! The shadow that followed the two Ditto was Mew.',
 {post:true,requires:['research'],org:'Research'})
// Oak points out something the player can verify on the field. Joining
// happens only after the second battle, when the actual color is rolled.
const observations={
 144:[
  'Those marks on the ice are wing tips. Articuno flew low to freeze a ring around its nest. Keep a path to the bank.',
  'It left one feather on the bank, exactly where you were standing. I think we’ve been invited back.',
  'Watch for ice spreading beyond the nest. At a third of its HP, Articuno can freeze ground two to three tiles away even if the water is already ice.',
  'Quick, look at that reflection. Articuno is matching your pace all the way to the shore.'],
 145:[
  'The turbines stopped hours ago, but every puddle is still sparking. Take the high ground when Zapdos floods the floor.',
  'When you stepped back, the lights came on in every window. Zapdos let the current go.',
  'Watch for flooding on the lowest dry floor. See that band one tile in from the edge? Get your partners clear before Zapdos reaches a third of its HP.',
  'I’ve never heard this place so quiet. Zapdos has folded its wings and is waiting at your side.'],
 146:[
  'A clear path through the rock, scorched on both sides. Moltres is close. Dry tiles near Moltres can catch fire.',
  'There’s a feather in the ash. It’s still warm. Follow that light when you come back.',
  'Moltres has led us past the old burn marks. Watch the ground two to three tiles away. It can sink and open into lava.',
  'It waited for the last ember to go out before it came down to meet you.'],
 150:[
  'I recognize the readings from the Mansion notebook. Mewtwo can pull the ground out from under you. Keep a second route open.',
  'The pressure lifted as soon as you stepped away. Give Mewtwo time to decide if it wants to see us again.',
  'Watch your footing when the ground shakes. Even stone can burn two to three tiles from Mewtwo when the light changes.',
  'Did you hear that too? For a moment I could see the cave through Mewtwo’s eyes. It was looking for you.'],
 151:[
  'The prints change shape with every step. There’s our little mimic! Leave a way out when vines grow near Mew.',
  'It copied the way you waved goodbye. That’s the first note I’ve made today that I’m quite sure of.',
  'Remember Mew waving goodbye? Now even the shadows are copying it. Watch Mew’s energy when the light changes.',
  'I left a blank page at the back of my notebook for this day. Will you help me fill it in?']
}
const legends=[
 [144,'seafoam','frost','tide','The still cascade','An icebound promise',28,29,87,91,[]],
 [145,'plant','current','storm','Static on the line','A storm with a name',36,37,82,125,[]],
 [146,'victory','flare','ash','A feather in the pass','Return to the ash',32,23,78,126,[]],
 [150,'cave','quake','mirror','A thought in the stone','A mind of its own',38,39,97,65,['casefile']],
 [151,'garden','seed','echo','The missing shadow','An echo of trust',3,1,132,122,['trace']]
]
for(const [id,place,first,second,name,again,map,other,a,b,requires] of legends)for(const back of [false,true]){
 const key='legend'+id
 request(key+(back?'b':'a'),place,back?again:name,0,'boss',back?[id,b,a]:[id,a],
  observations[id][back?2:0],observations[id][back?3:1],
  {level:back?54:id>=150?48:id===146?43:30,fixed:true,post:back||id>=150,org:'Research',
   map:back?other:map,edict:back?second:first,requires:back?[key+'a']:requires})
}

// Appending preserves every earlier request number in a suspended 2.0 save.
request('silphTest','silph','The Silph field test',12,'duel',[81,100,132],
 'One floor is ready for the organization you choose to represent. Test the network with your new colleagues.',
 'Your partners have a working field network.',
 {requires:['takeover'],min:4,map:37})
