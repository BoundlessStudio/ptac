// Local conversations use the same assignments, locks and teams as the
// briefing. An inbox letter is a snapshot. A phone call uses today's facts.
import {complete,catalogByKey} from '../story.js'
import {battledInPallet,labMove} from '../kanto/plot.js'
import {species} from '../roster.js'
import {firstId,firstPartner} from '../trainer.js'
import {attention,teamNow} from './team-call.js'
import {gyms,rivalFirst} from '../kanto/leaders.js'
import {leaderTopic} from './leader-talk.js'
import {personalTopic} from './phone-stories.js'
import {rematches} from '../kanto/arenas.js'
import {landmarks,localPool,placeEnding,atEnd} from '../kanto/atlas.js'
import {availablePool} from '../kanto/populations.js'
import {investigation,missionAt} from '../kanto/progress.js'
import {list as series} from '../kanto/wording.js'
import {caseReport} from '../kanto/check-in.js'
import {leagueHint} from '../kanto/travel.js'

const work={
 forestClinic:'I’d like to see how your partners work together against Weedle. Shall we try a little experiment in Viridian Forest?',
 pallet0:'The grass by the lab fence is full of tiny nests. Could you sit with me for a count before I send anyone in to mow?',
 viridian0:'A stretch of the stream in Viridian City has gone quiet. Will you listen for Pokémon with me?',
 pewter0:'There’s a wing in this piece of amber. Can you win a battle so the museum team can dig it out safely?',
 cerulean0:'The spray from the waterfall turned my lab coat blue! Can you guard the flag in Cerulean City while I take a water sample?',
 vermilion0:'The path under the pier is too narrow for my team to get through. Can you win us some room in Vermilion City?',
 lavender0:'Bill lent me a recorder. I’d like to catch that little sound under the Tower stairs before a crowd gathers.',
 celadon0:'The gardeners can’t reach their plants through all those vines. Can you win a battle so they can collect samples?',
 fuchsia0:'Look at these hoofprints. Two trails turn into one just before the marsh. I’d like to count the herd with you.',
 saffron0:'Bill needs someone outside the lab to check a safety switch. I’d trust your partners with the first test.',
 cinnabar0:'Every time the volcano rumbles my sensor shifts. I need a steady reading before we can head back inside.',
 pallet1:'A little Nidoran has wandered past the last fence. Could you walk it back to Pallet Town?',
 viridian1:'I have a patient waiting and the medicine parcel just arrived. Would you stay with the supplies while I see to them?',
 pewter1:'Sandshrew’s claws are poking through a crack in the rubble. It can hear us, but we can’t quite reach it.',
 cerulean1:'I can see a Psyduck pacing the far bank. Would you take the long way around and walk it across?',
 vermilion1:'A little Krabby got tangled in a net on the docks. I’ll have a warm towel ready when you get back.',
 lavender1:'Cubone keeps stopping on the path to the memorial. A friendly face beside it might help.',
 celadon1:'The Department Store is still waiting on a delivery. I’m more worried about the Pokémon carrying it.',
 fuchsia1:'There’s a Nidoran calling for its herd. Can your partners keep it company until we find them?',
 saffron1:'The ward is running on batteries. We need someone by the backup generator while the patients are moved.',
 cinnabar1:'Vulpix is stranded beyond a steam vent. Even a Fire type needs help with all that ash.',
 fossils:'I heard scratching inside a crate at Mt. Moon. A Clefairy is shut in there, and the crew is still moving boxes.',
 bridge:'Someone is handing out nuggets north of Cerulean City. I want to know what the trainers are being asked to do in return.',
 harbor:'The delivery list says these crates are full of fruit. I heard a Pokémon inside! I’m at the pier in Vermilion City.',
 raid:'Two of our leads point to the Game Corner. I think we’ve found where the shipments change hands.',
 scope:'The lift is on emergency power. The buyer’s waiting downstairs. I’ll cover the way out.',
 fuji:'Mr. Fuji is still inside Pokémon Tower. Take the Silph Scope and find out what’s keeping him there.',
 employees:'Chansey and I are helping the employees escape from Silph Co. Could you protect the stairwell while we get everyone downstairs?',
 signal:'The staff are clear, but the laboratory is still sending coordinates. Let’s find the source of that signal.',
 takeover:'We traced the call to the boardroom. Giovanni is still inside Silph Co. Bill and I will keep the network clear.',
 ambush:'Two Rocket trucks have been spotted on Route 11. Stay where you can see both of them.',
 executive:'One of Rocket’s executives is still on duty at the hideout. Their access cards could close the place for good.',
 escapees:'Someone has been using the old lab at Pokémon Mansion. A Pokémon is still shut inside.',
 intercept:'Rocket has strung a trap across the Power Plant. A loose wire could bring the whole thing down on Zapdos.',
 beacon:'The museum crew found a passage in Pewter Quarry! Can you stand watch outside while they map it?',
 notebook:'There’s writing beneath the ash by the furnace. Could you help me save the notes before they burn?',
 network:'I’ve worked out how a partner in your PC can lend a hand in the field. Want to try the receiver?',
 flute:'I think Snorlax can hear my flute from the pier. Will you come along in case it wakes up hungry?',
 starterA:'One of my lab partners is ready for a field team. How would you help a newcomer settle in?',
 starterB:'One of Oak’s Pokémon has been helping me outside the Center. I think it’s ready to travel with you.',
 fossilLab:'The lab is ready for the fossils from Mt. Moon. What do you think is inside that stone?',
 fossilB:'The other fossil is here! We can bring it back to life at Cinnabar Lab.',
 amber:'The museum confirmed it. That wing belonged to Aerodactyl! I could use your help making room for a landing.',
 eevee1:'My transmitter keeps picking up a little yelp. There’s an Eevee behind the latch and it can’t get out.',
 eevee2:'Eevee came out from under the awning today. Would you introduce it to one of your gentler partners?',
 eevee3:'I spotted an Eevee near the lab this morning. I’d like it to find a way home through the grass.',
 poly:'A pixel on this terminal keeps moving even when the program stops. I think I know where our prototype went.',
 research:'I can follow a trail all the way to one patch of grass. Then it simply stops. Would you watch with me?',
 casefile:'The Mansion notes describe a machine in Cerulean Cave. I’d like your help checking whether it’s still running.',
 trace:'Two Ditto on the field, a third shadow in the trees. I’d like to know who’s been copying the copycats.',
 legend144a:'Those grooves in the ice are as long as wings. I’m by the frozen waterfall. Even my pencil’s shivering!',
 legend144b:'Articuno left a break in the ice where we stood. I think it remembers you.',
 legend145a:'The turbines are silent, yet the whole floor is sparking. Let’s see what’s keeping the current alive.',
 legend145b:'That familiar crackle is back at the Power Plant. Zapdos has chosen a new perch.',
 legend146a:'The rocks on either side of the pass are scorched. I found a warm feather between them.',
 legend146b:'There’s a second trail of ash beyond the one we followed. Shall we see where Moltres went?',
 legend150a:'The readings in the cave match the Mansion records. I think we’re close to meeting the subject of those notes.',
 legend150b:'I can feel that same pressure in the rock. Mewtwo has left us a way back in.',
 legend151a:'The little mimic is back. Bring a partner whose moves you know by heart.',
 legend151b:'The prints match the ones we saw last time, right down to the last toe. Who do you think left them?',
 silphTest:'I’ve put the new safety controls on one floor at Silph. Can you bring your team for a trial?'
}
const lessons=[
 'I want to trade sides. Can you hold the middle while my team takes the high ground?',
 'Goldeen is ready for another lap. Can you keep the bend clear for us?',
 'I’ve wired up a practice beacon! Raise your Speed to act sooner in the turn order. Your movement range stays the same.',
 'Our Oddish is hiding behind the planter latch. Would you help me coax it outside?',
 'My students have been practicing their poison attacks. Can you show them when to change partners?',
 'I have a question for you. If one of my partners vanished, which empty square would you check first?',
 'The vents have frozen solid. Help me thaw the furnace before my students try another experiment.',
 'I spent years giving orders. Watch what my partners do when I let them choose.'
]
const leaders=[
 ['Onix can reach the top of the quarry in a stride. Want to race us up there?', 'A ridge is only useful if a partner can reach you on it.'],
 ['I’ve got both banks of the pool to myself. Come give me a reason to get my feet wet!', 'Watch the ripples. An Electric attack can spread through connected water and hit your own partners, too.'],
 ['My team just set a Speed record! Think you can get the next turn, kid?', 'Check the portraits after a Speed change. You might have the next move.'],
 ['I’ve left two paths through the garden. Let’s see which one your partners choose.', 'Keep a way out of the vines for your second partner.'],
 ['Even the clearest lane in my Gym can hide a threat. Can your team last the distance?', 'Check the poison counter before committing to another exchange.'],
 ['I can picture the opening move already. I’m curious how you’ll change it.', 'Check both flanks. Who could help if someone got behind your first partner?'],
 ['Here’s a puzzle. What gets stronger when the clouds clear? Come try your answer at my Gym!', 'Sunlight strengthens fire. Time your best attack to meet the weather.'],
 ['You know who leads Viridian Gym now. Can you earn the last Badge on my ground?', 'Two partners covering each other are harder to dislodge than one.']
]
// The lab choice stays fixed for memories and the rival's team. A live
// challenge follows that same partner through evolution and PC storage.
function currentPartner(c){
 const m=firstPartner(c)
 if(!m)return {name:'your first partner',ready:false}
 const kind=species[m.id].name
 const name=m.nickname&&m.nickname!==kind?m.nickname+' the '+kind:'your '+kind
 return {name,ready:c.order.includes(0)&&m.condition!==0}
}
function invitationFromRival(c,q,call=false){
 const count=c.badges.length
 const lead=species[q.enemy.at(-1)].name
 const first=currentPartner(c)
 const challenge=first.ready?'Bring '+first.name+' to Route 22! ':'I saved us a spot on Route 22! '
 const ace=species[rivalFirst(firstId(c))].name
 const previous=count&&gyms[c.badges.at(-1)].badge
 if(c.place===q.place&&q.key==='west')return call?
  lead+' and I picked a good spot on Route 22. '+(battledInPallet(c)?'Let’s see what’s changed since Oak’s lab!':c.losses?'I’m trying to look calm. Can you tell?':'Our first match! I’m trying to look calm.'):
  'There you are! '+lead+' spotted you on Route 22 before I did.'+(count?' How does that '+previous+' Badge feel?':'')
 const line={
  west:count===0?[lead+' and I took the wrong turn out of Viridian and found Route 22. Race you there!', battledInPallet(c)?'Still thinking about your '+species[firstId(c)].name+' in Oak’s lab. '+lead+' and I want another try on Route 22!':challenge+lead+(c.losses?' and I are ready when you are.':' and I are ready for our first match.')]:
    [count===7?'Seven Badges already?! '+lead+' and I have been working on something special. Meet us on Route 22!':
     'I heard about your '+previous+' Badge! Come see what '+lead+' can do on Route 22.',
     'Remember the little '+ace+' back in Pallet? '+lead+' and I are training west of Viridian. Bring that '+previous+' Badge!'],
  riverside:['I found Bill’s cottage beyond the bridge. '+lead+' keeps looking back down the river for you.',
   (complete(c,'bridge')?'You passed up all that gold? Good. I was worried I’d have to battle you in a black uniform.':'Someone on the bridge is promising gold to trainers.')+' '+lead+' and I are by the water in Cerulean City.'],
  ship:['The captain’s offered to show us Cut. I told him you’d want a match on the deck of the S.S. Anne first.',
   'Remember the river in Cerulean? '+lead+' wants a rematch with a whole ocean behind us. I’m up on deck.'],
  farewell:['I brought flowers for Pokémon Tower. There’s something upstairs that I’d like you to see.',
   'You got Mr. Fuji out safely. I’d like to leave these flowers before '+lead+' and I meet you upstairs.'],
  lift:['I’ve got the service key from the Tower. There’s room for one team in the lift at Silph Co. Who’s taking the stairs?',
   'Jenny has the shipping records. You’ve got the battle experience. '+lead+' and I can take the stairs if you win.'],
  summit:[battledInPallet(c)?'Every time I stop to catch my breath on Victory Road, I remember our first match in Pallet Town. One more?':
    'You could see the League from Route 22. Now I can count the windows! One more match on Victory Road?',
   'From '+ace+' in Oak’s lab to '+lead+' on Victory Road. You’ve earned eight Badges, but can you get past us?']
 }
 return line[q.key][Number(call)]
}
export function invitationLine(c,q,id){
 if(q.key==='silphTest'&&q.line)return q.line
 if(id===1)return invitationFromRival(c,q)
 if(id>=4&&id<=11){
  const n=id-4
  if(q.key==='gym'+n)return leaders[n][0]
  if(q.key==='mentor'+n)return lessons[n]
 return rematchLetters[n]
 }
 if(q.key==='intercept'&&complete(c,'legend145b'))return 'Rocket’s old trap is still live. Let’s make the plant safe for you and Zapdos.'
 return work[q.key]
}
// A call is a conversation, not a second reading of the brief. Keep the
// letter, the call and the tactical follow-up distinct at every Gym.
const rematchLetters=[
 'I’ve had to brush sand out of my hair three times today. Pewter Gym looks like the beach!',
 'I hope you didn’t get too attached to my bridge. Bring a towel this time, Champion!',
 'We’re running the Vermilion Gym on storm power today. Think you can handle the current?',
 'The garden wall is in bloom. Would you join me for a match in the sunshine?',
 'My students found tracks in the marsh. Can you spot where I crossed the marsh in Fuchsia?',
 'I saw a single footprint in the snow. Who could have left it here in Saffron?',
 'A riddle for the Champion. What do you get when a sandstorm hits a volcano? I’ll give you a hint. Look at Cinnabar!',
 'I’ve rebuilt the center of Viridian Gym. I’d like you to try to take it from me.'
]
const introductions=[
 'You can pick out the Boulder Badge in a box of stones by touch. See that ridge down the middle? I carved it after the quarry.',
 'Goldeen and I used to race from one bank to the other. Now I make trainers earn the Cascade Badge on both sides of the pool.',
 'Hear that crackle? That’s the Thunder Badge test warming up. Keep an eye on who moves next.',
 'I keep the Rainbow Badge under the broadest leaf in the garden. Which path will you take to reach it?',
 'A challenger for the Soul Badge should notice the quiet places. That’s where the poison settles.',
 'You called about the Marsh Badge. A moment ago I pictured your first step. I wonder if you’ll surprise me.',
 'Quick quiz! What makes the Volcano Badge hot to the touch? Let’s test your answer in my Gym.',
 'You know exactly what the Earth Badge stands for now. I have one last formation to show you.'
]
const mentorCalls=[
 'How does that Boulder Badge feel? Let’s see the quarry from the other side together.',
 'Keep your Cascade Badge somewhere dry. Goldeen’s been practicing tight turns around the bend.',
 'You’ve got the Thunder Badge. Now show those recruits how you keep a beacon safe when the turn order changes.',
 'Do you remember the planter by the Rainbow Badge case? I can see two little leaves trembling behind it.',
 'Keep the Soul Badge handy. My students want to see how you decide when to recall a poisoned partner.',
 'Pick an empty square behind your partner. What if Abra used Teleport to land there?',
 'Do you still have that Volcano Badge? Hold it up to the furnace. If it stays cold, we’ve got a problem.',
 'The Earth Badge is yours. I’m ready to let my team try a round without my orders.'
]
const afterLesson=[
 'I’m leaving a gap between those two stones. Even Onix only needs one square to slip through and cover the ridge.',
 'Goldeen keeps swimming that bend backwards. I think she wants to keep an eye on both banks at once.',
 'My recruits have started pointing at the turn order before I even ask. You taught them well.',
 'Oddish is sleeping in the sun again. I’ve left a gap in the vines so it can always get out.',
 'My students used to stay in until they dropped. Now they know when to trust a reserve.',
 'I’ve asked my students to name their landing tile before they move. They’re taking their time now.',
 'The furnace is warm again! Next lesson for my students will be how to keep it that way.',
 'My partners chose their own positions. I had forgotten how much I could learn by watching.'
]
const rematchCalls=[
 'The wind has piled sand against the steps. Look for the new ridge before you choose a side.',
 'The pool’s up over the crossing! Check the lightning forecast before you send anyone into the water.',
 'Two channels, one platform. What happens if lightning hits the water while you’re crossing?',
 'If you bring Solar Beam, the sun lets you fire it at once. Mind which side of the wall you choose.',
 'The rain has filled the center of my Gym. Leave a dry path for a partner who needs to retreat.',
 'Stand on either platform and look down. Whirlpool could pull you off that ledge.',
 'The vents have moved. Before you take a leap, make sure you know where the lava is.',
 'Two ramps lead to the same high ground. It would be a mistake to assume it will stay high.'
]
const debrief=[
 'I gave my team the high ground and you still held the flag. One partner can claim the middle while another keeps challengers away.',
 'Goldeen needed an open lane. A partner on the next bend could cover it without getting in the way.',
 'You kept the beacon safe, recruit. When Speed changes, check the turn order again. A partner may act sooner than you expect.',
 'We cleared a path for Oddish. Once you free someone, leave them a way out.',
 'My students gave you five rounds to survive. If a partner is poisoned, count the turns it has left. A timely recall can matter more than one last attack.',
 'You faced Abra and Drowzee. When Abra has Teleport, look behind you. One empty square is all it needs to get past your front line.',
 'First the ice, then the sensor. Taking out the barrier changed the weather and made Fire moves stronger.',
 'I stood back. My partners found their own formation. Give yours space to protect one another.'
]
const afterRematch=[
 'After that rematch I found a perfect footprint in the sandstone. I’m leaving it right there.',
 'That was fun! Next time you’re in Cerulean we should just go for a swim.',
 'When the storm cleared, the recruits were still arguing over which of us moved first.',
 'You should see the flowers that opened after our match. Even the shaded side is in bloom.',
 'The rain washed our tracks away, Champion. My students will have to work out our moves from memory.',
 'I knew you’d come back. I couldn’t quite see how the match would end. I like that.',
 'Good answer, Champion! I’ll have to come up with a much harder riddle next time.',
 'I built that field to give myself every advantage. You gave me a reason to reconsider.'
]
const careNotes={
 pallet1:'Nidoran usually stops for a moment if you stop too. Try giving it a little room on the way home.',
 viridian1:'The medicine is here. Could you watch the parcel while I get the patient ready?',
 pewter1:'Sandshrew can hear us through the stones. I’m talking to it while we clear a way in.',
 cerulean1:'Psyduck keeps looking at the water, then back at us. I think it would cross if someone went first.',
 vermilion1:'If Krabby holds on to the net, give it time to let go. Those pincers are stronger than they look.',
 lavender1:'Cubone knows the way to the memorial. I think it just wants someone to walk with.',
 celadon1:'The delivery can wait. I want to make sure the Pokémon carrying it gets a rest.',
 fuchsia1:'I can hear the herd answering Nidoran. Can you stay close until they find each other?',
 saffron1:'Can you hear that humming? That’s the backup power. I need to keep it running until we move everyone.',
 cinnabar1:'I’ve got a clean blanket for Vulpix. The tricky part is getting past the steam.',
 starterB:'There’s a little face at the door every time I pick up the phone. I think one of Oak’s partners is ready to meet you.'
}
const dispatch={
 fossils:'I’m by the lift in Mt. Moon. Keep your voice down. I’m listening for the little one in the crate.',
 bridge:'If the recruiter offers you a nugget, let them finish talking. I need to know who hired them.',
 harbor:'Check the fruit labels on the pier. The honest traders don’t put air holes in their crates.',
 raid:'We can get in through the Game Corner. I’ll watch the street while you find the generator.',
 scope:'The lift goes below the hideout. Whoever paid for those shipments wanted a very private office.',
 fuji:'If you see a small shadow beside Mr. Fuji, take a second look through the Scope.',
 signal:'Joy has the staff downstairs. That signal is still coming from the lab. Can you find the console?',
 takeover:'The trail ends at the Silph boardroom. Bill’s keeping the network out of Rocket’s hands.',
 ambush:'Don’t let those trucks box you in. Watch both ends of Route 11.',
 executive:'That executive still has access to the hideout. I want the keys back before anyone else gets in.',
 escapees:'There’s one occupied cage left in the Mansion lab. Get close enough for the Pokémon to follow you.',
 intercept:'See the beacon at the Power Plant? It houses the ground wire. Keep it safe while I disconnect the trap.'
}
// A coach offers one thing to try. After the Badge, teach the next step
// instead of replaying the Gym briefing or the letter in the Inbox.
const badgeQuestions=[
 ['Can two partners hold a ridge?', 'Put the tougher one at the top of the steps. Leave the other one room to attack past it. I’d rather hold one good path than lose two.'],
 ['How do I cover both banks?', 'I like to keep one partner on dry ground. If the other one takes a jolt in the pool, I’ve still got someone ready to help.'],
 ['When should I push forward?', 'See two friendly portraits before their next turn? That’s your window. Get in there and make both moves count!'],
 ['What if the path closes?', 'Give each partner a different way out. If a wall of vines cuts one off, the other can go around.'],
 ['How long should I stay in?', 'Count the turns a poisoned partner can afford. Decide who takes over while you still have a choice.'],
 ['Where would you Teleport?', 'Find a tile you can leave as easily as you can enter. Most trainers only think about getting there.'],
 ['What can I do about sunshine?', 'Rain Dance! Time it before a Fire attack. Your opponent gets weaker flames and you get the first splash.'],
 ['Where is a formation weakest?', 'Move one partner out of reach of the other. If the line breaks, you’ve found the one holding it together.']
]
const partnerPractice=[
 'Try defending lower ground for a change. Which square would you have to take away from my Onix first?',
 'Here’s a pool trick. Pick a dry tile and see how much of the other bank you can reach without getting your feet wet.',
 'Race the clock. See if a Speed change can move a partner ahead of the next enemy portrait.',
 'Imagine a wall across your favorite path. Who on your team could still reach the far side?',
 'Pick a place to retreat before your first move. A trap loses its sting when you have a way around it.',
 'Let an opponent come to you. Leave one empty tile behind your front line for a partner to land on.',
 'Here’s another one. What gets stronger when the sun goes away? A Water attack in the rain!',
 'Check the ground under your second partner. If the front line shifts, can you still strike back?'
]
function rivalStory(c,job){
 if(!c.trainer)return ['Who are you picking?', 'You pick first. I’ll see who’s still looking at me when you’re done.']
 const first=species[firstId(c)].name
 const start=species[rivalFirst(firstId(c))].name
 if(!complete(c,'duel'))return ['What’s your plan?',
  'I’ll watch for '+first+'’s '+labMove(firstId(c))+' and have '+start+' use '+labMove(rivalFirst(firstId(c)))+'. Oops! That was a secret!']
 const name=job?species[job.enemy.at(-1)].name:start
 if(job?.key==='west'){
  const partner=currentPartner(c)
  const reply=name===start?name+' comes with me everywhere.':start+' evolved into '+name+'.'
  const challenge=partner.ready?'I want to see what '+partner.name+' can do!':'How’s '+partner.name+' doing?'
  return ['Did you stick with '+start+'?','You bet! '+reply+' '+challenge]
 }
 const evolution=name===start?name:'Remember '+start+' from the lab? '+name
 const notes={
  riverside:['Who’s training with you?',evolution+' and I keep replaying our match on Route 22. This time I’m leaving some room on the riverbank.'],
  ship:['Who did you bring aboard?',evolution+' got on board before I did! I’m glad there’s room to battle up on deck.'],
  farewell:['How’s your partner doing?',evolution+' has been quiet since we got to Lavender. We’re going to take our time here.'],
  lift:['Is your partner with you?',evolution+' won’t leave my side. We’re sticking together until everybody’s out of Silph Co.'],
  summit:['Who’s climbing with you?',evolution+' still gets that same look before a battle. Remember the day we picked our first partners?']
 }
 if(job&&notes[job.key])return notes[job.key]
 if(c.ending)return ['Still training together?', battledInPallet(c)?'Of course. All the way from that first match against your '+first+' to the title fight. I can’t imagine another team.':'Of course! From Route 22 to Indigo Plateau, we’ve always been a team.']
 return ['What happened to your starter?', 'I picked '+start+' when you chose '+first+'. There’s still a spot on my team for my very first partner.']
}

function leaderCall(c,id,job){
 const n=id-4,g=gyms[n],practice=complete(c,'mentor'+n),again=complete(c,'rematch'+n)
 if(!c.badges.includes(n))return introductions[n]
 if(job?.key==='rematch'+n)return rematchCalls[n]
 if(job?.key==='mentor'+n)return mentorCalls[n]
 if(again)return afterRematch[n]
 if(practice)return afterLesson[n]
 return 'Enjoy your '+g.badge+' Badge. '+leaders[n][1]
}
export function talkWith(c,id,job,requested=false){
 if(id===1){
  if(c.league?.n===4)return c.league.rematch?'Just you and me, Champion. I’m going to make you work to keep your title!':'The Elite Four are behind you. There’s one match left, and I’m your opponent!'
  if(c.league)return c.league.rematch?'I’m coming for your title, Champion. Make it through the Elite Four and I’ll see you on the court.':
   'I’ll wait for you past the Elite Four. Save some strength for our last match!'
  if(job)return invitationFromRival(c,job,true)
  if(c.ending)return c.leagueRematches?'I’ve lost the title fight more than once now. Let’s see if I can change that at Indigo Plateau.':'Champion! The next time we meet at Indigo Plateau, I’m the challenger.'
  if(!c.trainer)return 'I’m waiting for you at Oak’s lab. I want to see who you pick!'
  if(!complete(c,'duel'))return 'You picked '+species[firstId(c)].name+'! '+species[rivalFirst(firstId(c))].name+' and I have a secret plan!'
  if(!complete(c,'west'))return battledInPallet(c)?'I keep thinking about that first match in Pallet. I’ll look for you after Route 1.':'I’m heading west from Viridian. I’ve saved a spot on Route 22 for us.'
  if(!complete(c,'riverside'))return c.place==='cerulean'?'You’re here! Look for me by the river. I saved you the dry bank.':
   'I’ll be training by the river in Cerulean City. Come by when you’re ready.'
  if(!complete(c,'ship'))return c.place==='anne'?'Welcome aboard! I’m up on deck. Last one there gets to mop it!':
   'I’ve got a spot on the S.S. Anne. How about a match on deck?'
  if(!complete(c,'farewell'))return complete(c,'fuji')?'I brought flowers for the upstairs room in Pokémon Tower.':
   complete(c,'scope')?'Mr. Fuji is still inside Pokémon Tower. I’ll bring flowers when it’s safe.':
   'I’m heading toward Lavender Town. Jenny’s following up on the reports from Team Rocket.'
  if(!complete(c,'lift')){
   const where=investigation(c).missing[0]?.place
   if(where&&where===c.place)return 'You’re in the right place. Finish the investigation here so Jenny can file the report for Silph Co.'
   return where?'I’ve got the key. Jenny still needs your report from '+placeEnding(landmarks[where])+' I’ll wait for you.':'I’ve got the service key. Let’s help the staff at Silph Co.'
  }
  if(complete(c,'summit'))return 'You got past me on Victory Road. Let’s see who gets to hold the title at Indigo Plateau.'
  return c.badges.length===8?'You have all eight! '+leagueHint(c).replace('your rival','me'):'There’s still time for another Gym. I’ll meet you on Victory Road when you have eight Badges.'
 }
 if(id>=4&&id<=11)return leaderCall(c,id,job)
 if(id===3){
  if(job?.key==='employees')return 'Joy and Chansey are with the staff at Silph Co. I’m keeping the escape route clear. Use Joy’s invitation to reach them.'
  if(job?.key==='intercept'&&complete(c,'legend145b'))return 'Zapdos is safe with you. The beacon at the Power Plant still needs protection while I disarm the trap.'
  if(job&&dispatch[job.key])return dispatch[job.key]
  return caseReport(c)
 }
 if(id===12){
  if(c.commitment==='Research')return 'Your Research receiver is online! Track a Pokémon and win one expedition in its habitat to finish the trail.'
  if(c.commitment==='Rescue')return 'I hooked up the Rescue line! Away from a Center, choose Call Rescue in Field services to heal your team for free once a day.'
  if(c.commitment==='League')return 'The League sent you an invitation! Look for the Silph invitational when you start a tournament.'
  if(complete(c,'network'))return 'That receiver we tested lets you call a Pokémon in your PC for help. It can use a field technique and keep all four battle moves.'
  return 'I’m testing a receiver for Teleport at Sea Cottage. You can already call a Pokémon in your PC if it can use a technique you’ve earned.'
 }
 if(id===13){
  if(complete(c,'lavender1'))return 'Thank you for walking with Cubone. Even a short trip can be easier with a friend.'
  if(complete(c,'eevee2'))return 'Remember how patiently you waited for Eevee? Let this partner set the pace, too.'
  return 'A quiet visit can mean as much as a win. Let your partner walk with you for a while.'
 }
 if(id===2){
  if(job?.key==='silphTest')return job.details
  if(job?.key==='employees')return 'Chansey is still holding the last stairwell at Silph Co. We could use your help.'
  if(requested&&careNotes[job?.key])return careNotes[job.key]
  if(complete(c,'employees')&&['silph','saffron'].includes(c.place))return 'The staff made it downstairs safely. Chansey remembers you.'
  if(job?.place===c.place&&job.key!=='viridian1'&&careNotes[job.key])return careNotes[job.key]
  if(complete(c,'viridian1')&&c.place==='viridian')return 'That medicine you kept safe in Viridian reached my patient.'
  return careNotes[job?.key]||'You can always bring a tired team to a Center.'
 }
 if(c.caught.length===151)return 'All 151 species, right here in your field notes!'
 if(c.caught.length>=25)return 'Your records now cover '+c.caught.length+' different species.'
 return complete(c,'catch')&&c.caught.includes(16)?'You’ve come a long way since that first Pidgey.':'Keep your Pokédex handy as you explore.'
}

// Describe the resident population, never the next roll. The Journal and
// the phone must agree even when the next outing is already prepared.
function fieldNote(c){
 const p=landmarks[c.place],residents=localPool(p)
 if(!residents.length||!complete(c,'relay'))return
 const missing=residents.filter(id=>!c.caught.includes(id))
 if(!missing.length)return 'You’ve recorded every resident of '+p.name+'! The Local page will show you which habitats still have gaps.'
 const ready=availablePool(c,p).filter(id=>missing.includes(id))
 if(!ready.length)return 'You’ve caught every species available here for now. Look at the locks under Local habitat to see when to return.'
 const seen=ready.find(id=>c.seen.includes(id))
 if(seen)return 'You’ve seen '+species[seen].name+' before. It lives here, too. Open its page to track it. The next group may have different Pokémon.'
 return ready.length===1?'You’re one catch away from finding every species currently available here. Compare the local residents with your field notes.':'I count '+ready.length+' local species you haven’t caught yet. Open Local habitat and choose Show missing only.'
}

// Each tap reveals a different answer, without starting a quest. These
// questions are stored with the transcript so a later win cannot change it.
export function questions(c,id,job,party=teamNow(c)){
 const list=[]
 const ask=(label,answer)=>list.push([label,answer])
 const steps=c.badges.length
 if(c.league&&[3,12,13].includes(id)){
  ask('How far have I come?',c.league.n===4?'One match left! Your rival is the last opponent.':'Match '+(c.league.n+1)+' of 5 is next. You can save between wins.')
  if(id===12)ask(...personalTopic(c,id,party))
  else if(id===13)ask('Can I help a tired partner?',attention(party))
  else ask('What about Team Rocket?', 'The case file can wait until you finish the League. I’ll keep your reports safe.')
  return list
 }
 if(id===0){
  if(c.league||steps===8&&!c.ending)ask(...personalTopic(c,id,party))
  if(c.losses>0&&!c.league)ask('How do I bounce back?','A defeat can tell you which partner needs cover. Check the next opponent’s attacks in the briefing. Try leading with a different pair or train in a nearby habitat.')
  ask('What should I record?',c.league?'You’ve caught '+c.caught.length+' species. Your Pokédex will be there when you finish the League.':c.caught.length===151?'Every species has a page now. Check which ones you still own if you’d like a living collection.':
   'You’ve caught '+c.caught.length+' species. '+(c.ending?'Open a habitat and choose Show missing only to find a new trail.':
   steps===8?'After you become Champion, revisit old routes to look for new Pokémon.':
   'Some Pokémon only appear after you earn more Badges.'))
  ask('Can I look for one species?',steps||complete(c,'relay')?(c.league?'After the League, open a Pokémon’s Pokédex entry and choose Track.':'Open a Pokémon’s Pokédex entry and choose Track. You can pin a locked species for later.'):'Finish the Route 1 lessons first. Then look for Track in your Pokédex.')
  const local=!c.league&&fieldNote(c)
  if(local&&list.length<4)ask('What can I find here?',local)
 }else if(id===1){
  ask(...rivalStory(c,job))
  if(c.losses>0)ask('Ever had a rough match?',complete(c,'riverside')?'I lost my first Gym match. Just thinking about the other trainer’s strongest Pokémon left me wide open.':'I used to plan out my first three moves. Then the other trainer would do something clever on the very first one.')
  ask('How’s training going?',c.ending?'Coming back as the challenger feels different. You’re the one I have to catch now.':
   complete(c,'lift')?'You earned the ride up. I learned more keeping my team together on those stairs than I expected.':
   complete(c,'ship')?'That rematch taught me to put my quickest partner out wide. I’m trying it on land now.':
   complete(c,'riverside')?'I’m practicing for a Gym rematch. I want to try a fast partner on the flank this time.':
   complete(c,'west')?'I’m letting the others lead in practice. Funny how much you miss when you always send out the same pair!':'I plan to be the first one from Pallet Town to reach the League.')
 }else if(id===2){
  ask('What needs attention?',attention(party))
  if(c.league)ask('What if we lose?', 'Start again with Lorelei. Your team and Bag go back to the way they were when you entered.')
  else if(c.losses>0)ask('What happens if we lose again?','In an ordinary battle we get your team well by morning at your last Center. You lose a tenth of your money. The League and Battle Tower have their own rules.')
  ask('How can I help?',job?'I marked “'+job.title+'” on the board '+atEnd(landmarks[job.place])+(c.focus===job.key?' You’re following it in your Journal.':' Open my invitation to follow it in your Journal.'): 'Stand beside a teammate who needs help. You can protect them!')
 }else if(id===3){
  const leads=['fossils','bridge','harbor'].filter(k=>complete(c,k))
  const evidence={fossils:'the crate at Mt. Moon',bridge:'the recruiter’s delivery list',harbor:'the fruit crates in Vermilion City'}
  ask('What evidence do we have?',leads.length?'We have reports on '+series(leads.map(k=>evidence[k]))+'.':'I’m waiting for reports. Try Mt. Moon, Nugget Bridge or the harbor in Vermilion City.')
  ask('Where does the trail lead?',caseReport(c))
 }else if(id===12){
  const receiver=c.place==='bill'?'We can test my receiver right here at Sea Cottage to learn Teleport.':'Come test my receiver at Sea Cottage to learn Teleport.'
  ask('Will a partner in storage help?',complete(c,'network')?'Yes! A Pokémon in your PC can help if it can use the technique you earned. It keeps all four battle moves.':'Yes! A Pokémon in your PC can help as soon as you earn a technique it can use. No battle slot needed! '+receiver)
  ask('Can I protect a favorite?','Open Party & storage, select that partner and mark it as a favorite before sorting your duplicates.')
 }else if(id===13){
  ask('What can I do in Lavender Town?','Spend a little time together at the memorial. Bring the Pokémon you want to grow closer to.')
  ask('How is Cubone?',complete(c,'lavender1')?'Your quiet walk helped. Cubone likes company on that path.':'We got out of the Tower together. A quiet walk might do us both some good.')
 }else{
  const n=id-4,g=gyms[n]
  const previous=c.badges.findLast(k=>k!==n)
  if(complete(c,'mentor'+n))ask('What should we try next?',partnerPractice[n])
  else if(c.badges.includes(n))ask(...badgeQuestions[n])
  else ask('How should I approach '+g.venue+'?',complete(c,'coach'+n)?missionAt(c,catalogByKey['gym'+n]).details:leaders[n][1])
  if(complete(c,'mentor'+n))ask('What did we practice?',debrief[n])
  ask(...leaderTopic(c,n,job))
  if(previous!=null&&(!c.ending||!complete(c,'mentor'+n)))ask('What about my other Badges?',gyms[previous].name+' gave you the '+gyms[previous].badge+' Badge. '+(c.badges.includes(n)?'You’ve beaten both of us. Which battle made you change your plans?':'Their lesson will come in handy. '+badgeQuestions[n][1]))
  if(c.ending)ask('What changes in a rematch?',rematches[n].brief)
 }
 if(list.length<4&&[0,1,2,3,12,13].includes(id)){
  const next=personalTopic(c,id,party)
  if(!list.some(([q])=>q===next[0]))ask(...next)
 }
 return list
}
