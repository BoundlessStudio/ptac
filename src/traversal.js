import {getLearn,species} from './roster.js'
import {passes} from './story.js'

// An unlocked or retained move works in the field without using a battle
// slot. Climbing is the one terrain trait that has no corresponding move.
export function canTraverse(m,gate){
 const name=passes[gate]
 if(!name||!m)return false
 if(gate==='climb')return species[m.id].mode==='climb'
 return m.moves.includes(name)||getLearn(m).includes(name)
}
export function fieldSkills(m){
 return Object.keys(passes).filter(gate=>canTraverse(m,gate)).map(gate=>passes[gate])
}
export const guideFor=(c,gate)=>c.order.map(i=>c.box[i]).find(m=>canTraverse(m,gate))
export function travelHint(c,gate){
 const name=passes[gate]
 const learned=c.box.find(m=>canTraverse(m,gate))
 if(learned)return 'Add '+species[learned.id].name+' from the PC for '+name+'.'
 if(gate==='climb')return 'Bring a natural climber.'
 const future=c.order.map(i=>species[c.box[i].id]).find(s=>s.learn.includes(name))
 return future?future.name+' learns '+name+' at Lv. '+future.levels[future.learn.indexOf(name)]+'.':'Bring a partner that knows '+name+'.'
}
export function travelNote(c,gate){
 const m=guideFor(c,gate),label=m&&(m.nickname||species[m.id].name)
 if(gate==='climb')return m?label+' can climb.':'Climb requires a natural climber.'
 return (m?label+' knows '+passes[gate]+'.':'Requires '+passes[gate]+'.')+' Learned moves count even when unequipped.'
}
