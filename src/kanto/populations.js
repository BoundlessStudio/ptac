import {species} from '../roster.js'
import {clamp} from '../rules.js'
import {localPool} from './atlas.js'
import {encounterCapFor,levelFor} from './leaders.js'

// Inclusive levels by habitat, independent of the shared biome, battle map
// and species pool. All other habitats retain the party and Badge curve.
const fixed={
 pallet:[2,4],r1:[2,5],meadow:[3,6],viridian:[3,6],r2:[4,7],forest:[3,6],
 pewter:[6,9],diglett:[6,10],r3:[7,11],moon:[9,14],r4:[11,15],
 r24:[12,16],r25:[14,18],r5:[13,17],r6:[10,15],r7:[10,14],celadon:[9,13],
 grove:[12,17],r8:[16,21],tower:[23,28],r9:[18,23],rock:[20,25],
 r10:[22,27],plant:[34,40],r11:[14,19],reserve:[30,36],r16:[17,22],
 r17:[25,31],seafoam:[36,42],mansion:[35,41],r23:[42,47],cave:[50,55]
}
export const fixedRange=p=>fixed[p.id]
export function matchesHabitatRange(p,h){
 const range=fixedRange(p)
 return range?.[0]===h.wildRange?.[0]&&range?.[1]===h.wildRange?.[1]
}
export function regionLevelLabel(stops){
 const n=stops.filter(fixedRange).length
 return n===0?'Scaled levels':n===stops.length?'Fixed levels':n+' fixed · '+(stops.length-n)+' scaled'
}
export function expeditionLevels(c,p){
 const range=fixedRange(p)
 if(range)return {level:Math.floor((range[0]+range[1])/2),wildRange:range.slice()}
 const floor=Math.max(3,levelFor(c)-7)
 const mean=c.order.reduce((n,i)=>n+c.box[i].level,0)/c.order.length
 return {level:clamp(Math.round(mean)-1,floor,encounterCapFor(c))}
}
// Map previews never book a group. For an adaptive habitat the current
// booking keeps its level even when the trainer changes the party.
export function habitatLevels(c,p){
 if(!p.habitat)return
 const range=fixedRange(p)
 if(range)return range
 const level=c.hunt?.place===p.id&&!c.hunt.wildRange?c.hunt.level:expeditionLevels(c,p).level
 return [Math.max(1,level-1),Math.min(encounterCapFor(c),level+2)]
}
export function wildLevelLabel(c,p){
 const range=habitatLevels(c,p)
 return range?(fixedRange(p)?'Fixed':'Scaled')+' Lv. '+range.join('–'):''
}

// These are *wild* arrival tiers. A partner raised by its trainer can
// evolve earlier. Badges never remove a move from the Move Reminder.
const tiers=[
 [0,[11,14]],                                     // Route cocoons
 [1,[17,30,33,61,70]],
 [2,[44,64,67,75,93]],
 [3,[12,15,20,22,24,28,42,47,49,51,53,57,73,99,117,119]],
 [4,[36,40,55,78,80,82,85,87,89,97,101,105,110,125,126]],
 [5,[18,26,38,45,59,62,71,91,103,112,115,121,131]],
 [6,[31,34,68,76,94,113,130,143,148]],
 [7,[65,124]],
 [9,[149]]
]
const threshold=new Map(tiers.flatMap(([n,list])=>list.map(id=>[id,n])))
export const wildTier=id=>threshold.get(id)??(species[id]?.stage?5:0)
export const wildOpen=(c,id)=>!!c.ending||wildTier(id)<=(c.badges?.length??0)
export function wildRequirement(c,id){
 if(wildOpen(c,id))return ''
 const n=wildTier(id)
 return n===9?'Become Champion':n+' Badge'+(n===1?'':'s')
}
export function wildUnlock(c,id){
 const gate=wildRequirement(c,id)
 return !gate?'':wildTier(id)===9?'after you become Champion':'with '+gate
}
export function availablePool(c,p){
 const all=localPool(p)
 return c.ending?all:all.filter(id=>wildOpen(c,id))
}
