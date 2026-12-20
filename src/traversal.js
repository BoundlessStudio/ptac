import {species} from './roster.js'
import {catalogByKey,passes} from './story.js'
import {atEnd,landmarks} from './kanto/atlas.js'
import {fieldCompatibility} from './kanto/field-data.js'
export const teachers={cut:'ship',fly:'post',swim:'warden',strength:'boulder',flash:'beacon',burrow:'tunnel',phase:'network'}
export function canTraverse(m,gate){
 const s=m&&species[m.id]
 if(!s||!Object.hasOwn(passes,gate))return false
 if(fieldCompatibility[gate])return fieldCompatibility[gate].includes(m.id)
 const technique=passes[gate]
 if(s.learn.includes(technique))return true
 // Evolution keeps learned moves. For example a Paras that remembers Dig
 // can still guide the team as Parasect, even with Dig unequipped.
 return !!m.legacy?.includes(technique)&&!!species[s.parent]?.learn.includes(technique)
}
export const fieldSkills=m=>Object.keys(passes).filter(k=>canTraverse(m,k)).map(k=>passes[k])
export function compatible(c,gate){return c.order.map(i=>c.box[i]).find(m=>canTraverse(m,gate))||c.box.find(m=>canTraverse(m,gate))}
export const guideFor=(c,gate)=>c.techniques?.includes(gate)?compatible(c,gate):undefined
// Every suggested helper is available without a Badge at a reachable location.
export const helperPlaces={cut:'r1',fly:'r1',swim:'cerulean',strength:'pewter',flash:'forest',burrow:'diglett',phase:'r5'}
export const fieldExamples={cut:19,fly:16,swim:54,strength:74,flash:25,burrow:50,phase:63}
export function findHelper(gate){
 return 'Try '+species[fieldExamples[gate]].name+' '+atEnd(landmarks[helperPlaces[gate]])
}
export function travelHint(c,gate){
 const move=passes[gate]
 if(!c.techniques?.includes(gate)){
  const job=catalogByKey[teachers[gate]]
  const start=gate==='cut'?'Unlock Cut through the S.S. Anne battle. Finish “'+job.title+'”.':
   'Unlock '+move+'. Finish “'+job.title+'” '+atEnd(landmarks[job.place])
  return start
 }
 return 'Find a partner for '+move+'. '+findHelper(gate)
}
export function travelNote(c,gate){
 const m=guideFor(c,gate)
 return m?(m.nickname||species[m.id].name)+(c.order.some(i=>c.box[i]===m)?'':' (PC)')+' can help with '+passes[gate]+'. No battle slot needed.':travelHint(c,gate)
}
