import {species} from '../roster.js'
import {localPool} from './atlas.js'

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
