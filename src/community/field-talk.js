// Don't choose a fresh invitation for somebody who is already fighting.
// Never write back into the field or recalculate the opponent from today's
// Badges. In particular a replay uses Oak's loan team, not the current PC.
import {battleQuest,fieldTask,turnTip} from '../kanto/battle-advice.js'
import {attention,joyCall,medicineTopic} from './team-call.js'
import {personalTopic} from './phone-stories.js'
import {complete} from '../story.js'

const coaches=[
 ['Rock looks solid until you find a crack. Look at the height of the squares around you.', 'Can I use the ridge?', 'Preview an attack from higher ground. Check how far it reaches before you move.'],
 ['Watch the ripples. Who’s standing in the same patch of water?', 'Should I use electricity?', 'An Electric move can spread across water. Check every target, including your own team.'],
 ['Eyes on the turn order, recruit! A fast partner can surprise you.', 'Does Speed mean longer steps?', 'Speed changes how soon you act again. It doesn’t change how far you walk.'],
 ['Take a good look at the plants. Leave yourself a way out.', 'How do I avoid an ambush?', 'Preview a square before you move. Check which opponents could reach you there.'],
 ['I watch the HP bars even when no one is attacking.', 'What should I watch for?', 'Poison can hurt a partner after the hit. Check the condition under its name.'],
 ['I wonder if you’re thinking about the same square I am.', 'Can you read my next move?', 'I look at the turn order first. Then I check who could reach the square you want.'],
 ['A quick quiz! What’s the first thing I check before a Fire attack?', 'Is it the weather?', 'Exactly! Sun makes Fire attacks stronger. Rain makes them weaker.'],
 ['Watch your flanks. A single opening can change the whole battle.', 'How do I cover a partner?', 'Stand next to a partner to reduce damage. Watch for attacks that can hit both of you.']
]

const plan='What’s happening on the field?'
export function fieldTalk(c,id,party,options,oakText){
 const {b,ctx}=options
 if(b.end)return {text:b.end==='win'?'You won! Check the result to see what happens next.':'The battle is over. Check the result before your next step.',questions:[]}
 const {next,progress,help,loss}=fieldTask(b)
 const status=(progress?progress+'. ':'')+next
 const tip=help||loss||turnTip(b)
 const questions=[[plan,status]]
 const ask=(question,answer)=>questions.push([question,answer])
 let text
 if(id===0){
  text=oakText===status?turnTip(b):oakText
  ask('What should I watch for?',tip)
  if(!complete(c,'relay')){
   ask('What should I record?','You’ve caught '+c.caught.length+' species. Some Pokémon only appear after you earn more Badges.')
   ask('Can I look for one species?','Finish the Route 1 lessons first. Then look for Track in your Pokédex.')
  }
 }else if(id===1){
  if(b.tutorial==='duel'){
   const friend=b.units.find(u=>!u.side&&!u.npc),rival=b.units.find(u=>u.side)
   text=(ctx?.replay?'Practice time! ':'')+friend.name+' against '+rival.name+'! First one down to half HP has to rest.'
   ask('What’s your plan?','I’ll watch for '+friend.name+'’s '+friend.moves[0]+' and have '+rival.name+' use '+rival.moves[0]+'. Oops! That was a secret!')
  }else if(b.mode==='League'&&c.league?.n===4){
   text=c.league.rematch?'You’ve got the title. I’ve got a few new tricks. Let’s see which lasts longer!':'We made it! One of us is taking home the title today.'
  }else if(b.objective==='capture'){
   const target=b.units.find(u=>u.uid===b.mark)
   text=target?'You’ve got your eye on '+target.name+'! I’m holding my breath.':'I’m rooting for you. And trying very hard to keep quiet!'
  }else if(battleQuest(b,ctx)?.rival>0){
   const here=u=>u.hp&&!u.reserve&&!u.left&&!u.npc
   const friend=b.units.find(u=>!u.side&&here(u)),rival=b.units.findLast(u=>u.side&&here(u))
   text=friend&&rival?'Can '+friend.name+' move before my '+rival.name+'? Check the turn order!':'I’m watching the turn order. A lot can happen in one turn!'
  }else{
   const foe=b.units.find(u=>u.side&&u.hp&&!u.reserve&&!u.left)
   text=foe?'I’m watching '+foe.name+'. Check when it gets to move again!':'I’m watching the turn order. A lot can happen in one turn!'
  }
  ask(...personalTopic(c,id,party))
 }else if(id===2){
  text=joyCall(c,party)
  ask('What needs attention?',attention(party))
  const medicine=medicineTopic(c,party)
  if(medicine)ask(...medicine)
 }else if(id===3){
  text=b.objective==='rescue'?(b.rescue?.uid?'The Poké Ball is open! Keep the path to the blue flag clear.':'I can hear scratching inside that Poké Ball. Get a partner close to it!'):
   b.objective==='siege'?'I can see the signal. Check what’s left between you and that red beacon.':
   b.objective==='guard'?'I’m watching the blue beacon. Keep it safe until the last round ends.':
   'I’ve got a good view from here. Keep an eye on the edges of the field, too.'
  ask('Any pointers?',tip)
 }else if(id===12){
  text=c.league?'Your League team stays together for all five matches.':personalTopic(c,id,party)[1]
  ask('Who can step in?',party.reserve?'You can switch to '+(party.reserve.nickname||party.reserve.name)+' before moving. That takes your turn.':
   b.replacement?'Choose a healthy reserve to take the empty spot.':'Check your team and the turn order. Your PC stays closed during battle.')
 }else if(id===13){
  const partner=party.hurt||party.ready[0]
  text=partner?'I’m thinking about '+partner.name+'. '+attention(party):'Take care of your partners.'
  ask('How can I help a friend?',b.objective==='rescue'||b.objective==='escort'?tip:'Stand beside a teammate to protect it. Check the area of an attack so you don’t both get hit.')
 }else{
  const [line,question,answer]=coaches[id-4]
  text=line
  ask(question,answer)
 }
 return {text,questions}
}
