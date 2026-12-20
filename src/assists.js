import {stageOf,changes,hasStage} from './battle-stats.js'
import {wet} from './boards.js'
import {moves} from './rules.js'

// A setup records a change to the field. No new move, damage multiplier,
// free action or reserve slot. Re-evaluate the follow-up on the live board.
const benefits={Rain:['Water'],Sun:['Fire'],Snow:['Ice'],Thunder:['Electric'],Sandstorm:['Ground','Rock']}
export const setupStats={defenseDown:'Physical',spDefenseDown:'Special'}
export function supports(first,second){
 if(!second||second.p<=0)return false
 if(setupStats[first.effect])return second.category===setupStats[first.effect]
 if(first.effect==='help')return true
 if(first.effect==='weather')return first.arg==='Sun'&&second.name==='Solar Beam'||benefits[first.arg]?.includes(second.type)
 return first.type==='Water'&&first.p>0&&second.type==='Electric'
}
export function startAssist(b,u,m){
 if(!b.fieldLimit||u.wild||u.npc||b.lesson!=null||b.practice||u.side&&b.difficulty==='Relaxed')return
 const water=m.p>0&&m.type==='Water',power=m.effect==='help'
 const drop=setupStats[m.effect]&&m.effect
 if(!drop&&!water&&!power&&(m.effect!=='weather'||b.weather===m.arg))return
 const allies=b.units.filter(v=>v.side===u.side&&v.uid!==u.uid&&v.hp&&!v.reserve&&!v.npc&&!v.wild&&!v.status.recharge&&
  v.moves.some(name=>supports(m,moves[name])))
 if(!allies.length)return
 const before=drop?new Map(b.units.map(v=>[v.uid,stageOf(v,changes[drop].stat)])):water?new Set(b.tiles.filter(wet).map(t=>t.i)):power?allies.map(v=>v.status.help||0):null
 return {allies,before,water,power,drop}
}
export function finishAssist(b,u,m,setup){
 if(!setup)return
 const {allies,before,water,power,drop}=setup
 // A defense opening follows the recipient, even after it moves. A KO,
 // immunity, cancellation or hitting the cap never creates a fresh opening.
 const targets=drop?b.units.filter(v=>v.hp&&!v.reserve&&v.side!==u.side&&hasStage(v,drop)&&stageOf(v,changes[drop].stat)<before.get(v.uid)).map(v=>v.uid):null
 if(drop&&!targets.length)return
 const cells=water?b.tiles.filter(t=>wet(t)&&!before.has(t.i)).map(t=>t.i):[]
 if(water&&!cells.length||m.effect==='weather'&&b.weather!==m.arg)return
 for(const [j,v] of allies.entries()){
  if(!v.hp||v.reserve||power&&!(v.status.help>before[j]))continue
  v.assist={uid:u.uid,move:m.name,cells,at:b.time,...(targets?{targets}:{})}
 }
}
export function validAssist(b,v){
 const s=v.assist
 if(s===undefined)return true
 if(!s||typeof s!=='object'||Array.isArray(s)||!Number.isInteger(s.at)||s.at<0||s.at>b.time||
  !Number.isInteger(s.uid)||!b.units.some(a=>a.uid===s.uid&&a.side===v.side&&a!==v)||
  typeof s.move!=='string'||!Object.hasOwn(moves,s.move)||!Array.isArray(s.cells)||s.cells.length>b.tiles.length)return false
 const m=moves[s.move]
 if(setupStats[m.effect])return !s.cells.length&&Array.isArray(s.targets)&&s.targets.length>0&&
  s.targets.length<=b.units.length&&new Set(s.targets).size===s.targets.length&&s.targets.every(uid=>b.units.some(w=>w.uid===uid&&w.side!==v.side))
 if(s.targets!==undefined)return false
 if(m.effect==='help'||m.effect==='weather')return s.cells.length===0
 return m.type==='Water'&&m.p>0&&s.cells.length>0&&s.cells.every(i=>Number.isInteger(i)&&!!b.tiles[i])&&new Set(s.cells).size===s.cells.length
}
