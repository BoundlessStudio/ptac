// Each animation is a view of an already paid action. None of these
// choices rolls the battle generator, changes initiative or moves a unit.
import {moves} from './rules.js'
import {wet} from './boards.js'
import {weatherResponse} from './kanto/wild-sense.js'
import {moveStyles} from './skill-style.js'
import {itemMotions,giverPose} from './item-motion.js'

const sameAttack=new Set([10,13,14,49,63,70,71,74,81,82,87,91,92,93,109,110,116,117,129,130,137,140,144,145,146,149,151])
const voices=new Set(['Growl','Metal Sound','Snarl','Bug Buzz','Roar','Whirlwind','Disarming Voice'])
const ranged=new Set(['Razor Leaf','Rock Slide','Rock Tomb','Bonemerang','Poison Sting','Seed Bomb','Rock Throw','Smack Down','Sand Tomb','Earthquake','Fault line'])
export function castPose(ev){
 const m=moves[ev.name]
 if(voices.has(ev.name))return 'snarl'
 if(m?.name==='Splash')return 'spring'
 if(m?.name==='Rest')return 'nap'
 if(m?.category==='Physical'&&!ranged.has(ev.name))return 'melee'
 // A projectile keeps its casting pose even at point blank range.
 return 'cast'
}
const fallbacks={
 walk:['run'],land:['idle'],spring:['run'],strike:['melee'],release:['cast'],snarl:['cast'],
 shake:['hit'],eat:['notice','idle'],look:['idle'],curious:['look','idle'],notice:['look','shake','idle'],
 flinch:['hit'],refresh:['look','idle'],windup:['idle'],doze:['nap','rest','idle'],
 daze:['look','rest','idle'],nap:['doze','rest','idle'],
 glide:['walk','run'],flight:['run'],paddle:['walk','run'],swim:['run'],
 launch:['spring','run'],brake:['land','idle'],rise:['refresh','notice','idle'],
 nibble:['eat','notice','idle'],blast:['release','cast']
}
export function availablePose(names,name){
 if(names[name])return name
 return fallbacks[name]?.find(k=>names[k])||'idle'
}
const heavyShots=new Set(['Sludge Bomb','Thunder','Thunderbolt','Tri Attack','Hydro Pump','Blizzard','Future Sight','Fire Blast','Blast Burn','Surf'])
const fullSwing=new Set(['Rock Smash','Brick Break','Body Slam','Stomp','Seismic Toss','Circle Throw','Submission','Fire Punch','Ice Punch','Thunder Punch','Power Whip'])
const bodyTurns=new Set(['Iron Tail','Dragon Tail','Poison Tail','Tail Whip','Breaking Swipe','Wrap','Bind'])

// Select the gesture from the action, not the target distance or turn
// number. Only a repeated performance may swap equivalent takes.
export function attackMotion(actor,ev,alternate=false){
 const {name}=ev,{model,actions}=actor
 if(itemMotions[name])return giverPose(actor,itemMotions[name])
 const pose=castPose(ev),style=moveStyles[name],move=moves[name]
 const take=(...keys)=>keys.find(k=>actions[k])||availablePose(actions,pose)
 if(pose==='nap'||pose==='spring'||pose==='snarl')return availablePose(actions,pose)
 if(['Fly','Sky Attack','Air lift'].includes(name))return take('flight','glide','run')
 if(style==='shield')return take('windup','notice','look','land')
 if(style==='glow')return take('refresh','notice','look','idle')
 if(style==='hymn')return take('victory','refresh','look')
 if(style==='tears')return take('curious','shake','look')
 if(bodyTurns.has(name))return take('strike','shake','melee')
 if(pose==='melee'){
  if(style==='jaw'||name==='Lick')return take('snarl','melee')
  if(name==='Quick Attack'||name==='U-turn')return take('run','melee')
  if(['Jump Kick','Pounce','Flail'].includes(name))return take('spring','strike','melee')
  if(style==='cuts'||fullSwing.has(name)||ev.delayed)return take('strike','melee')
  return alternate?take('strike','melee'):take('melee')
 }
 if(!move)return take('cast')
 if(name==='Sing')return take('snarl','look','cast')
 if(style==='weather'||style==='mist')return take('snarl','shake','cast')
 if(style==='swirl')return take('shake','release','cast')
 if(style==='mind'&&name!=='Psybeam')return take('windup','look','shake','cast')
 const strong=heavyShots.has(name)||ev.delayed||move.recharge||['beam','torch','burst'].includes(style)
 if(strong)return take('blast','release','cast')
 if(sameAttack.has(model))return take('release','snarl','shake','cast')
 if(['sphere','pulse','gem','falling','crest','rock'].includes(style))return take('release','shake','cast')
 return alternate?take('release','cast'):take('cast')
}
export function hitMotion(ev,alternate=false){
 if(ev.amount<0)return 'refresh'
 if(ev.prevented>=ev.amount||ev.mult<1)return 'hit'
 return ev.mult>1||ev.amount>=ev.max*.32||alternate?'flinch':'hit'
}
export function breakFree(ev){
 if(ev.asleep)return {pose:'doze',text:'Still asleep',still:true}
 if(ev.flinched||ev.paralyzed)return {pose:'daze',text:ev.flinched?'Flinched':'Paralyzed',still:true}
 if(ev.hurt)return {pose:'flinch',text:'Hurt · Getting up'}
 if(['timid','ambush'].includes(ev.style))return {pose:'notice',text:'Startled'}
 return {pose:['hunter','keeper','pack'].includes(ev.style)?'snarl':'shake',text:'Defiant'}
}

// One pose anchors the rig. Simultaneous conditions have separate accents.
export function restingPose(u,charging){
 const s=u.status
 if(s.sleep)return 'doze'
 if(s.flinch||s.paralysis||s.confusion)return 'daze'
 if(charging)return 'windup'
 if(s.recharge)return 'nap'
 if(s.guard)return 'windup'
 if(u.hp<=u.max*.22)return 'rest'
 return 'idle'
}
export function statusAccents(u,charging){
 const s=u.status,out=[]
 if(s.sleep)out.push('sleep')
 if(s.flinch||s.paralysis||s.confusion)out.push('daze')
 if(s.recharge)out.push('recharge')
 if(charging)out.push('charge')
 if(s.guard||s.reflect||s.screen||s.protect||s.veil||u.decoy)out.push('guard')
 if(s.burn)out.push('burn')
 if(s.poison||s.toxic||s.seed)out.push('poison')
 if(s.snare||s.ingrain||s.bind)out.push('snare')
 if(s.aquaRing||s.ingrain)out.push('regen')
 if(s.help||u.stages&&Object.values(u.stages).some(n=>n>0))out.push('up')
 if(s.pursuit||u.stages&&Object.values(u.stages).some(n=>n<0))out.push('down')
 if(u.hp&&u.hp<=u.max*.22)out.push('low')
 return out
}
export function glance(u,weather,n){
 if(weatherResponse(u,weather)&&n%3===0)return 'snarl'
 if(u.wild&&u.id===54)return 'curious'
 if(u.wild&&u.id===143)return 'nap'
 if(u.wild&&u.id===132)return 'look'
 return n%2?'look':'curious'
}

export function stepPose(b,u,ev){
 const steps=ev.path.length-1
 const tiles=ev.path.map(i=>b.tiles[i])
 const water=tiles.map(wet)
 const push=['push','pull','shift','throw'].includes(ev.style)
 const hop=ev.style==='hop'
 const fly=!hop&&!u.status?.grounded&&(u.mode==='fly'||u.passive==='Levitate')
 const slow=!ev.style&&steps<=2
 const legs=tiles.slice(1).map((tile,i)=>{
  const slope=tile.h-tiles[i].h
  const swim=!push&&!hop&&!fly&&u.mode==='swim'&&(water[i]||water[i+1])
  const jump=!push&&!fly&&!swim&&(Math.abs(slope)>=1||ev.style==='hop'||ev.style==='leap')
  const pose=push?'flinch':jump?'spring':slow?'walk':'run'
  return {slope,swim,jump,pose,toWater:water[i+1],fromWater:water[i]}
 })
 const trails=tiles.slice(1).map((t,j)=>{
  if(fly||ev.style==='warp')return ''
  if(water[j]!==water[j+1])return water[j]?'emerge':'splash'
  if(water[j+1])return 'wake'
  if(u.mode==='burrow'&&!push)return 'earth'
  return ['grass','snow','sand'].includes(t.kind)?t.kind:''
 })
 const {pose,jump}=legs[0]||{pose:'idle',jump:false}
 return {fly,swim:legs.some(l=>l.swim),land:!!legs.at(-1)?.jump,jump,push,pose,trails,legs}
}
