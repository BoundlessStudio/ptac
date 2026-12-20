import {setup,customBattle} from '../challenges.js'
import {act,wait,move,where,forecast,speedDelay,movementBudget,recoveryClock,active} from '../combat.js'
import {moves,moveInWeather} from '../rules.js'

// Short, optional field experiments. Fix the starts and the first clock
// only. The player sees the same hit, interruption, guard and recovery
// calculations as in a normal match, including on a replay.
export const drills={
 power:{title:'Physical or special?',team:[124,112],moves:['Ice Punch','Ice Beam'],lesson:'Compare two Ice moves with equal power against Rhydon.'},
 immune:{title:'Grounded',team:[25,27],moves:['Thunderbolt','Quick Attack'],lesson:'Check an immunity and learn when Pikachu can move again.'},
 charge:{title:'Stop Solar Beam',team:[6,3],moves:['Air Slash'],reply:'Solar Beam',lesson:'Interrupt a charge, get out of the way or stay and guard.'},
 sun:{title:'Sunny skies',team:[6,3],moves:['Air Slash'],reply:'Solar Beam',lesson:'Give Venusaur sunlight and see how the timing changes.'},
 recharge:{title:'After Hyper Beam',team:[143,131],moves:['Hyper Beam'],reply:'Water Gun',lesson:'See what Snorlax gives up for a powerful opening hit.'}
}
export const drillKeys=Object.keys(drills)
export function practiceField(key){
 const row=drills[key]
 if(!drillKeys.includes(key))return
 const rules={...setup('sandbox'),manual:true,wild:false,teams:row.team.map(id=>[id]),weather:key==='sun'?'Sun':'Clear'}
 const b=customBattle(rules),[a,d]=b.units
 const charge=key==='charge'||key==='sun'
 Object.assign(b,{cur:charge?d.uid:a.uid,time:0,round:1,nextRound:100,label:row.title,actions:0,log:[],events:[]})
 Object.assign(a,{i:37,dir:0,turns:charge?0:1,at:charge?9:0,moves:row.moves.slice()})
 Object.assign(d,{i:charge||key==='recharge'?39:38,dir:2,turns:charge?1:0,at:charge?0:key==='recharge'?40:11})
 if(row.reply)d.moves=[row.reply]
 if(key==='charge')act(b,moves[row.reply],a.i)
 b.events=[]
 return {b,ctx:{kind:'sandbox',rules,lab:{key,actions:[]}}}
}

function demo(b,index,name){
 const u=b.units[index],v=b.units[1-index]
 const m=moveInWeather(moves[name],b.weather)
 return forecast(b,u,m,v,where(b,u))
}
function command(label,detail,action){return {label,detail,action}}
const attack=(b,index,name,note='')=>{
 const n=demo(b,index,name)
 return command(name,(note||moves[name].category)+' · '+(n.mult?'−'+n.power+' HP':'Immune'),name)
}
export function exercise(b,lab){
 const {key,actions}=lab,[a,d]=b.units,[choice,second]=actions
 const row=drills[key]
 const turn=active(b)
 const base={title:row.title,key,turn:turn.name,time:b.time,choices:[]}
 const show=(message,choices=[],next)=>({...base,message,choices,next,done:choices.length===0})
 const dealt=u=>u.max-u.hp
 switch(key){
  case 'power':{
   // Neither attack modifies the four offensive or defensive stats.
   const {offense:atk,defense:def}=demo(b,0,'Ice Punch')
   const {offense:sp,defense:spd}=demo(b,0,'Ice Beam')
   if(!choice)return show('Same Ice type, both power '+moves['Ice Beam'].p+'. Jynx has '+atk+' Attack against '+def+' Defense, or '+sp+' Sp. Atk against '+spd+' Sp. Def. Which hit looks stronger?',row.moves.map(k=>attack(b,0,k)))
   return show(choice+' took '+dealt(d)+' HP. '+(choice==='Ice Beam'?'You picked the stronger hit. ':'Ice Beam would hit harder here. ')+'Jynx has higher Sp. Atk and Rhydon has lower Sp. Def.',[],'immune')
  }
  case 'immune':{
   if(!choice)return show('Sandshrew is a Ground type. Electric attacks deal zero damage. Pikachu’s '+a.speed+' Speed sets the wait between turns. Its '+movementBudget(a)+' Steps pay for movement across tiles.',[
    attack(b,0,'Thunderbolt','Electric'),attack(b,0,'Quick Attack','Normal')])
   const cost=speedDelay(b,a,true),standard=speedDelay(b,a)
   return show((choice==='Thunderbolt'?'Sandshrew lost no HP, but the turn still passed. ':'Quick Attack got through for '+dealt(d)+' HP. Normal attacks can hit a Ground type. ')+
    'Quick Attack lets Pikachu act again after '+cost+' ticks instead of '+standard+'. It still has the same movement budget.',[],'charge')
  }
  case 'charge':{
   if(!choice)return show('Venusaur’s Solar Beam lands on the red tiles in '+(b.casts[0].at-b.time)+' ticks. Charizard acts first. Try one answer, then try another.',[
    attack(b,0,'Air Slash','Interrupt'),command('Step aside','Leave the line','dodge'),command('Guard','Halve damage','guard')])
   return show(choice==='Air Slash'?'You hit before the beam fired. Air Slash interrupts a charge. Venusaur spent its turn preparing and lost the attack.':
    choice==='dodge'?'The beam hit the tiles Venusaur aimed at. Charizard moved clear before it landed, so it lost no HP.':
    'The beam still landed. Guard cut the incoming damage in half, and Charizard lost '+dealt(a)+' HP.',[],'sun')
  }
  case 'sun':
   return choice?show('No warning period this time! Sunlight made Solar Beam instant. Check the weather before relying on an interruption.',[],'recharge'):
    show('You’re controlling Venusaur this time. Try the same move in sunlight. Watch whether Charizard gets a chance to interrupt.',[attack(b,1,'Solar Beam','Instant')])
  case 'recharge':{
   if(!choice){
    const clock=recoveryClock(b,a)
    return show('Hyper Beam hits now. Snorlax will miss its next turn at tick '+clock.skip+' and act again at tick '+clock.ticks+'. Switching cannot clear that cost.',[attack(b,0,'Hyper Beam','Recharge')])
   }
   if(!second)return show('Lapras lost '+dealt(d)+' HP and Snorlax must recharge. Take Lapras’s turn. Watch who acts after Snorlax misses its turn at tick '+a.at+'.',[attack(b,1,'Water Gun','Counter')])
   return show('Lapras dealt '+dealt(a)+' HP and gets another turn. Snorlax is ready at tick '+a.at+'. Use Hyper Beam to finish a fight or when a partner can cover the recovery.')
  }
 }
}
export function practiceChoice(b,lab,action){
 if(!exercise(b,lab).choices.some(o=>o.action===action))return false
 const [a,d]=b.units
 const ok=action==='guard'?wait(b):action==='dodge'?move(b,26)&&wait(b,false):act(b,moves[action],active(b)===a?d.i:a.i)
 if(ok)lab.actions.push(action)
 return ok
}

// This is a small, deterministic sandbox. Reject inconsistent steps and
// never let a campaign, Tower or League save masquerade as a rehearsal.
export function drillValid(b,ctx){
 const lab=ctx.lab
 if(!lab||ctx.kind!=='sandbox'||!b.practice||!b.manual||b.end||b.lesson!=null||ctx.edit||ctx.run||!drillKeys.includes(lab.key)||
    !Array.isArray(lab.actions)||lab.actions.length>2||b.units.length!==2)return false
 const test=practiceField(lab.key)
 for(const action of lab.actions)if(!practiceChoice(test.b,test.ctx.lab,action))return false
 const ref=test.b
 return ['time','cur','id','weather','level','round'].every(k=>b[k]===ref[k])&&
  b.casts.length===ref.casts.length&&b.casts.every((v,i)=>v.at===ref.casts[i].at)&&
  b.units.every((v,i)=>['id','uid','i','side','hp','at','max'].every(k=>v[k]===ref.units[i][k])&&v.moves.join('|')===ref.units[i].moves.join('|'))
}
