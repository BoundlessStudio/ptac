import {species} from '../roster.js'
import {complete,catalogByKey,labAdvice,battledInPallet} from './plot.js'
import {gyms} from './leaders.js'
import {signals} from './silph.js'
// The Journal and deployment screen explain the objective. On the field,
// give the speaker a fresh line about the moment the player can now see.
// Keep the same number of lines so resuming mid-conversation is stable.
const field={
 silphTest:'The lights on this floor are linked to every corner of Kanto. It’s time to switch them on.',
 coach0:'My boots have worn a groove in that ridge. Let’s see how you do on your first climb.',
 gym0:'Hear that rumble? Onix knows every footstep in this quarry. The next move is yours.',
 coach1:'I promised Misty I’d get you to the far bank. I didn’t say you’d stay dry!',
 gym1:'One whistle means dive. Two means race. Ready? I’m going to make a real splash with this one!',
 coach2:'The lights just blinked. That’s how I know my Magnemite is ready.',
 gym2:'I can hear the clicks in your head, counting turns. Good. Let’s pick up the pace!',
 coach3:'I spent all morning untangling these paths. My partners spent all afternoon tying them up again.',
 gym3:'See how the flowers are turning toward you? My little gardeners are deciding where to start.',
 coach4:'A little advice from someone who learned the hard way. Never lose sight of a Zubat.',
 gym4:'Count your breaths. Between one and the next, a little poison does its work.',
 coach5:'Sabrina knew where I’d stand before I did. Let’s see if I can do that too.',
 gym5:'You’ve already picked a path across this room. What happens if I take just one square away?',
 coach6:'I tried to count how many steps it takes to cross this court. My boots gave out at six.',
 gym6:'Time’s up! Show me your answer. And mind your eyebrows when the wind turns.',
 coach7:'My job used to be turning challengers away. Today I get to find out why you came back.',
 gym7:'A little town, an empty Gym and a locked door. Who would have guessed your last Badge was so close to home?',

 west:'I used to run to the end of our street and wait for you to catch up. Let’s see who’s faster now.',
 riverside:'I lost my first Gym match. I was so busy watching their strongest Pokémon, I missed what its partner was doing.',
 ship:'I finally beat that Gym Leader! I put my fastest partner on the flank and let the other take the high ground. Now try that trick on me.',
 farewell:'You know, we’ve raced through half of Kanto. It’s nice to stop here with you for a while.',
 lift:'I lost to Rook on the stairs. I kept the key, but I can’t leave the staff alone. Show me I can trust you upstairs.',
 fossils:'Three little taps. There, again! I’ll tap back so Clefairy knows we’re coming.',
 bridge:'Go on. Feel the weight of that nugget. You’d be surprised how many people stop asking questions.',
 harbor:'I’ve cut the first lock. Keep that gate clear of smugglers until I get the last one open.',
 raid:'You hear that hum? That’s the sound of a very expensive shipment leaving on time.',
 scope:'Look around. No windows, no clocks. In my line of work it pays to be the only one who can see out.',
 fuji:'See how Cubone keeps looking back? Go slowly. I want it to see a friend every time it turns around.',
 employees:'That’s my Chansey by the stairs. I’ll count the staff as they pass. Look after each other up there.',
 signal:'That little spike there was your first Poké Ball opening. What a beautiful signal.',
 takeover:'One key, one pair of hands. Even if you win, you’ll have to decide who deserves it.',
 warden:'Easy there, Dratini. Those ropes are holding for now. Help’s on the way.',
 boulder:'When the ropes go tight, we’ll need both hands. I’m leaving that clearing to you.',
 beacon:'I called down to the crew and three Professor Oaks answered! Quite an echo up here!',
 post:'My birds can find home in a fog. Getting them to put the letters down is the hard part.',
 tunnel:'Dust from the ceiling! Forget about beating the whole pack. Find a gap and take it.',
 network:'Good news! My receiver works. Bad news! Voltorb thinks it’s a toy.',
 flute:'What a great big stretch! Give Snorlax a little room. That first step could shake the whole pier.',
 notebook:'There’s handwriting under all that soot. I’ve seen those initials before. We have to save that page!',
 gate:'Hear those pebbles rolling? Up here, even a small step can start a rockslide.',
 summit:'I can see the Plateau from here. First one there waits for the other. Race you?',
 forestClinic:'Look at that Weedle. One partner can soften it up, and the next can land a much stronger hit.',

 pallet0:'The gardeners are waiting for my count. I’d hate to see a nest disappear under the mower.',
 pallet1:'Those big ears are turned right toward us. Say hello to Nidoran before you start walking.',
 pallet2:'That row of little faces behind me? My first class. Give them an opening they can try at home.',
 viridian0:'Watch Zubat. A whole colony might be using this channel to find its way after dark.',
 viridian1:'There’s a little bell in that parcel. If you hear it ring, someone’s getting too close to the medicine.',
 viridian2:'My two Nidoran grew up chasing the same ball. They’ll do just about anything to get that spot.',
 pewter0:'A digger spotted a glint of honey in the rock. Hold them off while I get my brush.',
 pewter1:'See those little scratches? Sandshrew’s been digging at the bars. Let’s get it some open ground.',
 pewter2:'I could reach out and touch a cloud from up here. Go on, try to get around my guard.',
 cerulean0:'The last sample wriggled right out of the bottle! Let’s give this one a closer look.',
 cerulean1:'Psyduck swims beautifully. It’s choosing where to get out that takes a little help.',
 cerulean2:'My socks are still drying from yesterday. I’m going to try to keep my feet on the bank this time.',
 vermilion0:'I marked one post on my chart and found a completely different pool at high tide. How odd.',
 vermilion1:'Easy with that claw, Krabby. Help is here. We’ll cut you loose in a moment.',
 vermilion2:'When that last boat clears the pier, we can wave all we like. Eyes on the gate until then!',
 lavender0:'There it is again. Two taps, a pause, then a third. Stay still and listen with me.',
 lavender1:'Cubone is trying to step in your footprints. Make sure there’s a safe place for each little foot.',
 lavender2:'The last lamp takes a while to catch. Save someone fresh to see it through.',
 celadon0:'Yesterday I counted nine vines. Today there are ten. And I’m fairly sure one just blinked.',
 celadon1:'The missing courier has whiskers and a very important parcel. I promised to get both home.',
 celadon2:'I’ll race you to the flag! Mind the current if you try to go around the bridge.',
 fuchsia0:'Those great deep prints belong to Rhyhorn. I’m more interested in where they suddenly stop.',
 fuchsia1:'A little purple ear! There you are. Let’s help Nidoran catch up with the herd.',
 fuchsia2:'If you find a dry spot, remember where it is. My last pair of boots is still out there somewhere.',
 saffron0:'Bill says his new switch can save a whole lab. I’ve unplugged my kettle just in case.',
 saffron1:'Everyone upstairs is counting on that little hum. Keep a partner at the generator until the power returns.',
 saffron2:'A gust nearly took my hat. If you step any closer, I might have to give up my spot.',
 cinnabar0:'The ground feels cool here. The needle on my meter disagrees. Let’s find out which one to trust.',
 cinnabar1:'I counted six little tails in that cloud of ash. Get the latch open and we’ll bring Vulpix in.',
 cinnabar2:'The harbor patrol insists this is perfect weather. Of course, their partners breathe fire.',

 mentor0:'It took me years to learn that a friend on the next square can do more for you than a cliff.',
 rematch0:'See that shadow crossing the quarry? Even Onix looks up when we train together now.',
 mentor1:'Give Goldeen a clear stretch and watch what happens. I can barely keep up in my best fins.',
 rematch1:'Lapras and I used to ferry kids around this pool. Today you’re getting the fast tour.',
 mentor2:'Think you’ve got time to step away? Check that order again, soldier!',
 rematch2:'I had to buy a faster stopwatch. Now let’s see if I can use it.',
 mentor3:'That rustling is Oddish trying to be brave. Let’s leave it a little room to find its feet.',
 rematch3:'I let the garden grow a little wild while you were away. There’s a surprise under every leaf.',
 mentor4:'A trainer in a hurry is easy to read. Let my students wonder which partner you’ll send next.',
 rematch4:'Your shadow has company, Champion. I trust you can keep a secret.',
 mentor5:'An empty square behind you feels like freedom. My students call it an invitation.',
 rematch5:'I see your hand reaching for a Poké Ball. For once I have no idea which one.',
 mentor6:'One frozen furnace, one faulty sensor and a room full of Fire types. Quite the practical exam!',
 rematch6:'I thought about giving you a written test. Charizard ate the paper.',
 mentor7:'Persian used to wait for a word from me. Look at those ears. I’m the one listening now.',
 rematch7:'Kangaskhan can guard two lives with a single step. That’s the lesson I came back to learn.',

 starterA:'That empty spot on my bench still reminds me of the day you chose your first Pokémon. Look how far you’ve come!',
 starterB:'My helper keeps bringing me bandages, one at a time. I think it’s ready for a much bigger job.',
 fossilLab:'Would you believe the two fossils came from the same ancient sea? Let’s make sure the tank is ready.',
 fossilB:'The little bubbles are a good sign. Hold steady. We’re about to meet someone very old and very young.',
 amber:'Listen to those wingbeats! Nobody has heard that sound in millions of years.',
 spar:'You’ll hear a crack like thunder when those two get going. Watch their feet. Both sets.',
 spar2:'They’ve been taking turns playing your part in practice. Time to see how close they came.',
 eevee0:'I put a cushion out for our spectator. Eevee took one look at it and jumped onto the court.',
 eevee1:'That latch has a big red button. Why did I put it on the other side of the fence?',
 eevee2:'There’s a little nose poking out from under the awning. Let Eevee set the pace.',
 eevee3:'My lab coat is missing a button. I have a feeling a certain little friend would like to walk home with us.',
 poly:'One pixel just winked at me. Stay close to the terminal. I think it’s trying to say hello.',
 research:'Keep your eyes on that patch, even if you hear me drop my notebook. Especially if you hear it twice.',
 ambush:'Park them nose to nose! We only have to keep this road closed until Rook gets here.',
 executive:'The desks are empty. The lift is quiet. I’m still on duty, and you’re still in my way.',
 escapees:'Check that latch before you move on. One of the bars turned pink when I touched it.',
 intercept:'Look for the beacon with a shield over it! Guard it while I disconnect the trap.',
 advanced:'Count the eyes on you as you move. A clever trainer can cross a whole field without throwing a punch.',
 casefile:'These are the same initials I found under the soot. I was hoping the trail would end somewhere brighter.',
 trace:'I marked a leaf to keep track of that Ditto. Now there are three leaves with my handwriting.',

 legend144a:'Those white feathers melt the moment they touch my hand. There! Articuno is circling back.',
 legend144b:'Articuno left an opening in the ice for you this time. I think it remembers your footsteps.',
 legend145a:'There’s a pulse running through the whole plant. Can you feel it? It matches the beat of those wings.',
 legend145b:'That bolt just missed us. Zapdos could have hit the mark. I think it’s calling you closer.',
 legend146a:'I thought I saw the sun rising twice. Then the second light folded its wings.',
 legend146b:'Every feather along this path is still warm. Moltres has been waiting just around the bend.',
 legend150a:'My instruments are silent. And yet I can hear a voice asking why we came.',
 legend150b:'I’ve put the notebook away. Whatever comes next is for Mewtwo to decide.',
 legend151a:'I’ve spent years looking for one clear print. Now there’s a tiny pink paw on my glasses!',
 legend151b:'That’s my laugh coming from the leaves. Go on, call out to Mew. Let’s see whose voice answers.',

 league0:'Fresh tracks in the snow. I can always tell how nervous a challenger is from the first few steps.',
 league1:'My partners feel every footfall through the stone. Stand firm. Here we come!',
 league2:'Oak used to give me that same determined look. Let’s see if you picked up any of his bad habits.',
 league3:'I could hear you coming through the last door. So could my dragons.',
 league4:'I promised I’d wait. I just didn’t think it would feel this good to see you come through that door.'
}
const defense=[
 'I kept a sketch of our last match. Let’s make some new tracks today, Champion.',
 'The whole room shook the last time you were here. My team has been waiting to hear that sound again.',
 'A title won’t scare my ghosts away. They’ve been practicing your entrance all week.',
 'I stood here once and wondered who might follow me. Today I get to challenge the answer.',
 'I stood on your side of this room in my dreams. Today I get to challenge you for real.'
]
export function fieldLines(q,c,b){
 if(q.key==='duel'&&b){
  const [friend,rival]=[0,1].map(side=>b.units.find(u=>u.side===side&&!u.npc&&!u.reserve))
  return [
   [1,'You chose '+friend.name+', so I’m taking '+rival.name+'! I’ll race you to the League. Let’s try a friendly match first.'],
   [0,c.trainer.name+', '+labAdvice(friend,rival)+' Just one move each for practice. Your usual moves return later. We stop when either hits half HP. The portraits show who’s next.']
  ]
 }
 const lines=q.talk.slice()
 let line=q.key==='silphTest'&&signals[c.commitment]?signals[c.commitment].line:q.league!=null&&c.league.rematch?defense[q.league]:field[q.key]
 if(q.key==='west'){
  const partner=species[q.enemy.at(-1)].name
  line=c.losses?'The wind keeps turning my cap around. Stay close, '+partner+'!':
   !battledInPallet(c)?'Room to move and no lab benches in the way. Ready for our first match, '+partner+'?':
   c.badges.length===0?'I used to run to the end of our street and wait for you to catch up. Your move, '+partner+'!':
   'Last time we stood this close, Oak was watching us. Today it’s just us and the wind. Go, '+partner+'!'
 }
 if(q.league===4){
  const ace=species[q.enemy.at(-1)].name
  line=c.league.rematch?defense[4]+' Ready, '+ace+'?':
   battledInPallet(c)?'I kept my promise. I waited for you. Remember our first battle back in Pallet? Let’s finish it, '+ace+'!':
   'Think of the walk from Pallet to Route 22. Now here we are, one match from the title. Ready, '+ace+'?'
 }
 if(q.gymId!=null&&q.gymId<7){
  const previous=c.badges.findLast(i=>i!==q.gymId&&i!==7)
  if(previous!=null){
   const {name,badge}=gyms[previous]
   line=[
    name+' gave you the '+badge+' Badge. Let’s see how you handle the ridge.',
    'You beat '+name+'! How’s your swimming?',
    'I see '+name+' gave you the '+badge+' Badge! Can you keep up with a spark?',
    name+'’s '+badge+' Badge looks lovely among the petals. Mind the paths between the flowers.',
    name+' saw how you attack. I want to see how you handle poison.',
    'I saw '+name+' place the '+badge+' Badge in your hand. Now I see two ways this battle could end.',
    'Quick quiz! You beat '+name+'. What happens when you add a little sunshine?'
   ][q.gymId]
  }
 }
 // Two speakers can meet the same trainer after a local rescue. Each
 // remembers a different part of it. Don’t backdate a later rescue.
 if(q.local&&q.key!==q.local+'1'&&complete(c,q.local+'1')&&
    (!complete(c,q)||c.side.indexOf(catalogByKey[q.local+'1'].n)<c.side.indexOf(q.n))){
  const notes={
   pallet:'That Nidoran you walked home comes out to watch every lesson now.',
   viridian:'Joy says the medicine you protected went straight to a sick partner that night.',
   pewter:'Your rescue team left a little bell on the tunnel gate. Now we can hear when anyone goes in.',
   cerulean:'You’ll recognize that splash at the edge of the pool. Psyduck is back for a swim!',
   vermilion:'The deckhands swear the Krabby you freed still checks every net on this pier.',
   lavender:'Cubone left a flower beside the door. Mr. Fuji says it’s for you.',
   celadon:'The courier you brought back has a new route. The first delivery is always to the garden.',
   fuchsia:'Your little Nidoran found the herd. They all stopped to watch you arrive.',
   saffron:'The ward kept its lights through the storm thanks to you. Bill fixed the spare generator.',
   cinnabar:'Six little tails waved at me from the harbor. That Vulpix remembers you!'
  }
  const trainer={
   pallet:'One of my pupils asked how you got Nidoran to trust you. Can you show her how you work with a pair?',
   viridian:'Joy says you held your ground at the medicine locker. How about holding it against both my Nidoran?',
   pewter:'I saw the way you got Sandshrew out of that tunnel. Let’s see you find a path past me up here.',
   cerulean:'Psyduck made it across with you. Now I’m curious which bank you’ll choose for yourself.',
   vermilion:'We’ve checked every net since you freed Krabby. I’ll count the boats. You watch the loading bay!',
   lavender:'Cubone stood a little taller with you beside it. Let’s see you keep your partners close until the lamps are lit.',
   celadon:'Your little courier dropped off the flags for today’s match. See if you can hold the one on the bridge!',
   fuchsia:'That little Nidoran could cross the marsh blindfolded with you for a guide. My team plans to make it harder.',
   saffron:'I could see the ward lights from this roof when you saved the generator. I’ve been hoping we’d get a match.',
   cinnabar:'Your Vulpix rescue gave the patrol an idea. We’ve been practicing the same dash between the vents.'
  }
  line=(q.key===q.local+'2'?trainer:notes)[q.local]
 }
 // Special greetings (including a Silph choice or Rocket reaction) precede
 // the old briefing. The direct Oak lessons have no separate briefing.
 if(line&&(lines.at(-1)[1]===q.details||q.rematch!=null&&lines.at(-1)[1]===q.setup))lines[lines.length-1]=[q.speaker,line]
 return lines
}
