// Each animation is a view of an already paid action. None of these
// choices rolls the battle generator, changes initiative or moves a unit.
import {moves} from './rules.js'
import {wet} from './boards.js'
import {weatherResponse} from './kanto/wild-sense.js'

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
 daze:['look','rest','idle'],nap:['doze','rest','idle']
}
export function availablePose(names,name){
 if(names[name])return name
 return fallbacks[name]?.find(k=>names[k])||'idle'
}
export function attackMotion(actor,ev,alternate=false){
 const name=castPose(ev),options=actor.actions
 // A few older rigs reuse one action for contact and projection. Where no
 // second release exists use the supplied vocal/upper-body response.
 if(name==='cast'&&sameAttack.has(actor.model)){
  return ['release','snarl','shake'].find(k=>options[k])||'cast'
 }
 const accent=alternate||ev.delayed||moves[ev.name]?.recharge
 if(accent&&name==='melee'&&options.strike)return 'strike'
 if(accent&&name==='cast'&&options.release)return 'release'
 return availablePose(options,name)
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
 const fly=u.mode==='fly'||u.passive==='Levitate'
 const swim=!fly&&u.mode==='swim'&&water.includes(true)
 const land=!fly&&tiles.some((t,i)=>i&&Math.abs(t.h-tiles[i-1].h)>=1)
 const push=['push','pull','shift','throw'].includes(ev.style)
 const jump=!push&&!fly&&!swim&&(land||ev.style==='hop'||ev.style==='leap')
 const pose=push?'flinch':jump?'spring':!ev.style&&steps===1?'walk':'run'
 const trails=tiles.slice(1).map((t,j)=>{
  if(fly||ev.style==='warp')return ''
  if(water[j]!==water[j+1])return water[j]?'emerge':'splash'
  if(water[j+1])return 'wake'
  if(u.mode==='burrow'&&!push)return 'earth'
  return ['grass','snow','sand'].includes(t.kind)?t.kind:''
 })
 return {fly,swim,land,jump,push,pose,trails}
}
