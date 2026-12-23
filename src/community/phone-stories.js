// A follow-up is selected from the save when a call is made. History stores
// that answer, even if the player changes their party or finishes the job.
import {species} from '../roster.js'
import {leagueHint} from '../kanto/travel.js'
import {teamNow,medicineTopic} from './team-call.js'
import {complete} from '../story.js'
import {firstId} from '../trainer.js'
import {ballCount} from '../balls.js'
import {freeSpaces} from '../capacity.js'

const name=m=>m.nickname||species[m.id].name
const starterNotes={
 1:'That little bulb keeps a better record of the weather than my notebook does. Watch what happens to Solar Beam in sunshine. It can fire straight away!',
 4:'On a wet morning I can tell where Charmander has been by the little patches of steam. Check the forecast. Rain will soften a Fire attack.',
 7:'I once left a fresh page beside the pool. Squirtle signed it for me. In paw prints! If it starts to rain, try a Water attack.',
 25:'The day Pikachu arrived, every pencil on my desk stood on end. Watch the ground around a pool. An Electric attack can travel through water.'
}
function lab(c){
 const speciesId=firstId(c)
 if(!complete(c,'relay'))return ['What was my partner like at the lab?',starterNotes[speciesId]]
 if(c.league){
  const stock=c.league.rematch?'League kit':'Bag'
  return ['How do we get ready?',c.league.n===4?
   'Just one battle left! Check your team and use medicine from your '+stock+' if you need it.':
   c.league.n?'You’ve won '+c.league.n+' of 5 matches. Save between wins and check your '+stock+' before the next one.':
   'Five battles ahead! Check your '+stock+' before the first match. Save between wins.']
 }
 if(c.badges.length===8&&!c.ending)return ['Any advice for my next trip?',
  leagueHint(c)?'Eight Badges! You’ve come a long way, '+(c.trainer?.name||'Trainer')+'! '+leagueHint(c):
  'Get ready for five battles at Indigo Plateau. Save between wins and check your team before each match!']
 const pair=c.box.find(m=>m.id===133)
 if(pair&&!c.caught.includes(134)&&!c.caught.includes(135)&&!c.caught.includes(136))
  return ['Why did you circle Eevee’s page?',name(pair)+' could take three very different paths. Compare the Water, Thunder and Fire Stones before you decide. I had to fold an extra page into my field book!']
 if(c.caught.length===151)return ['May I keep the field book?', 'Keep it? You wrote it! I’m going to need a second copy for the lab. There are new trainers here who think you can’t possibly find all 151.']
 if(c.ending)return ['Any advice for my next trip?', 'The quiet pages are my favorites, Champion. Try Local in a town you visited early. A new trail might be open!']
 if(c.caught.length>=25)return ['What would you study next?', 'I used to think every Pokémon of the same kind was exactly alike. Caught two? Compare them in your PC. Which one is quicker?']
 return ['What was my partner like at the lab?',starterNotes[speciesId]]
}
function rival(c,party){
 const {ready,down,center,remedy,live}=party
 const lead=ready[0]?.m
 if(!lead)return ['Should we take a break?',center?'Definitely. Race you to the Center! I’ll save us a seat.':remedy]
 if(down&&ready.length<=2){
  const line=ready.length===1?name(lead)+' is the last one standing?':'Only two left on their feet?'
  return ['What would you do with my team?',line+' '+(center?'Get your team to a Pokémon Center! I want to battle you at your best.':remedy)]
 }
 if(!complete(c,'relay'))return ['Nervous about our first trip?', 'Me? Never. I just put my Poké Balls in three different pockets so I could find them in a hurry. Now I have to remember which pockets.']
 if(c.league||live)return ['Any last tips?',party.reserve?'I’d keep an eye on the reserves. You can swap before moving, but it costs a turn.':'I’d check who gets the next turn before stepping into an attack. Even I forget that sometimes!']
 if(c.ending)return ['Do you want another shot?', 'Of course I do. I’ve got an entire page of ideas for getting past '+name(lead)+'. You can see it after our next match.']
 if(ready.length<=2){
  const extra=c.box.find((v,i)=>!c.order.includes(i)&&v.condition!==0)
  const tip=extra?'How about bringing '+name(extra)+' from your PC?':
   !freeSpaces(c)?'Your PC is full! Heal your partners at a Pokémon Center and choose a backup.':
   !ballCount(c.bag)?'I’d pick up some Poké Balls at a Poké Mart before our next hunt.':
   'I’d take '+name(lead)+' to the tall grass and catch another partner.'
  return ['What would you do with my team?',tip+' A partner can get energy back in its Poké Ball.']
 }
 if(complete(c,'ship'))return ['Think you can read my opening?', 'I’m betting on '+name(lead)+'. If you want to make me look silly, change your starting pair before our next match.']
 return ['Want to trade scouting notes?', 'I’ll go first. I look at who can hit '+name(lead)+' before I choose my lead. Check my weaknesses in the briefing. That’s the last free tip!']
}
function bedside(c,party){
 const care=medicineTopic(c,party)
 if(care)return care
 if(complete(c,'employees'))return ['How’s Chansey doing?', 'Fast asleep at last. All those trips up the stairs at Silph Co. wore us both out. I’m folding the blankets as quietly as I can.']
 if(c.badges.length)return ['How do you keep calm?', 'I count six trays before a busy shift. Try counting your healthy reserves before a hard match. It helps to know who can step in.']
 return ['Is Chansey always on duty?', 'Only when I’m not looking! I’ll come in to find the towels folded and Chansey waiting by the door. You can heal for free at any Pokémon Center.']
}
function caseNotes(c){
 if(complete(c,'takeover'))return ['Is it quiet in Saffron now?',c.commitment==='Rescue'?
  'Quiet enough to hear the Center doors again. You chose Rescue at Silph Co. If another Pokémon needs an escort, you’re the first person I’ll call.':
  'I finally got to finish a cup of coffee at my desk. I’ve kept the Silph file open in the Journal. You can look up how we got here.']
 if(complete(c,'fuji'))return ['What did you make of the Tower?', 'I’ve written up plenty of statements. That little Cubone staying close to Mr. Fuji told me more than any of them.']
 if(complete(c,'raid'))return ['Who found the hideout?', 'You got us in. Now I’ve got a notebook full of names and a sore wrist. There’s a reason I keep two pencils in my cap.']
 if(complete(c,'harbor'))return ['What tipped you off at the docks?', 'Air holes in a fruit crate. Then a little scratch from inside. Once I heard that, nobody was taking that shipment out of port.']
 if(complete(c,'bridge'))return ['Did you keep the list?', 'It’s in an evidence bag. The recruiter folded it small enough to tuck inside a glove. Next time someone offers you gold, ask what they expect in return.']
 if(complete(c,'fossils'))return ['Why watch Mt. Moon?', 'A crate going downhill can tell you a lot about what’s happening uphill. I’ll be checking every shipment that leaves the mountain.']
 return ['Can I help with an investigation?', 'Absolutely. I need someone who notices the little things. Ask me for a lead, then check the location before you set out.']
}
export function personalTopic(c,id,party=teamNow(c)){
 if(id===0)return lab(c)
 if(id===1)return rival(c,party)
 if(id===2)return bedside(c,party)
 if(id===3)return caseNotes(c)
 if(id===12){
  if(c.league||party.live)return ['Can I change my team now?',c.league?'Your League team stays together for all five matches. Your PC will be ready when you’re back!':'Open your PC after the battle. I’ll look after your other partners until then.']
  const partner=c.box.find((m,i)=>!c.order.includes(i))
  if(!partner)return ['Who tests your PC?', 'I do. The first time I tried it I spent all afternoon sending one Poké Ball back and forth. When your party fills up, your next catch can wait here.']
  return ['Who’s keeping you company?',name(partner)+' is in storage. If you’re choosing between two of the same species, use Compare to look at their stats side by side.']
 }
 if(id===13){
  if(complete(c,'eevee2'))return ['What did Eevee teach you?', 'Patience. I thought we’d make it to the end of the path that morning. Then Eevee found a patch of sunlight. We sat there together instead.']
  if(complete(c,'lavender1'))return ['Where does Cubone like to walk?', 'The quiet side of the memorial. Sometimes I stop to listen, and a moment later I hear two little footsteps behind me.']
  return ['Can I bring a friend to the memorial?', 'Please do. Bring a partner you hardly ever take into battle. There are other ways for two friends to spend an afternoon.']
 }
}

// A reply stays in the same conversation. It is not another notification
// and does not record an action or reward of its own.
const promises=[
 'I’ll leave a clean page for your observations. Pencil, please. My field books have had quite enough mud.',
 'Good! I was beginning to think I’d have to practice my entrance all by myself.',
 'Thank you! Chansey just put an extra towel on the pile. We’ll be ready.',
 'Good. I’ll keep my radio on. Tell me if you spot anything.',
 'I just swept those stairs. Onix is already turning them back into gravel!',
 'Hear that splash? Goldeen’s just as keen as I am!',
 'That’s the spirit, recruit! I’ll get the squad together.',
 'I’ll put the kettle on. We have time for tea once the work is done.',
 'Excellent. I can hide in plain sight. Can you?',
 'I thought you might say that. I’m glad you did.',
 'Correct answer! Now for the practical part of the exam.',
 'Then our business is settled. I’ll expect you.',
 'I’ll wind up the receiver. If you hear a squeak, that’s the chair, I promise.',
 'Thank you. Take the walk at your own pace.'
]
const replies={
 west:'Route 22 it is! I had to turn the map right side up to find it.',
 riverside:'I’ll wait on the Cerulean side. I’ve found a flat stone that skips six times.',
 ship:'I saved you a spot on deck. Mind the ropes!',
 farewell:'I’ll wait by the flowers upstairs. Take your time.',
 lift:'I’ll keep the lift here. Let’s get those people out.',
 summit:'From Pallet Town all the way to Victory Road. Hard to believe we walked that far.',
 employees:'I’ll tell Chansey you’re helping us. We’ll keep the staff moving down the stairs.',
 fossils:'Listen for scratching in the crate. That little Clefairy is counting on us.',
 bridge:'Keep the recruiter talking. I need to know where those deliveries went.',
 harbor:'I’ll take the pier. You keep an eye on those crates.',
 raid:'I’ll cover the entrance to the Game Corner. Let’s bring them out into the daylight.',
 signal:'Find the console, and I’ll listen for the signal to stop.',
 takeover:'I’ll make sure the stairwell stays clear. Mind yourself up there.',
 cerulean1:'I’ve got a towel ready for Psyduck. I may need another one for you!',
 lavender1:'Thank you. A quiet walk might be just what Cubone needs.',
 pallet1:'Good. I’ll leave the light on for little Nidoran.',
 cinnabar1:'I’ll meet you with a blanket. Careful of that steam!'
}
export function confirmationLine(id,key){
 return Object.hasOwn(replies,key)?replies[key]:promises[id]
}

const deskLines=[
 'I’ve spread the field notes all over my desk. Pick a question you’d like to answer and I’ll find the right page.',
 'Pick your opponent. If you choose me, I get to pick the victory pose.',
 'Chansey keeps these in order for me. Tell me who you’d like to help and I’ll find their note.',
 'Let me open the case file. Follow whichever lead looks strongest to you. I’ll keep the others here.',
 'Most people see the museum first. I’d start with the people working in its shadow.',
 'Half of Cerulean seems to be in the water today. Pick a bank and I’ll point you in the right direction.',
 'Here’s the duty roster. Harbor work, trainer drills, the lot. What do you fancy, recruit?',
 'The garden can wait a minute. If you have time to spare, my neighbors would love a visit.',
 'People forget how much goes on beneath a still pond. Take a closer look at these.',
 'I was hoping you’d ask. There’s more to Saffron than the rooftops you see from here.',
 'A quiz with more than one right answer! Which of these would you try first?',
 'I still know who gets things done in Viridian. Choose your business carefully.',
 'One moment. It’s under the spare cables. Ah, there it is! Which project interests you?',
 'A town this quiet can make it hard to hear when someone needs help. Shall we look together?'
]
export function deskLine(id,jobs){
 if(id===1&&!jobs.some(q=>q.rival))return 'A little practice between us? Even better, try one of these trainers. I want to hear how you beat them.'
 if(id===2&&jobs.some(q=>q.key==='employees'))return 'I’ll stay with the staff at Silph Co. Can you help us here, or would you check on one of my other patients?'
 if(id===3&&jobs.some(q=>q.key==='employees'))return 'Joy has the evacuation plan. Ask about the stairwell and I’ll put you through.'
 return deskLines[id]
}
